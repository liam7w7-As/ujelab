import {
  Access,
  AdminApi,
  Audit,
  District,
  Edition,
  Person,
  Role,
  Snapshot,
} from "./model";
const key = "ujelab-administracion-demo-v1";
export const demoNational = "00000000-0000-4000-8000-000000000101";
export const demoDistrict = "00000000-0000-4000-8000-000000000102";
const uuid = (n: number) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
function seed(): Snapshot {
  const now = new Date().toISOString();
  const names = [
    "El Alto",
    "Cordillera",
    "La Paz",
    "Península",
    "Cochabamba",
    "Santa Cruz",
    "Nor Yungas",
    "Sud Yungas",
    "Frontera",
    "Asunta",
    "Altiplano Sud",
    "Alto Beni",
    "Lago Norte",
    "Pacajes",
    "Camacho",
  ];
  const districts: District[] = names.map((name, i) => ({
    id: uuid(i + 1),
    name,
    slug: name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replaceAll(" ", "-"),
    department: null,
    description: "",
    status: name === "Cochabamba" ? "planned" : "active",
    president_id: null,
    created_at: now,
    updated_at: now,
  }));
  const people: Person[] = [
    {
      id: demoNational,
      full_name: "Cuenta nacional de ejemplo",
      district_id: uuid(1),
      created_at: now,
      updated_at: now,
      access: {
        user_id: demoNational,
        role: "national_admin",
        district_id: null,
        enabled: true,
        updated_at: now,
      },
    },
    {
      id: demoDistrict,
      full_name: "Responsable distrital de ejemplo",
      district_id: uuid(1),
      created_at: now,
      updated_at: now,
      access: {
        user_id: demoDistrict,
        role: "district_admin",
        district_id: uuid(1),
        enabled: true,
        updated_at: now,
      },
    },
    ...[3, 4, 5].map((n): Person => ({
      id: uuid(100 + n),
      full_name: "Participante de ejemplo " + (n - 2),
      district_id: uuid(n === 5 ? 3 : 1),
      created_at: now,
      updated_at: now,
      access: {
        user_id: uuid(100 + n),
        role: "member",
        district_id: null,
        enabled: true,
        updated_at: now,
      },
    })),
  ];
  return {
    districts,
    people,
    editions: [
      {
        id: uuid(201),
        title: "Censo nacional de referencia",
        year: null,
        description:
          "816 respuestas anónimas. Los registros de cuentas permanecen independientes.",
        response_count: 816,
        status: "reference",
        source_hash: null,
        created_at: now,
        updated_at: now,
      },
    ],
    audit: [],
  };
}
let memory: Snapshot | undefined;
function read() {
  if (typeof window !== "undefined")
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as Snapshot;
    } catch {}
  return memory ?? seed();
}
function write(data: Snapshot) {
  memory = structuredClone(data);
  localStorage.setItem(key, JSON.stringify(data));
}
export function resetDemo() {
  write(seed());
}
export function demoDistricts() {
  return read().districts;
}
export function appendDemoAudit(
  actorId: string,
  entity: string,
  entityId: string,
  before: unknown,
  after: unknown,
) {
  const data = read();
  data.audit.unshift({
    id: Date.now(),
    actor_id: actorId,
    entity,
    entity_id: entityId,
    action: before ? "update" : "insert",
    before_data: before as Record<string, unknown> | null,
    after_data: after as Record<string, unknown> | null,
    created_at: new Date().toISOString(),
  });
  write(data);
}
export function demoIdentity(mode: "national" | "district") {
  const data = read(),
    person = data.people.find(
      (p) => p.id === (mode === "national" ? demoNational : demoDistrict),
    )!;
  return { person, access: person.access! };
}
export function demoApi(mode: "national" | "district"): AdminApi {
  const actor = () => demoIdentity(mode).access;
  const national = () => {
    const a = actor();
    if (!a.enabled || a.role !== "national_admin")
      throw new Error(
        "Solo la administración nacional puede realizar este cambio.",
      );
  };
  const audit = (
    data: Snapshot,
    entity: string,
    id: string,
    before: unknown,
    after: unknown,
  ) => {
    const entry: Audit = {
      id: Date.now(),
      actor_id: actor().user_id,
      entity,
      entity_id: id,
      action: before ? "update" : "insert",
      before_data: before as Record<string, unknown> | null,
      after_data: after as Record<string, unknown>,
      created_at: new Date().toISOString(),
    };
    data.audit.unshift(entry);
  };
  return {
    async load() {
      const data = structuredClone(read()),
        a = actor();
      if (a.role === "national_admin" && a.enabled) return data;
      data.people = data.people
        .filter(
          (p) =>
            p.id === a.user_id ||
            (a.enabled && p.district_id === a.district_id),
        )
        .map((p) => ({
          ...p,
          access: p.id === a.user_id ? p.access : undefined,
        }));
      data.editions = data.editions.filter((e) => e.status === "reference");
      data.audit = [];
      return data;
    },
    async saveDistrict(value) {
      const data = read(),
        a = actor(),
        old = data.districts.find((d) => d.id === value.id);
      if (!a.enabled) throw new Error("Tu acceso está suspendido.");
      if (a.role !== "national_admin") {
        if (!old || old.id !== a.district_id)
          throw new Error("Solo puedes gestionar tu distrito.");
        if (
          (["name", "slug", "status", "president_id"] as const).some(
            (k) => old[k] !== value[k],
          )
        )
          throw new Error(
            "El nombre, estado y presidente se gestionan desde la nacional.",
          );
      }
      if (
        data.districts.some((d) => d.slug === value.slug && d.id !== value.id)
      )
        throw new Error("Ya existe un distrito con ese identificador.");
      const next = {
        ...value,
        id: value.id || crypto.randomUUID(),
        created_at: old?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      data.districts = old
        ? data.districts.map((d) => (d.id === next.id ? next : d))
        : [...data.districts, next];
      audit(data, "ujelab_districts", next.id, old ?? null, next);
      write(data);
      return next;
    },
    async setAccess(
      userId: string,
      role: Role,
      districtId: string | null,
      enabled: boolean,
    ) {
      national();
      const data = read(),
        person = data.people.find((p) => p.id === userId);
      if (!person?.access)
        throw new Error("La persona debe registrarse primero.");
      const old = person.access;
      if (
        old.role === "national_admin" &&
        old.enabled &&
        (role !== "national_admin" || !enabled) &&
        data.people.filter(
          (p) => p.access?.role === "national_admin" && p.access.enabled,
        ).length === 1
      )
        throw new Error(
          "Debe permanecer al menos un administrador nacional activo.",
        );
      if (role === "district_admin" && !districtId)
        throw new Error("Selecciona un distrito para este permiso.");
      const next: Access = {
        user_id: userId,
        role,
        district_id: role === "district_admin" ? districtId : null,
        enabled,
        updated_at: new Date().toISOString(),
      };
      person.access = next;
      audit(data, "ujelab_access", userId, old, next);
      write(data);
      return next;
    },
    async saveEdition(value) {
      national();
      const data = read(),
        old = data.editions.find((e) => e.id === value.id);
      if (old?.status === "reference" || value.status === "reference")
        throw new Error("El censo de referencia se conserva íntegro.");
      const next: Edition = {
        ...value,
        id: value.id || crypto.randomUUID(),
        source_hash: null,
        created_at: old?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      data.editions = old
        ? data.editions.map((e) => (e.id === next.id ? next : e))
        : [next, ...data.editions];
      audit(data, "ujelab_census_editions", next.id, old ?? null, next);
      write(data);
      return next;
    },
  };
}
