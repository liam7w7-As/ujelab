import { useState } from "react";
import { ImageIcon } from "lucide-react";
import type { Product } from "./model";
export default function ProductVisual({
  product,
  demo = false,
}: {
  product: Pick<Product, "name" | "image_url" | "sku">;
  demo?: boolean;
}) {
  const [failed, setFailed] = useState("");
  if (product.image_url && failed !== product.image_url)
    return (
      <img
        className="shop-photo"
        src={product.image_url}
        alt={product.name}
        loading="lazy"
        onError={() => setFailed(product.image_url)}
      />
    );
  if (demo && product.sku.startsWith("DEMO-"))
    return (
      <svg
        viewBox="0 0 300 300"
        role="img"
        aria-label={"Ilustración de ejemplo: " + product.name}
        className={"shop-art " + product.sku.toLowerCase()}
      >
        <ellipse
          cx="150"
          cy="247"
          rx="78"
          ry="12"
          fill="#112b4e"
          opacity=".08"
        />
        {product.sku === "DEMO-POL" ? (
          <>
            <path
              d="m101 61 31-12c6 16 30 16 36 0l31 12 43 34-26 42-25-15v115H109V122l-25 15-26-42Z"
              fill="#173b65"
              stroke="#102e53"
              strokeWidth="3"
            />
            <path
              d="M132 49c4 19 32 19 36 0"
              fill="none"
              stroke="#d6ae60"
              strokeWidth="5"
            />
            <text
              x="150"
              y="140"
              textAnchor="middle"
              fill="#fff"
              fontSize="14"
              fontFamily="Montserrat, sans-serif"
              letterSpacing="3"
            >
              UJELAB
            </text>
            <path d="M125 151h50" stroke="#d6ae60" strokeWidth="3" />
          </>
        ) : product.sku === "DEMO-BOL" ? (
          <>
            <path
              d="M100 107V79c0-65 100-65 100 0v28"
              fill="none"
              stroke="#c99c55"
              strokeWidth="13"
            />
            <path
              d="m75 96-11 145h172L225 96Z"
              fill="#ead8b3"
              stroke="#d1b98b"
              strokeWidth="3"
            />
            <text
              x="150"
              y="173"
              textAnchor="middle"
              fill="#21436d"
              fontSize="19"
              fontFamily="Montserrat, sans-serif"
              fontWeight="700"
            >
              UJELAB
            </text>
            <path d="M113 186h74" stroke="#b48a42" strokeWidth="2" />
          </>
        ) : product.sku === "DEMO-LIB" ? (
          <>
            <path
              d="m89 53 128 9v180l-128-9Z"
              fill="#254d77"
              stroke="#123556"
              strokeWidth="3"
            />
            <path d="M101 55v180" stroke="#d6ae60" strokeWidth="5" />
            <path d="m111 225 95 6" stroke="#e9e5da" strokeWidth="8" />
            <text
              x="159"
              y="135"
              textAnchor="middle"
              fill="#f3e6c9"
              fontSize="14"
              fontFamily="Montserrat, sans-serif"
            >
              MOMENTOS
            </text>
            <text
              x="159"
              y="158"
              textAnchor="middle"
              fill="#fff"
              fontSize="10"
              fontFamily="Montserrat, sans-serif"
              letterSpacing="2"
            >
              UJELAB
            </text>
          </>
        ) : product.sku === "DEMO-TAZ" ? (
          <>
            <path
              d="M203 105c69-9 66 88-5 76"
              fill="none"
              stroke="#e0d3b9"
              strokeWidth="20"
            />
            <path
              d="M82 90h121v113c0 44-121 44-121 0Z"
              fill="#fcfaf4"
              stroke="#d7d4cb"
              strokeWidth="3"
            />
            <ellipse
              cx="142"
              cy="91"
              rx="60"
              ry="13"
              fill="#e9e3d7"
              stroke="#d7d4cb"
              strokeWidth="3"
            />
            <text
              x="142"
              y="164"
              textAnchor="middle"
              fill="#21436d"
              fontSize="16"
              fontFamily="Montserrat, sans-serif"
              fontWeight="700"
            >
              UJELAB
            </text>
            <path d="M111 176h62" stroke="#d4ad60" strokeWidth="3" />
          </>
        ) : product.sku === "DEMO-GOR" ? (
          <>
            <path d="M70 172c-3-137 162-137 163 0Z" fill="#244871" />
            <path
              d="M70 172c61 3 142 0 173 15 33 24-69 34-107 9Z"
              fill="#173756"
            />
            <text
              x="151"
              y="149"
              textAnchor="middle"
              fill="#f4d58d"
              fontSize="16"
              fontFamily="Montserrat, sans-serif"
            >
              UJELAB
            </text>
          </>
        ) : (
          <>
            <circle cx="150" cy="149" r="77" fill="#d9b166" />
            <circle cx="150" cy="149" r="65" fill="#13375f" />
            <text
              x="150"
              y="146"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontFamily="Montserrat, sans-serif"
            >
              LOS AMIGOS
            </text>
            <path d="M123 163h54" stroke="#e3ba70" strokeWidth="3" />
          </>
        )}
      </svg>
    );
  return (
    <div className="shop-photo-empty">
      <ImageIcon size={34} strokeWidth={1.2} />
      <span>Imagen por agregar</span>
    </div>
  );
}
