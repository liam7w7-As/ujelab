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
 create role anon nologin;create role authenticated nologin;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema public,auth,storage to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
 grant all on storage.objects to authenticated;grant select on storage.objects to anon;
 alter default privileges in schema public grant all on tables to anon,authenticated;
`);
for (const name of [
  "202612150001_ujelab_accounts.sql",
  "202612150002_ujelab_churches.sql",
  "202612150003_ujelab_shop.sql",
])
  await db.exec(
    await readFile(new URL("../migrations/" + name, import.meta.url), "utf8"),
  );
const scalar = async (sql, args = []) =>
  Object.values((await db.query(sql, args)).rows[0])[0];
const rows = async (sql, args = []) => (await db.query(sql, args)).rows;
const ids = [1, 2, 3, 4, 5].map(
  (n) => "30000000-0000-4000-8000-" + String(n).padStart(12, "0"),
);
const [national, district, buyer, other, disabled] = ids;
for (const id of ids)
  await db.query("insert into auth.users(id) values($1)", [id]);
const alto = await scalar(
  "select id from public.ujelab_districts where slug='el-alto'",
);
await db.query(
  "update public.ujelab_access set role='national_admin' where user_id=$1",
  [national],
);
await db.query(
  "update public.ujelab_access set role='district_admin',district_id=$2 where user_id=$1",
  [district, alto],
);
await db.query(
  "update public.ujelab_access set enabled=false where user_id=$1",
  [disabled],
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
    "Rechaza " + sql.slice(0, 65) + (error ? " [" + error.message + "]" : ""),
  );
}
const rpc =
  "select public.ujelab_shop_place_order($1::jsonb,$2::jsonb,$3::uuid) as id";
const change = "select public.ujelab_shop_change_order($1,$2,$3,$4)";
const productRpc = "select public.ujelab_shop_save_product($1::jsonb)";
const settingsRpc = "select public.ujelab_shop_save_settings($1,$2,$3)";
const details = {
  contact_name: "Participante de prueba",
  contact_phone: "70000000",
  district_id: alto,
  fulfillment: "shipping",
  note: "Prueba local",
};
const key = (n) => "40000000-0000-4000-8000-" + String(n).padStart(12, "0");
ok(
  (await scalar("select count(*) from public.ujelab_shop_products")) === 0,
  "Sin productos ficticios",
);
ok(
  (await scalar("select accepting_orders from public.ujelab_shop_settings")) ===
    false,
  "Pedidos inicialmente pausados",
);
await denied(
  "authenticated",
  buyer,
  settingsRpc,
  ["59160172032", true, ""],
  "Solo",
);
await denied(
  "authenticated",
  district,
  settingsRpc,
  ["59160172032", true, ""],
  "Solo",
);
await denied("anon", null, settingsRpc, ["59160172032", true, ""]);
await denied("authenticated", national, settingsRpc, ["", true, ""]);
await as("authenticated", national, settingsRpc, [
  "59160172032",
  true,
  "Catálogo",
]);
await as(
  "authenticated",
  national,
  "select public.ujelab_shop_save_category($1::jsonb)",
  [{ id: "", name: "Categoría de prueba", active: true, position: 0 }],
);
const category = await scalar(
  "select id from public.ujelab_shop_categories limit 1",
);
const base = {
  id: "",
  category_id: category,
  name: "Producto local",
  sku: "LOCAL-1",
  description: "",
  price_cents: 3500,
  stock: 5,
  image_url: "",
  featured: true,
  status: "published",
};
await denied("authenticated", buyer, productRpc, [base], "Solo");
await denied("authenticated", district, productRpc, [base], "Solo");
await as("authenticated", national, productRpc, [base]);
await as("authenticated", national, productRpc, [
  { ...base, sku: "DRAFT-1", name: "Oculto", status: "draft" },
]);
const product = await scalar(
  "select id from public.ujelab_shop_products where sku='LOCAL-1'",
);
const lines = [{ product_id: product, quantity: 2, unit_price_cents: 3500 }];
ok(
  (await as("anon", null, "select * from public.ujelab_shop_products"))
    .length === 1,
  "Visitante solo ve productos publicados",
);
await denied("anon", null, rpc, [lines, details, key(1)]);
await denied(
  "authenticated",
  disabled,
  rpc,
  [lines, details, key(1)],
  "habilitada",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [lines, details, null],
  "identificador",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [[{ ...lines[0], unit_price_cents: 1 }], details, key(1)],
  "precio",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [[{ ...lines[0], quantity: 0 }], details, key(1)],
  "cantidad",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [[{ ...lines[0], quantity: 1.5 }], details, key(1)],
  "válidos",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [[{ ...lines[0], quantity: 21 }], details, key(1)],
  "cantidad",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [[...lines, ...lines], details, key(1)],
  "repetidos",
);
await denied("authenticated", buyer, rpc, [[], details, key(1)], "carrito");
await denied(
  "authenticated",
  buyer,
  rpc,
  [[{ ...lines[0], quantity: 6 }], details, key(1)],
  "suficientes",
);
await denied("authenticated", buyer, rpc, [
  lines,
  { ...details, contact_phone: "x" },
  key(1),
]);
ok(
  (await scalar("select count(*) from public.ujelab_shop_orders")) === 0,
  "Solicitudes inválidas no crean pedidos",
);
const spoofed = {
  ...details,
  customer_id: other,
  total_cents: 1,
  status: "completed",
  payment_status: "paid",
};
const id = (await as("authenticated", buyer, rpc, [lines, spoofed, key(1)]))[0]
  .id;
const order = () =>
  scalar("select row_to_json(o) from public.ujelab_shop_orders o where id=$1", [
    id,
  ]);
let o = await order();
ok(
  o.customer_id === buyer &&
    o.status === "pending" &&
    o.payment_status === "pending",
  "Identidad y estados fijados por el servidor",
);
ok(Number(o.total_cents) === 7000, "Total calculado en la base");
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 5,
  "Solicitud no reserva existencias",
);
ok(
  (await as("authenticated", buyer, rpc, [lines, spoofed, key(1)]))[0].id ===
    id,
  "Reintento idempotente",
);
ok(
  (await scalar("select count(*) from public.ujelab_shop_orders")) === 1,
  "Sin pedidos duplicados",
);
await denied(
  "authenticated",
  buyer,
  rpc,
  [lines, details, key(1)],
  "utilizada",
);
ok(
  (await as("authenticated", buyer, "select id from public.ujelab_shop_orders"))
    .length === 1,
  "Participante ve su pedido",
);
ok(
  (await as("authenticated", other, "select id from public.ujelab_shop_orders"))
    .length === 0,
  "Otro participante no ve pedido",
);
ok(
  (
    await as(
      "authenticated",
      district,
      "select id from public.ujelab_shop_orders",
    )
  ).length === 0,
  "Distrital no ve pedidos ajenos",
);
ok(
  (
    await as(
      "authenticated",
      other,
      "select * from public.ujelab_shop_order_items",
    )
  ).length === 0,
  "Líneas privadas",
);
await denied(
  "anon",
  null,
  "select contact_phone from public.ujelab_shop_orders",
);
await denied(
  "authenticated",
  buyer,
  "select request_key from public.ujelab_shop_orders",
);
await denied(
  "authenticated",
  other,
  change,
  [id, "cancelled", "pending", o.updated_at],
  "permiso",
);
await denied(
  "authenticated",
  buyer,
  change,
  [id, "confirmed", "paid", o.updated_at],
  "Solo",
);
await denied(
  "authenticated",
  national,
  change,
  [id, "completed", "paid", o.updated_at],
  "permitido",
);
await denied(
  "authenticated",
  national,
  change,
  [id, "confirmed", "pending", "2000-01-01T00:00:00Z"],
  "cambió",
);
const competing = (
  await as("authenticated", other, rpc, [
    [{ ...lines[0], quantity: 4 }],
    details,
    key(2),
  ])
)[0].id;
await as("authenticated", national, change, [
  id,
  "confirmed",
  "paid",
  o.updated_at,
]);
o = await order();
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 3,
  "Confirmación descuenta existencias",
);
const c = await scalar(
  "select row_to_json(o) from public.ujelab_shop_orders o where id=$1",
  [competing],
);
await denied(
  "authenticated",
  national,
  change,
  [competing, "confirmed", "pending", c.updated_at],
  "disponibilidad",
);
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 3,
  "Fallo por falta de stock es atómico",
);
await as("authenticated", national, change, [
  id,
  "cancelled",
  "paid",
  o.updated_at,
]);
o = await order();
ok(
  o.payment_status === "refund_pending",
  "Cancelación pagada requiere registrar devolución",
);
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 5,
  "Cancelación repone stock",
);
await as("authenticated", national, change, [
  id,
  "cancelled",
  "refunded",
  o.updated_at,
]);
o = await order();
ok(o.payment_status === "refunded", "Registro manual de devolución");
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 5,
  "No repone dos veces",
);
await denied(
  "authenticated",
  national,
  change,
  [id, "confirmed", "paid", o.updated_at],
  "permitido",
);
const before = await scalar(
  "select row_to_json(p) from public.ujelab_shop_products p where id=$1",
  [product],
);
await denied(
  "authenticated",
  national,
  productRpc,
  [{ ...before, stock: 100, updated_at: "2000-01-01T00:00:00Z" }],
  "cambió",
);
await as("authenticated", national, productRpc, [
  { ...before, name: "Nombre nuevo", price_cents: 4000 },
]);
ok(
  (await scalar(
    "select product_name from public.ujelab_shop_order_items where order_id=$1",
    [id],
  )) === "Producto local",
  "Conserva nombre histórico",
);
ok(
  (await scalar(
    "select unit_price_cents from public.ujelab_shop_order_items where order_id=$1",
    [id],
  )) === 3500,
  "Conserva precio histórico",
);
await denied("authenticated", buyer, rpc, [lines, details, key(3)], "precio");
const newLines = [{ ...lines[0], quantity: 1, unit_price_cents: 4000 }];
const cancellable = (
  await as("authenticated", buyer, rpc, [newLines, details, key(3)])
)[0].id;
let cancellableRow = await scalar(
  "select row_to_json(o) from public.ujelab_shop_orders o where id=$1",
  [cancellable],
);
await as("authenticated", buyer, change, [
  cancellable,
  "cancelled",
  "pending",
  cancellableRow.updated_at,
]);
ok(
  (await scalar("select stock from public.ujelab_shop_products where id=$1", [
    product,
  ])) === 5,
  "Cancelar solicitud sin confirmar no repone ni descuenta",
);
for (let n = 10; n < 15; n++)
  await as("authenticated", buyer, rpc, [newLines, details, key(n)]);
await denied(
  "authenticated",
  buyer,
  rpc,
  [newLines, details, key(15)],
  "cinco",
);
await as(
  "authenticated",
  national,
  "select public.ujelab_shop_save_category($1::jsonb)",
  [{ id: category, name: "Categoría de prueba", active: false, position: 0 }],
);
ok(
  (await as("anon", null, "select * from public.ujelab_shop_products"))
    .length === 0,
  "Categoría inactiva oculta productos",
);
await denied(
  "authenticated",
  other,
  rpc,
  [newLines, details, key(20)],
  "disponible",
);
for (const table of [
  "ujelab_shop_settings",
  "ujelab_shop_categories",
  "ujelab_shop_products",
  "ujelab_shop_orders",
  "ujelab_shop_order_items",
]) {
  await denied("authenticated", national, "delete from public." + table);
  await denied("authenticated", buyer, "truncate public." + table);
}
await denied(
  "authenticated",
  buyer,
  "update public.ujelab_shop_orders set payment_status='paid'",
);
await denied(
  "authenticated",
  buyer,
  "insert into storage.objects(bucket_id,name) values('ujelab-shop','products/test.png')",
);
await denied(
  "authenticated",
  district,
  "insert into storage.objects(bucket_id,name) values('ujelab-shop','products/test.png')",
);
await denied(
  "authenticated",
  national,
  "insert into storage.objects(bucket_id,name) values('otro','products/test.png')",
);
await as(
  "authenticated",
  national,
  "insert into storage.objects(bucket_id,name) values('ujelab-shop','products/test.png')",
);
ok(
  (await as("anon", null, "select * from storage.objects")).length === 1,
  "Fotos públicas y subidas restringidas",
);
ok(
  (await scalar(
    "select file_size_limit from storage.buckets where id='ujelab-shop'",
  )) === 3145728,
  "Límite de tamaño de imágenes",
);
ok(
  Number(
    await scalar(
      "select count(*) from public.ujelab_audit where entity like 'ujelab_shop_%'",
    ),
  ) > 10,
  "Cambios auditados",
);
ok(
  (await scalar(
    "select response_count from public.ujelab_census_editions where status='reference'",
  )) === 816,
  "Censo intacto",
);
await db.query(
  "update public.ujelab_shop_orders set customer_id=null where id=$1",
  [competing],
);
await denied(
  "authenticated",
  other,
  change,
  [competing, "cancelled", "pending", c.updated_at],
  "permiso",
);
await db.query(
  "update public.ujelab_access set enabled=false where user_id=$1",
  [buyer],
);
ok(
  (await as("authenticated", buyer, "select id from public.ujelab_shop_orders"))
    .length === 0,
  "Cuenta suspendida sin acceso a pedidos",
);
ok(
  (await scalar("select count(*) from public.ujelab_church_references")) ===
    141,
  "Referencias de iglesias conservadas",
);
ok(
  (await scalar("select count(*) from public.ujelab_churches")) === 0,
  "Sin ubicaciones inventadas",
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
