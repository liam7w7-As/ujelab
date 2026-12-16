import { readFile, writeFile, mkdir } from "node:fs/promises";
const source = JSON.parse(
    await readFile("src/observatorio/respuestas.json", "utf8"),
  ),
  groups = new Map();
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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
  const key =
    "censo-" + source.sourceHash.slice(0, 12) + "-d" + row[3] + "-i" + row[7];
  const ref = groups.get(key) ?? {
    key,
    label,
    district_slug: slug(district),
    district_name: district,
    departments: [],
    types: [],
    field_id: row[7],
  };
  for (const [field, list] of [
    [3, "departments"],
    [4, "types"],
  ]) {
    const v = source.dictionaries[field][row[field + 1]];
    if (!ref[list].includes(v)) ref[list].push(v);
  }
  groups.set(key, ref);
}
const references = [...groups.values()].sort(
  (a, b) =>
    a.district_name.localeCompare(b.district_name, "es") ||
    a.label.localeCompare(b.label, "es"),
);
await mkdir("src/iglesias", { recursive: true });
await writeFile(
  "src/iglesias/referencias.json",
  JSON.stringify(references, null, 2) + "\n",
);
const borders = JSON.parse(await readFile("src/bolivia.json", "utf8"));
const features = Object.entries(borders).map(([name, path]) => ({
  type: "Feature",
  properties: { name },
  geometry: {
    type: "MultiPolygon",
    coordinates: [...path.matchAll(/M([^MZ]+)Z/g)].map((match) => {
      const ring = [...match[1].matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((p) => [
        Number((Number(p[1]) / 29 - 69.65).toFixed(6)),
        Number((-9.65 - Number(p[2]) / 30).toFixed(6)),
      ]);
      ring.push(ring[0]);
      return [ring];
    }),
  },
}));
await writeFile(
  "src/iglesias/bolivia.geojson.json",
  JSON.stringify({ type: "FeatureCollection", features }) + "\n",
);
const q = (s) => "'" + s.replaceAll("'", "''") + "'";
const seed =
  "-- Referencias literales del censo. No representan un conteo de iglesias únicas.\n" +
  "insert into public.ujelab_church_references(reference_key,label,district_slug,departments,types,field_id,source_hash) values\n" +
  references
    .map(
      (r) =>
        " (" +
        [
          q(r.key),
          q(r.label),
          q(r.district_slug),
          "array[" + r.departments.map(q).join(",") + "]::text[]",
          "array[" + r.types.map(q).join(",") + "]::text[]",
          r.field_id,
          q(source.sourceHash),
        ].join(",") +
        ")",
    )
    .join(",\n") +
  ";\n";
await writeFile("supabase/church-references.seed.sql", seed);
console.log(
  JSON.stringify({
    references: references.length,
    departments: features.length,
    sourceHash: source.sourceHash,
  }),
);
