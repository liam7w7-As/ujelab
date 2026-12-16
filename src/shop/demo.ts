import type { ShopApi, ShopSnapshot, Order, CartLine, Checkout } from "./model";
import { initialSettings, validWhatsApp, validImageUrl } from "./model";
import { appendDemoAudit, demoNational, demoDistrict } from "../admin/demo";
const key = "ujelab-shop-demo-v1";
export const demoBuyer = "00000000-0000-4000-8000-000000000501";
type DemoData = ShopSnapshot & {
  requests: Record<string, { fingerprint: string; id: string }>;
};
const uuid = (n: number) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
function seed(): DemoData {
  const now = new Date().toISOString();
  const categories = [
    {
      id: uuid(510),
      name: "Para llevar",
      active: true,
      position: 0,
      updated_at: now,
    },
    {
      id: uuid(511),
      name: "En tu día a día",
      active: true,
      position: 1,
      updated_at: now,
    },
    {
      id: uuid(512),
      name: "Detalles",
      active: true,
      position: 2,
      updated_at: now,
    },
  ];
  return {
    settings: {
      ...initialSettings,
      whatsapp_number: "59160172032",
      accepting_orders: true,
      announcement:
        "Catálogo de demostración · Los productos y precios son ilustrativos.",
      updated_at: now,
    },
    categories,
    products: [
      [
        "Polera Comunidad",
        "DEMO-POL",
        6500,
        12,
        510,
        "Una prenda para nuestros encuentros. Producto ilustrativo; talla y color a coordinar.",
      ],
      [
        "Bolso Encuentro",
        "DEMO-BOL",
        4500,
        8,
        510,
        "Un bolso para llevar lo esencial. Producto ilustrativo.",
      ],
      [
        "Libreta Momentos",
        "DEMO-LIB",
        3000,
        18,
        511,
        "Un espacio para ideas, apuntes y nuevos proyectos. Producto ilustrativo.",
      ],
      [
        "Taza Conexión",
        "DEMO-TAZ",
        3500,
        10,
        511,
        "Un detalle para acompañar tus mañanas. Producto ilustrativo.",
      ],
      [
        "Pin Los Amigos",
        "DEMO-PIN",
        1500,
        24,
        512,
        "Un pequeño detalle de nuestra comunidad. Producto ilustrativo.",
      ],
      [
        "Gorra Camino",
        "DEMO-GOR",
        5000,
        0,
        510,
        "Producto ilustrativo para revisar el estado agotado.",
      ],
    ].map((v, i) => ({
      id: uuid(520 + i),
      category_id: uuid(Number(v[4])),
      name: String(v[0]),
      sku: String(v[1]),
      price_cents: Number(v[2]),
      stock: Number(v[3]),
      description: String(v[5]),
      image_url: "",
      featured: i < 2,
      status: "published",
      created_at: now,
      updated_at: now,
    })),
    orders: [],
    requests: {},
  };
}
let memory: DemoData | undefined;
function read(): DemoData {
  try {
    const text = localStorage.getItem(key);
    if (text) return JSON.parse(text);
  } catch {}
  return memory ?? seed();
}
function write(data: DemoData) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    throw new Error(
      "No hay espacio para guardar la demostración en este navegador.",
    );
  }
  memory = structuredClone(data);
  window.dispatchEvent(new Event("ujelab:demo-shop"));
}
export function resetShopDemo() {
  write(seed());
}
const pendingCount = (d: DemoData, id: string) =>
  d.orders.filter((o) => o.customer_id === id && o.status === "pending").length;
