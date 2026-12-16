import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
let checks = 0;
const ok = (v, label) => {
  assert.ok(v, label);
  checks++;
};
await db.exec(
  "create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;alter default privileges in schema public grant all on tables to anon,authenticated;",
);
for (const n of [
  "202612150001_ujelab_accounts.sql",
  "202612150002_ujelab_churches.sql",
  "202612150003_ujelab_shop.sql",
  "202612150004_ujelab_talents.sql",
])
  await db.exec(
    await readFile(new URL("../migrations/" + n, import.meta.url), "utf8"),
  );
const scalar = async (sql, args = []) =>
    Object.values((await db.query(sql, args)).rows[0])[0],
  rows = async (sql, args = []) => (await db.query(sql, args)).rows;
const uuid = (n) => "60000000-0000-4000-8000-" + String(n).padStart(12, "0");
const [national, district, volunteer, requester, other, second] = [
  1, 2, 3, 4, 5, 6,
].map(uuid);
for (const id of [national, district, volunteer, requester, other, second])
  await db.query("insert into auth.users(id) values($1)", [id]);
const alto = await scalar(
    "select id from public.ujelab_districts where slug='el-alto'",
  ),
  paz = await scalar(
    "select id from public.ujelab_districts where slug='la-paz'",
  ),
  coch = await scalar(
    "select id from public.ujelab_districts where slug='cochabamba'",
  );
await db.query(
  "update public.ujelab_access set role='national_admin' where user_id=$1",
  [national],
);
await db.query(
  "update public.ujelab_access set role='district_admin',district_id=$2 where user_id=$1",
  [district, alto],
);
async function as(role, id, sql, args = []) {
  await db.exec("set role " + role);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      id ?? "",
    ]);
    return await rows(sql, args);
  } finally {
    await db.exec("reset role");
    await db.exec("select set_config('request.jwt.claim.sub','',false)");
  }
}
async function denied(role, id, sql, args = [], part) {
  let error;
  try {
    await as(role, id, sql, args);
  } catch (e) {
    error = e;
  }
  ok(
    error && (!part || error.message.includes(part)),
    "Rechaza " + sql.slice(0, 65) + (error ? " [" + error.message + "]" : ""),
  );
}
const save = "select public.ujelab_talent_save_profile($1::jsonb,$2::jsonb,$3)",
  review = "select public.ujelab_talent_review($1,$2,$3,$4)",
  withdraw = "select public.ujelab_talent_withdraw($1,$2)",
  send = "select public.ujelab_talent_send_request($1,$2::jsonb,$3) as id",
  change = "select public.ujelab_talent_change_request($1,$2,$3,$4)";
const p = {
  id: "",
  display_name: "Participante de ejemplo",
  district_id: alto,
  kind: "profession",
  area: "salud",
  profession: "Enfermería",
  bio: "Puedo colaborar en campañas y actividades comunitarias de cuidado y acompañamiento.",
  skills: ["Primeros auxilios", "Organización"],
  durations: ["short"],
  modality: "onsite",
  accepting_requests: true,
  public_consent: true,
};
const contact = { phone: "70000000", contact_consent: true };
const own = async (user) =>
  scalar(
    "select row_to_json(p) from public.ujelab_talent_profiles p join public.ujelab_talent_private m using(id) where m.user_id=$1",
    [user],
  );
const profileRow = async (id) =>
  scalar(
    "select row_to_json(p) from public.ujelab_talent_profiles p where id=$1",
    [id],
  );
ok(
  (await scalar("select count(*) from public.ujelab_talent_profiles")) === 0,
  "Red real inicialmente vacía",
);
await denied("anon", null, save, [p, contact, true]);
await as("authenticated", volunteer, save, [
  { ...p, public_consent: false },
  { phone: "70000000", contact_consent: false },
  false,
]);
let current = await own(volunteer),
  id = current.id;
ok(
  (await scalar("select phone from public.ujelab_talent_private where id=$1", [
    id,
  ])) === "",
  "No guarda celular sin autorización",
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_talents"))
    .length === 0,
  "Borradores no públicos",
);
ok(
  (
    await as(
      "authenticated",
      other,
      "select phone from public.ujelab_talent_private where id=$1",
      [id],
    )
  ).length === 0,
  "Contacto inaccesible a otro participante",
);

