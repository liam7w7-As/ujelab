import { appendDemoAudit, demoIdentity } from "../admin/demo";
import type { Access, District } from "../admin/model";
import {
  ChurchAdminApi,
  ChurchDataset,
  ChurchInput,
  PublicChurch,
  isMapsUrl,
  validPoint,
} from "./model";
import references from "./referencias.json";
const key = "ujelab-iglesias-demo-v1";
let memory: ChurchDataset | undefined;
function read(): ChurchDataset {
  if (typeof window !== "undefined")
    try {
      const text = localStorage.getItem(key);
      if (text) return JSON.parse(text);
    } catch {}
  return memory ?? { churches: [], sources: [] };
}
function write(data: ChurchDataset) {
  memory = structuredClone(data);
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event("ujelab:demo-churches"));
}
export function resetChurchDemo() {
  write({ churches: [], sources: [] });
}
export function publicDemoChurches(districts: District[]): PublicChurch[] {
  const data = read();
  return data.churches
    .filter(
      (c) =>
        c.status === "published" &&
        c.location_verified &&
        validPoint(c.latitude, c.longitude) &&
        districts.some((d) => d.id === c.district_id && d.status === "active"),
    )
    .map((c) => {
      const d = districts.find((d) => d.id === c.district_id)!;
      return {
        ...c,
        district_name: d.name,
        district_slug: d.slug,
        reference_keys: data.sources
          .filter((s) => s.church_id === c.id)
          .map((s) => s.reference_key),
      };
    });
}
export function demoChurchApi(
  mode: "national" | "district",
  districts: () => District[],
): ChurchAdminApi {
  const access = () => demoIdentity(mode).access;
  const national = (a: Access) => a.enabled && a.role === "national_admin";
  return {
    async load() {
      const data = structuredClone(read()),
        a = access(),
        allowed = new Set(
          data.churches
            .filter(
              (c) =>
                national(a) ||
                (a.enabled &&
                  a.role === "district_admin" &&
                  c.district_id === a.district_id),
            )
            .map((c) => c.id),
        );
      return {
        churches: data.churches.filter((c) => allowed.has(c.id)),
        sources: data.sources.filter((s) => allowed.has(s.church_id)),
      };
    },
    async save(record: ChurchInput, referenceKeys: string[]) {
      const a = access(),
        data = read(),
        old = data.churches.find((c) => c.id === record.id);
      if (!a.enabled || a.role === "member")
        throw new Error("Tu cuenta no tiene permiso para gestionar iglesias.");
      if (
        !national(a) &&
        ((old && old.district_id !== a.district_id) ||
          record.district_id !== a.district_id)
      )
        throw new Error("Solo puedes gestionar las iglesias de tu distrito.");
      const district = districts().find((d) => d.id === record.district_id);
      if (!district) throw new Error("Selecciona un distrito disponible.");
      const hasPoint = record.latitude !== null || record.longitude !== null;
      if (hasPoint && !validPoint(record.latitude, record.longitude))
        throw new Error("Completa ambas coordenadas en el área de Bolivia.");
      if (record.location_verified && !hasPoint)
        throw new Error(
          "Completa las coordenadas antes de confirmar el punto.",
        );
      if (!isMapsUrl(record.maps_url))
        throw new Error("Usa un enlace HTTPS de Google Maps.");
      if (record.name.trim().length < 2)
        throw new Error("Completa el nombre de la iglesia.");
      if (
        record.status === "published" &&
        (!record.location_verified || !hasPoint || !record.department)
      )
        throw new Error(
          "Para publicar, completa el departamento y confirma las coordenadas de la iglesia.",
        );
      if (record.status === "published" && district.status !== "active")
        throw new Error("Activa el distrito antes de publicar sus iglesias.");
      if (
        data.churches.some(
          (c) =>
            c.id !== record.id &&
            c.district_id === record.district_id &&
            c.name.trim().toLowerCase() === record.name.trim().toLowerCase() &&
            c.municipality.trim().toLowerCase() ===
              record.municipality.trim().toLowerCase(),
        )
      )
        throw new Error(
          "Ya existe una ficha con ese nombre y municipio en el distrito.",
        );
      const keys = [...new Set(referenceKeys)];
      if (
        keys.some(
          (k) =>
            !references.some(
              (r) => r.key === k && r.district_slug === district.slug,
            ),
        )
      )
        throw new Error(
          "Las referencias deben corresponder al distrito de la ficha.",
        );
      if (
        data.sources.some(
          (s) => keys.includes(s.reference_key) && s.church_id !== record.id,
        )
      )
        throw new Error(
          "Esta referencia ya está vinculada a otra iglesia. Abre su ficha para corregirla.",
        );
      const now = new Date().toISOString(),
        next = {
          ...record,
          id: record.id || crypto.randomUUID(),
          name: record.name.trim(),
          created_at: old?.created_at ?? now,
          updated_at: now,
          reviewed_at: record.location_verified ? now : null,
        };
      data.churches = old
        ? data.churches.map((c) => (c.id === old.id ? next : c))
        : [...data.churches, next];
      data.sources = data.sources.filter((s) => s.church_id !== next.id);
      data.sources.push(
        ...keys.map((reference_key) => ({
          id: crypto.randomUUID(),
          reference_key,
          church_id: next.id,
        })),
      );
      write(data);
      appendDemoAudit(a.user_id, "ujelab_churches", next.id, old ?? null, next);
      return next;
    },
  };
}
