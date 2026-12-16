import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
let checks = 0;
const ok = (value, label) => {
  assert.ok(value, label);
  checks++;
};
await db.exec(`
 create role anon nologin;
 create role authenticated nologin;
 create schema auth;
 create table auth.users(id uuid primary key,email text unique,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
`);
const national = "10000000-0000-4000-8000-000000000001";
const districtAdmin = "10000000-0000-4000-8000-000000000002";
const member = "10000000-0000-4000-8000-000000000003";
const other = "10000000-0000-4000-8000-000000000004";
await db.query(
  "insert into auth.users(id,email) values($1,'previo@example.invalid')",
  [national],
);
await db.exec(
  await readFile(
    new URL("../migrations/202612150001_ujelab_accounts.sql", import.meta.url),
    "utf8",
  ),
);
const rows = async (sql, args = []) => (await db.query(sql, args)).rows;
const scalar = async (sql, args = []) =>
  Object.values((await rows(sql, args))[0])[0];
ok(
  (await scalar("select count(*) from public.ujelab_districts")) === 15,
  "15 distritos",
);
ok(
  (await scalar(
    "select status from public.ujelab_districts where slug='cochabamba'",
  )) === "planned",
  "Cochabamba previsto",
);
ok(
  (await scalar("select role from public.ujelab_access where user_id=$1", [
    national,
  ])) === "member",
  "Ningún usuario se promueve automáticamente",
);
const alto = await scalar(
  "select id from public.ujelab_districts where slug='el-alto'",
);
const paz = await scalar(
  "select id from public.ujelab_districts where slug='la-paz'",
);
for (const [id, district, name] of [
  [districtAdmin, alto, "Ejemplo Distrital"],
  [member, alto, "Participante Ejemplo"],
  [other, paz, "Otra Persona"],
]) {
  await db.query(
    "insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3::jsonb)",
    [
      id,
      id + "@example.invalid",
      JSON.stringify({
        full_name: name,
        district_id: district,
        role: "national_admin",
      }),
    ],
  );
  ok(
    (await scalar("select role from public.ujelab_access where user_id=$1", [
      id,
    ])) === "member",
    "Metadatos no conceden permisos",
  );
}
await db.query(
  "update public.ujelab_access set role='national_admin' where user_id=$1",
  [national],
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
    "Denegado: " + sql.slice(0, 95) + (error ? " [" + error.message + "]" : ""),
  );
}
const setAccess = "select (public.ujelab_set_access($1,$2,$3,$4)).*";
await as("authenticated", national, setAccess, [
  districtAdmin,
  "district_admin",
  alto,
  true,
]);
ok(
  (await as("authenticated", member, "select * from public.ujelab_profiles"))
    .length === 1,
  "Participante ve solo su perfil",
);
ok(
  (
    await as(
      "authenticated",
      districtAdmin,
      "select * from public.ujelab_profiles",
    )
  ).length === 2,
  "Distrital solo su distrito",
);
ok(
  (await as("authenticated", national, "select * from public.ujelab_profiles"))
    .length === 4,
  "Nacional ve las cuentas",
);
ok(
  (await as("anon", null, "select * from public.ujelab_public_districts"))
    .length === 15,
  "Directorio público disponible",
);
await denied("anon", null, "select * from public.ujelab_profiles");
await denied("anon", null, "select president_id from public.ujelab_districts");
await denied(
  "authenticated",
  member,
  "update public.ujelab_access set role='national_admin' where user_id=$1",
  [member],
);
await denied(
  "authenticated",
  member,
  "update public.ujelab_profiles set full_name='Otro' where id=$1",
  [member],
);
await denied("authenticated", member, "truncate public.ujelab_access");
await denied("authenticated", member, setAccess, [
  member,
  "national_admin",
  null,
  true,
]);
await denied("authenticated", districtAdmin, setAccess, [
  member,
  "district_admin",
  alto,
  true,
]);
await denied(
  "authenticated",
  national,
  setAccess,
  [national, "member", null, true],
  "al menos un administrador",
);
await denied(
  "authenticated",
  national,
  setAccess,
  [national, "national_admin", null, false],
  "al menos un administrador",
);
const districtRow = (
  await rows("select * from public.ujelab_districts where id=$1", [alto])
)[0];
const saveDistrict =
  "select (public.ujelab_save_district($1,$2,$3,$4,$5,$6,$7)).*";
