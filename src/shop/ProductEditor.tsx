import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Save, X } from "lucide-react";
import {
  Category,
  Product,
  ProductInput,
  ShopApi,
  parsePrice,
  validImageUrl,
} from "./model";
import { readableError } from "../admin/model";
import ProductVisual from "./Visual";
export default function ProductEditor({
  initial,
  categories,
  api,
  demo,
  close,
  saved,
}: {
  initial: Product | null;
  categories: Category[];
  api: ShopApi;
  demo: boolean;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [p, setP] = useState<ProductInput>(
      initial ?? {
        id: "",
        category_id: null,
        name: "",
        sku: "",
        description: "",
        price_cents: 0,
        stock: 0,
        image_url: "",
        featured: false,
        status: "draft",
      },
    ),
    [price, setPrice] = useState(
      initial ? (initial.price_cents / 100).toFixed(2) : "",
    ),
    [stock, setStock] = useState(String(initial?.stock ?? 0)),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cents = parsePrice(price);
    setError("");
    if (cents === null || !/^\d+$/.test(stock)) {
      setError("Revisa el precio y las unidades disponibles.");
      return;
    }
    if (
      !validImageUrl(p.image_url) &&
      !(demo && /^data:image\/(png|jpeg|webp);base64,/.test(p.image_url))
    ) {
      setError(
        "Usa una imagen con dirección HTTPS o súbela desde tu dispositivo.",
      );
      return;
    }
    setBusy(true);
    try {
      await api.saveProduct({ ...p, price_cents: cents, stock: Number(stock) });
      await saved();
      close();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      setP((p) => ({ ...p, image_url: "" }));
      const image_url = await api.upload(file);
      setP((p) => ({ ...p, image_url }));
    } catch (e) {
      setError(readableError(e));
    } finally {
      setUploading(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="shop-editor-dialog"
      aria-labelledby="shop-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy && !uploading) close();
      }}
    >
      <header>
        <div>
          <span className="shop-kicker">UJELAB Shop</span>
          <h2 id="shop-editor-title">
            {initial ? "Editar producto" : "Nuevo producto"}
          </h2>
        </div>
        <button
          aria-label="Cerrar edición de producto"
          disabled={busy || uploading}
          onClick={close}
        >
          <X size={21} />
        </button>
      </header>
      <form className="shop-form" onSubmit={submit}>
        {error && (
          <p role="alert" className="shop-alert error">
            {error}
          </p>
        )}
        <div className="shop-product-editor-grid">
          <div>
            <label>
              Nombre del producto
              <input
                required
                minLength={2}
                maxLength={120}
                value={p.name}
                onChange={(e) => setP({ ...p, name: e.target.value })}
              />
            </label>
            <div className="shop-fields-two">
              <label>
                Código / SKU
                <input
                  maxLength={40}
                  placeholder="Se genera si lo dejas vacío"
                  value={p.sku}
                  onChange={(e) => setP({ ...p, sku: e.target.value })}
                />
              </label>
              <label>
                Categoría
                <select
                  value={p.category_id ?? ""}
                  onChange={(e) =>
                    setP({ ...p, category_id: e.target.value || null })
                  }
                >
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {!c.active ? " · Inactiva" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Descripción
              <textarea
                rows={4}
                maxLength={3000}
                value={p.description}
                onChange={(e) => setP({ ...p, description: e.target.value })}
              />
            </label>
            <div className="shop-fields-two">
              <label>
                Precio en bolivianos
                <input
                  required
                  inputMode="decimal"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
              <label>
                Unidades disponibles
                <input
                  required
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </label>
            </div>
            <p className="shop-field-help">
              Las existencias se descuentan cuando confirmas un pedido. Cada
              código representa un producto o presentación.
            </p>
            <div className="shop-fields-two">
              <label>
                Estado del producto
                <select
                  value={p.status}
                  onChange={(e) =>
                    setP({ ...p, status: e.target.value as Product["status"] })
                  }
                >
                  <option value="draft">Borrador</option>
                  <option value="published">Publicado</option>
                  <option value="archived">Archivado</option>
                </select>
              </label>
              <label className="shop-check-label">
                <input
                  type="checkbox"
                  checked={p.featured}
                  onChange={(e) => setP({ ...p, featured: e.target.checked })}
                />
                Destacado en el catálogo
              </label>
            </div>
          </div>
          <div>
            <div className="shop-editor-preview">
              <ProductVisual product={p} demo={demo} />
            </div>
            <label className="shop-upload-label">
              <ImagePlus size={18} />
              {uploading ? "Subiendo imagen…" : "Subir fotografía"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading || busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void upload(file);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="shop-field-help">
              {demo
                ? "JPG, PNG o WebP · hasta 500 KB en la demostración"
                : "JPG, PNG o WebP · hasta 3 MB"}
            </p>
            <label>
              Dirección de imagen <span>Opcional</span>
              <input
                type="url"
                value={p.image_url.startsWith("data:") ? "" : p.image_url}
                placeholder="https://…"
                onChange={(e) => setP({ ...p, image_url: e.target.value })}
              />
            </label>
            {p.image_url && (
              <button
                type="button"
                className="shop-text-button"
                onClick={() => setP({ ...p, image_url: "" })}
              >
                Quitar imagen de la ficha
              </button>
            )}
          </div>
        </div>
        <footer>
          <button
            type="button"
            className="shop-secondary"
            disabled={busy || uploading}
            onClick={close}
          >
            Cancelar
          </button>
          <button className="shop-primary" disabled={busy || uploading}>
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <Save size={16} />
            )}
            Guardar producto
          </button>
        </footer>
      </form>
    </dialog>
  );
}
