import { getClient } from "../auth/client";
import type {
  TalentApi,
  Talent,
  TalentRecord,
  PrivateTalent,
  PublicTalent,
  TalentRequest,
} from "./model";
const client = () => {
  const c = getClient();
  if (!c)
    throw new Error("Abre la versión web para utilizar la red de talentos.");
  return c;
};
const fields =
  "id,display_name,district_id,kind,area,profession,bio,skills,durations,modality,accepting_requests,public_consent,status,created_at,updated_at";
async function all(
  table: string,
  columns = "*",
  where?: { key: string; value: string | string[] },
) {
  const rows: unknown[] = [];
  for (let n = 0; ; n += 500) {
    let query = client()
      .from(table)
      .select(columns)
      .order("id")
      .range(n, n + 499);
    if (where)
      query = Array.isArray(where.value)
        ? query.in(where.key, where.value)
        : query.eq(where.key, where.value);
    const result = await query;
    if (result.error) throw result.error;
    rows.push(...result.data);
    if (result.data.length < 500) return rows;
  }
}
async function rpc(name: string, args: Record<string, unknown>) {
  const r = await client().rpc(name, args);
  if (r.error) throw r.error;
  return r.data;
}
async function myId() {
  const { data, error } = await client().auth.getSession();
  if (error) throw error;
  return data.session?.user.id ?? "";
}
const requestFields =
  "id,talent_id,requester_id,title,description,requester_name,requester_phone,status,reply,created_at,updated_at";
export const realTalentApi: TalentApi = {
  async directory() {
    return { profiles: (await all("ujelab_public_talents")) as PublicTalent[] };
  },
  async mine() {
    const id = await myId();
    if (!id) return null;
    const p = (await all("ujelab_talent_private", "*", {
      key: "user_id",
      value: id,
    })) as PrivateTalent[];
    if (!p[0]) return null;
    const rows = (await all("ujelab_talent_profiles", fields, {
      key: "id",
      value: p[0].id,
    })) as Talent[];
    return rows[0] ? { ...rows[0], private: p[0] } : null;
  },
  async save(p, c, submit) {
    await rpc("ujelab_talent_save_profile", {
      p_record: p,
      p_contact: c,
      p_submit: submit,
    });
  },
  async withdraw(id, updated) {
    await rpc("ujelab_talent_withdraw", { p_id: id, p_updated_at: updated });
  },
  async requests() {
    const id = await myId();
    return id
      ? ((await all("ujelab_talent_requests", requestFields, {
          key: "requester_id",
          value: id,
        })) as TalentRequest[])
      : [];
  },
  async send(id, details, key) {
    return (await rpc("ujelab_talent_send_request", {
      p_id: id,
      p_details: details,
      p_request_key: key,
    })) as string;
  },
  async changeRequest(id, status, reply, updated) {
    await rpc("ujelab_talent_change_request", {
      p_id: id,
      p_status: status,
      p_reply: reply,
      p_updated_at: updated,
    });
  },
  async admin() {
    const [profiles, privateRows, requests] = await Promise.all([
      all("ujelab_talent_profiles", fields),
      all("ujelab_talent_private"),
      all("ujelab_talent_requests", requestFields),
    ]);
    const map = new Map((privateRows as PrivateTalent[]).map((p) => [p.id, p]));
    return {
      profiles: (profiles as Talent[])
        .filter((p) => map.has(p.id))
        .map((p) => ({ ...p, private: map.get(p.id)! })),
      requests: requests as TalentRequest[],
    };
  },
  async review(id, action, note, updated) {
    await rpc("ujelab_talent_review", {
      p_id: id,
      p_action: action,
      p_note: note,
      p_updated_at: updated,
    });
  },
};
