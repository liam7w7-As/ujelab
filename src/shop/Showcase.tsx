"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { type Product, money } from "./model";
import ProductVisual from "./Visual";
import useMotionPreferences from "../components/useMotionPreferences";

export default function ShopShowcase({
  products,
  demo,
  paused,
  onView,
}: {
  products: Product[];
  demo: boolean;
  paused: boolean;
  onView: (id: string) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("");
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [focused, setFocused] = useState(false);
  const { reduced, pageVisible } = useMotionPreferences();
  const collection = useMemo(
    () =>
      [...products]
        .sort((a, b) => Number(b.featured) - Number(a.featured))
        .slice(0, 6),
    [products],
  );
  const index = Math.max(
    0,
    collection.findIndex((product) => product.id === selected),
  );
  const product = collection[index];
  const running =
    playing &&
    visible &&
    pageVisible &&
    !reduced &&
    !paused &&
    !interacting &&
    !focused &&
    collection.length > 1;

  useEffect(() => {
    if (!stage.current || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setSelected(collection[(index + 1) % collection.length].id),
      6000,
    );
    return () => window.clearInterval(timer);
  }, [collection, index, running]);

  const move = (step: number) => {
    setSelected(
      collection[(index + step + collection.length) % collection.length].id,
    );
    setPlaying(false);
  };

  return (
    <div
      className="shop-showcase"
      ref={stage}
      role="group"
      aria-label="Escaparate de UJELAB Shop"
      data-motion={visible && pageVisible && !reduced ? "active" : "paused"}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setInteracting(true);
      }}
      onPointerLeave={() => setInteracting(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <div className="shop-hero-stage">
        <span className="shop-stage-ring" aria-hidden="true" />
        <div className="shop-stage-type" aria-hidden="true">
          COMUNIDAD
        </div>
        {product ? (
          <button
            className="shop-feature-open"
            type="button"
            onClick={() => onView(product.id)}
            aria-label={`Ver ${product.name} en el escaparate`}
          >
            <div className="shop-hero-product" key={product.id}>
              <ProductVisual product={product} demo={demo} />
            </div>
          </button>
        ) : (
          <div className="shop-hero-product shop-brand-bag" aria-hidden="true">
            <svg viewBox="0 0 300 300">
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
                y="197"
                textAnchor="middle"
                fill="#153d68"
                fontSize="11"
                fontFamily="Montserrat, sans-serif"
                letterSpacing="4"
              >
                SHOP
              </text>
            </svg>
          </div>
        )}
        <div className="shop-stage-tag" key={product?.id ?? "brand"}>
          <span>
            {product ? "DE NUESTRA COLECCIÓN" : "FE · COMUNIDAD · IDENTIDAD"}
          </span>
          {product ? (
            <>
              <button
                className="shop-feature-title"
                type="button"
                onClick={() => onView(product.id)}
              >
                <strong>{product.name}</strong>
                <ArrowUpRight size={21} />
              </button>
              <p className="shop-feature-price">
                <b>{money(product.price_cents)}</b>
                <span>
                  {product.stock > 0
                    ? "Conócelo de cerca"
                    : "Agotado por ahora"}
                </span>
              </p>
            </>
          ) : (
            <strong>
              Lo que nos une,
              <br />
              también se comparte.
            </strong>
          )}
        </div>
      </div>
      {collection.length > 1 && (
        <div className="shop-showcase-controls">
          <div>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Producto anterior del escaparate"
            >
              <ChevronLeft size={19} />
            </button>
            <span aria-live={playing ? "off" : "polite"}>
              {String(index + 1).padStart(2, "0")}{" "}
              <small>/ {collection.length}</small>
            </span>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Producto siguiente del escaparate"
            >
              <ChevronRight size={19} />
            </button>
          </div>
          {!reduced && (
            <button
              type="button"
              className="shop-showcase-play"
              onClick={() => setPlaying((value) => !value)}
              aria-label={
                playing
                  ? "Pausar escaparate automático"
                  : "Reanudar escaparate automático"
              }
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? "Pausar" : "Reproducir"}
            </button>
          )}
          <span
            className="shop-showcase-progress"
            key={`${product?.id}-${running}`}
            aria-hidden="true"
          >
            <i style={{ animationPlayState: running ? "running" : "paused" }} />
          </span>
        </div>
      )}
    </div>
  );
}
