import { appendDemoAudit, demoDistricts, demoIdentity } from "../admin/demo";
import {
  TalentApi,
  TalentRecord,
  TalentRequest,
  TalentSnapshot,
  PublicTalent,
  validateProfile,
  areas,
  kinds,
  modalities,
  requestStates,
} from "./model";
export const demoTalentMember = "00000000-0000-4000-8000-000000000600";
const key = "ujelab-talentos-demo-v1",
  uuid = (n: number) =>
    "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
type Data = TalentSnapshot & {
  keys: Record<string, { id: string; fingerprint: string }>;
};
let memory: Data | undefined;
function seed(): Data {
  const now = new Date().toISOString();
  const list = [
    [
      "María A. · Ejemplo",
      "Enfermería",
      "profession",
      "salud",
      1,
      ["Primeros auxilios", "Cuidado comunitario"],
      ["short"],
      "onsite",
    ],
    [
      "Samuel R. · Ejemplo",
      "Agronomía",
      "profession",
      "agro",
      7,
      ["Huertos", "Producción sostenible"],
      ["medium", "long"],
      "onsite",
    ],
    [
      "Ana L. · Ejemplo",
      "Diseño y comunicación",
      "talent",
      "comunicacion",
      3,
      ["Diseño gráfico", "Fotografía"],
      ["short", "medium"],
      "remote",
    ],
    [
      "David C. · Ejemplo",
      "Música y formación",
      "talent",
      "musica",
      1,
      ["Guitarra", "Enseñanza musical"],
      ["short"],
      "mixed",
    ],
    [
      "Raquel M. · Ejemplo",
      "Construcción y mantenimiento",
      "trade",
      "construccion",
      2,
      ["Carpintería", "Reparaciones"],
      ["short", "medium"],
      "onsite",
    ],
    [
      "Joel P. · Ejemplo",
      "Tecnología en formación",
      "student",
      "tecnologia",
      6,
      ["Soporte técnico", "Herramientas digitales"],
      ["short"],
      "remote",
    ],
    [
      "Participante en revisión · Ejemplo",
      "Educación",
      "profession",
      "educacion",
      1,
      ["Lectura", "Acompañamiento"],
      ["medium"],
      "onsite",
    ],
  ];
  return {
    profiles: list.map((v, i) => ({
      id: uuid(620 + i),
      display_name: String(v[0]),
      profession: String(v[1]),
      kind: v[2] as TalentRecord["kind"],
      area: v[3] as TalentRecord["area"],
      district_id: uuid(Number(v[4])),
      skills: v[5] as string[],
      durations: v[6] as TalentRecord["durations"],
      modality: v[7] as TalentRecord["modality"],
      bio: "Este es un perfil ilustrativo. Me gustaría aportar mis habilidades a actividades y proyectos de nuestra comunidad, coordinando con los responsables de UJELAB.",
      accepting_requests: i !== 4,
      public_consent: true,
      status: i === 6 ? "pending" : "published",
      created_at: now,
      updated_at: now,
      private: {
        id: uuid(620 + i),
        user_id: uuid(610 + i),
        phone: "7000000" + i,
        contact_consent: true,
        review_note: "",
        reviewed_at: i === 6 ? null : now,
        reviewed_by: i === 6 ? null : uuid(101),
      },
    })),
    requests: [],
    keys: {},
  };
}
function read() {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as Data;
  } catch {}
  return memory ?? seed();
}
function write(d: Data) {
  try {
    localStorage.setItem(key, JSON.stringify(d));
  } catch {
    throw new Error(
      "No hay espacio para guardar la demostración en este navegador.",
    );
  }
  memory = structuredClone(d);
  window.dispatchEvent(new Event("ujelab:demo-talentos"));
}
export function resetTalentDemo() {
  write(seed());
}
export function demoTalentApi(
  mode: "member" | "national" | "district" = "member",
): TalentApi {
  const access = () =>
    mode === "member"
      ? {
          user_id: demoTalentMember,
          enabled: true,
          role: "member",
          district_id: null,
        }
      : demoIdentity(mode).access;
  const reviewable = (p: TalentRecord) => {
    const a = access();
    return (
      a.enabled &&
      (a.role === "national_admin" ||
        (a.role === "district_admin" && a.district_id === p.district_id))
    );
  };
  const published = (p: TalentRecord) =>
    p.status === "published" &&
    p.public_consent &&
    p.private.contact_consent &&
    !!p.private.phone &&
    demoDistricts().some(
      (d) => d.id === p.district_id && d.status === "active",
    );
  const audit = (entity: string, id: string, old: unknown, next: unknown) =>
    appendDemoAudit(access().user_id, entity, id, old, next);
  return {
    async directory() {
      return {
        profiles: structuredClone(
          read()
            .profiles.filter(published)
            .map((p) => {
              const { private: unused, public_consent: consent, ...safe } = p;
              const d = demoDistricts().find((d) => d.id === p.district_id)!;
              return {
                ...safe,
                district_id: d.id,
                district_name: d.name,
                district_slug: d.slug,
                department: d.department,
              };
            }),
        ) as PublicTalent[],
      };
    },
    async mine() {
      return structuredClone(
        read().profiles.find((p) => p.private.user_id === access().user_id) ??
          null,
      );
    },
    async save(input, contact, submit) {
      const a = access();
      if (!a.enabled) throw new Error("Tu cuenta está suspendida.");
      const data = read(),
        old = data.profiles.find((p) => p.private.user_id === a.user_id);
      if (input.id && input.id !== old?.id)
        throw new Error("Solo puedes editar tu propio perfil.");
      if (old && old.updated_at !== input.updated_at)
        throw new Error("Tu perfil cambió. Actualiza la página.");
      validateProfile(input, contact, submit);
      if (
        !(input.area in areas) ||
        !(input.kind in kinds) ||
        !(input.modality in modalities)
      )
        throw new Error("Selecciona opciones válidas.");
      if (
        submit &&
        !demoDistricts().some(
          (d) => d.id === input.district_id && d.status === "active",
        )
      )
        throw new Error("Selecciona un distrito activo.");
      const id = old?.id ?? crypto.randomUUID(),
        now = new Date().toISOString(),
        next: TalentRecord = {
          ...input,
          id,
          status: submit ? "pending" : "draft",
          created_at: old?.created_at ?? now,
          updated_at: now,
          private: {
            id,
            user_id: a.user_id,
            phone: contact.contact_consent ? contact.phone : "",
            contact_consent: contact.contact_consent,
            review_note: "",
            reviewed_at: null,
            reviewed_by: null,
          },
        };
      data.profiles = old
        ? data.profiles.map((p) => (p.id === id ? next : p))
        : [...data.profiles, next];
      write(data);
      audit("ujelab_talent_profiles", id, old ?? null, next);
    },
    async withdraw(id, updated) {
      const data = read(),
        p = data.profiles.find((p) => p.id === id);
      if (!p || p.private.user_id !== access().user_id)
        throw new Error("Solo puedes retirar tu propio perfil.");
      if (p.updated_at !== updated)
        throw new Error("Tu perfil cambió. Actualiza la página.");
      const old = structuredClone(p);
      p.status = "paused";
      p.public_consent = false;
      p.accepting_requests = false;
      p.private.phone = "";
      p.private.contact_consent = false;
      p.private.review_note = "";
      p.updated_at = new Date().toISOString();
      write(data);
      audit("ujelab_talent_profiles", id, old, p);
    },
    async admin() {
      const data = read(),
        profiles = data.profiles.filter(reviewable),
        ids = new Set(profiles.map((p) => p.id));
      if (!access().enabled || access().role === "member")
        throw new Error("No tienes permiso para gestionar la red.");
      return structuredClone({
        profiles,
        requests: data.requests.filter((r) => ids.has(r.talent_id)),
      });
    },
    async review(id, action, note, updated) {
      const data = read(),
        p = data.profiles.find((p) => p.id === id);
      if (!p || !reviewable(p))
        throw new Error("Solo puedes revisar perfiles de tu ámbito.");
      if (p.updated_at !== updated)
        throw new Error("El perfil cambió. Actualiza la lista.");
      if (
        (action !== "hide" && p.status !== "pending") ||
        (action === "hide" && p.status !== "published")
      )
        throw new Error(
          "Solo se revisan perfiles enviados por sus participantes.",
        );
      if (action !== "approve" && note.trim().length < 5)
        throw new Error("Escribe un motivo para el participante.");
      if (
        action === "approve" &&
        (!p.public_consent ||
          !p.private.contact_consent ||
          !p.private.phone ||
          !demoDistricts().some(
            (d) => d.id === p.district_id && d.status === "active",
          ))
      )
        throw new Error("Revisa las autorizaciones y el distrito.");
      const old = structuredClone(p);
      p.status =
        action === "approve"
          ? "published"
          : action === "changes"
            ? "changes"
            : "paused";
      p.private.review_note = note.trim();
      p.private.reviewed_at = new Date().toISOString();
      p.private.reviewed_by = access().user_id;
      p.updated_at = new Date().toISOString();
      write(data);
      audit("ujelab_talent_profiles", id, old, p);
    },
    async requests() {
      return structuredClone(
        read().requests.filter((r) => r.requester_id === access().user_id),
      );
    },
    async send(id, details, requestKey) {
      const data = read(),
        a = access(),
        fingerprint = JSON.stringify([id, details]),
        old = data.keys[a.user_id + requestKey];
      if (!details.consent)
        throw new Error("Autoriza el contacto con los responsables.");
      if (old) {
        if (old.fingerprint !== fingerprint)
          throw new Error(
            "Esta solicitud ya fue utilizada. Revisa Mis solicitudes.",
          );
        return old.id;
      }
      const p = data.profiles.find((p) => p.id === id);
      if (!p || !published(p) || !p.accepting_requests)
        throw new Error(
          "Este perfil no está disponible para nuevas solicitudes.",
        );
      if (p.private.user_id === a.user_id)
        throw new Error("No puedes enviarte una solicitud a tu propio perfil.");
      if (
        data.requests.some(
          (r) =>
            r.talent_id === id &&
            r.requester_id === a.user_id &&
            ["new", "coordinating", "agreed"].includes(r.status),
        )
      )
        throw new Error("Ya tienes una solicitud abierta para este perfil.");
      if (
        data.requests.filter(
          (r) =>
            r.requester_id === a.user_id &&
            ["new", "coordinating", "agreed"].includes(r.status),
        ).length >= 5
      )
        throw new Error("Ya tienes cinco solicitudes abiertas.");
      if (
        details.title.trim().length < 4 ||
        details.description.trim().length < 30 ||
        details.requester_name.trim().length < 2 ||
        !/^[0-9]{8,15}$/.test(details.requester_phone)
      )
        throw new Error("Completa el proyecto y tus datos de contacto.");
      const now = new Date().toISOString(),
        request: TalentRequest = {
          id: crypto.randomUUID(),
          talent_id: id,
          requester_id: a.user_id,
          title: details.title.trim(),
          description: details.description.trim(),
          requester_name: details.requester_name.trim(),
          requester_phone: details.requester_phone,
          status: "new",
          reply: "",
          created_at: now,
          updated_at: now,
        };
      data.requests.unshift(request);
      data.keys[a.user_id + requestKey] = { id: request.id, fingerprint };
      write(data);
      audit("ujelab_talent_requests", request.id, null, request);
      return request.id;
    },
    async changeRequest(id, status, reply, updated) {
      const data = read(),
        r = data.requests.find((r) => r.id === id);
      if (!r) throw new Error("No se encontró la solicitud.");
      const p = data.profiles.find((p) => p.id === r.talent_id)!,
        reviewer = reviewable(p);
      if (
        !reviewer &&
        (r.requester_id !== access().user_id ||
          r.status !== "new" ||
          status !== "cancelled" ||
          reply !== "")
      )
        throw new Error(
          "Solo puedes cancelar tus solicitudes pendientes de atención.",
        );
      if (r.updated_at !== updated)
        throw new Error("La solicitud cambió. Actualiza la lista.");
      if (
        !(status in requestStates) ||
        !(
          r.status === status ||
          (r.status === "new" &&
            ["coordinating", "declined", "cancelled"].includes(status)) ||
          (r.status === "coordinating" &&
            ["agreed", "declined", "cancelled"].includes(status)) ||
          (r.status === "agreed" && ["completed", "cancelled"].includes(status))
        )
      )
        throw new Error("Ese cambio de estado no está permitido.");
      if (
        reviewer &&
        ["declined", "cancelled"].includes(status) &&
        reply.trim().length < 5
      )
        throw new Error("Explica el motivo al solicitante.");
      const old = structuredClone(r);
      r.status = status;
      r.reply = reviewer ? reply.trim() : r.reply;
      r.updated_at = new Date().toISOString();
      write(data);
      audit("ujelab_talent_requests", id, old, r);
    },
  };
}
