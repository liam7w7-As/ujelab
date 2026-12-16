"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChartColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Globe2,
  HandHeart,
  Info,
  Landmark,
  MapPinned,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Table2,
  UsersRound,
  X,
} from "lucide-react";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { pageHref } from "./navigation";
import FilterFields from "./observatorio/Filters";
import Distribution from "./observatorio/Distribution";
import Territory from "./observatorio/Territory";
import Comparison from "./observatorio/Comparison";
import PrintReport from "./observatorio/PrintReport";
import useObservatory from "./observatorio/useObservatory";
import {
  census,
  dictionaries,
  pct,
  saveCsv,
  filterDescriptions,
} from "./observatorio/engine";
import { fields, themes } from "./observatorio/schema";

type Modal = "fuente" | "descarga" | "presentar" | "compartir";
const slides = themes.flatMap((theme, index) => {
  const parts = Math.ceil(theme.fields.length / 2);
  return Array.from({ length: parts }, (_, part) => ({
    theme: index,
    label: theme.label,
    fields: theme.fields.slice(part * 2, part * 2 + 2),
    part,
    parts,
  }));
});
export default function Portal() {
  const state = useObservatory();
  const {
    filters,
    setFilters,
    query,
    setQuery,
    theme,
    setTheme,
    view,
    setView,
    result,
    pick,
    comparisons,
    comparisonIds,
    setComparisonIds,
    metric,
    setMetric,
  } = state;
  const [modal, setModal] = useState<Modal>("fuente"),
    [slide, setSlide] = useState(0),
    [copied, setCopied] = useState(false),
    [downloaded, setDownloaded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    drawer = useRef<HTMLDialogElement>(null),
    shareInput = useRef<HTMLInputElement>(null);
  const descriptions = filterDescriptions(filters, query);
  const selections = Object.entries(filters).flatMap(([key, values]) =>
    values.map((id) => ({
      field: Number(key),
      id,
      label: dictionaries[Number(key)][id],
    })),
  );
  const totalFilters = selections.length + (query.trim() ? 1 : 0);
  const stats = [
    {
      icon: UsersRound,
      value: result.total,
      label: "Respuestas seleccionadas",
      detail: pct(result.total, census.total) + " del censo",
    },
    {
      icon: Landmark,
      value: result.districts,
      label: "Distritos representados",
      detail: "en esta consulta",
    },
    {
      icon: MapPinned,
      value: result.departments,
      label: "Departamentos",
      detail: "con respuestas",
    },
    {
      icon: HandHeart,
      value: pct(result.willing, result.total),
      label: "Disposición a servir",
      detail: result.willing + " respuestas",
    },
  ];
  const sharedProps = { filters, facets: result.facets, onChange: setFilters };
  function show(kind: Modal) {
    setModal(kind);
    setCopied(false);
    setDownloaded(false);
    setSlide(slides.findIndex((s) => s.theme === theme));
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function print() {
    dialog.current?.close();
    window.print();
  }
  async function copy() {
    const text = state.shareUrl();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      shareInput.current?.select();
      setCopied(document.execCommand("copy"));
    }
  }
  const move = (step: number) =>
    setSlide((s) => (s + step + slides.length) % slides.length);
  const renderCharts = (
    active: number,
    compact = false,
    fieldIds?: readonly number[],
  ) =>
    (fieldIds ?? themes[active].fields).map((field) => (
      <Distribution
        key={field}
        field={field}
        bins={result.distributions[field]}
        total={result.total}
        table={!compact && view === "tabla"}
        selected={filters[field]}
        onPick={compact ? undefined : pick}
        compact={compact}
      />
    ));

  return (
    <div className="observatory-page">
      <SiteHeader page="observatorio" onDownload={() => show("descarga")} />
      <main id="contenido" tabIndex={-1}>
        <section className="o-intro" id="inicio">
          <div className="wrap">
            <a className="o-back" href={pageHref("inicio")}>
              <ChevronLeft size={15} />
              Volver a UJELAB
            </a>
            <div className="o-intro-row">
              <div>
                <span className="o-eyebrow">
                  <Globe2 size={15} />
                  Censo nacional · Consulta pública
                </span>
                <h1>
                  Conoce a nuestra <em>juventud.</em>
                </h1>
                <p>
                  Explora la formación, los dones y la disposición para servir
                  de la juventud Los Amigos en Bolivia.
                </p>
              </div>
              <div className="o-intro-actions">
                <button type="button" onClick={() => show("presentar")}>
                  <Presentation size={18} />
                  Presentar
                </button>
                <button type="button" onClick={() => show("compartir")}>
                  <Share2 size={17} />
                  Compartir
                </button>
              </div>
            </div>
            <div className="o-source-label">
              <i />
              Censo físico anónimo<span>·</span>
              {census.total} respuestas<span>·</span>22 campos de consulta
            </div>
          </div>
        </section>

        <div className="wrap o-workspace" id="resultados">
          <aside className="filter-sidebar" aria-label="Filtros del censo">
            <FilterFields {...sharedProps} />
          </aside>
          <section
            className="o-results"
            aria-label="Resultados del observatorio"
          >
            <div className="o-result-top">
              <div>
                <span className="kicker">Observatorio Juvenil</span>
                <h2>Resultados del censo</h2>
              </div>
              <button
                type="button"
                className="o-source"
                onClick={() => show("fuente")}
              >
                <Info size={15} />
                Cómo leer los datos
              </button>
            </div>
            <div className="o-kpis" aria-live="polite">
              {stats.map(({ icon: Icon, value, label, detail }) => (
                <article key={label}>
                  <Icon size={20} />
                  <strong>{value}</strong>
                  <span>{label}</span>
                  <small>{detail}</small>
                </article>
              ))}
            </div>
            <div className="o-controls">
              <label className="o-global-search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Buscar en todas las respuestas"
                  placeholder="Buscar profesión, oficio, iglesia…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Quitar búsqueda"
                    onClick={() => setQuery("")}
                  >
                    <X size={15} />
                  </button>
                )}
              </label>
              <button
                type="button"
                className="o-filter-button"
                onClick={() => drawer.current?.showModal()}
              >
                <SlidersHorizontal size={17} />
                Filtros {selections.length > 0 && <b>{selections.length}</b>}
              </button>
              <div
                className="o-views"
                role="group"
                aria-label="Vista de resultados"
              >
                {[
                  { key: "graficos", label: "Gráficos", Icon: ChartColumn },
                  { key: "tabla", label: "Tablas", Icon: Table2 },
                  { key: "comparar", label: "Comparar", Icon: Landmark },
                ].map(({ key, label, Icon }) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={view === key}
                    onClick={() => setView(key as typeof view)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="o-query-status">
              <span role="status">
                <b>{result.total}</b> de {census.total} respuestas
                {totalFilters ? " con tu selección" : " en el censo completo"}
              </span>
              {totalFilters > 0 && (
                <button type="button" onClick={state.clear}>
                  <RotateCcw size={13} />
                  Restablecer consulta
                </button>
              )}
            </div>
            {totalFilters > 0 && (
              <div className="o-active-filters" aria-label="Filtros activos">
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Quitar búsqueda general"
                  >
                    <Search size={12} />
                    {query}
                    <X size={12} />
                  </button>
                )}
                {selections.map(({ field, id, label }) => (
                  <button
                    type="button"
                    key={field + "-" + id}
                    onClick={() => pick(field, id)}
                    aria-label={"Quitar " + fields[field].label + " " + label}
                  >
                    <span>{fields[field].label}</span>
                    {label}
                    <X size={12} />
                  </button>
                ))}
              </div>
            )}
            {view === "comparar" ? (
              <Comparison
                ids={comparisonIds}
                onIds={setComparisonIds}
                metric={metric}
                onMetric={setMetric}
                groups={comparisons}
                filters={filters}
                query={query}
              />
            ) : (
              <>
                <nav className="o-theme-nav" aria-label="Temas del censo">
                  {themes.map(({ key, label, icon: Icon }, i) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={theme === i}
                      onClick={() => setTheme(i)}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ))}
                </nav>
                {result.total ? (
                  <>
                    <div className="o-theme-heading">
                      <h3>{themes[theme].label}</h3>
                      <span>
                        Base de los porcentajes · {result.total} respuestas
                      </span>
                    </div>
                    {theme === 6 && (
                      <Territory
                        bins={result.distributions[3]}
                        total={result.total}
                        selected={filters[3] ?? []}
                        onPick={(id) => pick(3, id)}
                      />
                    )}
                    <div className="o-distributions">{renderCharts(theme)}</div>
                    <p className="o-chart-hint">
                      Puedes seleccionar una barra o una categoría para añadirla
                      a los filtros.
                    </p>
                  </>
                ) : (
                  <div className="o-empty">
                    <Search size={29} />
                    <h3>Esta combinación no tiene respuestas.</h3>
                    <p>
                      Quita alguna selección o restablece la consulta para
                      volver a explorar el censo.
                    </p>
                    <button
                      className="site-action"
                      type="button"
                      onClick={state.clear}
                    >
                      <RotateCcw size={15} />
                      Ver todo el censo
                    </button>
                  </div>
                )}
              </>
            )}
            <div className="o-bottom-note">
              <span>Fuente · Censo nacional de UJELAB</span>
              <button type="button" onClick={() => show("descarga")}>
                <Download size={14} />
                Exportar esta consulta
              </button>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
      <dialog
        ref={drawer}
        className="filters-dialog"
        aria-label="Filtros del censo"
      >
        <div className="drawer-title">
          <span>Explorar el censo</span>
          <button
            type="button"
            aria-label="Cerrar filtros"
            onClick={() => drawer.current?.close()}
          >
            <X size={22} />
          </button>
        </div>
        <FilterFields {...sharedProps} />
        <div className="drawer-footer">
          <button
            className="btn primary"
            type="button"
            onClick={() => drawer.current?.close()}
          >
            Ver {result.total} respuestas <ArrowRight size={18} />
          </button>
        </div>
      </dialog>
      <dialog
        ref={dialog}
        className={
          "o-dialog " + (modal === "presentar" ? "o-presentation" : "")
        }
        aria-labelledby="o-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (
            modal === "presentar" &&
            view !== "comparar" &&
            ["ArrowLeft", "ArrowRight"].includes(e.key)
          ) {
            e.preventDefault();
            move(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        <div className="o-dialog-inner">
          <button
            type="button"
            className="close"
            aria-label="Cerrar"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
          <span className="kicker">UJELAB · Observatorio Juvenil</span>
          {modal === "fuente" && (
            <>
              <h2 id="o-modal-title">Cómo leer estos datos</h2>
              <p>
                El censo físico y anónimo reúne {census.total} respuestas. Los
                resultados describen a quienes respondieron y no permiten
                estimar cuántos jóvenes quedaron fuera del censo.
              </p>
              <p>
                Los filtros de campos distintos se combinan. Si marcas varias
                opciones dentro de un campo, se incluyen las respuestas que
                coinciden con cualquiera de ellas.
              </p>
              <p>
                Los números de cada opción muestran cuántas respuestas coinciden
                con los demás filtros activos. «Sin dato», «No tiene» y
                «Ninguno» se conservan como respuestas distintas.
              </p>
              <p>
                Los gráficos usan como base el grupo seleccionado. Al comparar
                distritos, cada uno tiene su propia base y se mantienen los
                demás filtros. Los porcentajes se redondean a un decimal.
              </p>
              <p>
                Las carreras, ocupaciones y nombres de iglesias conservan las
                denominaciones del censo. Solo se unificaron mayúsculas, tildes
                y espacios para buscar coincidencias. Las respuestas idénticas
                se cuentan tantas veces como aparecen en el libro.
              </p>
              <p>
                Cochabamba se mantiene tal como figura en esta edición. La
                formalización de distritos y los futuros registros de usuarios
                se gestionarán por separado.
              </p>
              <p className="o-fine">
                Cartografía adaptada de{" "}
                <a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/">
                  Natural Earth
                </a>
                . Los límites representan departamentos y no delimitan distritos
                eclesiásticos.
              </p>
            </>
          )}
          {modal === "descarga" && (
            <>
              <h2 id="o-modal-title">Exportar la consulta</h2>
              <p>
                {view === "comparar"
                  ? "La descarga conservará los distritos y el indicador elegidos para comparar."
                  : "El informe conservará los filtros activos y las " +
                    result.total +
                    " respuestas de esta consulta."}
              </p>
              {view === "comparar" && !comparisons.length && (
                <p>
                  Elige los distritos de la comparativa antes de exportarla.
                </p>
              )}
              <div className="export-options">
                <button
                  className="export-option"
                  type="button"
                  disabled={view === "comparar" && !comparisons.length}
                  onClick={() => {
                    saveCsv(
                      result,
                      filters,
                      query,
                      view === "comparar" ? comparisons : undefined,
                      metric,
                    );
                    setDownloaded(true);
                  }}
                >
                  <FileSpreadsheet size={25} />
                  <span>
                    <b>
                      {downloaded
                        ? "Volver a descargar CSV"
                        : "Descargar para Excel"}
                    </b>
                    <small>CSV · Todas las categorías de esta consulta</small>
                  </span>
                  {downloaded ? <Check size={19} /> : <Download size={19} />}
                </button>
                <button
                  className="export-option"
                  type="button"
                  onClick={print}
                  disabled={view === "comparar" && !comparisons.length}
                >
                  <Printer size={25} />
                  <span>
                    <b>Guardar informe en PDF</b>
                    <small>
                      En la ventana de impresión, elige Guardar como PDF
                    </small>
                  </span>
                  <ArrowUpRight size={19} />
                </button>
              </div>
              <p className="o-fine">
                Los archivos incluyen cifras agrupadas, la base de cada
                porcentaje y los filtros utilizados.
              </p>
            </>
          )}
          {modal === "compartir" && (
            <>
              <h2 id="o-modal-title">Compartir esta consulta</h2>
              <p>
                El enlace conserva los filtros, la búsqueda y la vista
                seleccionada.
              </p>
              <label className="share-url">
                Enlace de la consulta
                <input
                  ref={shareInput}
                  aria-label="Enlace de la consulta"
                  readOnly
                  value={state.shareUrl()}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button className="btn primary" type="button" onClick={copy}>
                {copied ? <Check size={18} /> : <Copy size={18} />}
                {copied ? "Enlace copiado" : "Copiar enlace"}
              </button>
              {typeof window !== "undefined" &&
                window.location.protocol === "file:" && (
                  <p className="o-fine">
                    Esta vista es local. Para abrir el enlace en otro equipo se
                    necesitan los archivos de revisión. Cuando se publique,
                    usará el dominio de UJELAB.
                  </p>
                )}
            </>
          )}
          {modal === "presentar" && (
            <>
              <h2 id="o-modal-title">
                {view === "comparar"
                  ? "Comparativa distrital"
                  : slides[slide].label +
                    (slides[slide].parts > 1
                      ? " · " + (slides[slide].part + 1)
                      : "")}
              </h2>
              <p>
                {view === "comparar"
                  ? comparisons.length +
                    " distritos · " +
                    fields[metric].label +
                    " · " +
                    (filterDescriptions({ ...filters, 2: [] }, query).join(
                      " · ",
                    ) || "Sin otros filtros")
                  : result.total +
                    " respuestas seleccionadas de " +
                    census.total +
                    " · " +
                    (descriptions.length
                      ? descriptions.join(" · ")
                      : "Todo el censo")}
              </p>
              {view === "comparar" ? (
                <Comparison
                  ids={comparisonIds}
                  onIds={setComparisonIds}
                  metric={metric}
                  onMetric={setMetric}
                  groups={comparisons}
                  filters={filters}
                  query={query}
                />
              ) : (
                <div className="o-distributions">
                  {renderCharts(
                    slides[slide].theme,
                    true,
                    slides[slide].fields,
                  )}
                </div>
              )}
              {view !== "comparar" && (
                <div className="o-slide-controls">
                  <button
                    type="button"
                    aria-label="Tema anterior"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <b>
                    {slide + 1} de {slides.length}
                  </b>
                  <button
                    type="button"
                    aria-label="Tema siguiente"
                    onClick={() => move(1)}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
      <PrintReport
        result={result}
        filters={filters}
        query={query}
        comparisons={view === "comparar" ? comparisons : undefined}
        metric={metric}
      />
    </div>
  );
}
