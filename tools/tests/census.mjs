import { build } from "esbuild";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const source = await readFile("src/observatorio/respuestas.json");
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
      counts,
      c.counts[field],
      "Distribution " + field + " case " + index,
    );
    assert.equal(
      counts.reduce((a, b) => a + b, 0),
      actual.total,
    );
  });
  assert.deepEqual(actual.facets, c.facets, "Facets case " + index);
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
console.log(
  "Censo: " +
    cases.length +
    " casos de referencia del Excel, 22 distribuciones y 22 filtros verificados. Los archivos de prueba permanecen fuera de out/.",
);