export function demoShopApi(
  mode: "national" | "customer" | "district" = "customer",
): ShopApi {
  const actor =
    mode === "national"
      ? demoNational
      : mode === "district"
        ? demoDistrict
        : demoBuyer;
  const requireNational = () => {
    if (mode !== "national")
      throw new Error(
        "Solo la administración nacional puede gestionar UJELAB Shop.",
      );
  };
  const publicData = () => {
    const d = read(),
      active = new Set(d.categories.filter((c) => c.active).map((c) => c.id));
    return {
      settings: d.settings,
      categories: d.categories.filter((c) => c.active),
      products: d.products.filter(
        (p) =>
          p.status === "published" &&
          (!p.category_id || active.has(p.category_id)),
      ),
    };
  };
  return {
    async catalog() {
      return structuredClone(publicData());
    },
    async orders() {
      return structuredClone(
        read().orders.filter(
          (o) => mode === "national" || o.customer_id === actor,
        ),
      );
    },
    async admin() {
      requireNational();
      return structuredClone(read());
    },
    async saveSettings(s) {
      requireNational();
      if (
        (s.whatsapp_number && !validWhatsApp(s.whatsapp_number)) ||
        (s.accepting_orders && !validWhatsApp(s.whatsapp_number))
      )
        throw new Error("Completa un número de WhatsApp con código de país.");
      if (s.announcement.length > 400)
        throw new Error("El mensaje admite hasta 400 caracteres.");
      const d = read(),
        old = d.settings;
      d.settings = { ...s, updated_at: new Date().toISOString() };
      write(d);
      appendDemoAudit(actor, "ujelab_shop_settings", s.id, old, d.settings);
    },
    async saveCategory(c) {
      requireNational();
      if (c.name.trim().length < 2)
        throw new Error("Completa el nombre de la categoría.");
      const d = read(),
        old = d.categories.find((x) => x.id === c.id);
      if (
        d.categories.some(
          (x) =>
            x.id !== c.id &&
            x.name.trim().toLowerCase() === c.name.trim().toLowerCase(),
        )
      )
        throw new Error("Ya existe una categoría con ese nombre.");
      const next = {
        ...c,
        id: c.id || crypto.randomUUID(),
        name: c.name.trim(),
        updated_at: new Date().toISOString(),
      };
      d.categories = old
        ? d.categories.map((x) => (x.id === c.id ? next : x))
        : [...d.categories, next];
      write(d);
      appendDemoAudit(
        actor,
        "ujelab_shop_categories",
        next.id,
        old ?? null,
        next,
      );
    },
    async saveProduct(p) {
      requireNational();
      const d = read(),
        old = d.products.find((x) => x.id === p.id);
      if (old && old.updated_at !== p.updated_at)
        throw new Error(
          "El producto cambió. Actualiza la lista antes de volver a guardarlo.",
        );
      if (
        p.name.trim().length < 2 ||
        !Number.isInteger(p.price_cents) ||
        p.price_cents < 1 ||
        p.price_cents > 10000000 ||
        !Number.isInteger(p.stock) ||
        p.stock < 0 ||
        p.stock > 1000000
      )
        throw new Error("Revisa el nombre, el precio y las existencias.");
      if (
        !validImageUrl(p.image_url) &&
        !/^data:image\/(png|jpeg|webp);base64,/.test(p.image_url)
      )
        throw new Error("Usa una imagen válida.");
      if (
        p.status === "published" &&
        p.category_id &&
        !d.categories.some((c) => c.id === p.category_id && c.active)
      )
        throw new Error("Activa la categoría antes de publicar el producto.");
      if (p.sku && d.products.some((x) => x.id !== p.id && x.sku === p.sku))
        throw new Error("Ya existe un producto con ese código.");
      const now = new Date().toISOString(),
        id = p.id || crypto.randomUUID(),
        next = {
          ...p,
          id,
          sku: p.sku || "UJE-" + id.slice(0, 8).toUpperCase(),
          created_at: old?.created_at ?? now,
          updated_at: now,
        };
      d.products = old
        ? d.products.map((x) => (x.id === old.id ? next : x))
        : [...d.products, next];
      write(d);
      appendDemoAudit(actor, "ujelab_shop_products", id, old ?? null, next);
    },
    async upload(file) {
      requireNational();
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 500000
      )
        throw new Error(
          "Para la demostración, usa una imagen JPG, PNG o WebP de hasta 500 KB.",
        );
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("No se pudo leer la imagen."));
        r.readAsDataURL(file);
      });
    },
    async place(items: CartLine[], details: Checkout, requestKey: string) {
      const d = read(),
        fingerprint = JSON.stringify([items, details]);
      const before = d.requests[actor + requestKey];
      if (before) {
        if (before.fingerprint !== fingerprint)
          throw new Error(
            "Esta solicitud ya fue utilizada. Revisa Mis pedidos.",
          );
        return structuredClone(d.orders.find((o) => o.id === before.id)!);
      }
      if (!d.settings.accepting_orders)
        throw new Error("La recepción de pedidos está pausada.");
      if (pendingCount(d, actor) >= 5)
        throw new Error("Ya tienes cinco pedidos pendientes.");
      if (
        !items.length ||
        items.length > 20 ||
        new Set(items.map((i) => i.product_id)).size !== items.length
      )
        throw new Error("Revisa los productos del carrito.");
      if (
        details.contact_name.trim().length < 2 ||
        !/^[0-9]{8,15}$/.test(details.contact_phone)
      )
        throw new Error("Completa tu nombre y tu celular.");
      const id = crypto.randomUUID(),
        now = new Date().toISOString();
      const lines = items.map((i) => {
        const p = publicData().products.find((p) => p.id === i.product_id);
        if (
          !p ||
          !Number.isInteger(i.quantity) ||
          i.quantity < 1 ||
          i.quantity > 20 ||
          i.quantity > p.stock
        )
          throw new Error("Un producto ya no tiene disponibilidad suficiente.");
        if (p.price_cents !== i.unit_price_cents)
          throw new Error(
            "El precio de un producto cambió. Revisa el carrito.",
          );
        return {
          id: crypto.randomUUID(),
          order_id: id,
          product_id: p.id,
          product_name: p.name,
          sku: p.sku,
          quantity: i.quantity,
          unit_price_cents: p.price_cents,
          line_total_cents: i.quantity * p.price_cents,
        };
      });
      const order: Order = {
        id,
        number: Math.max(0, ...d.orders.map((o) => o.number)) + 1,
        customer_id: actor,
        ...details,
        contact_name: details.contact_name.trim(),
        items: lines,
        total_cents: lines.reduce((n, i) => n + i.line_total_cents, 0),
        status: "pending",
        payment_status: "pending",
        created_at: now,
        updated_at: now,
      };
      d.orders.unshift(order);
      d.requests[actor + requestKey] = { fingerprint, id };
      write(d);
      appendDemoAudit(actor, "ujelab_shop_orders", id, null, order);
      return structuredClone(order);
    },
    async changeOrder(id, status, payment, updatedAt) {
      const d = read(),
        o = d.orders.find((x) => x.id === id);
      if (!o) throw new Error("No se encontró el pedido.");
      if (
        mode !== "national" &&
        (o.customer_id !== actor ||
          o.status !== "pending" ||
          status !== "cancelled" ||
          payment !== "pending")
      )
        throw new Error("Solo puedes cancelar tus pedidos pendientes.");
      if (o.updated_at !== updatedAt)
        throw new Error(
          "El pedido cambió. Actualiza la lista antes de continuar.",
        );
      const valid =
        o.status === status ||
        (o.status === "pending" &&
          ["confirmed", "cancelled"].includes(status)) ||
        (o.status === "confirmed" &&
          ["completed", "cancelled"].includes(status));
      if (!valid) throw new Error("Ese cambio de estado no está permitido.");
      let nextPayment = payment;
      if (status === "cancelled" && o.payment_status === "paid")
        nextPayment = "refund_pending";
      if (
        (o.payment_status === "pending" &&
          !["pending", "paid"].includes(nextPayment)) ||
        (o.payment_status === "paid" &&
          !["paid", "refund_pending"].includes(nextPayment)) ||
        (o.payment_status === "refund_pending" &&
          !["refund_pending", "refunded"].includes(nextPayment)) ||
        (o.payment_status === "refunded" && nextPayment !== "refunded")
      )
        throw new Error("Revisa el estado del pago.");
      if (
        (nextPayment === "paid" &&
          !["confirmed", "completed"].includes(status)) ||
        (["refund_pending", "refunded"].includes(nextPayment) &&
          status !== "cancelled")
      )
        throw new Error("El pago no corresponde al estado del pedido.");
      if (status === "completed" && nextPayment !== "paid")
        throw new Error("Registra el pago antes de marcar la entrega.");
      const old = structuredClone(o),
        now = new Date().toISOString();
      if (o.status === "pending" && status === "confirmed") {
        for (const line of o.items) {
          const p = publicData().products.find((x) => x.id === line.product_id);
          if (!p || p.stock < line.quantity)
            throw new Error(
              "No hay disponibilidad suficiente para confirmar " +
                line.product_name +
                ".",
            );
        }
        o.items.forEach((i) => {
          const p = d.products.find((p) => p.id === i.product_id)!;
          p.stock -= i.quantity;
          p.updated_at = now;
        });
      }
      if (o.status === "confirmed" && status === "cancelled")
        o.items.forEach((i) => {
          const p = d.products.find((p) => p.id === i.product_id)!;
          p.stock += i.quantity;
          p.updated_at = now;
        });
      o.status = status;
      o.payment_status = nextPayment;
      o.updated_at = now;
      write(d);
      appendDemoAudit(actor, "ujelab_shop_orders", id, old, o);
    },
  };
}