await denied(
  "authenticated",
  districtAdmin,
  saveDistrict,
  [paz, "La Paz", "la-paz", "La Paz", "Prueba", "active", null],
  "Solo puedes",
);
await denied(
  "authenticated",
  districtAdmin,
  saveDistrict,
  [alto, "Nombre nuevo", "el-alto", "La Paz", "Prueba", "active", null],
  "nacional",
);
await as("authenticated", districtAdmin, saveDistrict, [
  alto,
  districtRow.name,
  districtRow.slug,
  "La Paz",
  "Descripción distrital",
  "active",
  null,
]);
ok(
  (await scalar("select description from public.ujelab_districts where id=$1", [
    alto,
  ])) === "Descripción distrital",
  "Distrital actualiza su ficha",
);
await as(
  "authenticated",
  districtAdmin,
  "select (public.ujelab_update_my_profile($1,$2)).*",
  ["Nombre actualizado", paz],
);
ok(
  (await scalar(
    "select district_id from public.ujelab_access where user_id=$1",
    [districtAdmin],
  )) === alto,
  "Cambiar perfil no cambia ámbito administrativo",
);
await denied("authenticated", districtAdmin, saveDistrict, [
  paz,
  "La Paz",
  "la-paz",
  "",
  "Prueba",
  "active",
  null,
]);
await as("authenticated", national, setAccess, [
  districtAdmin,
  "district_admin",
  alto,
  false,
]);
await denied("authenticated", districtAdmin, saveDistrict, [
  alto,
  districtRow.name,
  districtRow.slug,
  "La Paz",
  "No autorizado",
  "active",
  null,
]);
await denied(
  "authenticated",
  districtAdmin,
  "select (public.ujelab_update_my_profile($1,$2)).*",
  ["Otra persona", alto],
);
ok(
  (
    await as(
      "authenticated",
      districtAdmin,
      "select * from public.ujelab_profiles",
    )
  ).length === 1,
  "Suspensión retira acceso distrital",
);
const edition = await scalar(
  "select id from public.ujelab_census_editions where status='reference'",
);
const saveEdition =
  "select (public.ujelab_save_census_edition($1,$2,$3,$4,$5,$6)).*";
await denied("authenticated", member, saveEdition, [
  null,
  "Nuevo censo",
  2027,
  "",
  0,
  "draft",
]);
await denied(
  "authenticated",
  national,
  saveEdition,
  [edition, "Edición alterada", 2027, "", 999, "draft"],
  "íntegro",
);
await denied(
  "authenticated",
  national,
  saveEdition,
  [null, "Otra referencia", 2027, "", 100, "reference"],
  "integración",
);
await as("authenticated", national, saveEdition, [
  null,
  "Edición futura",
  2027,
  "Preparación",
  0,
  "draft",
]);
ok(
  (await scalar(
    "select response_count from public.ujelab_census_editions where status='reference'",
  )) === 816,
  "Registro de cuentas no cambia censo",
);
ok(
  (
    await as(
      "authenticated",
      member,
      "select * from public.ujelab_census_editions",
    )
  ).length === 1,
  "Borradores privados",
);
ok(
  (await as("authenticated", member, "select * from public.ujelab_audit"))
    .length === 0,
  "Auditoría solo nacional",
);
ok(
  (await as("authenticated", national, "select * from public.ujelab_audit"))
    .length > 20,
  "Auditoría automática",
);
await denied("authenticated", national, "delete from public.ujelab_audit");
await denied(
  "authenticated",
  national,
  "insert into public.ujelab_audit(entity,action) values('falso','insert')",
);
await as("authenticated", national, setAccess, [
  other,
  "national_admin",
  null,
  true,
]);
await as("authenticated", other, setAccess, [national, "member", null, true]);
ok(
  (await scalar("select role from public.ujelab_access where user_id=$1", [
    national,
  ])) === "member",
  "Transfiere administración con otro nacional activo",
);
await denied("authenticated", national, setAccess, [
  member,
  "national_admin",
  null,
  true,
]);
ok(
  (await scalar(
    "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','ujelab_private') and p.prosecdef and not ('search_path=\"\"'=any(p.proconfig))",
  )) === 0,
  "Funciones con search_path vacío",
);
await db.close();
console.log(
  JSON.stringify({
    ok: true,
    checks,
    engine: "PostgreSQL / PGlite",
    realProjectMutations: 0,
  }),
);
