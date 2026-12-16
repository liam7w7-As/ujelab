import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
let checks = 0;
const ok = (v, label) => {
  assert.ok(v, label);
  checks++;
};
await db.exec(`
 create role anon nologin;create role authenticated nologin;create schema auth;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
 alter default privileges in schema public grant all on tables to anon,authenticated;
`);
for (const file of [
  "202612150001_ujelab_accounts.sql",
  "202612150002_ujelab_churches.sql",
])
  await db.exec(
    await readFile(new URL("../migrations/" + file, import.meta.url), "utf8"),
  );
const scalar = async (sql, args = []) =>
  Object.values((await db.query(sql, args)).rows[0])[0];
const rows = async (sql, args = []) => (await db.query(sql, args)).rows;
const national = "20000000-0000-4000-8000-000000000001",
  district = "20000000-0000-4000-8000-000000000002",
  member = "20000000-0000-4000-8000-000000000003";
for (const id of [national, district, member])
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
async function denied(role, id, sql, args = [], fragment) {
  let error;
  try {
    await as(role, id, sql, args);
  } catch (e) {
    error = e;
  }
  ok(
    error && (!fragment || error.message.includes(fragment)),
    "Rechaza " + sql.slice(0, 75) + (error ? " [" + error.message + "]" : ""),
  );
}
const rpc = "select r.* from public.ujelab_save_church($1::jsonb,$2::text[]) r";
const refs = (
  await rows(
    "select reference_key from public.ujelab_church_references where district_slug='el-alto' order by reference_key limit 3",
  )
).map((r) => r.reference_key);
const otherRef = await scalar(
  "select reference_key from public.ujelab_church_references where district_slug='la-paz' limit 1",
);
const base = {
  id: "",
  district_id: alto,
  name: "Iglesia de prueba local",
  society_name: "Jóvenes de prueba",
  kind: "junta_mensual",
  department: "La Paz",
  municipality: "Ciudad de prueba",
  address: "",
  description: "",
  schedule: "",
  latitude: null,
  longitude: null,
  maps_url: "",
  location_verified: false,
  status: "draft",
};
ok(
  (await scalar("select count(*) from public.ujelab_church_references")) ===
    141,
  "Referencias originales",
);
ok(
  (await scalar("select count(*) from public.ujelab_churches")) === 0,
  "Sin iglesias o coordenadas inventadas",
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_churches"))
    .length === 0,
  "Directorio inicial vacío",
);
ok(
  (await as("anon", null, "select * from public.ujelab_church_references"))
    .length === 141,
  "Referencias públicas",
);
await denied("anon", null, rpc, [base, []]);
await denied("authenticated", member, rpc, [base, []], "no tiene permiso");
const first = (
  await as("authenticated", district, rpc, [base, [refs[0], refs[1]]])
)[0];
ok(
  first.status === "draft" && first.latitude === null,
  "Guarda ficha pendiente y agrupa variantes",
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_churches"))
    .length === 0,
  "Borradores fuera de la vista pública",
);
ok(
  (await as("anon", null, "select * from public.ujelab_church_sources"))
    .length === 0,
  "Vínculos de borradores privados",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select id,name from public.ujelab_churches",
    )
  ).length === 1,
  "Distrital ve su borrador",
);
ok(
  (
    await as(
      "authenticated",
      member,
      "select id,name from public.ujelab_churches",
    )
  ).length === 0,
  "Participante no ve borradores",
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...base, district_id: paz }, []],
  "tu distrito",
);
const foreign = (
  await as("authenticated", national, rpc, [
    { ...base, district_id: paz, name: "Otra iglesia de prueba" },
    [otherRef],
  ])
)[0];
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...foreign, district_id: alto }, []],
  "tu distrito",
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...first, status: "published" }, refs.slice(0, 2)],
  "confirma las coordenadas",
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...first, latitude: 0, longitude: 0 }, refs.slice(0, 2)],
  "Bolivia",
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...first, latitude: -16 }, refs.slice(0, 2)],
  "ambas coordenadas",
);
await denied("authenticated", district, rpc, [
  { ...first, maps_url: "https://google.com.ejemplo.invalid/maps/?q=x" },
  refs.slice(0, 2),
]);
await denied("authenticated", district, rpc, [
  { ...first, maps_url: "javascript:alert(1)" },
  refs.slice(0, 2),
]);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...first }, [otherRef]],
  "distrito de la ficha",
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...base, name: "Duplicado de referencia" }, [refs[0]]],
  "vinculada",
);
await denied("authenticated", district, rpc, [base, []]);
const published = (
  await as("authenticated", district, rpc, [
    {
      ...first,
      latitude: -16.508,
      longitude: -68.163,
      location_verified: true,
      status: "published",
    },
    refs.slice(0, 2),
  ])
)[0];
const pub = await as(
  "anon",
  null,
  "select * from public.ujelab_public_churches",
);
ok(
  pub.length === 1 && pub[0].reference_keys.length === 2,
  "Publicación confirmada con sus referencias",
);
ok(
  !("reviewed_by" in pub[0]),
  "Responsable de la revisión fuera de la ficha pública",
);
ok(
  (await as("anon", null, "select * from public.ujelab_church_sources"))
    .length === 2,
  "Solo vínculos publicados",
);
ok(
  (
    await as(
      "authenticated",
      national,
      "select * from public.ujelab_public_churches",
    )
  ).length === 1,
  "La vista pública conserva filtros también para nacionales",
);
await denied("anon", null, "select reviewed_by from public.ujelab_churches");
await denied(
  "authenticated",
  member,
  "select reviewed_by from public.ujelab_churches",
);
await denied(
  "authenticated",
  district,
  "update public.ujelab_churches set status='published' where id=$1",
  [foreign.id],
);
await denied(
  "authenticated",
  national,
  "update public.ujelab_public_churches set name='Alterado' where id=$1",
  [published.id],
);
await denied("authenticated", national, "truncate public.ujelab_churches");
await denied(
  "authenticated",
  district,
  "delete from public.ujelab_church_sources",
);
await denied(
  "authenticated",
  national,
  "update public.ujelab_church_references set label='Alterado' where reference_key=$1",
  [refs[0]],
);
await denied(
  "authenticated",
  national,
  rpc,
  [
    {
      ...base,
      district_id: coch,
      name: "Iglesia en distrito previsto",
      latitude: -17.38,
      longitude: -66.16,
      location_verified: true,
      status: "published",
    },
    [],
  ],
  "Activa el distrito",
);
await db.query(
  "update public.ujelab_districts set status='archived' where id=$1",
  [alto],
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_churches"))
    .length === 0,
  "Archivar distrito retira puntos públicos",
);
await db.query(
  "update public.ujelab_districts set status='active' where id=$1",
  [alto],
);
await as("authenticated", district, rpc, [
  { ...published, status: "archived" },
  [],
]);
ok(
  (await as("anon", null, "select * from public.ujelab_public_churches"))
    .length === 0,
  "Archivar ficha retira su punto",
);
ok(
  (await scalar(
    "select count(*) from public.ujelab_church_sources where church_id=$1",
    [published.id],
  )) === 0,
  "Desvinculación explícita de referencias",
);
await db.query(
  "update public.ujelab_access set enabled=false where user_id=$1",
  [district],
);
await denied(
  "authenticated",
  district,
  rpc,
  [{ ...published, status: "draft" }, []],
  "no tiene permiso",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select id,name from public.ujelab_churches",
    )
  ).length === 0,
  "Suspensión retira borradores del ámbito",
);
ok(
  (await scalar(
    "select count(*) from public.ujelab_audit where entity in ('ujelab_churches','ujelab_church_sources')",
  )) >= 8,
  "Historial automático",
);
ok(
  (await scalar(
    "select response_count from public.ujelab_census_editions where status='reference'",
  )) === 816,
  "Censo conserva816",
);
ok(
  (await scalar("select count(*) from public.ujelab_church_references")) ===
    141,
  "Fuente literal conservada",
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
