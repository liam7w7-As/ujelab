import { build } from "esbuild";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const source = await readFile("src/observatorio/respuestas.json");
assert.equal(
  createHash("sha256")
    .update(await readFile("src/censo.json"))
    .digest("hex"),
  "e4371f6de69af2b9e103c13ee84314d5dc210fb1b80b712e351f4ddce79a5b3c",
);
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  "f07b31cbb24edb348484256c1691bdb9370a0ef8c9d935518debd351bca4c6ca",
  "El censo histórico cambió; requiere verificar sus referencias.",
);
const bundle = await build({
  entryPoints: ["src/observatorio/engine.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  logLevel: "error",
});
const model = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
const cases = JSON.parse(
  await readFile("tools/tests/fixtures/census-reference.json", "utf8"),
);
for (const [index, c] of cases.entries()) {
  const actual = model.evaluate(c.filters, c.q);
  assert.equal(actual.total, c.total, "Total case " + index);
  actual.distributions.forEach((bins, field) => {
    const counts = model.dictionaries[field].map(
      (_, id) => bins.find((b) => b.id === id)?.n ?? 0,
    );
    assert.deepEqual(
      counts.slice(0, c.counts[field].length),
      c.counts[field],
      "Distribution " + field + " case " + index,
    );
    assert.ok(
      counts.slice(c.counts[field].length).every((n) => n === 0),
      "Las opciones sin datos no deben añadir respuestas",
    );
    assert.equal(
      counts.reduce((a, b) => a + b, 0),
      actual.total,
    );
  });
  actual.facets.forEach((facet, field) => {
    assert.deepEqual(
      facet.slice(0, c.facets[field].length),
      c.facets[field],
      "Facets field " + field + " case " + index,
    );
    assert.ok(facet.slice(c.facets[field].length).every((n) => n === 0));
  });
  const query = model.readQuery(model.writeQuery(c.filters, c.q, 3, "tabla"));
  assert.deepEqual(query.filters, c.filters);
  assert.equal(query.query, c.q);
  assert.equal(query.theme, 3);
  assert.equal(query.view, "tabla");
}
const all = model.evaluate();
assert.equal(all.total, 816);
assert.equal(all.districts, 15);
assert.equal(all.departments, 4);
assert.equal(all.willing, 749);
assert.equal(model.pct(0, 0), "—");
const historical = JSON.parse(source);
assert.deepEqual(model.census.dictionaries, historical.dictionaries);
assert.deepEqual(
  model.dictionaries[2].slice(0, historical.dictionaries[2].length),
  historical.dictionaries[2],
);
const caranavi = model.dictionaries[2].indexOf("Caranavi");
assert.ok(caranavi >= historical.dictionaries[2].length);
const pending = { 2: [caranavi] };
assert.deepEqual(model.readQuery("?distrito=caranavi").filters, pending);
assert.deepEqual(
  model.readQuery(model.writeQuery(pending, "", 0, "graficos")).filters,
  pending,
);
assert.equal(model.onlyUnreported(pending), true);
assert.deepEqual(model.unreportedNames(pending), ["Caranavi"]);
assert.equal(
  model.evaluate(pending).total,
  0,
  "No se deben inventar respuestas para Caranavi",
);
assert.equal(model.evaluate(pending).distributions.flat().length, 0);
const elAlto = model.dictionaries[2].indexOf("El Alto");
const mixed = { 2: [caranavi, elAlto] };
assert.equal(model.onlyUnreported(mixed), false);
assert.equal(
  model.evaluate(mixed).total,
  model.evaluate({ 2: [elAlto] }).total,
);
const pendingCsv = model.buildCsv(model.evaluate(pending), pending, "");
assert.match(pendingCsv, /Sin información recibida/);
assert.ok(
  !pendingCsv.includes('"0"'),
  "La exportación debe dejar vacíos los indicadores pendientes",
);
assert.match(
  model.buildCsv(model.evaluate(mixed), mixed, ""),
  /"Caranavi";"Sin información recibida"/,
);
const comparedCsv = model.buildCsv(
  all,
  {},
  "",
  [{ name: "Caranavi", result: model.evaluate(pending), unreported: true }],
  0,
);
assert.match(comparedCsv, /Sin información recibida/);
assert.ok(!comparedCsv.includes('"0"'));
console.log(
  "Censo: " +
    cases.length +
    " casos de referencia del Excel, 22 distribuciones y 22 filtros verificados. Los archivos de prueba permanecen fuera de out/.",
);
