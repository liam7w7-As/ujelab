import { getClient } from "../auth/client";
import type {
  ShopApi,
  Catalog,
  Order,
  OrderItem,
  Product,
  Category,
  Settings,
} from "./model";
function client() {
  const c = getClient();
  if (!c) throw new Error("Abre la versión web para utilizar UJELAB Shop.");
  return c;
}
async function all(
  table: string,
  columns = "*",
  filter?: { column: string; value: string | string[] },
) {
  const rows: unknown[] = [];
  for (let n = 0; ; n += 500) {
    let query = client()
      .from(table)
      .select(columns)
      .order("id")
      .range(n, n + 499);
    if (filter)
      query = Array.isArray(filter.value)
        ? query.in(filter.column, filter.value)
        : query.eq(filter.column, filter.value);
    const r = await query;
    if (r.error) throw r.error;
    rows.push(...r.data);
    if (r.data.length < 500) return rows;
  }
}
async function catalog(): Promise<Catalog> {
  const [p, c, s] = await Promise.all([
    all("ujelab_shop_products"),
    all("ujelab_shop_categories"),
    all("ujelab_shop_settings"),
  ]);
  return {
    products: p as Product[],
    categories: c as Category[],
    settings: (s as Settings[])[0],
  };
}
async function orders(customer?: string) {
  const o = await all(
    "ujelab_shop_orders",
    "id,number,customer_id,contact_name,contact_phone,district_id,fulfillment,note,status,payment_status,total_cents,created_at,updated_at",
    customer ? { column: "customer_id", value: customer } : undefined,
  );
  const i: unknown[] = [];
  if (customer) {
    const ids = (o as Order[]).map((o) => o.id);
    for (let n = 0; n < ids.length; n += 50)
      i.push(
        ...(await all("ujelab_shop_order_items", "*", {
          column: "order_id",
          value: ids.slice(n, n + 50),
        })),
      );
  } else i.push(...(await all("ujelab_shop_order_items")));
  return (o as Omit<Order, "items">[])
    .map((r) => ({
      ...r,
      items: (i as OrderItem[]).filter((x) => x.order_id === r.id),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
async function rpc(name: string, args: Record<string, unknown>) {
  const r = await client().rpc(name, args);
  if (r.error) throw r.error;
  return r.data;
}
export const realShopApi: ShopApi = {
  catalog: () => publicCatalog(),
  async orders() {
    const { data, error } = await client().auth.getSession();
    if (error) throw error;
    return data.session ? orders(data.session.user.id) : [];
  },
  async admin() {
    const [c, o] = await Promise.all([catalog(), orders()]);
    return { ...c, orders: o };
  },
  async place(items, details, key) {
    const id = await rpc("ujelab_shop_place_order", {
      p_items: items,
      p_details: details,
      p_request_key: key,
    });
    const rows = await this.orders();
    const order = rows.find((o) => o.id === id);
    if (!order)
      throw new Error(
        "El pedido se guardó. Consulta Mis pedidos antes de volver a intentarlo.",
      );
    return order;
  },
  async changeOrder(id, status, payment, updatedAt) {
    await rpc("ujelab_shop_change_order", {
      p_id: id,
      p_status: status,
      p_payment: payment,
      p_updated_at: updatedAt,
    });
  },
  async saveProduct(p) {
    await rpc("ujelab_shop_save_product", { p_record: p });
  },
  async saveCategory(c) {
    await rpc("ujelab_shop_save_category", { p_record: c });
  },
  async saveSettings(s) {
    await rpc("ujelab_shop_save_settings", {
      p_number: s.whatsapp_number,
      p_open: s.accepting_orders,
      p_announcement: s.announcement,
    });
  },
  async upload(file) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 3145728
    )
      throw new Error("Usa una imagen JPG, PNG o WebP de hasta 3 MB.");
    const path =
      "products/" +
      crypto.randomUUID() +
      "." +
      { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[
        file.type
      ];
    const r = await client()
      .storage.from("ujelab-shop")
      .upload(path, file, { upsert: false, contentType: file.type });
    if (r.error) throw r.error;
    return client().storage.from("ujelab-shop").getPublicUrl(path).data
      .publicUrl;
  },
};
export const publicCatalog = async () => {
  const c = await catalog();
  const active = new Set(c.categories.filter((x) => x.active).map((x) => x.id));
  return {
    ...c,
    categories: c.categories.filter((x) => x.active),
    products: c.products.filter(
      (p) =>
        p.status === "published" &&
        (!p.category_id || active.has(p.category_id)),
    ),
  };
};
