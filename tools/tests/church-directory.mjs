import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { build } from "esbuild";
const result = await build({
  stdin: {
    contents:
      'export * from "./src/iglesias/model"; export {referenceObservatoryLink} from "./src/iglesias/DirectoryDetails"; export {evaluate,readQuery} from "./src/observatorio/engine";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  logLevel: "error",
});
const module = { exports: {} };
new Function("module", "exports", "require", result.outputFiles[0].text)(
  module,
  module.exports,
  createRequire(import.meta.url),
);
const m = module.exports;
const refs = JSON.parse(
  await readFile("src/iglesias/referencias.json", "utf8"),
);
const source = JSON.parse(
  await readFile("src/observatorio/respuestas.json", "utf8"),
);
const geo = JSON.parse(
  await readFile("src/iglesias/bolivia.geojson.json", "utf8"),
);
assert.equal(refs.length, 141);
assert.equal(new Set(refs.map((r) => r.key)).size, 141);
assert.equal(new Set(refs.map((r) => r.label)).size, 128);
const original = new Map();
for (const row of source.frequencies) {
  const label = source.dictionaries[6][row[7]],
    district = source.dictionaries[2][row[3]];
  if (
    !label ||
    /^(no tiene|sin respuesta|no responde|ninguno)$/i.test(label.trim()) ||
    !district ||
    district === "Sin respuesta"
  )
    continue;
  original.set(row[3] + ":" + row[7], true);
}
assert.equal(original.size, refs.length);
for (const r of refs) {
  const districtId = Number(r.key.match(/-d(\d+)-i/)[1]);
  assert.ok(original.has(districtId + ":" + r.field_id));
  assert.equal(r.label, source.dictionaries[6][r.field_id]);
  assert.equal(r.district_name, source.dictionaries[2][districtId]);
  const href = m.referenceObservatoryLink(r);
  assert.ok(href.startsWith("/observatorio/?"), href);
  const selection = m.readQuery(new URL(href, "https://example.test").search);
  assert.deepEqual(selection.filters[2], [districtId]);
  assert.deepEqual(selection.filters[6], [r.field_id]);
  assert.equal(selection.view, "tabla");
  assert.ok(m.evaluate(selection.filters).total > 0);
}
assert.equal(m.evaluate().total, 816);
assert.equal(geo.features.length, 9);
for (const feature of geo.features) {
  assert.ok(m.departmentNames.includes(feature.properties.name));
  assert.ok(feature.geometry.coordinates.length > 0);
  for (const [ring] of feature.geometry.coordinates) {
    assert.ok(ring.length >= 4);
    assert.deepEqual(ring[0], ring.at(-1));
    for (const [lng, lat] of ring) assert.ok(m.validPoint(lat, lng));
  }
}
assert.equal(m.validPoint(null, null), false);
assert.equal(m.validPoint(0, 0), false);
assert.equal(m.validPoint(NaN, -68), false);
assert.equal(m.validPoint(-16, Infinity), false);
assert.equal(m.validPoint("-16", "-68"), false);
assert.equal(m.validPoint(-16.508, -68.163), true);
for (const value of [
  "javascript:alert(1)",
  "http://www.google.com/maps?q=-16,-68",
  "https://google.com.evil.test/maps?q=-16,-68",
  "https://www.google.com@evil.test/maps?q=-16,-68",
  "https://evil.test/?x=https://google.com/maps",
  "https://google.com/maps.evil",
  "https://www.google.com/drive/",
])
  assert.equal(m.isMapsUrl(value), false, value);
for (const value of [
  "https://www.google.com/maps/search/?api=1&query=-16.508%2C-68.163",
  "https://maps.google.com/?q=-16.508,-68.163",
  "https://maps.app.goo.gl/example",
  "https://goo.gl/maps/example",
  "https://www.google.com.bo/maps/place/example",
])
  assert.equal(m.isMapsUrl(value), true, value);
assert.deepEqual(m.pointFromLink("-16.508, -68.163"), [-16.508, -68.163]);
assert.deepEqual(
  m.pointFromLink(
    "https://www.google.com/maps/search/?api=1&query=-16.508%2C-68.163",
  ),
  [-16.508, -68.163],
);
assert.deepEqual(
  m.pointFromLink("https://maps.google.com/?q=-16.508,-68.163"),
  [-16.508, -68.163],
);
assert.deepEqual(
  m.pointFromLink(
    "https://www.google.com/maps/place/a/data=!3d-16.508!4d-68.163",
  ),
  [-16.508, -68.163],
);
for (const link of [
  "https://www.google.com/maps/@-16.508,-68.163,15z",
  "https://maps.google.com/?ll=-16.508,-68.163&z=15",
  "https://maps.app.goo.gl/example",
  "https://www.google.com/maps/place/a/data=!3d-16.5!4d-68.1!3d-17!4d-67",
  "https://www.google.com/maps/search/?api=1&query=0,0",
  "https://evil.test/maps?q=-16.508,-68.163",
])
  assert.equal(m.pointFromLink(link), null, link);
assert.equal(m.googlePlaceUrl({ latitude: null, longitude: null }), "");
const directions = new URL(
  m.googleDirectionsUrl({ latitude: -16.508, longitude: -68.163 }),
);
assert.equal(directions.searchParams.get("api"), "1");
assert.equal(directions.searchParams.get("destination"), "-16.508,-68.163");
const csv = m.csvText([
  [
    "=1+1",
    "+SUM(A1)",
    "@cmd",
    "-cmd",
    "\t=1",
    'Línea "uno"; dos',
    -16.508,
    null,
  ],
]);
assert.ok(csv.startsWith("\uFEFF"));
assert.ok(csv.includes('"\'=1+1"'));
assert.ok(csv.includes('"\'+SUM(A1)"'));
assert.ok(csv.includes('"\'@cmd"'));
assert.ok(csv.includes('"\'-cmd"'));
assert.ok(csv.includes('"\'\t=1"'));
assert.ok(csv.includes('Línea ""uno""; dos'));
assert.ok(csv.includes('"-16.508"'));
const filter = {
  query: "tabernaculo",
  district: "el-alto",
  department: "La Paz",
  kind: "junta_mensual",
  view: "references",
};
assert.equal(refs.filter((r) => m.matchesReference(r, filter)).length, 3);
assert.equal(
  refs.filter((r) => m.matchesReference(r, { ...filter, department: "Beni" }))
    .length,
  0,
);
assert.equal(
  m.matchesChurch(
    {
      name: "Nombre confirmado",
      society_name: "Juventud",
      district_slug: "el-alto",
      district_name: "El Alto",
      department: "La Paz",
      municipality: "El Alto",
      address: "",
      kind: "junta_mensual",
      aliases: ["El Tabernáculo"],
    },
    filter,
  ),
  true,
);
console.log(
  "Directorio verificado: 141 referencias originales, enlaces al censo, geometría local, filtros, CSV seguro y coordenadas inequívocas. Censo: 816.",
);
