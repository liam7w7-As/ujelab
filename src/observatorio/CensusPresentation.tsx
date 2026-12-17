"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChartColumn,
  Maximize,
  Minimize,
  Pause,
  Play,
  Table2,
  X,
} from "lucide-react";
import {
  census,
  filterDescriptions,
  Filters,
  Result,
  onlyUnreported,
  unreportedNames,
} from "./engine";
import { fields, themes } from "./schema";
import Distribution from "./Distribution";
import Comparison, { Compared } from "./Comparison";
import ChartStylePicker from "./ChartStylePicker";
import type { ChartType } from "./chart-data";
import useMotionPreferences from "../components/useMotionPreferences";
import DistrictDataNotice from "./DistrictDataNotice";

const slides = themes.flatMap((theme, index) =>
  theme.fields.map((field) => ({ field, theme: index, label: theme.label })),
);
type Props = {
  open: boolean;
  onClose: () => void;
  initialTheme: number;
  result: Result;
  filters: Filters;
  query: string;
  comparison: boolean;
  groups: Compared[];
  comparisonIds: number[];
  onComparisonIds: (ids: number[]) => void;
  metric: number;
  onMetric: (metric: number) => void;
};

export default function CensusPresentation({
  open,
  onClose,
  initialTheme,
  result,
  filters,
  query,
  comparison,
  groups,
  comparisonIds,
  onComparisonIds,
  metric,
  onMetric,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const title = useId();
  const [slide, setSlide] = useState(0);
  const [type, setType] = useState<ChartType>("bars");
  const [table, setTable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [notice, setNotice] = useState("");
  const { reduced, pageVisible } = useMotionPreferences();
  const field = comparison ? metric : slides[slide].field;
  const position = comparison ? metric : slide;
  const count = comparison ? fields.length : slides.length;
  const pendingOnly = onlyUnreported(filters);
  const pendingNames = unreportedNames(filters);
  const activeFilters = filterDescriptions(
    comparison ? { ...filters, 2: [] } : filters,
    query,
  );

  useEffect(() => {
    if (open) {
      setSlide(
        Math.max(
          0,
          slides.findIndex((item) => item.theme === initialTheme),
        ),
      );
      setPlaying(false);
      setTable(false);
      setNotice("");
      if (!dialog.current?.open) dialog.current?.showModal();
    } else if (dialog.current?.open) dialog.current.close();
  }, [open, initialTheme]);
  useEffect(() => {
    setCanFullscreen(!!document.fullscreenEnabled);
    const change = () =>
      setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);
  useEffect(() => {
    if (!open || !playing || reduced || !pageVisible) return;
    const timer = window.setInterval(() => {
      if (comparison) onMetric((metric + 1) % fields.length);
      else setSlide((current) => (current + 1) % slides.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [
    open,
    playing,
    reduced,
    pageVisible,
    comparison,
    metric,
    slide,
    onMetric,
  ]);

  function move(step: number) {
    setPlaying(false);
    if (comparison) onMetric((metric + step + fields.length) % fields.length);
    else
      setSlide((current) => (current + step + slides.length) % slides.length);
  }
  async function close() {
    if (document.fullscreenElement === stage.current)
      await document.exitFullscreen().catch(() => {});
    dialog.current?.close();
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === stage.current)
        await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
      setNotice("");
    } catch {
      setNotice(
        "Tu navegador no permite pantalla completa. Puedes seguir en esta vista ampliada.",
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="census-presentation"
      aria-labelledby={title}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).closest("input,select,textarea"))
          return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setPlaying(false);
          if (comparison)
            onMetric(event.key === "Home" ? 0 : fields.length - 1);
          else setSlide(event.key === "Home" ? 0 : slides.length - 1);
        }
      }}
    >
      <div className="presentation-shell" ref={stage}>
        <header className="presentation-header">
          <div className="presentation-brand">
            <span>
              <ChartColumn size={21} />
            </span>
            <div>
              <strong>UJELAB</strong>
              <small>Observatorio Juvenil</small>
            </div>
            <i>Presentación</i>
          </div>
          <div className="presentation-window-actions">
            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={
                  fullscreen
                    ? "Salir de pantalla completa"
                    : "Activar pantalla completa"
                }
              >
                {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
                <span>{fullscreen ? "Reducir" : "Pantalla completa"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar presentación"
            >
              <X size={23} />
            </button>
          </div>
        </header>
        <div className="presentation-toolbar">
          <span>
            <i /> {comparison ? "Comparativa distrital" : slides[slide].label}
          </span>
          <div>
            <ChartStylePicker
              value={
                comparison && (type === "donut" || type === "pie")
                  ? "bars"
                  : type
              }
              types={comparison ? ["bars", "columns"] : undefined}
              label="Presentación"
              onChange={(next) => {
                setType(next);
                setTable(false);
                setPlaying(false);
              }}
            />
            {!comparison && (
              <button
                type="button"
                className="presentation-table-toggle"
                aria-pressed={table}
                onClick={() => {
                  setTable((current) => !current);
                  setPlaying(false);
                }}
              >
                <Table2 size={16} /> Datos
              </button>
            )}
          </div>
        </div>
        <main className="presentation-body">
          <aside className="presentation-context">
            <span className="presentation-section-number">
              {String(position + 1).padStart(2, "0")} <small>/ {count}</small>
            </span>
            <h2 id={title} key={field}>
              {fields[field].label}
            </h2>
            <label className="presentation-indicator-label">
              Explorar indicador
              <select
                aria-label="Indicador de la presentación"
                value={field}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setPlaying(false);
                  if (comparison) onMetric(next);
                  else
                    setSlide(slides.findIndex((item) => item.field === next));
                }}
              >
                {themes.map((theme) => (
                  <optgroup key={theme.key} label={theme.label}>
                    {theme.fields.map((item) => (
                      <option key={item} value={item}>
                        {fields[item].label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="presentation-base">
              <strong>
                {comparison ? groups.length : pendingOnly ? "—" : result.total}
              </strong>
              <span>
                {comparison
                  ? "distritos seleccionados"
                  : pendingOnly
                    ? "información no recibida"
                    : "respuestas seleccionadas"}
              </span>
              <small>
                {comparison
                  ? "Cada distrito mantiene su propia base."
                  : `Censo nacional de ${census.total} respuestas.`}
              </small>
            </div>
            <div className="presentation-filter-context">
              <strong>Consulta activa</strong>
              <p>
                {activeFilters.length
                  ? activeFilters.join(" · ")
                  : "Todo el censo, sin filtros adicionales."}
              </p>
            </div>
          </aside>
          <section
            className="presentation-visual"
            key={`${field}-${comparison}`}
            aria-label={`Visualización de ${fields[field].label}`}
          >
            {comparison ? (
              <Comparison
                presentation
                chartType={type === "columns" ? "columns" : "bars"}
                ids={comparisonIds}
                onIds={onComparisonIds}
                metric={metric}
                onMetric={onMetric}
                groups={groups}
                filters={filters}
                query={query}
              />
            ) : (
              <>
                {pendingNames.length > 0 && (
                  <DistrictDataNotice names={pendingNames} />
                )}
                {!pendingOnly && (
                  <Distribution
                    field={field}
                    bins={result.distributions[field]}
                    total={result.total}
                    chartType={type}
                    compact
                    showStylePicker={false}
                    table={table}
                  />
                )}
              </>
            )}
          </section>
        </main>
        {notice && (
          <p className="presentation-notice" role="status">
            {notice}
          </p>
        )}
        <footer className="presentation-footer">
          <span className="presentation-keyboard-hint">
            ← → Cambiar indicador <i /> Esc Cerrar
          </span>
          <div className="presentation-navigation">
            <button
              type="button"
              aria-label="Indicador anterior"
              onClick={() => move(-1)}
            >
              <ArrowLeft size={19} />
            </button>
            <span aria-live={playing ? "off" : "polite"}>
              {position + 1} <small>de {count}</small>
            </span>
            <button
              type="button"
              aria-label="Indicador siguiente"
              onClick={() => move(1)}
            >
              <ArrowRight size={19} />
            </button>
          </div>
          {!reduced && (
            <button
              className="presentation-play"
              type="button"
              aria-label={
                playing
                  ? "Pausar presentación automática"
                  : "Reproducir presentación automática"
              }
              onClick={() => setPlaying((current) => !current)}
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
              <span>{playing ? "Pausar" : "Reproducir"}</span>
            </button>
          )}
        </footer>
        <div
          className="presentation-progress"
          role="progressbar"
          aria-label="Avance de la presentación"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={position + 1}
        >
          <i style={{ width: `${((position + 1) / count) * 100}%` }} />
        </div>
      </div>
    </dialog>
  );
}
