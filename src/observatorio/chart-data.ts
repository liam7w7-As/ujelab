import type { Bin } from "./engine";

export type ChartType = "bars" | "columns" | "donut" | "pie";
export const chartColors = [
  "#195cba",
  "#d6a441",
  "#208d99",
  "#8063b1",
  "#c86677",
  "#5d805a",
  "#487ea3",
  "#b17c42",
];
export const chartColor = (id: number) =>
  id < 0 ? "#92a3b8" : chartColors[id % chartColors.length];

export function summarizeBins(bins: readonly Bin[], limit = 8): Bin[] {
  if (bins.length <= limit) return [...bins];
  return [
    ...bins.slice(0, limit),
    {
      id: -1,
      name: "Otras respuestas",
      n: bins.slice(limit).reduce((sum, bin) => sum + bin.n, 0),
    },
  ];
}

export function chartSlices(bins: readonly Bin[], total: number) {
  let prior = 0;
  return bins.map((bin) => {
    const start = total > 0 ? prior / total : 0;
    prior += bin.n;
    return { ...bin, start, end: total > 0 ? prior / total : 0 };
  });
}

export function sectorPath(start: number, end: number, inner = 0) {
  if (end <= start) return "";
  const point = (radius: number, fraction: number) => {
    const angle = fraction * Math.PI * 2 - Math.PI / 2;
    return `${120 + radius * Math.cos(angle)},${120 + radius * Math.sin(angle)}`;
  };
  if (end - start >= 1 - 1e-10) {
    const outer = "M120,24 A96,96 0 1,1 120,216 A96,96 0 1,1 120,24Z";
    return inner
      ? `${outer} M120,${120 - inner} A${inner},${inner} 0 1,0 120,${120 + inner} A${inner},${inner} 0 1,0 120,${120 - inner}Z`
      : outer;
  }
  const large = end - start > 0.5 ? 1 : 0;
  const outer = `M${point(96, start)} A96,96 0 ${large},1 ${point(96, end)}`;
  return inner
    ? `${outer} L${point(inner, end)} A${inner},${inner} 0 ${large},0 ${point(inner, start)}Z`
    : `${outer} L120,120Z`;
}
