export const areas = {
  salud: "Salud y cuidado",
  educacion: "Educación",
  agro: "Agronomía y medioambiente",
  construccion: "Construcción y mantenimiento",
  tecnologia: "Tecnología",
  comunicacion: "Comunicación y diseño",
  musica: "Música y artes",
  administracion: "Administración",
  social: "Servicio social",
  misiones: "Misiones",
  otros: "Otras habilidades",
};
export const kinds = {
  profession: "Profesión",
  trade: "Oficio",
  talent: "Talento",
  student: "En formación",
};
export const durations = {
  short: "Apoyos puntuales",
  medium: "Proyectos por temporada",
  long: "Servicio continuo",
};
export const durationHelp = {
  short: "Campañas, jornadas o actividades de corta duración.",
  medium: "Proyectos que requieren acompañamiento por una temporada.",
  long: "Servicio sostenido, según lo que puedas acordar con el equipo.",
};
export const modalities = {
  onsite: "Presencial",
  remote: "A distancia",
  mixed: "Ambas modalidades",
};
export const states = {
  draft: "Borrador",
  pending: "En revisión",
  published: "Publicado",
  changes: "Cambios solicitados",
  paused: "Retirado de la red",
};
export const requestStates = {
  new: "Por atender",
  coordinating: "En coordinación",
  agreed: "Apoyo acordado",
  completed: "Finalizada",
  declined: "No disponible",
  cancelled: "Cancelada",
};
export type Talent = {
  id: string;
  display_name: string;
  district_id: string | null;
  kind: keyof typeof kinds;
  area: keyof typeof areas;
  profession: string;
  bio: string;
  skills: string[];
  durations: (keyof typeof durations)[];
  modality: keyof typeof modalities;
  accepting_requests: boolean;
  public_consent: boolean;
  status: keyof typeof states;
  created_at: string;
  updated_at: string;
};
export type PrivateTalent = {
  id: string;
  user_id: string;
  phone: string;
  contact_consent: boolean;
  review_note: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};
export type PublicTalent = Omit<Talent, "public_consent" | "district_id"> & {
  district_id: string;
  district_name: string;
  district_slug: string;
  department: string | null;
};
export type TalentRecord = Talent & { private: PrivateTalent };
export type TalentRequest = {
  id: string;
  talent_id: string;
  requester_id: string | null;
  title: string;
  description: string;
  requester_name: string;
  requester_phone: string;
  status: keyof typeof requestStates;
  reply: string;
  created_at: string;
  updated_at: string;
};
export type Catalog = { profiles: PublicTalent[] };
export type TalentSnapshot = {
  profiles: TalentRecord[];
  requests: TalentRequest[];
};
export type ProfileInput = Omit<
  Talent,
  "created_at" | "updated_at" | "status"
> & { updated_at?: string };
export type ContactInput = { phone: string; contact_consent: boolean };
export type RequestInput = {
  title: string;
  description: string;
  requester_name: string;
  requester_phone: string;
  consent: boolean;
};
export type TalentApi = {
  directory: () => Promise<Catalog>;
  mine: () => Promise<TalentRecord | null>;
  save: (
    profile: ProfileInput,
    contact: ContactInput,
    submit: boolean,
  ) => Promise<void>;
  withdraw: (id: string, updated: string) => Promise<void>;
  requests: () => Promise<TalentRequest[]>;
  send: (id: string, details: RequestInput, key: string) => Promise<string>;
  changeRequest: (
    id: string,
    status: keyof typeof requestStates,
    reply: string,
    updated: string,
  ) => Promise<void>;
  admin: () => Promise<TalentSnapshot>;
  review: (
    id: string,
    action: "approve" | "changes" | "hide",
    note: string,
    updated: string,
  ) => Promise<void>;
};
export type Filters = {
  query: string;
  district: string;
  area: string;
  kind: string;
  duration: string;
  modality: string;
  available: boolean;
};
export const emptyFilters: Filters = {
  query: "",
  district: "",
  area: "",
  kind: "",
  duration: "",
  modality: "",
  available: false,
};
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const skillList = (s: string) =>
  Array.from(
    new Set(
      s
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
export const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
export function matches(p: PublicTalent, f: Filters) {
  const text = normalize(
    [
      p.display_name,
      p.profession,
      p.bio,
      p.district_name,
      p.department,
      ...p.skills,
      areas[p.area],
      kinds[p.kind],
    ].join(" "),
  );
  return (
    f.query
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .every((q) => text.includes(normalize(q))) &&
    (!f.district || p.district_id === f.district) &&
    (!f.area || p.area === f.area) &&
    (!f.kind || p.kind === f.kind) &&
    (!f.duration ||
      p.durations.includes(f.duration as keyof typeof durations)) &&
    (!f.modality || p.modality === f.modality) &&
    (!f.available || p.accepting_requests)
  );
}
export function readFilters(search: string): Filters {
  const p = new URLSearchParams(search);
  return {
    query: (p.get("q") ?? "").slice(0, 180),
    district: p.get("distrito") ?? "",
    area: p.get("area") ?? "",
    kind: p.get("tipo") ?? "",
    duration: p.get("plazo") ?? "",
    modality: p.get("modalidad") ?? "",
    available: p.get("disponibles") === "1",
  };
}
export function writeFilters(f: Filters) {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries({
    q: f.query,
    distrito: f.district,
    area: f.area,
    tipo: f.kind,
    plazo: f.duration,
    modalidad: f.modality,
    disponibles: f.available ? "1" : "",
  }))
    if (value) p.set(key, value);
  return p.size ? "?" + p.toString() : "";
}
export const missingSchema = (error: unknown) =>
  /PGRST205|42P01|Could not find.*schema cache|relation .* does not exist/i.test(
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : String(error),
  );
export function emptyProfile(district = ""): ProfileInput {
  return {
    id: "",
    district_id: district,
    display_name: "",
    profession: "",
    kind: "talent",
    area: "otros",
    bio: "",
    skills: [],
    durations: [],
    modality: "onsite",
    accepting_requests: true,
    public_consent: false,
  };
}
export function validateProfile(
  p: ProfileInput,
  c: ContactInput,
  submit: boolean,
) {
  if (p.display_name.trim().length < 2)
    throw new Error("Completa el nombre con el que quieres aparecer.");
  if (p.skills.length > 12 || p.skills.some((s) => !s.trim() || s.length > 40))
    throw new Error("Escribe hasta 12 habilidades de 40 caracteres cada una.");
  if (c.contact_consent && !/^[0-9]{8,15}$/.test(c.phone))
    throw new Error("Completa un celular válido para los responsables.");
  if (
    submit &&
    (!p.public_consent ||
      !c.contact_consent ||
      !p.district_id ||
      p.profession.trim().length < 2 ||
      p.bio.trim().length < 30 ||
      !p.skills.length ||
      !p.durations.length)
  )
    throw new Error(
      "Para enviar tu perfil, completa tu presentación, habilidades, distrito, disponibilidad y las autorizaciones.",
    );
}
export const requestKey = (user: string, target: string) => {
  const storage = "ujelab-talento-request-" + user + "-" + target;
  try {
    const old = sessionStorage.getItem(storage);
    if (old) return old;
    const id = crypto.randomUUID();
    sessionStorage.setItem(storage, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
};
export const clearRequestKey = (user: string, target: string) => {
  try {
    sessionStorage.removeItem("ujelab-talento-request-" + user + "-" + target);
  } catch {}
};
