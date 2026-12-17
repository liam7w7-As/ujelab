import source from "./respuestas.json";
import { fields, themes, View } from "./schema";
import {
  isUnreportedDistrict,
  unreportedDistricts,
} from "../content/distritos";

export const census = source;
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
export const slug = (s: string) => normalize(s).replaceAll(" ", "-");
// Append presentation options without changing historical response identifiers.
export const dictionaries: string[][] = source.dictionaries.map(
  (list, field) =>
    field === 2
      ? [
          ...list,
          ...unreportedDistricts
            .map((district) => district.name)
            .filter((name) => !list.includes(name)),
        ]
      : [...list],
);
export type Filters = Record<number, number[]>;
export const unreportedNames = (filters: Filters) =>
  (filters[2] ?? [])
    .map((id) => dictionaries[2][id])
    .filter(isUnreportedDistrict);
export const onlyUnreported = (filters: Filters) =>
  !!filters[2]?.length &&
  filters[2].every((id) => isUnreportedDistrict(dictionaries[2][id]));
export type Bin = { id: number; name: string; n: number };
export type Result = {
  total: number;
  distributions: Bin[][];
  facets: number[][];
  districts: number;
  departments: number;
  willing: number;
};
const searchTexts = source.frequencies.map((row) =>
  normalize(
    row
      .slice(1)
      .map((id, i) => dictionaries[i][id])
      .join(" | "),
  ),
);
export const pct = (n: number, total: number) =>
  total ? ((100 * n) / total).toFixed(1).replace(".", ",") + " %" : "—";
export const number = (n: number) => n.toLocaleString("es-BO");

export function sortBins(bins: Bin[], field: number) {
  const order: Record<number, string[]> = {
    13: [
      "primaria (completa/incompleta)",
      "secundaria/bachillerato",
      "tecnico medio/superior",
      "universitario (en proceso)",
      "licenciatura",
      "posgrado (especializacion, maestria, doctorado)",
      "ninguno",
      "no tiene",
    ],
    21: ["corto plazo", "mediano plazo", "largo plazo", "no tiene"],
  };
  return bins.sort((a, b) => {
    if (field === 0) return a.id - b.id;
    if (order[field]) {
      const rank = (name: string) => {
        const index = order[field].indexOf(normalize(name));
        return index < 0 ? 99 : index;
      };
      return rank(a.name) - rank(b.name);
    }
    return b.n - a.n || a.name.localeCompare(b.name, "es");
  });
}
export function evaluate(filters: Filters = {}, query = ""): Result {
  const counts = dictionaries.map(
    (list) => Array(list.length).fill(0) as number[],
  );
  const facets = dictionaries.map(
    (list) => Array(list.length).fill(0) as number[],
  );
  const conditions = Object.entries(filters)
    .filter(([, list]) => list.length)
    .map(([k, list]) => [Number(k), new Set(list)] as const);
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  let total = 0;
  source.frequencies.forEach((row, index) => {
    if (!terms.every((term) => searchTexts[index].includes(term))) return;
    const fails = conditions
      .filter(([field, values]) => !values.has(row[field + 1]))
      .map(([field]) => field);
    if (fails.length > 1) return;
    for (let field = 0; field < fields.length; field++) {
      if (!fails.length || fails[0] === field)
        facets[field][row[field + 1]] += row[0];
      if (!fails.length) counts[field][row[field + 1]] += row[0];
    }
    if (!fails.length) total += row[0];
  });
  const distributions = counts.map((list, field) =>
    sortBins(
      list
        .map((n, id) => ({ id, name: dictionaries[field][id], n }))
        .filter((b) => b.n > 0),
      field,
    ),
  );
  return {
    total,
    distributions,
    facets,
    districts: distributions[2].filter(
      (d) => normalize(d.name) !== "sin distrito",
    ).length,
    departments: distributions[3].filter(
      (d) => normalize(d.name) !== "sin departamento",
    ).length,
    willing: distributions[21]
      .filter((d) =>
        ["corto plazo", "mediano plazo", "largo plazo"].includes(
          normalize(d.name),
        ),
      )
      .reduce((s, d) => s + d.n, 0),
  };
}

