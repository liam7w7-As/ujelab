import { useEffect, useRef } from "react";
import { ArrowUpRight, Check, ShoppingBag, X } from "lucide-react";
import type { Product } from "./model";
import { money } from "./model";
import ProductVisual from "./Visual";
export default function ProductDialog({
  product,
  demo,
  add,
  close,
  canOrder,
}: {
  product: Product;
  demo: boolean;
  add: () => void;
  close: () => void;
  canOrder: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shop-product-dialog"
      aria-labelledby="shop-product-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button
        className="shop-dialog-close"
        aria-label="Cerrar producto"
        onClick={close}
      >
        <X size={21} />
      </button>
      <div className="shop-product-picture">
        <ProductVisual product={product} demo={demo} />
      </div>
      <div className="shop-product-info">
        <span className="shop-kicker">UJELAB Shop · {product.sku}</span>
        <h2 id="shop-product-title">{product.name}</h2>
        <strong className="shop-product-price">
          {money(product.price_cents)}
        </strong>
        <p>
          {product.description ||
            "Consulta los detalles de este producto con nuestro equipo."}
        </p>
        <span className={"shop-stock " + (!product.stock ? " sold-out" : "")}>
          <Check size={14} />
          {product.stock ? "Disponible para solicitar" : "Agotado"}
        </span>
        <button
          className="shop-primary"
          onClick={add}
          disabled={!product.stock || !canOrder}
        >
          <ShoppingBag size={17} />
          Añadir al carrito
          <ArrowUpRight size={17} />
        </button>
        <small>La disponibilidad y la entrega se confirman por WhatsApp.</small>
      </div>
    </dialog>
  );
}
