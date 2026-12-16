import { readFile, stat, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
const root = resolve("out");
const publicPaths = [
  "/",
  "/observatorio/",
  "/iglesias/",
  "/shop/",
  "/talentos/",
];
const privatePaths = [
  "/login/",
  "/registro/",
  "/recuperar/",
  "/auth/confirmar/",
  "/cuenta/",
  "/admin/",
  "/shop/pedidos/",
  "/talentos/mi-perfil/",
  "/talentos/solicitudes/",
  "/demo/administracion/",
  "/demo/iglesias/",
  "/demo/shop/",
  "/demo/shop/pedidos/",
  "/demo/talentos/",
  "/demo/talentos/mi-perfil/",
  "/demo/talentos/solicitudes/",
];
const htmlAt = (path) => readFile(join(root, path, "index.html"), "utf8");
const robots = (html) =>
  [...html.matchAll(/<meta\b[^>]*>/g)]
    .map((m) => m[0])
    .find((t) => t.includes('name="robots"')) ?? "";
const home = await htmlAt("/");
const indexable = !robots(home).includes("noindex");
const visited = new Set();
let pages = 0,
  links = 0;
for (const path of [...publicPaths, ...privatePaths]) {
  const html = await htmlAt(path);
  pages++;
  assert.match(html, /<html[^>]*lang="es-BO"/, path + " language");
  assert.match(html, /<meta name="viewport"/, path + " viewport");
  assert.match(html, /<a[^>]*href="#contenido"/, path + " skip");
  assert.match(html, /<main[^>]*id="contenido"/, path + " main");
  assert.ok(robots(html), path + " robots");
  if (privatePaths.includes(path) || !indexable)
    assert.match(robots(html), /noindex/, path + " noindex");
  if (publicPaths.includes(path) && indexable) {
    assert.ok(!robots(html).includes("noindex"), path + " indexable");
    assert.match(
      html,
      /<link[^>]*rel="canonical"[^>]*href="https:\/\//,
      path + " canonical",
    );
    assert.match(
      html,
      /<meta property="og:image" content="https:\/\//,
      path + " share",
    );
  }
  for (const match of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const pathname = decodeURIComponent(
      new URL(href, "https://test.invalid").pathname,
    );
    if (visited.has(pathname)) continue;
    visited.add(pathname);
    links++;
    const candidate = join(root, pathname);
    let info = await stat(candidate).catch(() => null);
    if (info?.isDirectory())
      info = await stat(join(candidate, "index.html")).catch(() => null);
    assert.ok(info?.isFile(), "Enlace exportado inexistente: " + pathname);
  }
}
const xml = await readFile(join(root, "sitemap.xml"), "utf8"),
  txt = await readFile(join(root, "robots.txt"), "utf8");
const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
assert.equal(locations.length, indexable ? 5 : 0);
if (indexable) {
  assert.match(txt, /Sitemap: https:\/\//);
  assert.deepEqual(
    locations.map((v) => new URL(v).pathname).sort(),
    [...publicPaths].sort(),
  );
} else assert.match(txt, /Disallow: \//);
const image = await readFile(join(root, "opengraph-image.png"));
assert.equal(image.subarray(1, 4).toString(), "PNG");
assert.equal(image.readUInt32BE(16), 1200);
assert.equal(image.readUInt32BE(20), 630);
assert.ok(image.length < 1_000_000);
const icon = await readFile(join(root, "icon.png"));
assert.equal(icon.readUInt32BE(16), 64);
assert.equal(icon.readUInt32BE(20), 64);
const missing = await readFile(join(root, "404.html"), "utf8");
assert.ok(missing.includes("Sigamos por aquí."));
assert.match(missing, /noindex/);
async function checkTree(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = join(folder, entry.name);
    assert.ok(
      !/(\.sql|\.xlsx|\.csv|^\.env)|vista-previa|supabase/i.test(entry.name),
      "Archivo ajeno a la publicación: " + entry.name,
    );
    if (entry.isDirectory()) await checkTree(file);
  }
}
await checkTree(root);
console.log(
  JSON.stringify({
    ok: true,
    pages,
    checkedLinks: links,
    indexable,
    sitemapEntries: locations.length,
    shareImageBytes: image.length,
    output: "out/",
  }),
);