export function toggle(filters: Filters, field: number, id: number): Filters {
  const next = { ...filters },
    current = next[field] ?? [];
  const changed = current.includes(id)
    ? current.filter((v) => v !== id)
    : [...current, id];
  if (changed.length) next[field] = changed.sort((a, b) => a - b);
  else delete next[field];
  return next;
}
export function filterDescriptions(filters: Filters, query: string) {
  const items = Object.entries(filters)
    .filter(([, ids]) => ids.length)
    .map(
      ([i, ids]) =>
        fields[Number(i)].label +
        " · " +
        ids.map((id) => dictionaries[Number(i)][id]).join(" / "),
    );
  if (query.trim()) items.unshift("Búsqueda · " + query.trim());
  return items;
}

export function readQuery(search: string) {
  const params = new URLSearchParams(search),
    filters: Filters = {};
  fields.forEach((field, i) => {
    for (const value of params.getAll(field.key)) {
      const id = dictionaries[i].findIndex(
        (label) =>
          normalize(label) === normalize(value) ||
          slug(label) === normalize(value),
      );
      if (id >= 0 && !filters[i]?.includes(id))
        filters[i] = [...(filters[i] ?? []), id];
    }
  });
  const key = params.get("tema"),
    theme = themes.findIndex((t) => t.key === key);
  const mode = params.get("vista");
  const view: View =
    mode === "tabla" || mode === "comparar" ? mode : "graficos";
  return {
    filters,
    query: params.get("q") ?? "",
    theme: theme < 0 ? 0 : theme,
    view,
  };
}
export function writeQuery(
  filters: Filters,
  query: string,
  theme: number,
  view: View,
) {
  const params = new URLSearchParams();
  fields.forEach((field, i) => {
    for (const id of filters[i] ?? [])
      if (dictionaries[i][id]) params.append(field.key, dictionaries[i][id]);
  });
  if (query.trim()) params.set("q", query.trim());
  if (theme) params.set("tema", themes[theme].key);
  if (view !== "graficos") params.set("vista", view);
  return params.toString();
}

export function buildCsv(
  result: Result,
  filters: Filters,
  query: string,
  comparisons?: { name: string; result: Result; unreported?: boolean }[],
  metric?: number,
) {
  const description =
    filterDescriptions(
      comparisons ? { ...filters, 2: [] } : filters,
      query,
    ).join(" | ") || "Todo el censo";
  const rows = [
    [
      "Ámbito",
      "Indicador",
      "Categoría",
      "Respuestas",
      "Porcentaje del grupo",
      "Base del grupo",
      "Total del censo",
      "Filtros",
    ],
  ];
  const groups = comparisons ?? [
    {
      name: "Consulta seleccionada",
      result,
      unreported: onlyUnreported(filters),
    },
  ];
  for (const group of groups) {
    if (group.unreported) {
      rows.push([
        group.name,
        "Sin información recibida",
        "Indicadores pendientes de información",
        "",
        "",
        "",
        String(source.total),
        description,
      ]);
      continue;
    }
    const activeFields =
      comparisons && metric !== undefined ? [metric] : fields.map((_, i) => i);
    for (const field of activeFields) {
      for (const bin of group.result.distributions[field])
        rows.push([
          group.name,
          fields[field].label,
          bin.name,
          String(bin.n),
          pct(bin.n, group.result.total),
          String(group.result.total),
          String(source.total),
          description,
        ]);
    }
    if (!group.result.total)
      rows.push([
        group.name,
        "Sin coincidencias",
        "",
        "0",
        "—",
        "0",
        String(source.total),
        description,
      ]);
  }
  if (!comparisons && !onlyUnreported(filters))
    for (const name of unreportedNames(filters))
      rows.push([
        name,
        "Sin información recibida",
        "Indicadores pendientes de información",
        "",
        "",
        "",
        String(source.total),
        description,
      ]);
  // Evita que una respuesta de texto se interprete como fórmula al abrirla en Excel.
  const cell = (s: string) =>
    '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return "\ufeff" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
}
export function saveCsv(
  result: Result,
  filters: Filters,
  query: string,
  comparisons?: { name: string; result: Result; unreported?: boolean }[],
  metric?: number,
) {
  const csv = buildCsv(result, filters, query, comparisons, metric);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "UJELAB-observatorio-filtrado.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
