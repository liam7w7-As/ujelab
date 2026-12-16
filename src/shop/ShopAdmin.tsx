import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ClipboardList,
  Download,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  Tags,
  X,
} from "lucide-react";
import {
  ShopApi,
  ShopSnapshot,
  Product,
  Category,
  Order,
  Settings,
  OrderStatus,
  PaymentStatus,
  orderNames,
  paymentNames,
  productNames,
  money,
  orderCode,
  validWhatsApp,
  cleanPhone,
  shopMissing,
} from "./model";
import type { District } from "../admin/model";
import { readableError, shortDate } from "../admin/model";
import { pageHref } from "../navigation";
import { downloadCsv } from "../iglesias/model";
import ProductVisual from "./Visual";
import ProductEditor from "./ProductEditor";
type Tab = "products" | "orders" | "categories" | "settings";
export default function ShopAdmin({
  api,
  demo,
  districts,
  onChanged,
}: {
  api: ShopApi;
  demo: boolean;
  districts: District[];
  onChanged: () => Promise<void>;
}) {
  const [data, setData] = useState<ShopSnapshot | null>(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [setup, setSetup] = useState(false),
    [notice, setNotice] = useState(""),
    [tab, setTab] = useState<Tab>("products"),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [limit, setLimit] = useState(24),
    [product, setProduct] = useState<Product | null | undefined>(),
    [order, setOrder] = useState<Order | null>(null),
    [category, setCategory] = useState<Category | null | undefined>();
  async function reload() {
    setBusy(true);
    setError("");
    setSetup(false);
    try {
      setData(await api.admin());
    } catch (e) {
      if (shopMissing(e)) setSetup(true);
      else setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void reload();
  }, [api]);
  useEffect(() => setLimit(24), [tab, query, filter]);
  async function changed(message: string) {
    await reload();
    setNotice(message);
    await onChanged();
  }
  if (setup)
    return (
      <div className="shop-admin-empty">
        <ShoppingBag size={30} />
        <h2>UJELAB Shop está lista para activarse.</h2>
        <p>
          Ejecuta la consulta de la fase 5 en el proyecto independiente de
          UJELAB. Después, actualiza este panel.
        </p>
        <button className="shop-primary" onClick={reload}>
          Actualizar tienda
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="shop-admin-empty">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="shop-primary" onClick={reload}>
              Volver a intentar
            </button>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" size={24} />
            Cargando UJELAB Shop…
          </>
        )}
      </div>
    );
  const products = data.products.filter(
    (p) =>
      (!query ||
        (p.name + " " + p.sku).toLowerCase().includes(query.toLowerCase())) &&
      (!filter || filter === "out"
        ? !filter || p.stock === 0
        : p.status === filter),
  );
  const orders = data.orders.filter(
    (o) =>
      (!query ||
        (orderCode(o.number) + " " + o.contact_name + " " + o.contact_phone)
          .toLowerCase()
          .includes(query.toLowerCase())) &&
      (!filter || o.status === filter),
  );
  const tabs: [Tab, string, typeof ShoppingBag][] = [
    ["products", "Productos", ShoppingBag],
    ["orders", "Pedidos", ClipboardList],
    ["categories", "Categorías", Tags],
    ["settings", "Configuración", Settings2],
  ];
  return (
    <div className="shop-admin">
      <div className="shop-admin-intro">
        <div>
          <span className="shop-kicker">
            CONECTADOS TAMBIÉN EN CADA DETALLE
          </span>
          <h2>UJELAB Shop</h2>
          <p>Gestiona tu colección y acompaña cada pedido.</p>
        </div>
        <a
          className="shop-secondary"
          href={pageHref(demo ? "demo-shop" : "shop")}
        >
          Ver tienda
          <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="shop-admin-stats">
        <article>
          <ShoppingBag size={20} />
          <strong>
            {data.products.filter((p) => p.status === "published").length}
          </strong>
          <span>Productos publicados</span>
        </article>
        <article>
          <ClipboardList size={20} />
          <strong>
            {data.orders.filter((o) => o.status === "pending").length}
          </strong>
          <span>Pedidos por confirmar</span>
        </article>
        <article>
          <Package size={20} />
          <strong>
            {
              data.products.filter(
                (p) => p.status === "published" && p.stock === 0,
              ).length
            }
          </strong>
          <span>Productos agotados</span>
        </article>
        <article>
          <Check size={20} />
          <strong>
            {money(
              data.orders
                .filter((o) => o.payment_status === "paid")
                .reduce((n, o) => n + o.total_cents, 0),
            )}
          </strong>
          <span>Pagos registrados · productos</span>
        </article>
      </div>
      {error && (
        <p className="shop-alert error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="shop-alert" role="status">
          {notice}
        </p>
      )}
      <div className="shop-admin-tabs">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setQuery("");
              setFilter("");
            }}
          >
            <Icon size={16} />
            {label}
            {key === "orders" &&
              data.orders.some((o) => o.status === "pending") && (
                <b>
                  {data.orders.filter((o) => o.status === "pending").length}
                </b>
              )}
          </button>
        ))}
      </div>
      {tab === "products" || tab === "orders" ? (
        <>
          <div className="shop-admin-toolbar">
            <label className="shop-search">
              <Search size={16} />
              <input
                aria-label={
                  tab === "products"
                    ? "Buscar productos en administración"
                    : "Buscar pedidos"
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === "products"
                    ? "Nombre o código…"
                    : "Pedido, nombre o celular…"
                }
              />
            </label>
            <select
              aria-label="Filtrar registros de Shop"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">Todos los estados</option>
              {tab === "products" ? (
                <>
                  <option value="draft">Borradores</option>
                  <option value="published">Publicados</option>
                  <option value="archived">Archivados</option>
                  <option value="out">Sin existencias</option>
                </>
              ) : (
                Object.entries(orderNames).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))
              )}
            </select>
            <button
              className="shop-secondary"
              disabled={busy}
              onClick={reload}
              aria-label="Actualizar UJELAB Shop"
            >
              <RefreshCw size={16} />
            </button>
            {tab === "products" ? (
              <button className="shop-primary" onClick={() => setProduct(null)}>
                <Plus size={16} />
                Nuevo producto
              </button>
            ) : (
              <button
                className="shop-secondary"
                disabled={!orders.length}
                onClick={() =>
                  downloadCsv("UJELAB-Shop-pedidos.csv", [
                    [
                      "Pedido",
                      "Fecha",
                      "Contacto",
                      "Celular",
                      "Distrito",
                      "Estado",
                      "Pago",
                      "Total productos Bs",
                    ],
                    ...orders.map((o) => [
                      orderCode(o.number),
                      shortDate(o.created_at),
                      o.contact_name,
                      o.contact_phone,
                      districts.find((d) => d.id === o.district_id)?.name ?? "",
                      orderNames[o.status],
                      paymentNames[o.payment_status],
                      o.total_cents / 100,
                    ]),
                  ])
                }
              >
                <Download size={15} />
                Exportar pedidos
              </button>
            )}
          </div>
          {tab === "products" ? (
            <div className="shop-admin-products">
              {products.slice(0, limit).map((p) => (
                <article key={p.id}>
                  <div className="shop-admin-image">
                    <ProductVisual product={p} demo={demo} />
                  </div>
                  <div>
                    <span className={"shop-badge " + p.status}>
                      {productNames[p.status]}
                    </span>
                    <h3>{p.name}</h3>
                    <small>
                      {p.sku} ·{" "}
                      {data.categories.find((c) => c.id === p.category_id)
                        ?.name ?? "Sin categoría"}
                    </small>
                  </div>
                  <div>
                    <strong>{money(p.price_cents)}</strong>
                    <span>{p.stock} unidades</span>
                  </div>
                  <button
                    className="shop-secondary"
                    onClick={() => setProduct(p)}
                    aria-label={"Editar " + p.name}
                  >
                    Editar
                  </button>
                </article>
              ))}
              {!products.length && (
                <p className="shop-admin-empty">
                  Añade tu primer producto o amplía los filtros.
                </p>
              )}
            </div>
          ) : (
            <div className="shop-admin-order-list">
              {orders.slice(0, limit).map((o) => (
                <button key={o.id} onClick={() => setOrder(o)}>
                  <div>
                    <strong>{orderCode(o.number)}</strong>
                    <span>
                      {shortDate(o.created_at)} · {o.contact_name}
                    </span>
                  </div>
                  <div>
                    <span className={"shop-badge " + o.status}>
                      {orderNames[o.status]}
                    </span>
                    <small>{paymentNames[o.payment_status]}</small>
                  </div>
                  <strong>{money(o.total_cents)}</strong>
                  <ArrowUpRight size={16} />
                </button>
              ))}
              {!orders.length && (
                <p className="shop-admin-empty">
                  Los pedidos aparecerán aquí cuando se soliciten desde la
                  tienda.
                </p>
              )}
            </div>
          )}
          {(tab === "products" ? products : orders).length > limit && (
            <button
              className="shop-load-more"
              onClick={() => setLimit((n) => n + 24)}
            >
              Mostrar más registros
            </button>
          )}
        </>
      ) : null}
      {tab === "categories" && (
        <>
          <div className="shop-admin-toolbar">
            <p>Organiza los productos de la colección.</p>
            <button className="shop-primary" onClick={() => setCategory(null)}>
              <Plus size={16} />
              Nueva categoría
            </button>
          </div>
          <div className="shop-admin-categories">
            {data.categories
              .sort((a, b) => a.position - b.position)
              .map((c) => (
                <article key={c.id}>
                  <Tags size={21} />
                  <div>
                    <strong>{c.name}</strong>
                    <span>
                      {c.active ? "Activa" : "Inactiva"} ·{" "}
                      {
                        data.products.filter((p) => p.category_id === c.id)
                          .length
                      }{" "}
                      productos
                    </span>
                  </div>
                  <button
                    className="shop-secondary"
                    onClick={() => setCategory(c)}
                  >
                    Editar categoría
                  </button>
                </article>
              ))}
          </div>
        </>
      )}
      {tab === "settings" && (
        <SettingsForm
          initial={data.settings}
          api={api}
          saved={() => changed("La configuración de UJELAB Shop se guardó.")}
        />
      )}
      {product !== undefined && (
        <ProductEditor
          initial={product}
          categories={data.categories}
          api={api}
          demo={demo}
          close={() => setProduct(undefined)}
          saved={() => changed("Producto guardado.")}
        />
      )}
      {category !== undefined && (
        <CategoryDialog
          initial={category}
          api={api}
          close={() => setCategory(undefined)}
          saved={() => changed("Categoría guardada.")}
        />
      )}
      {order && (
        <OrderDialog
          order={order}
          districts={districts}
          api={api}
          close={() => setOrder(null)}
          saved={() => changed("Pedido actualizado.")}
        />
      )}
    </div>
  );
}
function SettingsForm({
  initial,
  api,
  saved,
}: {
  initial: Settings;
  api: ShopApi;
  saved: () => Promise<void>;
}) {
  const [s, setS] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => setS(initial), [initial]);
  return (
    <form
      className="shop-form shop-settings-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        if (
          (s.whatsapp_number && !validWhatsApp(s.whatsapp_number)) ||
          (s.accepting_orders && !validWhatsApp(s.whatsapp_number))
        ) {
          setError(
            "Completa el número de WhatsApp con código de país, sin el signo +.",
          );
          return;
        }
        setBusy(true);
        try {
          await api.saveSettings(s);
          await saved();
        } catch (e) {
          setError(readableError(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <span className="shop-kicker">ATENCIÓN POR WHATSAPP</span>
      <h3>Una conversación para cada pedido.</h3>
      <p>
        El número se mostrará en el enlace que abre el cliente para coordinar su
        solicitud.
      </p>
      {error && (
        <p className="shop-alert error" role="alert">
          {error}
        </p>
      )}
      <label>
        Número de WhatsApp con código de país
        <input
          required={s.accepting_orders}
          inputMode="tel"
          maxLength={15}
          placeholder="591…"
          value={s.whatsapp_number}
          onChange={(e) =>
            setS({ ...s, whatsapp_number: cleanPhone(e.target.value) })
          }
        />
      </label>
      <label>
        Mensaje del catálogo
        <textarea
          maxLength={400}
          rows={3}
          value={s.announcement}
          onChange={(e) => setS({ ...s, announcement: e.target.value })}
        />
      </label>
      <label className="shop-check-label">
        <input
          type="checkbox"
          checked={s.accepting_orders}
          onChange={(e) => setS({ ...s, accepting_orders: e.target.checked })}
        />
        Aceptar pedidos desde UJELAB Shop
      </label>
      <p className="shop-field-help">
        Al pausar los pedidos, el catálogo sigue disponible. Los pedidos ya
        creados permanecen en el panel.
      </p>
      <button className="shop-primary" disabled={busy}>
        {busy ? "Guardando…" : "Guardar configuración"}
      </button>
    </form>
  );
}
function CategoryDialog({
  initial,
  api,
  close,
  saved,
}: {
  initial: Category | null;
  api: ShopApi;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [c, setC] = useState(
      initial ?? { id: "", name: "", active: true, position: 0 },
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shop-small-dialog"
      aria-labelledby="shop-category-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 id="shop-category-title">
          {initial ? "Editar categoría" : "Nueva categoría"}
        </h2>
        <button aria-label="Cerrar categoría" onClick={close} disabled={busy}>
          <X size={20} />
        </button>
      </header>
      <form
        className="shop-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api.saveCategory(c);
            await saved();
            close();
          } catch (e) {
            setError(readableError(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {error && (
          <p className="shop-alert error" role="alert">
            {error}
          </p>
        )}
        <label>
          Nombre de categoría
          <input
            required
            minLength={2}
            maxLength={60}
            value={c.name}
            onChange={(e) => setC({ ...c, name: e.target.value })}
          />
        </label>
        <label>
          Orden de aparición
          <input
            type="number"
            min={0}
            max={999}
            required
            value={c.position}
            onChange={(e) => setC({ ...c, position: Number(e.target.value) })}
          />
        </label>
        <label className="shop-check-label">
          <input
            type="checkbox"
            checked={c.active}
            onChange={(e) => setC({ ...c, active: e.target.checked })}
          />
          Categoría activa
        </label>
        <p className="shop-field-help">
          Al desactivarla, sus productos se ocultan del catálogo.
        </p>
        <button className="shop-primary" disabled={busy}>
          {busy ? "Guardando…" : "Guardar categoría"}
        </button>
      </form>
    </dialog>
  );
}
function OrderDialog({
  order,
  api,
  districts,
  close,
  saved,
}: {
  order: Order;
  api: ShopApi;
  districts: District[];
  close: () => void;
  saved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [status, setStatus] = useState(order.status),
    [payment, setPayment] = useState(order.payment_status),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const statuses =
    order.status === "pending"
      ? ["pending", "confirmed", "cancelled"]
      : order.status === "confirmed"
        ? ["confirmed", "completed", "cancelled"]
        : [order.status];
  const payments =
    order.payment_status === "pending"
      ? ["pending", "paid"]
      : order.payment_status === "paid"
        ? ["paid"]
        : order.payment_status === "refund_pending"
          ? ["refund_pending", "refunded"]
          : ["refunded"];
  const phone =
    order.contact_phone.length === 8
      ? "591" + order.contact_phone
      : order.contact_phone;
  return (
    <dialog
      ref={ref}
      className="shop-order-dialog"
      aria-labelledby="shop-order-admin-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <div>
          <span className="shop-kicker">PEDIDO DE UJELAB Shop</span>
          <h2 id="shop-order-admin-title">{orderCode(order.number)}</h2>
        </div>
        <button aria-label="Cerrar pedido" onClick={close} disabled={busy}>
          <X size={20} />
        </button>
      </header>
      <form
        className="shop-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api.changeOrder(order.id, status, payment, order.updated_at);
            await saved();
            close();
          } catch (e) {
            setError(readableError(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {error && (
          <p className="shop-alert error" role="alert">
            {error}
          </p>
        )}
        <div className="shop-customer-info">
          <strong>{order.contact_name}</strong>
          <span>
            {order.contact_phone} ·{" "}
            {districts.find((d) => d.id === order.district_id)?.name ??
              "Sin distrito"}
          </span>
          <span>
            {order.fulfillment === "pickup"
              ? "Retiro a coordinar"
              : "Envío a coordinar · costo acordado por WhatsApp"}
          </span>
          {validWhatsApp(phone) && (
            <a
              className="shop-text-button"
              href={
                "https://wa.me/" +
                phone +
                "?text=" +
                encodeURIComponent(
                  "Hola, " +
                    order.contact_name +
                    ". Te contactamos de UJELAB Shop por tu pedido " +
                    orderCode(order.number) +
                    ".",
                )
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribir al cliente
              <ArrowUpRight size={14} />
            </a>
          )}
        </div>
        <ul className="shop-order-detail-items">
          {order.items.map((i) => (
            <li key={i.id}>
              <span>
                {i.quantity} × {i.product_name}
                <small>
                  {i.sku} · {money(i.unit_price_cents)} por unidad
                </small>
              </span>
              <strong>{money(i.line_total_cents)}</strong>
            </li>
          ))}
        </ul>
        <div className="shop-receipt-total">
          <span>Total de productos</span>
          <strong>{money(order.total_cents)}</strong>
        </div>
        {order.note && <p className="shop-order-note">{order.note}</p>}
        <div className="shop-fields-two">
          <label>
            Estado del pedido
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {orderNames[s as OrderStatus]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Registro del pago
            <select
              value={payment}
              onChange={(e) => setPayment(e.target.value as PaymentStatus)}
            >
              {payments.map((p) => (
                <option key={p} value={p}>
                  {paymentNames[p as PaymentStatus]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="shop-field-help">
          Confirmar descuenta existencias. Cancelar un pedido confirmado las
          repone. El registro de pago refleja lo coordinado fuera de la
          plataforma.
        </p>
        {status === "cancelled" && order.payment_status === "paid" && (
          <p className="shop-alert">
            Quedará una devolución pendiente hasta que el equipo la realice y la
            registre.
          </p>
        )}
        <button className="shop-primary" disabled={busy}>
          {busy ? "Guardando…" : "Guardar estado del pedido"}
        </button>
      </form>
    </dialog>
  );
}
