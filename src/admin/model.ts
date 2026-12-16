export type Role = "member" | "district_admin" | "national_admin";
export type DistrictStatus = "active" | "planned" | "archived";
export type District = {
  id: string;
  name: string;
  slug: string;
  department: string | null;
  description: string;
  status: DistrictStatus;
  president_id: string | null;
  created_at: string;
  updated_at: string;
};
export type Profile = {
  id: string;
  full_name: string;
  district_id: string | null;
  created_at: string;
  updated_at: string;
};
export type Access = {
  user_id: string;
  role: Role;
  district_id: string | null;
  enabled: boolean;
  updated_at: string;
};
export type Person = Profile & { access?: Access };
export type Edition = {
  id: string;
  title: string;
  year: number | null;
  description: string;
  response_count: number;
  status: "draft" | "reference" | "archived";
  source_hash: string | null;
  created_at: string;
  updated_at: string;
};
export type Audit = {
  id: number;
  actor_id: string | null;
  entity: string;
  entity_id: string | null;
  action: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
};
export type Snapshot = {
  districts: District[];
  people: Person[];
  editions: Edition[];
  audit: Audit[];
};
export type AdminApi = {
  load: () => Promise<Snapshot>;
  saveDistrict: (
    value: Omit<District, "created_at" | "updated_at">,
  ) => Promise<District>;
  setAccess: (
    userId: string,
    role: Role,
    districtId: string | null,
    enabled: boolean,
  ) => Promise<Access>;
  saveEdition: (
    value: Omit<Edition, "created_at" | "updated_at" | "source_hash">,
  ) => Promise<Edition>;
};
export const roleNames: Record<Role, string> = {
  member: "Participante",
  district_admin: "Administración distrital",
  national_admin: "Administración nacional",
};
export const statusNames: Record<DistrictStatus, string> = {
  active: "Activo",
  planned: "Previsto",
  archived: "Archivado",
};
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const makeSlug = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const shortDate = (s: string) =>
  new Date(s).toLocaleDateString("es-BO", {
    timeZone: "America/La_Paz",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
export const canAdmin = (access: Access | null) =>
  !!access?.enabled && access.role !== "member";
export function readableError(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : error && typeof error === "object" && "message" in error
        ? String(error.message)
        : "No se pudo completar la operación.";
  if (/duplicate key|unique constraint/i.test(message))
    return "Ya existe un registro con ese nombre o identificador.";
  if (/permission denied|row-level security/i.test(message))
    return "Tu cuenta no tiene permiso para realizar este cambio.";
  if (/relation .* does not exist|Could not find.*schema cache/i.test(message))
    return "La administración todavía no está activada en este proyecto.";
  if (/invalid login credentials/i.test(message))
    return "El correo o la contraseña no son correctos.";
  if (
    /email address.*not authorized|email_address_not_authorized/i.test(message)
  )
    return "El envío de correos todavía no está habilitado para esta dirección. Contacta con la administración.";
  if (/error sending.*email|smtp/i.test(message))
    return "No se pudo enviar el correo de acceso. Contacta con la administración.";
  if (/email not confirmed/i.test(message))
    return "Confirma tu correo antes de iniciar sesión.";
  if (/rate limit|too many requests/i.test(message))
    return "Se han realizado varios intentos. Espera un momento y vuelve a probar.";
  if (/abort|timed? ?out|timeout|tardó demasiado/i.test(message))
    return "La conexión tardó demasiado. Revisa el estado de tu cuenta o solicitud antes de repetir la operación.";
  if (/fetch|network/i.test(message))
    return "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.";
  return message;
}
