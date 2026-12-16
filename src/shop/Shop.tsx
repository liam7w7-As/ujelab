"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Filter,
  LoaderCircle,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { pageHref } from "../navigation";
import { CartLine, Product, money, normalize } from "./model";
import { useCart, useCatalog } from "./state";
import ProductVisual from "./Visual";
import ProductDialog from "./ProductDialog";
import Cart from "./Cart";
export default function Shop({ demo = false }: { demo?: boolean }) {
  const { data, state, reload, api } = useCatalog(demo),
    cart = useCart(demo),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [sort, setSort] = useState("featured"),
    [available, setAvailable] = useState(false),
    [selected, setSelected] = useState(""),
    [openCart, setOpenCart] = useState(false),
    [notice, setNotice] = useState(""),
    [limit, setLimit] = useState(12);
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQuery(p.get("q") ?? "");
    setCategory(p.get("categoria") ?? "");
    setSort(p.get("orden") ?? "featured");
    setAvailable(p.get("disponible") === "1");
    setSelected(p.get("producto") ?? "");
  }, []);
  useEffect(() => setLimit(12), [query, category, sort, available]);
  const products = useMemo(
    () =>
      data.products
        .filter(
          (p) =>
            (!query ||
              normalize(p.name + " " + p.description + " " + p.sku).includes(
                normalize(query),
              )) &&
            (!category || p.category_id === category) &&
            (!available || p.stock > 0),
        )
        .sort((a, b) =>
          sort === "price-asc"
            ? a.price_cents - b.price_cents
            : sort === "price-desc"
              ? b.price_cents - a.price_cents
              : sort === "name"
                ? a.name.localeCompare(b.name, "es")
                : Number(b.featured) - Number(a.featured) ||
                  b.created_at.localeCompare(a.created_at),
        ),
    [data.products, query, category, sort, available],
  );
  const selectedProduct = data.products.find((p) => p.id === selected),
    count = cart.lines.reduce((n, l) => n + l.quantity, 0),
    featured = data.products.find((p) => p.featured) ?? data.products[0];
  function add(p: Product) {
    if (!data.settings.accepting_orders || p.stock < 1) return;
    const old = cart.lines.find((l) => l.product_id === p.id);
    if (old && old.quantity >= Math.min(p.stock, 20)) {
      setNotice("Ya añadiste las unidades disponibles de este producto.");
      return;
    }
    if (!old && cart.lines.length >= 20) {
      setNotice("Puedes solicitar hasta 20 productos diferentes por pedido.");
      return;
    }
    cart.setLines(
      old
        ? cart.lines.map((l) =>
            l.product_id === p.id ? { ...l, quantity: l.quantity + 1 } : l,
          )
        : [
            ...cart.lines,
            { product_id: p.id, quantity: 1, unit_price_cents: p.price_cents },
          ],
    );
    setNotice(p.name + " se añadió al carrito.");
  }
  async function share() {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (category) p.set("categoria", category);
    if (sort !== "featured") p.set("orden", sort);
    if (available) p.set("disponible", "1");
    const href = new URL(
      pageHref(demo ? "demo-shop" : "shop"),
      window.location.href,
    );
    href.search = p.toString();
    setShareUrl(href.href);
    try {
      await navigator.clipboard.writeText(href.href);
      setNotice("Enlace del catálogo copiado.");
    } catch {
      setNotice("No se pudo copiar el enlace desde este navegador.");
    }
  }
  return (
    <div className="shop-page" id="inicio">
      <SiteHeader page="shop" />
      <main id="contenido" tabIndex={-1}>
        {demo && (
          <div className="shop-demo-banner">
            Demostración · Productos, precios y pedidos de ejemplo.
            <a href={pageHref("demo", "?seccion=shop")}>
              Administrar demostración
              <ArrowUpRight size={14} />
            </a>
          </div>
        )}
        <div className="shop-topline wrap">
          <span>UNA TIENDA PARA NUESTRA COMUNIDAD</span>
          <div>
            <a href={pageHref(demo ? "demo-pedidos" : "pedidos")}>
              Mis pedidos
            </a>
            <button
              aria-label={"Abrir carrito, " + count + " unidades"}
              onClick={() => setOpenCart(true)}
            >
              <ShoppingBag size={18} />
              Carrito <b>{count}</b>
            </button>
          </div>
        </div>
        <section className="shop-hero wrap">
          <div className="shop-hero-copy">
            <span className="shop-kicker">
              <i />
              HECHO PARA COMPARTIR
            </span>
            <h1>
              UJELAB <em>Shop.</em>
            </h1>
            <p>
              Detalles que nos conectan.
              <br />
              Elige algo que vaya contigo y con nuestra comunidad.
            </p>
            <a className="shop-primary" href="#catalogo">
              Explorar la tienda
              <ArrowDown size={17} />
            </a>
            <span className="shop-hero-note">
              <MessageCircle size={16} />
              Coordina tu pedido por WhatsApp
            </span>
          </div>
          <div className="shop-hero-stage">
            <span className="shop-stage-ring" />
            <div className="shop-stage-type" aria-hidden="true">
              COMUNIDAD
            </div>
            <div className="shop-hero-product">
              {featured ? (
                <ProductVisual product={featured} demo={demo} />
              ) : (
                <svg viewBox="0 0 300 300" aria-hidden="true">
                  <path
                    d="M90 94h120l17 149H73Z"
                    fill="#f2e2c4"
                    stroke="#c6a66c"
                    strokeWidth="2"
                  />
                  <path
                    d="M112 108V77a38 38 0 0 1 76 0v31"
                    fill="none"
                    stroke="#b4955e"
                    strokeWidth="9"
                  />
                  <text
                    x="150"
                    y="176"
                    textAnchor="middle"
                    fill="#153d68"
                    fontSize="21"
                    fontFamily="Montserrat, sans-serif"
                    fontWeight="700"
                  >
                    UJELAB
                  </text>
                  <text
                    x="150"
                    y="194"
                    textAnchor="middle"
                    fill="#153d68"
                    fontSize="9"
                    fontFamily="Montserrat, sans-serif"
                    letterSpacing="4"
                  >
                    SHOP
                  </text>
                </svg>
              )}
            </div>
            <div className="shop-stage-tag">
              <span>FE · COMUNIDAD · IDENTIDAD</span>
              <strong>
                Lo que nos une,
                <br />
                también se comparte.
              </strong>
              <ArrowUpRight size={24} />
            </div>
          </div>
        </section>
        <div className="shop-service-strip">
          <div className="wrap">
            <span>
              <ShoppingBag size={17} />
              Elige tus favoritos
            </span>
            <i />
            <span>
              <MessageCircle size={17} />
              Coordina por WhatsApp
            </span>
            <i />
            <span>
              <Package size={17} />
              Acuerda tu entrega
            </span>
          </div>
        </div>
        <section className="wrap shop-catalog" id="catalogo">
          <div className="shop-section-heading">
            <div>
              <span className="shop-kicker">ENCUENTRA ALGO PARA TI</span>
              <h2>Explora la colección.</h2>
            </div>
            <button className="shop-text-button" onClick={share}>
              <ArrowUpRight size={16} />
              Compartir catálogo
            </button>
          </div>
          {state === "ready" && data.settings.announcement && (
            <p className="shop-announcement">{data.settings.announcement}</p>
          )}
          {shareUrl && (
            <label className="shop-share-field">
              Enlace del catálogo
              <input
                aria-label="Enlace del catálogo"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
          <div className="shop-toolbar">
            <label className="shop-search">
              <Search size={17} />
              <input
                type="search"
                maxLength={180}
                aria-label="Buscar productos"
                placeholder="Busca algo que vaya contigo…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="shop-sort">
              <SlidersHorizontal size={16} />
              <select
                aria-label="Ordenar productos"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Destacados</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
                <option value="name">Nombre A–Z</option>
              </select>
            </label>
          </div>
          <div className="shop-category-row">
            <div
              className="shop-categories"
              role="group"
              aria-label="Categorías"
            >
              <button aria-pressed={!category} onClick={() => setCategory("")}>
                Todo
              </button>
              {[...data.categories]
                .sort((a, b) => a.position - b.position)
                .map((c) => (
                  <button
                    key={c.id}
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
            </div>
            <label className="shop-availability">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
              />
              Solo disponibles
            </label>
          </div>
          {cart.storageError && (
            <p className="shop-alert">{cart.storageError}</p>
          )}
          {state === "loading" ? (
            <div className="shop-empty" role="status">
              <LoaderCircle className="spin" size={24} />
              Preparando la colección…
            </div>
          ) : state === "error" ? (
            <div className="shop-empty">
              <h3>No pudimos cargar la tienda.</h3>
              <p>Vuelve a intentarlo en un momento.</p>
              <button className="shop-primary" onClick={reload}>
                Volver a intentar
              </button>
            </div>
          ) : !data.products.length ? (
            <div className="shop-coming">
              <span className="shop-coming-icon">
                <ShoppingBag size={35} strokeWidth={1.3} />
              </span>
              <span className="shop-kicker">
                ESTAMOS PREPARANDO ALGO ESPECIAL
              </span>
              <h3>La colección está en camino.</h3>
              <p>Muy pronto encontrarás aquí los productos de UJELAB Shop.</p>
              {demo ? null : (
                <a className="shop-text-button" href={pageHref("demo-shop")}>
                  Explorar la demostración
                  <ArrowRight size={15} />
                </a>
              )}
            </div>
          ) : (
            <>
              <div className="shop-result-label" role="status">
                <span>
                  {products.length}{" "}
                  {products.length === 1 ? "producto" : "productos"}
                </span>
                {(query || category || available) && (
                  <button
                    onClick={() => {
                      setQuery("");
                      setCategory("");
                      setAvailable(false);
                    }}
                  >
                    <Filter size={13} />
                    Limpiar filtros
                  </button>
                )}
              </div>
              {!products.length ? (
                <div className="shop-empty">
                  <Search size={28} />
                  <h3>No encontramos productos con esos filtros.</h3>
                  <p>Prueba otro nombre o amplía la selección.</p>
                </div>
              ) : (
                <div className="shop-product-grid">
                  {products.slice(0, limit).map((p) => (
                    <article className="shop-card" key={p.id}>
                      <button
                        className={
                          "shop-card-visual" + (!p.stock ? " is-sold-out" : "")
                        }
                        aria-label={"Ver " + p.name}
                        onClick={() => setSelected(p.id)}
                      >
                        <ProductVisual product={p} demo={demo} />
                        {p.featured && p.stock > 0 && (
                          <span className="shop-product-badge">
                            Favorito de la comunidad
                          </span>
                        )}
                        {!p.stock && (
                          <span className="shop-product-badge">Agotado</span>
                        )}
                        <span className="shop-card-view">
                          <ArrowUpRight size={17} />
                        </span>
                      </button>
                      <div className="shop-card-meta">
                        <small>
                          {data.categories.find((c) => c.id === p.category_id)
                            ?.name ?? "La colección"}
                        </small>
                        <button onClick={() => setSelected(p.id)}>
                          <h3>{p.name}</h3>
                        </button>
                        <div>
                          <strong>{money(p.price_cents)}</strong>
                          <button
                            className="shop-card-add"
                            aria-label={"Añadir " + p.name + " al carrito"}
                            disabled={
                              !p.stock || !data.settings.accepting_orders
                            }
                            onClick={() => add(p)}
                          >
                            {p.stock ? (
                              <>
                                <ShoppingBag size={15} />
                                <span>Añadir</span>
                              </>
                            ) : (
                              <span>Agotado</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {products.length > limit && (
                <button
                  className="shop-load-more"
                  onClick={() => setLimit((n) => n + 12)}
                >
                  Ver más productos
                  <ArrowDown size={16} />
                </button>
              )}
              {!data.settings.accepting_orders && (
                <p className="shop-alert">
                  Puedes explorar el catálogo. La recepción de pedidos está
                  pausada por el momento.
                </p>
              )}
            </>
          )}
        </section>
        <section className="wrap shop-bottom-note">
          <div>
            <MessageCircle size={27} />
            <h2>
              Un pedido.
              <br />
              <em>Una conversación.</em>
            </h2>
          </div>
          <p>
            Añade tus favoritos al carrito. Nuestro equipo te ayudará a
            confirmar disponibilidad, pago y entrega por WhatsApp.
          </p>
          <a href={pageHref(demo ? "demo-pedidos" : "pedidos")}>
            Consultar mis pedidos
            <ArrowRight size={17} />
          </a>
        </section>
      </main>
      <SiteFooter />
      {notice && (
        <div className="shop-toast" role="status">
          <Check size={17} />
          {notice}
          <button
            onClick={() => {
              setNotice("");
              setOpenCart(true);
            }}
          >
            Ver carrito
            <ArrowRight size={14} />
          </button>
          <button aria-label="Cerrar aviso" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
      {count > 0 && !openCart && (
        <button
          className="shop-floating-cart"
          aria-label={"Ver carrito, " + count + " unidades"}
          onClick={() => setOpenCart(true)}
        >
          <ShoppingBag size={20} />
          <span>Ver carrito</span>
          <b>{count}</b>
        </button>
      )}
      {selectedProduct && (
        <ProductDialog
          key={selected}
          product={selectedProduct}
          demo={demo}
          canOrder={data.settings.accepting_orders}
          close={() => setSelected("")}
          add={() => {
            add(selectedProduct);
            setSelected("");
            setOpenCart(true);
          }}
        />
      )}
      {openCart && (
        <Cart
          lines={cart.lines}
          setLines={cart.setLines}
          catalog={data}
          api={api}
          demo={demo}
          close={() => setOpenCart(false)}
          onPlaced={() => {
            setNotice("");
            void reload();
          }}
        />
      )}
    </div>
  );
}
export function DemoShop() {
  return <Shop demo />;
}
