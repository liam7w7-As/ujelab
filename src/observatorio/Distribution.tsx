"use client";

import { useState } from "react";
import { ArrowDown, Search, ChevronUp } from "lucide-react";
import { Bin, pct, normalize } from "./engine";
import { fields } from "./schema";
import ChartStylePicker from "./ChartStylePicker";
import {
  ChartType,
  chartColor,
  chartSlices,
  sectorPath,
  summarizeBins,
} from "./chart-data";

type Props = {
  field: number;
  bins: Bin[];
  total: number;
  table?: boolean;
  selected?: number[];
  onPick?: (field: number, id: number) => void;
  compact?: boolean;
  chartType?: ChartType;
  showStylePicker?: boolean;
};

export default function Distribution({
  field,
  bins,
  total,
  table = false,
  selected = [],
  onPick,
  compact = false,
  chartType,
  showStylePicker = true,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(15);
  const [localType, setLocalType] = useState<ChartType>(
    field === 1 ? "donut" : "bars",
  );
  const [hovered, setHovered] = useState<number | null>(null);
  const type = chartType ?? localType;
  const top = compact ? 7 : 8;
  const summary = summarizeBins(bins, top);
  const filtered = bins.filter((bin) =>
    normalize(bin.name).includes(normalize(query)),
  );
  const rows = filtered.slice(0, limit);
  const tableMode = table || expanded;
  const max = Math.max(1, ...summary.map((bin) => bin.n));
  const slices = chartSlices(summary, total);
  const highlighted = summary.find((bin) => bin.id === hovered);
  const chartKey = `${field}-${type}-${bins.map((bin) => `${bin.id}:${bin.n}`).join(",")}`;
  const pick = (id: number) => {
    if (id >= 0) onPick?.(field, id);
  };

  return (
    <article
      className={`o-card distribution${compact ? " is-compact" : ""}`}
      data-indicator={field}
      data-chart-type={type}
    >
      <div className="o-card-title">
        <h3>{fields[field].label}</h3>
        <span>
          {bins.length} {bins.length === 1 ? "categoría" : "categorías"}
        </span>
      </div>
      {!tableMode && showStylePicker && total > 0 && (
        <ChartStylePicker
          value={type}
          label={fields[field].label}
          onChange={(next) => {
            setLocalType(next);
            setHovered(null);
          }}
        />
      )}
      {!total ? (
        <div className="chart-empty">Sin respuestas para esta selección.</div>
      ) : (
        <>
          {tableMode && bins.length > 12 && (
            <label className="distribution-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Buscar categoría"
                aria-label={`Buscar categoría en ${fields[field].label}`}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLimit(15);
                }}
              />
            </label>
          )}
          {tableMode ? (
            <div className="distribution-table">
              <table>
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th>Respuestas</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((bin) => (
                    <tr key={bin.id}>
                      <td>
                        {onPick ? (
                          <button
                            type="button"
                            aria-pressed={selected.includes(bin.id)}
                            onClick={() => pick(bin.id)}
                          >
                            {bin.name}
                          </button>
                        ) : (
                          bin.name
                        )}
                      </td>
                      <td>{bin.n}</td>
                      <td>{pct(bin.n, total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && <p>No se encontró esa categoría.</p>}
            </div>
          ) : type === "donut" || type === "pie" ? (
            <div className="distribution-ring-layout" key={chartKey}>
              <svg
                className="distribution-ring"
                viewBox="0 0 240 240"
                role="group"
                aria-label={`${type === "donut" ? "Anillo" : "Gráfico circular"} de ${fields[field].label}`}
              >
                {slices.map((bin, index) => (
                  <path
                    key={bin.id}
                    d={sectorPath(
                      bin.start,
                      bin.end,
                      type === "donut" ? 65 : 0,
                    )}
                    fill={chartColor(bin.id < 0 ? -1 : index)}
                    fillRule="evenodd"
                    className={`${selected.includes(bin.id) ? "is-selected" : ""}${hovered !== null && hovered !== bin.id ? " is-dimmed" : ""}`}
                    role={onPick && bin.id >= 0 ? "button" : undefined}
                    tabIndex={onPick && bin.id >= 0 ? 0 : undefined}
                    aria-label={`${bin.name}: ${bin.n} respuestas, ${pct(bin.n, total)}`}
                    aria-pressed={
                      onPick && bin.id >= 0
                        ? selected.includes(bin.id)
                        : undefined
                    }
                    onPointerEnter={() => setHovered(bin.id)}
                    onPointerLeave={() => setHovered(null)}
                    onFocus={() => setHovered(bin.id)}
                    onBlur={() => setHovered(null)}
                    onClick={() => pick(bin.id)}
                    onKeyDown={(event) => {
                      if (
                        onPick &&
                        bin.id >= 0 &&
                        ["Enter", " "].includes(event.key)
                      ) {
                        event.preventDefault();
                        pick(bin.id);
                      }
                    }}
                  >
                    <title>{`${bin.name}: ${bin.n} respuestas · ${pct(bin.n, total)}`}</title>
                  </path>
                ))}
                {type === "donut" && (
                  <g className="distribution-ring-center" aria-hidden="true">
                    <text x="120" y="119">
                      {String(highlighted?.n ?? total)}
                    </text>
                    <text x="120" y="142" className="distribution-ring-detail">
                      {highlighted ? pct(highlighted.n, total) : "respuestas"}
                    </text>
                  </g>
                )}
              </svg>
              <div className="distribution-legend">
                {summary.map((bin, index) => (
                  <button
                    key={bin.id}
                    type="button"
                    disabled={!onPick || bin.id < 0}
                    aria-pressed={selected.includes(bin.id)}
                    onClick={() => pick(bin.id)}
                    onPointerEnter={() => setHovered(bin.id)}
                    onPointerLeave={() => setHovered(null)}
                    onFocus={() => setHovered(bin.id)}
                    onBlur={() => setHovered(null)}
                  >
                    <i
                      style={{
                        background: chartColor(bin.id < 0 ? -1 : index),
                      }}
                    />
                    <span>{bin.name}</span>
                    <strong>
                      {pct(bin.n, total)}
                      <small>{bin.n} respuestas</small>
                    </strong>
                  </button>
                ))}
              </div>
            </div>
          ) : type === "columns" ? (
            <div
              className="distribution-columns"
              key={chartKey}
              style={
                { "--column-count": summary.length } as React.CSSProperties
              }
            >
              {summary.map((bin, index) => (
                <button
                  key={bin.id}
                  type="button"
                  className="distribution-column"
                  disabled={!onPick || bin.id < 0}
                  aria-pressed={selected.includes(bin.id)}
                  onClick={() => pick(bin.id)}
                  title={`${bin.name} · ${bin.n} respuestas · ${pct(bin.n, total)}`}
                >
                  <span className="column-track">
                    <i
                      style={{
                        height: `${(bin.n / max) * 100}%`,
                        background: chartColor(bin.id < 0 ? -1 : index),
                      }}
                    />
                    <b>{bin.n}</b>
                  </span>
                  <span className="column-label">{bin.name}</span>
                  <small>{pct(bin.n, total)}</small>
                </button>
              ))}
            </div>
          ) : (
            <div className="o-bars" key={chartKey}>
              {summary.map((bin) => (
                <button
                  className="o-bar"
                  key={bin.id}
                  type="button"
                  onClick={() => pick(bin.id)}
                  disabled={!onPick || bin.id < 0}
                  aria-pressed={selected.includes(bin.id)}
                  title={
                    bin.id < 0 ? "Agrupa las categorías restantes" : bin.name
                  }
                >
                  <span>
                    <span>{bin.name}</span>
                    <b>{bin.n}</b>
                    <small>{pct(bin.n, total)}</small>
                  </span>
                  <span className="o-track">
                    <i style={{ width: `${(bin.n / max) * 100}%` }} />
                  </span>
                </button>
              ))}
            </div>
          )}
          {bins.length > top && (
            <div className="distribution-bottom">
              {!table && (
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(!expanded);
                    setQuery("");
                    setLimit(15);
                  }}
                >
                  {expanded ? (
                    <>
                      <ChevronUp size={14} />
                      Volver al gráfico
                    </>
                  ) : (
                    <>
                      <ArrowDown size={14} />
                      Ver las {bins.length} categorías
                    </>
                  )}
                </button>
              )}
              {tableMode && filtered.length > rows.length && (
                <button
                  type="button"
                  onClick={() => setLimit((current) => current + 20)}
                >
                  Mostrar más
                </button>
              )}
            </div>
          )}
          {!tableMode && bins.length > top && (
            <p className="distribution-group-note">
              {bins.length - top === 1
                ? "«Otras respuestas» reúne la categoría restante."
                : `«Otras respuestas» reúne las ${bins.length - top} categorías restantes.`}
            </p>
          )}
        </>
      )}
    </article>
  );
}
