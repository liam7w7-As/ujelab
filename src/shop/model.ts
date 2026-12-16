export type ProductStatus = "draft" | "published" | "archived";
export type OrderStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "refund_pending" | "refunded";
export type Category = {
  id: string;
  name: string;
  active: boolean;
  position: number;
  updated_at: string;
};
export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  sku: string;
  description: string;
  price_cents: number;
  stock: number;
  image_url: string;
  featured: boolean;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
};
export type Settings = {
  id: string;
  whatsapp_number: string;
  accepting_orders: boolean;
  announcement: string;
  updated_at: string;
};
export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
};
export type Order = {
  id: string;
  number: number;
  customer_id: string | null;
  contact_name: string;
  contact_phone: string;
  district_id: string | null;
  fulfillment: "pickup" | "shipping";
  note: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  total_cents: number;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
};
export type Catalog = {
  products: Product[];
  categories: Category[];
  settings: Settings;
};
export type ShopSnapshot = Catalog & { orders: Order[] };
export type ProductInput = Omit<Product, "created_at" | "updated_at"> & {
  updated_at?: string;
};
export type CartLine = {
  product_id: string;
  quantity: number;
  unit_price_cents: number;
};
export type Checkout = {
  contact_name: string;
  contact_phone: string;
  district_id: string | null;
  fulfillment: "pickup" | "shipping";
  note: string;
};
export type ShopApi = {
  catalog: () => Promise<Catalog>;
  orders: () => Promise<Order[]>;
  place: (
    items: CartLine[],
    details: Checkout,
    requestKey: string,
  ) => Promise<Order>;
  changeOrder: (
    id: string,
    status: OrderStatus,
    payment: PaymentStatus,
    updatedAt: string,
  ) => Promise<void>;
  admin: () => Promise<ShopSnapshot>;
  saveProduct: (product: ProductInput) => Promise<void>;
  saveCategory: (category: Omit<Category, "updated_at">) => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
  upload: (file: File) => Promise<string>;
};
export const settingsId = "00000000-0000-4000-8000-000000000500";
export const initialSettings: Settings = {
  id: settingsId,
  whatsapp_number: "",
  accepting_orders: false,
  announcement: "Elige tus favoritos y coordina tu pedido con nuestro equipo.",
  updated_at: "",
};
export const orderNames: Record<OrderStatus, string> = {
  pending: "Por confirmar",
  confirmed: "Confirmado",
  completed: "Entregado",
  cancelled: "Cancelado",
};
export const paymentNames: Record<PaymentStatus, string> = {
  pending: "Pago pendiente",
  paid: "Pago registrado",
  refund_pending: "Devolución pendiente",
  refunded: "Devuelto",
};
export const productNames: Record<ProductStatus, string> = {
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
};
export const money = (cents: number) =>
  "Bs " +
  (cents / 100).toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const orderCode = (n: number) => "UJE-" + String(n).padStart(6, "0");
export const cleanPhone = (s: string) => s.replace(/\D/g, "");
export const validWhatsApp = (s: string) => /^[1-9][0-9]{9,14}$/.test(s);
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function parsePrice(s: string) {
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(s.trim())) return null;
  const [whole, fraction = ""] = s.trim().replace(",", ".").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents >= 1 && cents <= 10000000 ? cents : null;
}
export function validImageUrl(s: string) {
  if (!s) return true;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
export function readCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, 20).flatMap((v) => {
    if (
      !v ||
      typeof v.product_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        v.product_id,
      ) ||
      seen.has(v.product_id) ||
      !Number.isInteger(v.quantity) ||
      v.quantity < 1 ||
      v.quantity > 20 ||
      !Number.isSafeInteger(v.unit_price_cents) ||
      v.unit_price_cents < 1 ||
      v.unit_price_cents > 10000000
    )
      return [];
    seen.add(v.product_id);
    return [
      {
        product_id: v.product_id,
        quantity: v.quantity,
        unit_price_cents: v.unit_price_cents,
      },
    ];
  });
}
export function whatsappMessage(order: Order) {
  return [
    "Hola, UJELAB Shop. Quisiera coordinar mi pedido *" +
      orderCode(order.number) +
      "*.",
    "",
    ...order.items.map(
      (i) =>
        i.quantity +
        " × " +
        i.product_name +
        " (" +
        i.sku +
        ") — " +
        money(i.line_total_cents),
    ),
    "",
    "Total de productos: *" + money(order.total_cents) + "*",
    "Entrega: " +
      (order.fulfillment === "pickup"
        ? "retiro a coordinar"
        : "envío a coordinar; costo por confirmar"),
    "Nombre: " + order.contact_name,
    order.note ? "Nota: " + order.note : "",
    order.status === "pending"
      ? "Disponibilidad, pago y entrega pendientes de confirmación."
      : "Quisiera consultar la coordinación de este pedido.",
  ]
    .filter((s, i, a) => s !== "" || a[i - 1] !== "")
    .join("\n");
}
export function whatsappUrl(phone: string, order: Order) {
  return validWhatsApp(phone)
    ? "https://wa.me/" +
        phone +
        "?text=" +
        encodeURIComponent(whatsappMessage(order))
    : "";
}
export function shopMissing(error: unknown) {
  const text =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : String(error);
  return /PGRST205|42P01|Could not find.*schema cache|relation .* does not exist|not find the table/i.test(
    text,
  );
}
