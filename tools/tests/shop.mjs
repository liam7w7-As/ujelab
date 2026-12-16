import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const bundle = await build({
  stdin: {
    contents:
      'export * from "./src/shop/model";export {demoShopApi,resetShopDemo,demoBuyer} from "./src/shop/demo";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  logLevel: "error",
});
const records = new Map(),
  module = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module,
  exports: module.exports,
  require: createRequire(import.meta.url),
  URL,
  structuredClone,
  crypto: { randomUUID },
  localStorage: {
    getItem: (k) => records.get(k) ?? null,
    setItem: (k, v) => records.set(k, String(v)),
  },
  window: { dispatchEvent() {} },
  Event: class {
    constructor(name) {
      this.type = name;
    }
  },
});
const m = module.exports;
for (const [value, expected] of [
  ["35", 3500],
  ["35.20", 3520],
  ["35,2", 3520],
  ["0.01", 1],
  ["0", null],
  ["-1", null],
  ["1e3", null],
  ["1.111", null],
  ["Infinity", null],
  ["100000.01", null],
])
  assert.equal(m.parsePrice(value), expected, value);
assert.equal(m.validWhatsApp("59160172032"), true);
assert.equal(m.validWhatsApp("+59160172032"), false);
assert.equal(m.validWhatsApp("60172032"), false);
assert.equal(m.validWhatsApp("591123?text=abc"), false);
assert.equal(m.validImageUrl("https://example.test/product.png"), true);
assert.equal(m.validImageUrl("javascript:alert(1)"), false);
assert.equal(m.validImageUrl("https://user:pass@example.test/p.png"), false);
const productId = randomUUID(),
  line = { product_id: productId, quantity: 2, unit_price_cents: 3500 };
assert.equal(m.readCart([line, line]).length, 1);
for (const invalid of [
  { ...line, quantity: 0 },
  { ...line, quantity: 21 },
  { ...line, quantity: 1.5 },
  { ...line, unit_price_cents: NaN },
  { ...line, unit_price_cents: 1e30 },
  { ...line, product_id: "------------------------------------" },
  { ...line, unit_price_cents: 0 },
])
  assert.equal(m.readCart([invalid]).length, 0);
assert.equal(m.readCart({ lines: [line] }).length, 0);
assert.equal(
  m.readCart(
    Array.from({ length: 30 }, () => ({ ...line, product_id: randomUUID() })),
  ).length,
  20,
);
const buyer = m.demoShopApi(),
  national = m.demoShopApi("national"),
  district = m.demoShopApi("district");
m.resetShopDemo();
const catalog = await buyer.catalog();
assert.equal(catalog.products.length, 6);
const p = catalog.products.find((p) => p.sku === "DEMO-POL"),
  cart = [{ product_id: p.id, quantity: 2, unit_price_cents: p.price_cents }],
  details = {
    contact_name: "Cliente de prueba",
    contact_phone: "70000000",
    district_id: null,
    fulfillment: "shipping",
    note: "Una consulta & otra",
  };
await assert.rejects(() => buyer.saveSettings(catalog.settings), /Solo/);
await assert.rejects(() => district.admin(), /Solo/);
const key = randomUUID(),
  order = await buyer.place(cart, details, key);
assert.equal(order.total_cents, p.price_cents * 2);
assert.equal(
  (await buyer.catalog()).products.find((x) => x.id === p.id).stock,
  p.stock,
);
assert.equal((await buyer.place(cart, details, key)).id, order.id);
assert.equal((await buyer.orders()).length, 1);
assert.equal((await district.orders()).length, 0);
await assert.rejects(
  () => buyer.place(cart, { ...details, note: "Distinto" }, key),
  /utilizada/,
);
const link = new URL(m.whatsappUrl("59160172032", order));
assert.equal(link.origin, "https://wa.me");
assert.equal(link.pathname, "/59160172032");
assert.equal(link.searchParams.get("text"), m.whatsappMessage(order));
assert.ok(link.searchParams.get("text").includes("Una consulta & otra"));
assert.ok(link.searchParams.get("text").includes(m.orderCode(order.number)));
assert.equal(m.whatsappUrl("", order), "");
await national.changeOrder(order.id, "confirmed", "paid", order.updated_at);
let snapshot = await national.admin(),
  updated = snapshot.orders.find((o) => o.id === order.id);
assert.equal(snapshot.products.find((x) => x.id === p.id).stock, p.stock - 2);
await assert.rejects(
  () =>
    buyer.changeOrder(updated.id, "cancelled", "pending", updated.updated_at),
  /Solo/,
);
await national.changeOrder(updated.id, "cancelled", "paid", updated.updated_at);
snapshot = await national.admin();
updated = snapshot.orders.find((o) => o.id === order.id);
assert.equal(updated.payment_status, "refund_pending");
assert.equal(snapshot.products.find((x) => x.id === p.id).stock, p.stock);
await national.changeOrder(
  updated.id,
  "cancelled",
  "refunded",
  updated.updated_at,
);
snapshot = await national.admin();
assert.equal(snapshot.products.find((x) => x.id === p.id).stock, p.stock);
await national.saveSettings({ ...snapshot.settings, accepting_orders: false });
await assert.rejects(() => buyer.place(cart, details, randomUUID()), /pausada/);
await national.saveSettings({ ...snapshot.settings, accepting_orders: true });
const category = snapshot.categories[0];
await national.saveCategory({ ...category, active: false });
assert.ok(
  !(await buyer.catalog()).products.some((x) => x.category_id === category.id),
);
await assert.rejects(
  () => buyer.place(cart, details, randomUUID()),
  /disponibilidad/,
);
m.resetShopDemo();
assert.equal((await buyer.orders()).length, 0);
console.log(
  "UJELAB Shop: precios en centavos, carrito, WhatsApp, permisos y flujo completo de demostración verificados.",
);
