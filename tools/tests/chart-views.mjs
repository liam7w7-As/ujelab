import { build } from "esbuild";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";

const output = await build({
  stdin: {
    contents:
      'export * from "./src/observatorio/chart-data"; export {evaluate} from "./src/observatorio/engine";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
});
const module = { exports: {} };
runInNewContext(output.outputFiles[0].text, {
  module,
  exports: module.exports,
});
const { evaluate, summarizeBins, chartSlices, sectorPath, chartColor } =
  module.exports;
let distributions = 0;
for (const [filters, query] of [
  [{}, ""],
  [{ 2: [0] }, ""],
  [{ 3: [0] }, ""],
  [{ 0: [0], 1: [0] }, ""],
  [{}, "una-consulta-que-no-existe-ujelab"],
]) {
  const result = evaluate(filters, query);
  for (const bins of result.distributions) {
    const before = JSON.stringify(bins);
    for (const limit of [1, 7, 8]) {
      const summary = summarizeBins(bins, limit);
      assert.equal(
        summary.reduce((sum, bin) => sum + bin.n, 0),
        result.total,
        "La agrupación debe conservar todas las respuestas",
      );
      assert.ok(summary.length <= limit + 1);
      if (bins.length > limit) {
        assert.equal(summary.at(-1).id, -1);
        assert.equal(
          summary.at(-1).n,
          bins.slice(limit).reduce((sum, bin) => sum + bin.n, 0),
        );
      }
      const slices = chartSlices(summary, result.total);
      let end = 0;
      for (const slice of slices) {
        assert.ok(Math.abs(slice.start - end) < 1e-12);
        assert.ok(slice.end >= slice.start && slice.end <= 1 + 1e-12);
        assert.ok(/^#[0-9a-f]{6}$/i.test(chartColor(slice.id)));
        for (const inner of [0, 65]) {
          const path = sectorPath(slice.start, slice.end, inner);
          assert.ok(!/NaN|Infinity|undefined/.test(path));
          if (slice.n > 0)
            assert.ok(path.startsWith("M") && path.endsWith("Z"));
        }
        end = slice.end;
      }
      if (result.total)
        assert.ok(
          Math.abs(end - 1) < 1e-12,
          "Los sectores deben cubrir exactamente el total",
        );
    }
    assert.equal(
      JSON.stringify(bins),
      before,
      "Cambiar de gráfico no debe modificar el censo",
    );
    distributions++;
  }
}
assert.equal(sectorPath(0, 0), "");
assert.equal(sectorPath(0.5, 0.25, 65), "");
assert.equal((sectorPath(0, 1).match(/A96,96/g) ?? []).length, 2);
assert.equal((sectorPath(0, 1, 65).match(/A65,65/g) ?? []).length, 2);
console.log(
  JSON.stringify({
    ok: true,
    distributions,
    representations: 4,
    originalDataMutations: 0,
  }),
);
