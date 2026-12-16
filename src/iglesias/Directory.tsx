"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Church,
  Download,
  Filter,
  Layers,
  MapPin,
  Search,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { pageHref } from "../navigation";
import {
  ChurchFilters,
  CensusReference,
  departmentNames,
  kindNames,
  matchesChurch,
  matchesReference,
  validPoint,
  downloadCsv,
} from "./model";
import source from "./referencias.json";
import {
  initialFilters,
  readChurchFilters,
  useDirectory,
  writeChurchFilters,
} from "./useDirectory";
import GeographyMap from "./GeographyMap";
import DirectoryDetails from "./DirectoryDetails";

const references = source as CensusReference[];
export default function ChurchDirectory({ demo = false }: { demo?: boolean }) {
  const data = useDirectory(demo),
    [filters, setFilters] = useState<ChurchFilters>(initialFilters),
    [selected, setSelected] = useState(""),
    [selectedReference, setSelectedReference] =
      useState<CensusReference | null>(null);
  const [queryReady, setQueryReady] = useState(false),
    [copied, setCopied] = useState(false),
    [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    const read = () => {
      setFilters(readChurchFilters(window.location.search));
      setSelected(
        new URLSearchParams(window.location.search).get("iglesia") ?? "",
      );
      setQueryReady(true);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    if (queryReady)
      window.history.replaceState(
        {},
        "",
        window.location.pathname +
          writeChurchFilters(filters, selected) +
          window.location.hash,
      );
  }, [filters, selected, queryReady]);
  const claimed = useMemo(
    () => new Set(data.churches.flatMap((c) => c.reference_keys)),
    [data.churches],
  );
  const pending = useMemo(
    () => references.filter((r) => !claimed.has(r.key)),
    [claimed],
  );
  const churchResults = useMemo(
    () => data.churches.filter((c) => matchesChurch(c, filters)),
    [data.churches, filters],
  );
  const refResults = useMemo(
    () => pending.filter((r) => matchesReference(r, filters)),
    [pending, filters],
  );
  const districtOptions = useMemo(() => {
    const options = new Map(
      references.map((r) => [
        r.district_slug,
        { name: r.district_name, slug: r.district_slug },
      ]),
    );
    data.districts.forEach((d) => {
      if (d.status !== "archived") options.set(d.slug, d);
    });
    return [...options.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "es"),
    );
  }, [data.districts]);
  const selectedChurch = data.churches.find((c) => c.id === selected);
  const adminLink = pageHref(demo ? "demo" : "admin", "?seccion=iglesias");
  const points = useMemo(
    () =>
      churchResults
        .filter((c) => validPoint(c.latitude, c.longitude))
        .map((c) => ({
          id: c.id,
          name: c.name,
          latitude: c.latitude!,
          longitude: c.longitude!,
        })),
    [churchResults],
  );
  const [limit, setLimit] = useState(18);
  useEffect(() => {
    setLimit(18);
  }, [filters]);
  const results = filters.view === "verified" ? churchResults : refResults;
  function setFilter<K extends keyof ChurchFilters>(
    key: K,
    value: ChurchFilters[K],
  ) {
    setFilters((old) => ({ ...old, [key]: value }));
    setShareUrl("");
    setCopied(false);
  }
  async function share() {
    const url = new URL(window.location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setShareUrl(url);
    }
  }
  function exportDirectory() {
    downloadCsv("UJELAB-directorio-iglesias.csv", [
      [
        "Iglesia",
        "Sociedad juvenil",
        "Distrito",
        "Departamento",
        "Municipio",
        "Dirección",
        "Horarios",
        "Latitud",
        "Longitud",
      ],
      ...churchResults.map((c) => [
        c.name,
        c.society_name,
        c.district_name,
        c.department,
        c.municipality,
        c.address,
        c.schedule,
        c.latitude,
        c.longitude,
      ]),
    ]);
  }
  function chooseChurch(id: string) {
    setSelected(id);
    setSelectedReference(null);
  }
  const filtered = !!(
    filters.query ||
    filters.district ||
    filters.department ||
    filters.kind
  );
  return (
    <div className="church-page" id="inicio">
      <SiteHeader page="iglesias" />
      <main id="contenido" tabIndex={-1}>
        {demo && (
          <div className="church-demo-banner">
            Demostración · Las fichas y ubicaciones de esta vista son de prueba.{" "}
            <a href={pageHref("demo", "?seccion=iglesias")}>Volver al panel</a>
          </div>
        )}
        <section className="church-hero">
          <div className="wrap church-hero-grid">
            <div>
              <span className="church-eyebrow">
                <span />
                NUESTRA FE TIENE UN LUGAR
              </span>
              <h1>
                Encuentra una
                <br />
                <em>comunidad Los Amigos.</em>
              </h1>
              <p>
                Un directorio para acercarnos, conocer nuestras iglesias y
                acompañar a la juventud en cada distrito de Bolivia.
              </p>
              <a href="#directorio">
                Explorar el directorio
                <ArrowRight size={17} />
              </a>
            </div>
            <div className="church-hero-summary">
              <span className="church-hero-icon">
                <Church size={32} />
              </span>
              <span>CONSTRUIMOS ESTE MAPA JUNTOS</span>
              <div>
                <strong>
                  {data.status === "ready" ? data.churches.length : "—"}
                </strong>
                <p>
                  {data.churches.length === 1 && data.status === "ready"
                    ? "ubicación verificada"
                    : "ubicaciones verificadas"}
                </p>
              </div>
              <div className="church-hero-foot">
                <span>{districtOptions.length} distritos</span>
                <i />
                <span>{references.length} referencias</span>
              </div>
            </div>
          </div>
        </section>
        <section className="wrap church-workspace" id="directorio">
          <div className="church-workspace-heading">
            <div>
              <span className="church-eyebrow">DIRECTORIO NACIONAL</span>
              <h2>Más cerca de nuestra comunidad.</h2>
              <p>
                Cada punto corresponde a una ubicación confirmada por sus
                responsables.
              </p>
            </div>
            <div className="church-heading-actions">
              <button
                onClick={share}
                aria-label={copied ? "Enlace copiado" : "Compartir"}
              >
                {copied ? <Check size={16} /> : <Share2 size={16} />}
                <span>{copied ? "Enlace copiado" : "Compartir"}</span>
              </button>
              {data.status === "ready" && churchResults.length > 0 && (
                <button
                  onClick={exportDirectory}
                  aria-label="Descargar directorio"
                >
                  <Download size={16} />
                  <span>Descargar</span>
                </button>
              )}
            </div>
          </div>
          {shareUrl && (
            <label className="church-share-field">
              Copia el enlace de esta consulta
              <input
                readOnly
                aria-label="Enlace del directorio"
                value={shareUrl}
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
          <div className="church-filters">
            <label className="church-search">
              <Search size={18} />
              <input
                type="search"
                maxLength={180}
                placeholder="Buscar iglesia, sociedad o municipio…"
                aria-label="Buscar en el directorio"
                value={filters.query}
                onChange={(e) => setFilter("query", e.target.value)}
              />
            </label>
            <label>
              <span>Distrito</span>
              <select
                aria-label="Distrito del directorio"
                value={filters.district}
                onChange={(e) => setFilter("district", e.target.value)}
              >
                <option value="">Todos los distritos</option>
                {districtOptions.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Departamento</span>
              <select
                aria-label="Departamento del directorio"
                value={filters.department}
                onChange={(e) => setFilter("department", e.target.value)}
              >
                <option value="">Todos los departamentos</option>
                {departmentNames.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Organización</span>
              <select
                aria-label="Tipo de iglesia"
                value={filters.kind}
                onChange={(e) => setFilter("kind", e.target.value)}
              >
                <option value="">Todas</option>
                <option value="junta_mensual">Junta Mensual</option>
                <option value="congregacion">Congregación dependiente</option>
              </select>
            </label>
          </div>
          {filtered && (
            <div className="church-active-filters">
              <Filter size={13} />
              <span>Consulta filtrada</span>
              <button
                onClick={() =>
                  setFilters({ ...initialFilters, view: filters.view })
                }
              >
                Restablecer filtros
                <X size={13} />
              </button>
            </div>
          )}
          <div className="church-layout">
            <section
              className="church-list-panel"
              aria-label="Resultados del directorio"
            >
              <div className="church-list-tabs">
                <button
                  aria-pressed={filters.view === "references"}
                  onClick={() => setFilter("view", "references")}
                >
                  Referencias del censo<span>{pending.length}</span>
                </button>
                <button
                  aria-pressed={filters.view === "verified"}
                  onClick={() => setFilter("view", "verified")}
                >
                  Verificadas
                  <span>
                    {data.status === "ready" ? data.churches.length : "—"}
                  </span>
                </button>
              </div>
              <div className="church-list-intro">
                <strong>
                  {filters.view === "references"
                    ? "Por confirmar con los distritos"
                    : "Ubicaciones verificadas"}
                </strong>
                <span>
                  {results.length}{" "}
                  {filters.view === "references"
                    ? results.length === 1
                      ? "referencia"
                      : "referencias"
                    : results.length === 1
                      ? "ficha"
                      : "fichas"}
                  {filtered ? " en esta consulta" : ""}
                </span>
                <p>
                  {filters.view === "references"
                    ? "Los nombres conservan la escritura del censo y pueden referirse a la misma iglesia."
                    : "Consulta sus horarios, su dirección y cómo llegar."}
                </p>
              </div>
              {data.status === "error" && filters.view === "verified" && (
                <div className="church-empty">
                  <Layers size={25} />
                  <h3>No pudimos cargar el directorio.</h3>
                  <p>
                    Vuelve a intentarlo en un momento. Puedes seguir consultando
                    las referencias del censo.
                  </p>
                  <button onClick={data.reload}>Volver a intentar</button>
                </div>
              )}
              <div className="church-result-list">
                {filters.view === "references"
                  ? refResults.slice(0, limit).map((r) => (
                      <article key={r.key} className="church-reference-card">
                        <span className="church-card-symbol">
                          <Church size={19} />
                        </span>
                        <div>
                          <span className="church-card-kicker">
                            REFERENCIA · {r.district_name}
                          </span>
                          <h3>{r.label}</h3>
                          <div className="church-card-status">
                            <MapPin size={12} />
                            Ubicación pendiente
                          </div>
                          <button
                            onClick={() => {
                              setSelectedReference(r);
                              setSelected("");
                            }}
                            aria-label={"Consultar referencia " + r.label}
                          >
                            Consultar referencia
                            <ArrowUpRight size={14} />
                          </button>
                        </div>
                      </article>
                    ))
                  : churchResults.slice(0, limit).map((c) => (
                      <article
                        key={c.id}
                        className="church-reference-card is-published"
                      >
                        <span className="church-card-symbol">
                          <Church size={20} />
                        </span>
                        <div>
                          <span className="church-card-kicker">
                            {c.district_name} · {kindNames[c.kind]}
                          </span>
                          <h3>{c.name}</h3>
                          {c.society_name && <p>{c.society_name}</p>}
                          <p className="church-card-location">
                            <MapPin size={12} />
                            {[c.municipality, c.department]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          <button onClick={() => chooseChurch(c.id)}>
                            Ver ficha y cómo llegar
                            <ArrowRight size={14} />
                          </button>
                        </div>
                        <ShieldCheck className="church-card-check" size={17} />
                      </article>
                    ))}
              </div>
              {!results.length && data.status !== "error" && (
                <div className="church-empty">
                  <MapPin size={27} />
                  <h3>
                    {filtered
                      ? "No hay resultados con estos filtros."
                      : "Estamos confirmando las ubicaciones."}
                  </h3>
                  <p>
                    {filtered
                      ? "Prueba otro nombre o amplía la selección."
                      : "Cada distrito podrá completar las fichas y verificar los puntos de sus iglesias."}
                  </p>
                  {filtered ? (
                    <button
                      onClick={() =>
                        setFilters({ ...initialFilters, view: filters.view })
                      }
                    >
                      Limpiar filtros
                    </button>
                  ) : (
                    <button onClick={() => setFilter("view", "references")}>
                      Ver referencias del censo
                    </button>
                  )}
                </div>
              )}
              {results.length > limit && (
                <button
                  className="church-show-more"
                  onClick={() => setLimit((value) => value + 24)}
                >
                  Mostrar más resultados
                  <span>
                    {Math.min(limit, results.length)} de {results.length}
                  </span>
                </button>
              )}
            </section>
            <aside className="church-map-column">
              <div className="church-map-title">
                <span>
                  <span className="church-map-status-dot" />
                  MAPA DE BOLIVIA
                </span>
                <span>
                  {points.length} {points.length === 1 ? "punto" : "puntos"} en
                  esta consulta
                </span>
              </div>
              <GeographyMap
                points={points}
                selected={selected}
                department={filters.department}
                onSelect={chooseChurch}
                onDepartment={(name) =>
                  setFilter(
                    "department",
                    filters.department === name ? "" : name,
                  )
                }
              />
              <div className="church-map-legend">
                <span>
                  <i />
                  Ubicación confirmada
                </span>
                <span>Referencias pendientes · sin punto asignado</span>
              </div>
              <div className="church-complete-card">
                <MapPin size={21} />
                <div>
                  <strong>Tu distrito ayuda a completar el mapa.</strong>
                  <p>
                    Verifiquemos juntos los nombres, las direcciones y las
                    ubicaciones.
                  </p>
                </div>
                <a
                  href={adminLink}
                  aria-label="Completar ubicaciones desde la administración"
                >
                  <ArrowUpRight size={19} />
                </a>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
      {(selectedChurch || selectedReference) && (
        <DirectoryDetails
          key={selectedChurch?.id ?? selectedReference!.key}
          church={selectedChurch}
          reference={selectedReference ?? undefined}
          onClose={() => {
            setSelected("");
            setSelectedReference(null);
          }}
          adminLink={adminLink}
        />
      )}
      {selected && !selectedChurch && data.status === "ready" && (
        <div className="church-unavailable" role="status">
          Esta ficha no está disponible en el directorio público.
          <button onClick={() => setSelected("")} aria-label="Cerrar aviso">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
export function DemoChurchDirectory() {
  return <ChurchDirectory demo />;
}
