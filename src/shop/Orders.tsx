"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  LoaderCircle,
  MessageCircle,
  X,
} from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { shortDate, readableError } from "../admin/model";
import {
  Order,
  money,
  orderCode,
  orderNames,
  paymentNames,
  shopMissing,
} from "./model";
import { useCatalog, rememberShopReturn } from "./state";
import Receipt from "./Receipt";
export default function Orders({ demo = false }: { demo?: boolean }) {
  const auth = useSession(),
    catalog = useCatalog(demo),
    [orders, setOrders] = useState<Order[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<Order | null>(null),
    [changing, setChanging] = useState("");
  const [loadedFor, setLoadedFor] = useState("");
  const request = useRef(0),
    identity = demo ? "demo" : (auth.session?.user.id ?? "");
  const visibleOrders =
    loadedFor === identity && (demo || auth.access?.enabled) ? orders : [];
  async function reload() {
    const ticket = ++request.current;
    setBusy(true);
    setError("");
    try {
      const next = await catalog.api.orders();
      if (ticket !== request.current) return;
      setOrders(next);
      setLoadedFor(identity);
    } catch (e) {
      if (ticket !== request.current) return;
      setError(
        shopMissing(e)
          ? "Los pedidos todavía no están habilitados."
          : readableError(e),
      );
    } finally {
      if (ticket === request.current) setBusy(false);
    }
  }
  useEffect(() => {
    setOrders([]);
    setSelected(null);
    setLoadedFor("");
    if (demo || (auth.session && auth.access?.enabled)) void reload();
    else if (!auth.loading) setBusy(false);
    return () => {
      request.current++;
    };
  }, [demo, auth.session?.user.id, auth.access?.enabled, auth.loading]);
  async function cancel(order: Order) {
    setChanging(order.id);
    setError("");
    try {
      await catalog.api.changeOrder(
        order.id,
        "cancelled",
        "pending",
        order.updated_at,
      );
      await reload();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setChanging("");
    }
  }
  return (
    <div className="shop-page" id="inicio">
      <SiteHeader page="shop" />
      <main className="wrap shop-orders" id="contenido" tabIndex={-1}>
        {demo && (
          <div className="shop-demo-banner">
            Demostración · Solo pedidos de ejemplo guardados en este navegador.
          </div>
        )}
        <a
          className="shop-text-button"
          href={pageHref(demo ? "demo-shop" : "shop")}
        >
          <ArrowLeft size={15} />
          Volver a UJELAB Shop
        </a>
        <span className="shop-kicker">CADA PEDIDO, MÁS CERCA</span>
        <h1>Mis pedidos.</h1>
        <p>Revisa tus solicitudes y continúa la coordinación por WhatsApp.</p>
        {error && (
          <p className="shop-alert error" role="alert">
            {error}
          </p>
        )}
        {!demo && !auth.session && !auth.loading ? (
          <div className="shop-empty">
            <ClipboardList size={35} />
            <h2>Encuentra tus pedidos aquí.</h2>
            <p>Inicia sesión con la cuenta que utilizaste para solicitarlos.</p>
            <a
              className="shop-primary"
              href={pageHref("login")}
              onClick={rememberShopReturn}
            >
              Iniciar sesión
              <ArrowRight size={16} />
            </a>
          </div>
        ) : !demo && auth.access?.enabled === false ? (
          <p className="shop-alert">
            Tu acceso está suspendido. Comunícate con la administración para
            revisar tu cuenta.
          </p>
        ) : busy || (auth.loading && !demo) ? (
          <div className="shop-empty" role="status">
            <LoaderCircle className="spin" size={23} />
            Cargando pedidos…
          </div>
        ) : !visibleOrders.length ? (
          <div className="shop-empty">
            <ShoppingBagIcon />
            <h2>Tu próxima elección empieza en la tienda.</h2>
            <p>Todavía no tienes pedidos para mostrar.</p>
            <a
              className="shop-primary"
              href={pageHref(demo ? "demo-shop" : "shop")}
            >
              Explorar la tienda
              <ArrowRight size={17} />
            </a>
          </div>
        ) : (
          <>
            <button className="shop-text-button" onClick={reload}>
              Actualizar pedidos
            </button>
            <div className="shop-order-list">
              {visibleOrders.map((o) => (
                <article key={o.id}>
                  <div className="shop-order-heading">
                    <div>
                      <strong>{orderCode(o.number)}</strong>
                      <span>{shortDate(o.created_at)}</span>
                    </div>
                    <span className={"shop-badge " + o.status}>
                      {orderNames[o.status]}
                    </span>
                  </div>
                  <ul>
                    {o.items.map((i) => (
                      <li key={i.id}>
                        <span>
                          {i.quantity} × {i.product_name}
                        </span>
                        <strong>{money(i.line_total_cents)}</strong>
                      </li>
                    ))}
                  </ul>
                  <div className="shop-order-foot">
                    <div>
                      <strong>{money(o.total_cents)}</strong>
                      <small>
                        {paymentNames[o.payment_status]} ·{" "}
                        {o.fulfillment === "pickup"
                          ? "Retiro a coordinar"
                          : "Envío a coordinar"}
                      </small>
                    </div>
                    <div>
                      {o.status !== "cancelled" && (
                        <button
                          className="shop-primary"
                          onClick={() => setSelected(o)}
                        >
                          <MessageCircle size={16} />
                          Coordinar
                        </button>
                      )}
                      {o.status === "pending" && (
                        <button
                          className="shop-text-button"
                          disabled={!!changing}
                          onClick={() => cancel(o)}
                        >
                          {changing === o.id
                            ? "Cancelando…"
                            : "Cancelar solicitud"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        {selected && visibleOrders.some((o) => o.id === selected.id) && (
          <ReceiptDialog
            order={selected}
            number={catalog.data.settings.whatsapp_number}
            demo={demo}
            close={() => setSelected(null)}
          />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
function ShoppingBagIcon() {
  return <ClipboardList size={35} />;
}
function ReceiptDialog({
  order,
  number,
  demo,
  close,
}: {
  order: Order;
  number: string;
  demo: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shop-receipt-dialog"
      aria-label="Coordinar pedido por WhatsApp"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button
        className="shop-dialog-close"
        aria-label="Cerrar coordinación"
        onClick={close}
      >
        <X size={20} />
      </button>
      <Receipt order={order} number={number} demo={demo} />
    </dialog>
  );
}
export function DemoOrders() {
  return <Orders demo />;
}
