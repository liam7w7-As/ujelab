import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Link2,
  LoaderCircle,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Access, District } from "../admin/model";
import { readableError } from "../admin/model";
import { StatusMessage } from "../auth/AuthPages";
import {
  CensusReference,
  Church,
  ChurchInput,
  ChurchSource,
  departmentNames,
  googlePlaceUrl,
  isMapsUrl,
  kindNames,
  normalizeText,
  pointFromLink,
  validPoint,
} from "./model";
import GeographyMap from "./GeographyMap";
import original from "./referencias.json";
const references = original as CensusReference[];
function empty(district: string, reference?: CensusReference): ChurchInput {
  const kind =
    reference?.types.length === 1
      ? reference.types[0] === "JUNTA MENSUAL"
        ? "junta_mensual"
        : reference.types[0] === "CONGREGACION DEPENDIENTE"
          ? "congregacion"
          : "pending"
      : "pending";
  return {
    id: "",
    district_id: district,
    name: reference?.label.slice(0, 160) ?? "",
    society_name: "",
    kind,
    department:
      reference?.departments.length === 1 &&
      departmentNames.includes(reference.departments[0])
        ? reference.departments[0]
        : "",
    municipality: "",
    address: "",
    schedule: "",
    description: "",
    latitude: null,
    longitude: null,
    maps_url: "",
    location_verified: false,
    status: "draft",
  };
}
type Props = {
  initial: Church | null;
  reference?: CensusReference;
  sources: ChurchSource[];
  districts: District[];
  access: Access;
  onClose: () => void;
  onSave: (record: ChurchInput, keys: string[]) => Promise<void>;
};
export default function ChurchEditor({
  initial,
  reference,
  sources,
  districts,
  access,
  onClose,
  onSave,
}: Props) {
  const national = access.role === "national_admin",
    initialDistrict =
      initial?.district_id ??
      (reference
        ? districts.find((d) => d.slug === reference.district_slug)?.id
        : access.district_id) ??
      districts.find((d) => d.status === "active")?.id ??
      "";
  const [form, setForm] = useState<ChurchInput>(
      initial ?? empty(initialDistrict, reference),
    ),
    [latitude, setLatitude] = useState(initial?.latitude?.toString() ?? ""),
    [longitude, setLongitude] = useState(initial?.longitude?.toString() ?? "");
  const [keys, setKeys] = useState<string[]>(
    reference
      ? [reference.key]
      : sources
          .filter((s) => s.church_id === initial?.id)
          .map((s) => s.reference_key),
  );
  const [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [linkNotice, setLinkNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const lat = latitude.trim() ? Number(latitude) : null,
    lng = longitude.trim() ? Number(longitude) : null,
    valid = validPoint(lat, lng);
  const selectedDistrict = districts.find((d) => d.id === form.district_id);
  const available = references.filter(
    (r) =>
      r.district_slug === selectedDistrict?.slug &&
      !sources.some(
        (s) => s.reference_key === r.key && s.church_id !== initial?.id,
      ),
  );
  const filtered = available.filter((r) =>
    normalizeText(r.label).includes(normalizeText(query)),
  );
  const points = useMemo(
    () =>
      valid
        ? [
            {
              id: "editor-point",
              name: form.name || "Punto por confirmar",
              latitude: lat!,
              longitude: lng!,
            },
          ]
        : [],
    [lat, lng, valid, form.name],
  );
  function update<K extends keyof ChurchInput>(key: K, value: ChurchInput[K]) {
    setForm((old) => ({
      ...old,
      [key]: value,
      ...(["name", "address", "maps_url", "district_id"].includes(key)
        ? { location_verified: false }
        : {}),
    }));
    setError("");
  }
  function coordinate(which: "lat" | "lng", value: string) {
    which === "lat" ? setLatitude(value) : setLongitude(value);
    setForm((old) => ({ ...old, location_verified: false }));
    setError("");
  }
  function choosePoint(lat: number, lng: number) {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
    setForm((old) => ({ ...old, location_verified: false }));
    setError("");
  }
  function extract() {
    const point = pointFromLink(form.maps_url);
    if (!point) {
      setLinkNotice(
        "Este enlace no contiene un punto inequívoco. Abre Google Maps, copia la latitud y la longitud del lugar y complétalas aquí.",
      );
      return;
    }
    choosePoint(...point);
    if (!isMapsUrl(form.maps_url)) setForm((old) => ({ ...old, maps_url: "" }));
    setLinkNotice(
      "Coordenadas extraídas. Revisa el punto y confirma que corresponde a la iglesia.",
    );
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!selectedDistrict)
        throw new Error("Selecciona el distrito de la iglesia.");
      if ((latitude.trim() || longitude.trim()) && !valid)
        throw new Error("Completa ambas coordenadas en el área de Bolivia.");
      if (!isMapsUrl(form.maps_url))
        throw new Error("Usa un enlace HTTPS válido de Google Maps.");
      if (
        form.status === "published" &&
        (!valid || !form.location_verified || !form.department)
      )
        throw new Error(
          "Para publicar, completa el departamento y confirma las coordenadas de la iglesia.",
        );
      if (form.status === "published" && selectedDistrict.status !== "active")
        throw new Error("Activa el distrito antes de publicar sus iglesias.");
      await onSave({ ...form, latitude: lat, longitude: lng }, keys);
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="church-editor"
      aria-labelledby="church-editor-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.currentTarget === e.target && !busy) onClose();
      }}
    >
      <div className="church-editor-heading">
        <div>
          <span className="admin-kicker">DIRECTORIO DE IGLESIAS</span>
          <h2 id="church-editor-heading">
            {initial ? "Editar ficha de iglesia" : "Crear ficha de iglesia"}
          </h2>
          <p>
            Completa la información y confirma el punto cuando dispongas de la
            ubicación real.
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Cerrar ficha de edición"
          disabled={busy}
        >
          <X size={21} />
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="church-editor-grid">
          <div className="church-editor-fields">
            <h3>
              <span>01</span>Identidad de la iglesia
            </h3>
            <label className="account-field">
              <span>Nombre de la iglesia</span>
              <input
                autoFocus
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                minLength={2}
                maxLength={160}
                required
                autoComplete="off"
              />
            </label>
            {reference && (
              <p className="church-field-help">
                Revisa el nombre original del censo antes de publicar la ficha.
                Puedes completar la sociedad por separado.
              </p>
            )}
            <label className="account-field">
              <span>
                Sociedad de jóvenes <small>Opcional</small>
              </span>
              <input
                value={form.society_name}
                onChange={(e) => update("society_name", e.target.value)}
                maxLength={160}
              />
            </label>
            <div className="admin-form-grid">
              <label className="account-field">
                <span>Distrito</span>
                <select
                  aria-label="Distrito de la iglesia"
                  value={form.district_id}
                  onChange={(e) => {
                    update("district_id", e.target.value);
                    setKeys([]);
                  }}
                  required
                  disabled={!national}
                >
                  <option value="">Selecciona un distrito</option>
                  {districts
                    .filter(
                      (d) =>
                        (national || d.id === access.district_id) &&
                        (d.status !== "archived" ||
                          d.id === initial?.district_id),
                    )
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                        {d.status === "planned" ? " · Previsto" : ""}
                      </option>
                    ))}
                </select>
              </label>
              <label className="account-field">
                <span>Tipo de organización</span>
                <select
                  aria-label="Organización de la iglesia"
                  value={form.kind}
                  onChange={(e) =>
                    update("kind", e.target.value as ChurchInput["kind"])
                  }
                >
                  {Object.entries(kindNames).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <h3>
              <span>02</span>Dirección y comunidad
            </h3>
            <div className="admin-form-grid">
              <label className="account-field">
                <span>Departamento</span>
                <select
                  aria-label="Departamento de la iglesia"
                  value={form.department}
                  onChange={(e) => update("department", e.target.value)}
                  required={form.status === "published"}
                >
                  <option value="">Por confirmar</option>
                  {departmentNames.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className="account-field">
                <span>Municipio o localidad</span>
                <input
                  value={form.municipality}
                  onChange={(e) => update("municipality", e.target.value)}
                  maxLength={120}
                />
              </label>
            </div>
            <label className="account-field">
              <span>Dirección o referencia para llegar</span>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                maxLength={500}
              />
            </label>
            <label className="account-field">
              <span>Reuniones y horarios</span>
              <textarea
                rows={2}
                value={form.schedule}
                onChange={(e) => update("schedule", e.target.value)}
                maxLength={1000}
                placeholder="Días y horarios confirmados por la iglesia."
              />
            </label>
            <label className="account-field">
              <span>
                Información de la comunidad <small>Opcional</small>
              </span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                maxLength={2000}
              />
            </label>
            <h3>
              <span>03</span>Referencias del censo
            </h3>
            <p className="church-field-help">
              Si varias formas de escritura corresponden a esta misma iglesia,
              selecciónalas aquí. Se conservará el texto original del censo.
            </p>
            <label className="church-ref-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar otra referencia…"
                aria-label="Buscar referencias para vincular"
              />
            </label>
            <div className="church-reference-picker">
              {filtered.map((r) => (
                <label key={r.key}>
                  <input
                    type="checkbox"
                    checked={keys.includes(r.key)}
                    onChange={(e) =>
                      setKeys((old) =>
                        e.target.checked
                          ? [...old, r.key]
                          : old.filter((key) => key !== r.key),
                      )
                    }
                  />
                  <span>{r.label}</span>
                </label>
              ))}
              {!filtered.length && (
                <p>No hay referencias disponibles con esta búsqueda.</p>
              )}
            </div>
            <span className="church-field-help">
              {keys.length} referencia(s) vinculada(s) a esta ficha.
            </span>
          </div>
          <div className="church-editor-location">
            <h3>
              <span>04</span>Ubicación en el mapa
            </h3>
            <div className="church-coordinate-note">
              <MapPin size={19} />
              <p>
                Guarda un borrador mientras el punto esté pendiente. Para
                publicarlo, sus coordenadas deben estar confirmadas.
              </p>
            </div>
            <label className="account-field">
              <span>
                Enlace de Google Maps <small>Opcional</small>
              </span>
              <input
                type="url"
                value={form.maps_url}
                onChange={(e) => {
                  update("maps_url", e.target.value);
                  setLinkNotice("");
                }}
                maxLength={2048}
                placeholder="https://maps.app.goo.gl/…"
              />
            </label>
            <button
              type="button"
              className="church-extract"
              onClick={extract}
              disabled={!form.maps_url}
            >
              <Link2 size={14} />
              Extraer coordenadas del enlace
            </button>
            {linkNotice && (
              <p className="church-link-notice" role="status">
                {linkNotice}
              </p>
            )}
            <div className="admin-form-grid">
              <label className="account-field">
                <span>Latitud</span>
                <input
                  type="number"
                  min={-24}
                  max={-9}
                  step="any"
                  value={latitude}
                  onChange={(e) => coordinate("lat", e.target.value)}
                  placeholder="-16.500000"
                />
              </label>
              <label className="account-field">
                <span>Longitud</span>
                <input
                  type="number"
                  min={-70.5}
                  max={-57}
                  step="any"
                  value={longitude}
                  onChange={(e) => coordinate("lng", e.target.value)}
                  placeholder="-68.150000"
                />
              </label>
            </div>
            <GeographyMap
              compact
              points={points}
              selected={valid ? "editor-point" : undefined}
              onPoint={choosePoint}
            />
            {valid && (
              <a
                className="church-check-map"
                href={googlePlaceUrl({ latitude: lat, longitude: lng })}
                target="_blank"
                rel="noopener noreferrer"
              >
                Revisar este punto en Google Maps
                <ArrowUpRight size={14} />
              </a>
            )}
            <label
              className={"church-verify-check" + (!valid ? " is-disabled" : "")}
            >
              <input
                type="checkbox"
                aria-label="Confirmar ubicación de la iglesia"
                checked={form.location_verified}
                disabled={!valid}
                onChange={(e) => update("location_verified", e.target.checked)}
              />
              <ShieldCheck size={20} />
              <span>
                Confirmo que este punto corresponde a la iglesia.
                <small>
                  La ubicación será visible para todos cuando publiques la
                  ficha.
                </small>
              </span>
            </label>
            <label className="account-field church-publication">
              <span>Estado de la ficha</span>
              <select
                aria-label="Estado de la iglesia"
                value={form.status}
                onChange={(e) =>
                  update("status", e.target.value as ChurchInput["status"])
                }
              >
                <option value="draft">Borrador · Pendiente de completar</option>
                <option value="published">
                  Publicado · Visible en el directorio
                </option>
                <option value="archived">
                  Archivado · Retirado del directorio
                </option>
              </select>
            </label>
          </div>
        </div>
        <div className="church-editor-footer">
          {error && <StatusMessage error>{error}</StatusMessage>}
          <p>
            Los borradores quedan disponibles para tu distrito y la
            administración nacional.
          </p>
          <div>
            <button type="button" onClick={onClose} disabled={busy}>
              Cancelar
            </button>
            <button className="admin-primary" type="submit" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Check size={16} />
              )}
              Guardar ficha
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
