import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { readableError } from "../admin/model";
import { demoDistricts } from "../admin/demo";
import { CartLine, Catalog, Checkout, Order, ShopApi, money } from "./model";
import { clearRequestKey, rememberShopReturn, requestKey } from "./state";
import { demoBuyer } from "./demo";
import ProductVisual from "./Visual";
import Receipt from "./Receipt";
export default function Cart({
  lines,
  setLines,
  catalog,
  api,
  demo,
  close,
  onPlaced,
}: {
  lines: CartLine[];
  setLines: (lines: CartLine[]) => void;
  catalog: Catalog;
  api: ShopApi;
  demo: boolean;
  close: () => void;
  onPlaced: () => void;
}) {
  const auth = useSession(),
    ref = useRef<HTMLDialogElement>(null),
    [checkout, setCheckout] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [order, setOrder] = useState<Order | null>(null);
  const [form, setForm] = useState<Checkout>({
    contact_name: demo
      ? "Participante de prueba"
      : (auth.profile?.full_name ?? ""),
    contact_phone: demo ? "70000000" : "",
    district_id: demo
      ? demoDistricts()[0].id
      : (auth.profile?.district_id ?? null),
    fulfillment: "pickup",
    note: "",
  });
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (!demo && auth.profile)
      setForm((f) => ({
        ...f,
        contact_name: f.contact_name || auth.profile!.full_name,
        district_id: f.district_id ?? auth.profile!.district_id,
      }));
  }, [auth.profile, demo]);
  const entries = lines.map((line) => ({
      line,
      product: catalog.products.find((p) => p.id === line.product_id),
    })),
    total = entries.reduce(
      (n, { line }) => n + line.quantity * line.unit_price_cents,
      0,
    );
  const stale = entries.some(
    ({ line, product }) =>
      !product ||
      product.price_cents !== line.unit_price_cents ||
      product.stock < line.quantity,
  );
  const canOrder = catalog.settings.accepting_orders;
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || stale) return;
    setBusy(true);
    setError("");
    try {
      const user = demo ? demoBuyer : auth.session!.user.id;
      const placed = await api.place(lines, form, requestKey(user, lines));
      setOrder(placed);
      clearRequestKey(user);
      setLines([]);
      onPlaced();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  function qty(id: string, n: number) {
    setLines(
      lines.flatMap((l) =>
        l.product_id === id ? (n > 0 ? [{ ...l, quantity: n }] : []) : [l],
      ),
    );
    setError("");
  }
  return (
    <dialog
      ref={ref}
      className="shop-cart-dialog"
      aria-labelledby="shop-cart-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <div>
          <span className="shop-kicker">UJELAB Shop</span>
          <h2 id="shop-cart-title">
            {order
              ? "Tu solicitud"
              : checkout
                ? "Coordina tu pedido"
                : "Tu carrito"}
          </h2>
        </div>
        <button onClick={close} disabled={busy} aria-label="Cerrar carrito">
          <X size={21} />
        </button>
      </header>
      <div className="shop-cart-body">
        {order ? (
          <Receipt
            order={order}
            number={catalog.settings.whatsapp_number}
            demo={demo}
          />
        ) : !lines.length ? (
          <div className="shop-empty">
            <ShoppingBag size={38} />
            <h3>Hay espacio para tus favoritos.</h3>
            <p>Explora el catálogo y añade lo que te guste.</p>
            <button className="shop-primary" onClick={close}>
              Seguir explorando
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            {error && (
              <p className="shop-alert error" role="alert">
                {error}
              </p>
            )}
            {checkout ? (
              <form id="shop-checkout" onSubmit={submit} className="shop-form">
                <button
                  type="button"
                  className="shop-text-button"
                  onClick={() => setCheckout(false)}
                  disabled={busy}
                >
                  <ArrowLeft size={14} />
                  Volver al carrito
                </button>
                <p>
                  Guardaremos tu solicitud y prepararemos el mensaje para
                  WhatsApp.
                </p>
                <label>
                  Nombre de contacto
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    value={form.contact_name}
                    onChange={(e) =>
                      setForm({ ...form, contact_name: e.target.value })
                    }
                  />
                </label>
                <label>
                  Celular de contacto
                  <input
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    pattern="[0-9]{8,15}"
                    maxLength={15}
                    placeholder="Solo números"
                    value={form.contact_phone}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contact_phone: e.target.value.replace(/\D/g, ""),
                      })
                    }
                  />
                </label>
                <label>
                  Distrito
                  <select
                    value={form.district_id ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, district_id: e.target.value || null })
                    }
                  >
                    <option value="">Sin distrito / Otra comunidad</option>
                    {(demo ? demoDistricts() : auth.districts)
                      .filter((d) => d.status !== "archived")
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  ¿Cómo prefieres recibirlo?
                  <select
                    value={form.fulfillment}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        fulfillment: e.target.value as Checkout["fulfillment"],
                      })
                    }
                  >
                    <option value="pickup">Retiro a coordinar</option>
                    <option value="shipping">Envío a coordinar</option>
                  </select>
                </label>
                <label>
                  Detalles para coordinar <span>Opcional</span>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    placeholder="Talla, color, localidad u otra consulta…"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </label>
                <p className="shop-privacy-note">
                  Tus datos de contacto y tu pedido quedarán disponibles para el
                  equipo nacional de UJELAB Shop. La disponibilidad, el pago y
                  la entrega se confirman por WhatsApp.
                </p>
              </form>
            ) : (
              <>
                <div className="shop-cart-lines">
                  {entries.map(({ line, product }) => (
                    <article key={line.product_id}>
                      <div className="shop-cart-image">
                        {product ? (
                          <ProductVisual product={product} demo={demo} />
                        ) : (
                          <ShoppingBag size={23} />
                        )}
                      </div>
                      <div>
                        <h3>{product?.name ?? "Producto no disponible"}</h3>
                        <span>{money(line.unit_price_cents)}</span>
                        <div className="shop-quantity">
                          <button
                            aria-label={
                              "Quitar una unidad de " +
                              (product?.name ?? "producto")
                            }
                            onClick={() =>
                              qty(line.product_id, line.quantity - 1)
                            }
                          >
                            <Minus size={13} />
                          </button>
                          <output aria-label="Cantidad">{line.quantity}</output>
                          <button
                            aria-label={
                              "Añadir una unidad de " +
                              (product?.name ?? "producto")
                            }
                            disabled={
                              !product ||
                              line.quantity >= Math.min(20, product.stock)
                            }
                            onClick={() =>
                              qty(line.product_id, line.quantity + 1)
                            }
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                      <button
                        className="shop-remove"
                        aria-label={"Eliminar " + (product?.name ?? "producto")}
                        onClick={() => qty(line.product_id, 0)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))}
                </div>
                {stale && (
                  <div className="shop-alert" role="alert">
                    Cambió el precio o la disponibilidad de algún producto.
                    Revisa el carrito antes de continuar.
                    <button
                      className="shop-text-button"
                      onClick={() =>
                        setLines(
                          entries.flatMap(({ line, product: p }) =>
                            p && p.stock > 0
                              ? [
                                  {
                                    product_id: p.id,
                                    quantity: Math.min(
                                      line.quantity,
                                      p.stock,
                                      20,
                                    ),
                                    unit_price_cents: p.price_cents,
                                  },
                                ]
                              : [],
                          ),
                        )
                      }
                    >
                      Actualizar carrito
                    </button>
                  </div>
                )}
              </>
            )}
            <div className="shop-cart-summary">
              <span>
                Total de productos<strong>{money(total)}</strong>
              </span>
              <p>El costo de envío, si corresponde, se acuerda por WhatsApp.</p>
              {!canOrder ? (
                <p className="shop-alert">
                  La recepción de pedidos está pausada.
                </p>
              ) : demo || (auth.session && auth.access?.enabled) ? (
                checkout ? (
                  <button
                    key="submit-order"
                    type="submit"
                    form="shop-checkout"
                    className="shop-primary shop-whatsapp"
                    disabled={busy || stale}
                  >
                    {busy ? <LoaderCircle size={17} className="spin" /> : null}
                    {busy
                      ? "Guardando solicitud…"
                      : "Guardar pedido y preparar WhatsApp"}
                    <ArrowRight size={17} />
                  </button>
                ) : (
                  <button
                    key="start-checkout"
                    type="button"
                    className="shop-primary"
                    disabled={stale || (auth.loading && !demo)}
                    onClick={(event) => {
                      event.preventDefault();
                      setCheckout(true);
                    }}
                  >
                    Continuar con mi pedido
                    <ArrowRight size={17} />
                  </button>
                )
              ) : (
                <a
                  className="shop-primary"
                  href={pageHref("login")}
                  onClick={rememberShopReturn}
                >
                  Iniciar sesión para continuar
                  <ArrowRight size={17} />
                </a>
              )}
              <small>Tu carrito permanece guardado en este dispositivo.</small>
            </div>
          </>
        )}
      </div>
      <footer>
        <a href={pageHref(demo ? "demo-pedidos" : "pedidos")}>
          Mis pedidos
          <ArrowRight size={14} />
        </a>
        <span>UJELAB Shop</span>
      </footer>
    </dialog>
  );
}
