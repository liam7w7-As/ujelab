import { getClient } from "../auth/client";
import {
  AdminApi,
  District,
  Profile,
  Access,
  Edition,
  Audit,
  Person,
} from "./model";

function client() {
  const api = getClient();
  if (!api) throw new Error("La conexión de UJELAB está pendiente.");
  return api;
}
function requireData<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  if (result.data === null)
    throw new Error("No se recibió respuesta del servidor.");
  return result.data;
}
export async function publicDistricts() {
  return requireData(
    await client()
      .from("ujelab_public_districts")
      .select(
        "id,name,slug,department,status,description,created_at,updated_at",
      )
      .order("name"),
  ) as District[];
}
export async function currentProfile(userId: string) {
  const [profile, access] = await Promise.all([
    client().from("ujelab_profiles").select("*").eq("id", userId).single(),
    client().from("ujelab_access").select("*").eq("user_id", userId).single(),
  ]);
  return {
    profile: requireData(profile) as Profile,
    access: requireData(access) as Access,
  };
}
export async function updateMyProfile(name: string, districtId: string | null) {
  return requireData(
    await client().rpc("ujelab_update_my_profile", {
      p_full_name: name,
      p_district_id: districtId,
    }),
  ) as Profile;
}
export const realAdminApi: AdminApi = {
  async load() {
    const c = client();
    const responses = await Promise.all([
      c.from("ujelab_districts").select("*").order("name"),
      c
        .from("ujelab_profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      c.from("ujelab_access").select("*"),
      c
        .from("ujelab_census_editions")
        .select("*")
        .order("created_at", { ascending: false }),
      c
        .from("ujelab_audit")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    const [districts, profiles, access, editions, audit] = responses.map((r) =>
      requireData(r),
    ) as [District[], Profile[], Access[], Edition[], Audit[]];
    const people: Person[] = profiles.map((p) => ({
      ...p,
      access: access.find((a) => a.user_id === p.id),
    }));
    return { districts, people, editions, audit };
  },
  async saveDistrict(d) {
    return requireData(
      await client().rpc("ujelab_save_district", {
        p_id: d.id || null,
        p_name: d.name,
        p_slug: d.slug,
        p_department: d.department,
        p_description: d.description,
        p_status: d.status,
        p_president_id: d.president_id,
      }),
    ) as District;
  },
  async setAccess(userId, role, districtId, enabled) {
    return requireData(
      await client().rpc("ujelab_set_access", {
        p_user_id: userId,
        p_role: role,
        p_district_id: role === "district_admin" ? districtId : null,
        p_enabled: enabled,
      }),
    ) as Access;
  },
  async saveEdition(e) {
    return requireData(
      await client().rpc("ujelab_save_census_edition", {
        p_id: e.id || null,
        p_title: e.title,
        p_year: e.year,
        p_description: e.description,
        p_response_count: e.response_count,
        p_status: e.status,
      }),
    ) as Edition;
  },
};
