import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Church,
  Download,
  FileCheck2,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Settings2,
} from "lucide-react";
import type { Access, District } from "../admin/model";
import { readableError } from "../admin/model";
import { StatusMessage } from "../auth/AuthPages";
import { pageHref } from "../navigation";
import { churchSetupMissing } from "./api";
import {
  CensusReference,
  Church as ChurchRecord,
  ChurchAdminApi,
  ChurchDataset,
  churchStatusNames,
  downloadCsv,
  kindNames,
  normalizeText,
  validPoint,
} from "./model";
import source from "./referencias.json";
import ChurchEditor from "./ChurchEditor";
const references = source as CensusReference[];
type Props = {
  api: ChurchAdminApi;
  access: Access;
  districts: District[];
  demo: boolean;
  onChanged: () => Promise<void>;
};
export default function ChurchAdmin({
  api,
  access,
  districts,
  demo,
  onChanged,
}: Props) {
  const [dataset, setDataset] = useState<ChurchDataset | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [setup, setSetup] = useState(false),
    [notice, setNotice] = useState("");
  const [view, setView] = useState<"references" | "records">("references"),
    [query, setQuery] = useState(""),
    [districtFilter, setDistrictFilter] = useState(""),
    [status, setStatus] = useState(""),
    [limit, setLimit] = useState(24);
  const [editor, setEditor] = useState<{
    church: ChurchRecord | null;
    reference?: CensusReference;
  } | null>(null);
  const national = access.role === "national_admin",
    allowedDistricts = districts.filter(
      (d) => national || d.id === access.district_id,
    ),
    districtSlugs = new Set(allowedDistricts.map((d) => d.slug));
  async function reload() {
    setLoading(true);
    setError("");
    setSetup(false);
    try {
      setDataset(await api.load());
    } catch (e) {
      if (churchSetupMissing(e)) setSetup(true);
      else setError(readableError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void reload();
  }, [api]);
  useEffect(() => {
    setLimit(24);
  }, [view, query, districtFilter, status]);
  const bound = useMemo(
    () => new Set(dataset?.sources.map((s) => s.reference_key) ?? []),
    [dataset],
  );
  const scopeRefs = references.filter((r) =>
      districtSlugs.has(r.district_slug),
    ),
    pending = scopeRefs.filter((r) => !bound.has(r.key));
  const referenceResults = pending.filter(
    (r) =>
      (!districtFilter || r.district_slug === districtFilter) &&
      normalizeText(r.label + " " + r.district_name).includes(
        normalizeText(query),
      ),
  );
  const churches = (dataset?.churches ?? []).filter(
    (c) =>
      (national || c.district_id === access.district_id) &&
      (!districtFilter ||
        districts.find((d) => d.id === c.district_id)?.slug ===
          districtFilter) &&
      (!status ||
        (status === "unlocated"
          ? !validPoint(c.latitude, c.longitude)
          : c.status === status)) &&
      normalizeText(
        [
          c.name,
          c.society_name,
          c.municipality,
          ...(dataset?.sources
            .filter((s) => s.church_id === c.id)
            .map(
              (s) => references.find((r) => r.key === s.reference_key)?.label,
            ) ?? []),
        ].join(" "),
      ).includes(normalizeText(query)),
  );
  function exportPending() {
    downloadCsv("UJELAB-ubicaciones-pendientes.csv", [
      [
        "Referencia del censo",
        "Distrito",
        "Departamento declarado",
        "Nombre de iglesia confirmado",
        "Sociedad de jóvenes",
        "Municipio",
        "Dirección",
        "Latitud",
        "Longitud",
        "Enlace Google Maps",
        "Horarios",
        "Identificador de referencia",
      ],
      ...referenceResults.map((r) => [
        r.label,
        r.district_name,
        r.departments.join(" / "),
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        r.key,
      ]),
    ]);
  }
  return (
    <div className="church-admin">
      <div className="church-admin-top">
        <div>
          <span className="admin-kicker">CADA IGLESIA TIENE SU LUGAR</span>
          <h2>Construyamos el directorio.</h2>
          <p>
            Completa las fichas y publica únicamente los puntos que hayas
            confirmado.
          </p>
        </div>
        <a
          href={pageHref(demo ? "demo-iglesias" : "iglesias")}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver directorio
          <ArrowUpRight size={15} />
        </a>
      </div>
      {setup ? (
        <section className="admin-info church-setup">
          <MapPin size={24} />
          <div>
            <strong>El módulo de iglesias está listo para activar.</strong>
            <p>
              Ejecuta una vez la consulta{" "}
              <code>202612150002_ujelab_churches.sql</code> en el proyecto de
              UJELAB. Después vuelve a comprobar la conexión.
            </p>
            <button onClick={reload}>
              Comprobar activación
              <RefreshCw size={14} />
            </button>
          </div>
        </section>
      ) : error ? (
        <StatusMessage error>{error}</StatusMessage>
      ) : loading && !dataset ? (
        <div className="admin-loading" role="status">
          <LoaderCircle className="spin" size={23} />
          Cargando directorio…
        </div>
      ) : (
        dataset && (
          <>
            <div className="church-admin-stats">
              <article>
                <Church size={18} />
                <strong>{dataset.churches.length}</strong>
                <span>Fichas de iglesias</span>
              </article>
              <article>
                <FileCheck2 size={18} />
                <strong>
                  {
                    dataset.churches.filter((c) => c.status === "published")
                      .length
                  }
                </strong>
                <span>Publicadas</span>
              </article>
              <article>
                <MapPin size={18} />
                <strong>{pending.length}</strong>
                <span>Referencias por revisar</span>
              </article>
            </div>
            {notice && (
              <StatusMessage>
                <Check size={15} />
                {notice}
              </StatusMessage>
            )}
            <div className="church-admin-intro">
              <MapPin size={21} />
              <p>
                El censo contiene nombres de iglesias y sociedades con distintas
                formas de escritura. Puedes vincular varias referencias a una
                sola ficha, conservando su texto original.
              </p>
            </div>
            <div className="church-admin-actions">
              <div className="church-admin-tabs">
                <button
                  aria-pressed={view === "references"}
                  onClick={() => setView("references")}
                >
                  Por completar<span>{pending.length}</span>
                </button>
                <button
                  aria-pressed={view === "records"}
                  onClick={() => setView("records")}
                >
                  Fichas creadas<span>{dataset.churches.length}</span>
                </button>
              </div>
              <div>
                {view === "references" && (
                  <button
                    className="church-export"
                    onClick={exportPending}
                    disabled={!referenceResults.length}
                  >
                    <Download size={14} />
                    Descargar pendientes
                  </button>
                )}
                <button
                  className="admin-primary"
                  onClick={() => setEditor({ church: null })}
                >
                  <Plus size={15} />
                  Nueva iglesia
                </button>
              </div>
            </div>
            <div className="admin-toolbar">
              <label className="admin-search">
                <Search size={16} />
                <input
                  aria-label="Buscar iglesias y referencias"
                  placeholder="Buscar iglesia, sociedad o municipio…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {national && (
                <select
                  value={districtFilter}
                  aria-label="Filtrar iglesias por distrito"
                  onChange={(e) => setDistrictFilter(e.target.value)}
                >
                  <option value="">Todos los distritos</option>
                  {allowedDistricts.map((d) => (
                    <option value={d.slug} key={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
              {view === "records" && (
                <select
                  value={status}
                  aria-label="Filtrar fichas por estado"
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  <option value="draft">Borradores</option>
                  <option value="published">Publicadas</option>
                  <option value="archived">Archivadas</option>
                  <option value="unlocated">Sin coordenadas</option>
                </select>
              )}
              <button
                className="admin-refresh"
                onClick={reload}
                aria-label="Actualizar iglesias"
              >
                <RefreshCw size={14} />
              </button>
            </div>
            {view === "references" ? (
              <div className="church-admin-references">
                {referenceResults.slice(0, limit).map((r) => (
                  <article key={r.key}>
                    <span className="church-card-symbol">
                      <Church size={18} />
                    </span>
                    <div>
                      <span>
                        {r.district_name} · {r.departments.join(" / ")}
                      </span>
                      <h3>{r.label}</h3>
                      <small>
                        <MapPin size={11} />
                        Nombre y ubicación por verificar
                      </small>
                    </div>
                    <button
                      onClick={() => setEditor({ church: null, reference: r })}
                      aria-label={"Completar referencia " + r.label}
                    >
                      Completar
                      <ArrowUpRight size={14} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="church-admin-records">
                {churches.slice(0, limit).map((c) => (
                  <article key={c.id}>
                    <div className="church-admin-record-top">
                      <span className="church-card-symbol">
                        <Church size={20} />
                      </span>
                      <span className={"admin-badge status-" + c.status}>
                        {churchStatusNames[c.status]}
                      </span>
                    </div>
                    <span className="church-admin-record-district">
                      {districts.find((d) => d.id === c.district_id)?.name}
                    </span>
                    <h3>{c.name}</h3>
                    <p>{c.society_name || kindNames[c.kind]}</p>
                    <div
                      className={
                        "church-admin-location" +
                        (c.location_verified ? " is-verified" : "")
                      }
                    >
                      <MapPin size={13} />
                      {c.location_verified
                        ? "Ubicación confirmada"
                        : validPoint(c.latitude, c.longitude)
                          ? "Punto pendiente de confirmar"
                          : "Sin coordenadas"}
                    </div>
                    <button onClick={() => setEditor({ church: c })}>
                      <Settings2 size={14} />
                      Editar ficha
                      <ArrowUpRight size={14} />
                    </button>
                  </article>
                ))}
              </div>
            )}
            {!(view === "references" ? referenceResults : churches).length && (
              <p className="admin-empty">
                {query || status || districtFilter
                  ? "No se encontraron resultados con esta selección."
                  : view === "records"
                    ? "Las fichas aparecerán al completar una referencia o agregar una iglesia."
                    : "Todas las referencias de este ámbito están vinculadas a fichas."}
              </p>
            )}
            {(view === "references" ? referenceResults : churches).length >
              limit && (
              <button
                className="church-admin-more"
                onClick={() => setLimit((n) => n + 30)}
              >
                Mostrar más
                <span>
                  {limit} de{" "}
                  {(view === "references" ? referenceResults : churches).length}
                </span>
              </button>
            )}
          </>
        )
      )}
      {editor && dataset && (
        <ChurchEditor
          key={editor.church?.id ?? editor.reference?.key ?? "new"}
          initial={editor.church}
          reference={editor.reference}
          sources={dataset.sources}
          districts={districts}
          access={access}
          onClose={() => setEditor(null)}
          onSave={async (record, keys) => {
            await api.save(record, keys);
            setEditor(null);
            setNotice(
              record.status === "published"
                ? "Ficha publicada con su ubicación confirmada."
                : record.status === "archived"
                  ? "Ficha archivada y retirada del directorio."
                  : "Borrador guardado. Puedes completar la ubicación más adelante.",
            );
            await reload();
            await onChanged();
          }}
        />
      )}
    </div>
  );
}
