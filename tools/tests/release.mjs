import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
const bundle = await build({
  stdin: {
    contents:
      'export * from "./src/site-config"; export * from "./src/seo"; export * from "./src/auth/fetch"; export {readableError} from "./src/admin/model";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
});
function scenario(siteURL = "", indexable = "", deployment = "") {
  const module = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, {
    module,
    exports: module.exports,
    URL,
    AbortController,
    DOMException,
    Request,
    setTimeout,
    clearTimeout,
    process: {
      env: {
        NEXT_PUBLIC_UJELAB_SITE_URL: siteURL,
        UJELAB_INDEXABLE: indexable,
        VERCEL_ENV: deployment,
      },
    },
  });
  return module.exports;
}
const local = scenario(),
  production = scenario("https://ujelab.example", "true", "production"),
  preview = scenario("https://ujelab.example", "true", "preview");
assert.equal(local.site.origin, null);
assert.equal(local.site.indexable, false);
assert.equal(production.site.indexable, true);
assert.equal(preview.site.indexable, false);
assert.equal(scenario("https://ujelab.example", "false").site.indexable, false);
assert.equal(
  production.parseSiteConfig(" https://ujelab.example/ ", "true").origin,
  "https://ujelab.example",
);
for (const value of [
  "http://ujelab.example",
  "https://ujelab.example/path",
  "https://ujelab.example/?x=1",
  "https://user:pass@ujelab.example",
  "https://ujelab.example/#x",
  "https://ujelab.example:3000",
  "https://localhost",
])
  assert.throws(() => local.parseSiteConfig(value, "true"));
assert.throws(() => local.parseSiteConfig("", "true"));
assert.throws(() => local.parseSiteConfig("https://ujelab.example", "yes"));
const publicPaths = [
  "/",
  "/observatorio/",
  "/iglesias/",
  "/shop/",
  "/talentos/",
];
assert.deepEqual(JSON.parse(JSON.stringify(local.publicRoutes)), publicPaths);
for (const path of publicPaths) {
  const a = production.publicMetadata(
    "Título UJELAB",
    "Descripción pública",
    path,
  );
  assert.equal(a.alternates.canonical, "https://ujelab.example" + path);
  assert.equal(a.openGraph.url, a.alternates.canonical);
  assert.equal(a.robots.index, true);
  assert.equal(
    a.openGraph.images[0].url,
    "https://ujelab.example/opengraph-image.png",
  );
  const b = local.publicMetadata("Título", "Texto", path);
  assert.equal(b.alternates, undefined);
  assert.equal(b.robots.index, false);
  assert.equal(
    preview.publicMetadata("Título", "Texto", path).robots.index,
    false,
  );
}
let attempts = 0;
const timed = local.boundedFetch(async (_input, init) => {
  attempts++;
  return await new Promise((_resolve, reject) => {
    init.signal.addEventListener("abort", () => reject(init.signal.reason), {
      once: true,
    });
  });
}, 15);
await assert.rejects(
  () => timed("https://example.invalid", { method: "POST" }),
  { name: "TimeoutError" },
);
assert.equal(attempts, 1);
const upstream = new AbortController();
const pending = local.boundedFetch(
  async (_input, init) =>
    new Promise((_resolve, reject) =>
      init.signal.addEventListener("abort", () => reject(init.signal.reason), {
        once: true,
      }),
    ),
  100,
)("https://example.invalid", { signal: upstream.signal });
upstream.abort();
await assert.rejects(() => pending, { name: "AbortError" });
let received;
const response = new Response("No disponible", { status: 503 });
const ordinary = local.boundedFetch(async (input, init) => {
  received = { input, init };
  return response;
}, 100);
assert.equal(
  await ordinary("https://example.invalid", {
    method: "POST",
    body: "dato",
    headers: { "X-Test": "test" },
  }),
  response,
);
assert.equal(received.init.body, "dato");
assert.equal(received.init.headers["X-Test"], "test");
assert.equal(received.init.method, "POST");
assert.match(
  local.readableError(
    new DOMException("The operation timed out", "TimeoutError"),
  ),
  /Revisa el estado/,
);
console.log(
  "Cierre: dominio pendiente, producción, vista previa, metadatos y solicitudes con tiempo límite verificados sin red.",
);