await denied("anon", null, "select phone from public.ujelab_talent_private");
await denied("anon", null, "select phone from public.ujelab_public_talents");
await denied(
  "authenticated",
  other,
  save,
  [{ ...p, id, updated_at: current.updated_at }, contact, true],
  "propio",
);
await denied(
  "authenticated",
  volunteer,
  save,
  [
    { ...p, id, public_consent: false, updated_at: current.updated_at },
    contact,
    true,
  ],
  "Autoriza",
);
await denied(
  "authenticated",
  volunteer,
  save,
  [
    { ...p, id, updated_at: current.updated_at },
    { phone: "", contact_consent: false },
    true,
  ],
  "Autoriza",
);
await denied("authenticated", volunteer, save, [
  {
    ...p,
    id,
    updated_at: current.updated_at,
    skills: Array(13)
      .fill("Distinto")
      .map((s, i) => s + i),
  },
  contact,
  true,
]);
await denied("authenticated", volunteer, save, [
  { ...p, id, updated_at: current.updated_at, durations: ["invalid"] },
  contact,
  true,
]);
await denied(
  "authenticated",
  volunteer,
  save,
  [{ ...p, id, updated_at: "2000-01-01T00:00:00Z" }, contact, true],
  "cambió",
);
await denied(
  "authenticated",
  volunteer,
  save,
  [
    { ...p, id, district_id: coch, updated_at: current.updated_at },
    contact,
    true,
  ],
  "activo",
);
await as("authenticated", volunteer, save, [
  {
    ...p,
    id,
    updated_at: current.updated_at,
    user_id: other,
    status: "published",
  },
  contact,
  true,
]);
current = await own(volunteer);
ok(
  current.status === "pending",
  "El envío queda en revisión e ignora estado manipulado",
);
ok(
  (await scalar(
    "select user_id from public.ujelab_talent_private where id=$1",
    [id],
  )) === volunteer,
  "Propiedad fijada por sesión",
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_talents"))
    .length === 0,
  "Perfil enviado no se publica automáticamente",
);
await denied(
  "authenticated",
  other,
  review,
  [id, "approve", "", current.updated_at],
  "ámbito",
);
await denied(
  "authenticated",
  volunteer,
  review,
  [id, "approve", "", current.updated_at],
  "ámbito",
);
await denied(
  "authenticated",
  district,
  review,
  [id, "changes", "", current.updated_at],
  "motivo",
);
await as("authenticated", district, review, [
  id,
  "changes",
  "Amplía tu presentación.",
  current.updated_at,
]);
current = await own(volunteer);
ok(current.status === "changes", "Puede solicitar cambios");
ok(
  (
    await as(
      "authenticated",
      volunteer,
      "select review_note from public.ujelab_talent_private where id=$1",
      [id],
    )
  )[0].review_note === "Amplía tu presentación.",
  "Participante ve las observaciones",
);
await as("authenticated", volunteer, save, [
  { ...p, id, updated_at: current.updated_at },
  contact,
  true,
]);
current = await own(volunteer);
await as("authenticated", district, review, [
  id,
  "approve",
  "Contenido revisado.",
  current.updated_at,
]);
current = await own(volunteer);
ok(current.status === "published", "Responsable de ámbito aprueba el envío");
let visible = await as(
  "anon",
  null,
  "select * from public.ujelab_public_talents",
);
ok(visible.length === 1, "Perfil autorizado y revisado visible");
ok(
  !["phone", "user_id", "review_note", "reviewed_by", "contact_consent"].some(
    (k) => Object.keys(visible[0]).includes(k),
  ),
  "Vista pública sin contactos ni revisión privada",
);
ok(
  (
    await as(
      "authenticated",
      requester,
      "select * from public.ujelab_talent_private where id=$1",
      [id],
    )
  ).length === 0,
  "Perfil público no abre su tabla privada",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select phone from public.ujelab_talent_private where id=$1",
      [id],
    )
  )[0].phone === "70000000",
  "Responsable autorizado ve el contacto",
);
const details = {
  title: "Jornada comunitaria",
  description:
    "Queremos coordinar una actividad comunitaria con el equipo del distrito durante una jornada.",
  requester_name: "Solicitante de prueba",
  requester_phone: "71111111",
  consent: true,
};
await denied("anon", null, send, [id, details, uuid(100)]);
await denied(
  "authenticated",
  volunteer,
  send,
  [id, details, uuid(100)],
  "propio",
);
await denied(
  "authenticated",
  requester,
  send,
  [id, { ...details, consent: false }, uuid(100)],
  "Autoriza",
);
const forged = { ...details, requester_id: other, status: "completed" };
const req = (
  await as("authenticated", requester, send, [id, forged, uuid(100)])
)[0].id;
let request = await scalar(
  "select row_to_json(r) from public.ujelab_talent_requests r where id=$1",
  [req],
);
ok(
  request.requester_id === requester && request.status === "new",
  "Solicitud fija identidad y estado",
);
ok(
  (await as("authenticated", requester, send, [id, forged, uuid(100)]))[0]
    .id === req,
  "Reintento sin duplicación",
);
await denied(
  "authenticated",
  requester,
  send,
  [id, details, uuid(100)],
  "utilizada",
);
await denied(
  "authenticated",
  requester,
  send,
  [id, details, uuid(101)],
  "abierta",
);
ok(
  (
    await as(
      "authenticated",
      other,
      "select id from public.ujelab_talent_requests",
    )
  ).length === 0,
  "Otro participante no ve solicitudes",
);
ok(
  (
    await as(
      "authenticated",
      volunteer,
      "select id from public.ujelab_talent_requests",
    )
  ).length === 0,
  "Solicitudes mediadas, no contacto directo al voluntario",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select id from public.ujelab_talent_requests",
    )
  ).length === 1,
  "Responsable del perfil atiende la solicitud",
);
await denied(
  "authenticated",
  other,
  change,
  [req, "cancelled", "", request.updated_at],
  "permiso",
);
await denied(
  "authenticated",
  requester,
  change,
  [req, "agreed", "", request.updated_at],
  "Solo",
);
await denied(
  "authenticated",
  district,
  change,
  [req, "completed", "", request.updated_at],
  "permitido",
);
await denied(
  "authenticated",
  district,
  change,
  [req, "declined", "", request.updated_at],
  "motivo",
);
await as("authenticated", district, change, [
  req,
  "coordinating",
  "Nos comunicaremos para coordinar.",
  request.updated_at,
]);
request = await scalar(
  "select row_to_json(r) from public.ujelab_talent_requests r where id=$1",
  [req],
);
await denied(
  "authenticated",
  requester,
  change,
  [req, "cancelled", "", request.updated_at],
  "Solo",
);
ok(
  (
    await as(
      "authenticated",
      requester,
      "select reply from public.ujelab_talent_requests where id=$1",
      [req],
    )
  )[0].reply === "Nos comunicaremos para coordinar.",
  "Solicitante ve la respuesta de coordinación",
);
await as("authenticated", district, change, [
  req,
  "agreed",
  "Apoyo acordado.",
  request.updated_at,
]);
request = await scalar(
  "select row_to_json(r) from public.ujelab_talent_requests r where id=$1",
  [req],
);
await as("authenticated", district, change, [
  req,
  "completed",
  "Actividad finalizada.",
  request.updated_at,
]);
request = await scalar(
  "select row_to_json(r) from public.ujelab_talent_requests r where id=$1",
  [req],
);
await denied(
  "authenticated",
  district,
  change,
  [req, "new", "Reabrir", request.updated_at],
  "permitido",
);
await as("authenticated", volunteer, save, [
  { ...p, id, updated_at: current.updated_at },
  contact,
  false,
]);
current = await own(volunteer);
ok(
  current.status === "draft" &&
    (await as("anon", null, "select * from public.ujelab_public_talents"))
      .length === 0,
  "Editar un perfil publicado retira la publicación anterior",
);
await denied(
  "authenticated",
  district,
  review,
  [id, "approve", "", current.updated_at],
  "enviados",
);
await as("authenticated", volunteer, save, [
  { ...p, id, district_id: paz, updated_at: current.updated_at },
  contact,
  true,
]);
current = await own(volunteer);
await denied(
  "authenticated",
  district,
  review,
  [id, "approve", "", current.updated_at],
  "ámbito",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select * from public.ujelab_talent_private where id=$1",
      [id],
    )
  ).length === 0,
  "Cambio de distrito retira acceso anterior a contacto",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select id from public.ujelab_talent_requests where id=$1",
      [req],
    )
  ).length === 0,
  "Cambio de distrito reasigna ámbito de solicitudes",
);
await as("authenticated", national, review, [
  id,
  "approve",
  "",
  current.updated_at,
]);
current = await own(volunteer);
await db.query(
  "update public.ujelab_access set enabled=false where user_id=$1",
  [volunteer],
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_talents"))
    .length === 0,
  "Suspender cuenta retira perfil público",
);
await denied(
  "authenticated",
  volunteer,
  save,
  [{ ...p, id, updated_at: current.updated_at }, contact, true],
  "habilitada",
);
await db.query(
  "update public.ujelab_access set enabled=true where user_id=$1",
  [volunteer],
);
await db.query(
  "update public.ujelab_districts set status='archived' where id=$1",
  [paz],
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_talents"))
    .length === 0,
  "Archivar distrito oculta sus perfiles",
);
await db.query(
  "update public.ujelab_districts set status='active' where id=$1",
  [paz],
);
await as("authenticated", volunteer, withdraw, [id, current.updated_at]);
current = await own(volunteer);
ok(
  current.status === "paused" && !current.public_consent,
  "Retiro voluntario inmediato",
);
ok(
  (await scalar("select phone from public.ujelab_talent_private where id=$1", [
    id,
  ])) === "",
  "Retiro elimina contacto de coordinación",
);
await denied(
  "authenticated",
  national,
  review,
  [id, "approve", "", current.updated_at],
  "enviados",
);
await denied(
  "authenticated",
  other,
  withdraw,
  [id, current.updated_at],
  "propio",
);
for (const table of [
  "ujelab_talent_profiles",
  "ujelab_talent_private",
  "ujelab_talent_requests",
]) {
  await denied("authenticated", national, "delete from public." + table);
  await denied("authenticated", requester, "truncate public." + table);
}
await denied(
  "authenticated",
  requester,
  "update public.ujelab_talent_profiles set status='published'",
);
await denied(
  "authenticated",
  requester,
  "select request_key from public.ujelab_talent_requests",
);
await denied("anon", null, "select public.ujelab_talent_can_manage($1)", [id]);
ok(
  (await scalar("select count(*) from public.ujelab_talent_profiles")) === 1,
  "Sin duplicar perfiles por cuenta",
);
ok(
  (await scalar("select count(*) from public.ujelab_church_references")) ===
    141,
  "Referencias de iglesias intactas",
);
ok(
  (await scalar("select count(*) from public.ujelab_shop_products")) === 0,
  "Catálogo de tienda intacto",
);
ok(
  (await scalar(
    "select response_count from public.ujelab_census_editions where status='reference'",
  )) === 816,
  "Censo intacto",
);
ok(
  Number(
    await scalar(
      "select count(*) from public.ujelab_audit where entity like 'ujelab_talent_%'",
    ),
  ) > 15,
  "Cambios auditados",
);
ok(
  Number(
    await scalar(
      "select count(*) from public.ujelab_audit where entity like 'ujelab_talent_%' and (coalesce(before_data,'{}'::jsonb) ? 'phone' or coalesce(after_data,'{}'::jsonb) ? 'phone' or coalesce(before_data,'{}'::jsonb) ? 'requester_phone' or coalesce(after_data,'{}'::jsonb) ? 'requester_phone')",
    ),
  ) === 0,
  "Historial sin copiar celulares",
);
await db.close();
console.log(
  JSON.stringify({
    ok: true,
    checks,
    engine: "PostgreSQL / PGlite",
    remoteOperations: 0,
  }),
);
