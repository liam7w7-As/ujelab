export type ChurchKind = "pending" | "junta_mensual" | "congregacion" | "otro";
export type ChurchStatus = "draft" | "published" | "archived";
export type Church = {
  id: string;
  district_id: string;
  name: string;
  society_name: string;
  kind: ChurchKind;
  department: string;
  municipality: string;
  address: string;
  schedule: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  maps_url: string;
  location_verified: boolean;
  status: ChurchStatus;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};
export type ChurchInput = Omit<
  Church,
  "reviewed_at" | "created_at" | "updated_at"
>;
export type ChurchSource = {
  id: string;
  church_id: string;
  reference_key: string;
};
export type ChurchDataset = { churches: Church[]; sources: ChurchSource[] };
export type ChurchAdminApi = {
  load: () => Promise<ChurchDataset>;
  save: (record: ChurchInput, referenceKeys: string[]) => Promise<Church>;
};
export type CensusReference = {
  key: string;
  label: string;
  district_slug: string;
  district_name: string;
  departments: string[];
  types: string[];
  field_id: number;
};
export type PublicChurch = Church & {
  district_name: string;
  district_slug: string;
  reference_keys: string[];
  aliases?: string[];
};
export type ChurchFilters = {
  query: string;
  district: string;
  department: string;
  kind: string;
  view: "verified" | "references";
};
export const departmentNames = [
  "Beni",
  "Chuquisaca",
  "Cochabamba",
  "La Paz",
  "Oruro",
  "Pando",
  "Potosí",
  "Santa Cruz",
  "Tarija",
];
export const kindNames: Record<ChurchKind, string> = {
  pending: "Tipo por confirmar",
  junta_mensual: "Junta Mensual",
  congregacion: "Congregación dependiente",
  otro: "Otro",
};
export const churchStatusNames: Record<ChurchStatus, string> = {
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
};
export const normalizeText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
export const slug = (s: string) =>
  normalizeText(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export function validPoint(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -24 &&
    latitude <= -9 &&
    longitude >= -70.5 &&
    longitude <= -57
  );
}
export function isMapsUrl(value: string) {
  if (!value) return true;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    return (
      ([
        "google.com",
        "www.google.com",
        "google.com.bo",
        "www.google.com.bo",
      ].includes(u.hostname) &&
        /^\/maps(?:[/?]|$)/.test(u.pathname)) ||
      u.hostname === "maps.google.com" ||
      (u.hostname === "maps.app.goo.gl" && u.pathname.length > 1) ||
      (u.hostname === "goo.gl" && u.pathname.startsWith("/maps/"))
    );
  } catch {
    return false;
  }
}
export function pointFromLink(value: string): [number, number] | null {
  const raw = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (raw) {
    const pair = raw.slice(1).map(Number);
    return validPoint(...(pair as [number, number]))
      ? (pair as [number, number])
      : null;
  }
  if (!isMapsUrl(value)) return null;
  try {
    const url = new URL(value);
    for (const key of ["query", "q"]) {
      const match = url.searchParams
        .get(key)
        ?.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
      if (match) {
        const p: [number, number] = [Number(match[1]), Number(match[2])];
        return validPoint(...p) ? p : null;
      }
    }
    const matches = [
      ...decodeURIComponent(url.href).matchAll(
        /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g,
      ),
    ];
    const points = Array.from(new Set(matches.map((m) => m[1] + "," + m[2])));
    if (points.length === 1) {
      const p = points[0].split(",").map(Number) as [number, number];
      return validPoint(...p) ? p : null;
    }
  } catch {}
  return null;
}
export function googlePlaceUrl(c: Pick<Church, "latitude" | "longitude">) {
  if (!validPoint(c.latitude, c.longitude)) return "";
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(c.latitude + "," + c.longitude)
  );
}
export function googleDirectionsUrl(c: Pick<Church, "latitude" | "longitude">) {
  if (!validPoint(c.latitude, c.longitude)) return "";
  return (
    "https://www.google.com/maps/dir/?api=1&destination=" +
    encodeURIComponent(c.latitude + "," + c.longitude)
  );
}
export function matchesChurch(c: PublicChurch, f: ChurchFilters) {
  const text = normalizeText(
    [
      c.name,
      c.society_name,
      c.address,
      c.municipality,
      c.district_name,
      c.department,
      ...(c.aliases ?? []),
    ].join(" "),
  );
  return (
    f.query
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .every((q) => text.includes(normalizeText(q))) &&
    (!f.district || c.district_slug === f.district) &&
    (!f.department || c.department === f.department) &&
    (!f.kind || c.kind === f.kind)
  );
}
export function matchesReference(r: CensusReference, f: ChurchFilters) {
  const text = normalizeText(
    r.label + " " + r.district_name + " " + r.departments.join(" "),
  );
  return (
    f.query
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .every((q) => text.includes(normalizeText(q))) &&
    (!f.district || r.district_slug === f.district) &&
    (!f.department || r.departments.includes(f.department)) &&
    (!f.kind ||
      r.types.includes(
        f.kind === "junta_mensual"
          ? "JUNTA MENSUAL"
          : f.kind === "congregacion"
            ? "CONGREGACION DEPENDIENTE"
            : "__other__",
      ))
  );
}
export function csvText(rows: (string | number | null)[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => {
            let text = value === null ? "" : String(value);
            if (typeof value === "string" && /^[=+@\-\t\r]/.test(text))
              text = "'" + text;
            return '"' + text.replaceAll('"', '""') + '"';
          })
          .join(";"),
      )
      .join("\r\n")
  );
}
export function downloadCsv(
  filename: string,
  rows: (string | number | null)[][],
) {
  const url = URL.createObjectURL(
      new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
