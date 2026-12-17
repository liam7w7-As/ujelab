"use client";

import { useState } from "react";
import ChartStylePicker from "./ChartStylePicker";
import {
  Bin,
  dictionaries,
  Filters,
  Result,
  evaluate,
  pct,
  sortBins,
} from "./engine";
import { fields } from "./schema";
import DistrictDataNotice from "./DistrictDataNotice";
import { isUnreportedDistrict } from "../content/distritos";

export type Compared = {
  id: number;
  name: string;
  result: Result;
  unreported?: boolean;
};
export const compareColors = [
  "#195cba",
  "#d69d31",
  "#18828d",
  "#7c64ad",
  "#597a49",
  "#b75779",
];
export default function Comparison({
  ids,
  onIds,
  metric,
  onMetric,
  groups,
  filters,
  query,
  presentation = false,
  chartType,
}: {
  ids: number[];
  onIds: (ids: number[]) => void;
  metric: number;
  onMetric: (id: number) => void;
  groups: Compared[];
  filters: Filters;
  query: string;
  presentation?: boolean;
  chartType?: "bars" | "columns";
}) {
  const [localType, setLocalType] = useState<"bars" | "columns">("bars");
  const style = chartType ?? localType;
  const reportedGroups = groups.filter((group) => !group.unreported);
  const pendingNames = groups
    .filter((group) => group.unreported)
    .map((group) => group.name);
  const categories: Bin[] = [];
  for (const group of reportedGroups)
    for (const bin of group.result.distributions[metric]) {
      const known = categories.find((b) => b.id === bin.id);
      if (known) known.n += bin.n;
      else categories.push({ ...bin });
    }
  const top = sortBins(categories, metric).slice(0, 8);
  return (
    <div className={"comparison" + (style === "columns" ? " is-columns" : "")}>
      {!presentation && (
        <div className="o-card compare-settings">
          <div className="o-card-title">
            <h3>Comparativa distrital</h3>
            <span>{groups.length} distritos</span>
          </div>
          <ChartStylePicker
            value={style}
            label="Comparativa distrital"
            types={["bars", "columns"]}
            onChange={(next) =>
              setLocalType(next === "columns" ? "columns" : "bars")
            }
          />
          <p>
            La selección de distritos de esta comparativa determina su ámbito.
            Cada porcentaje usa la base de su distrito y mantiene los demás
            filtros activos.
          </p>
          <label className="comparison-metric">
            Indicador
            <select
              aria-label="Indicador de comparación"
              value={metric}
              onChange={(e) => onMetric(Number(e.target.value))}
            >
              {fields.map((f, i) => (
                <option key={f.key} value={i}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div
            className="compare-picks"
            role="group"
            aria-label="Distritos a comparar"
          >
            {dictionaries[2].map((name, id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={ids.includes(id)}
                  onChange={() =>
                    onIds(
                      ids.includes(id)
                        ? ids.filter((v) => v !== id)
                        : [...ids, id],
                    )
                  }
                />
                {name}
                {isUnreportedDistrict(name)
                  ? " · Sin información recibida"
                  : ""}
              </label>
            ))}
          </div>
        </div>
      )}
      {pendingNames.length > 0 && <DistrictDataNotice names={pendingNames} />}
      {reportedGroups.length ? (
        <article className="o-card comparison-chart">
          <h3>{fields[metric].label}</h3>
          <div className="compare-legend">
            {reportedGroups.map((g, i) => (
              <span key={g.id}>
                <i
                  style={{
                    background: compareColors[i % compareColors.length],
                  }}
                />
                <b>{g.name}</b>
                <small>{g.result.total} respuestas</small>
              </span>
            ))}
          </div>
          {top.length ? (
            <div className="compare-rows">
              {top.map((bin) => (
                <div className="compare-category" key={bin.id}>
                  <h4>{bin.name}</h4>
                  <div className="compare-category-bars">
                    {reportedGroups.map((g, i) => {
                      const n =
                        g.result.distributions[metric].find(
                          (b) => b.id === bin.id,
                        )?.n ?? 0;
                      return (
                        <div className="compare-bar" key={g.id}>
                          <span>{g.name}</span>
                          <span className="compare-track">
                            <i
                              style={{
                                ...(style === "columns"
                                  ? {
                                      height: g.result.total
                                        ? (n / g.result.total) * 100 + "%"
                                        : "0%",
                                    }
                                  : {
                                      width: g.result.total
                                        ? (n / g.result.total) * 100 + "%"
                                        : "0%",
                                    }),
                                background:
                                  compareColors[i % compareColors.length],
                              }}
                            />
                          </span>
                          <b>{pct(n, g.result.total)}</b>
                          <small>{n}</small>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>No hay respuestas para los distritos y filtros elegidos.</p>
          )}
          {categories.length > 8 && (
            <p className="o-fine">
              Se muestran las ocho categorías con más respuestas. La descarga
              incluye todas las categorías.
            </p>
          )}
        </article>
      ) : !groups.length ? (
        <div className="o-empty">
          <h3>Elige los distritos que quieres comparar.</h3>
          <p>Puedes seleccionar uno o varios en las opciones de arriba.</p>
        </div>
      ) : null}
    </div>
  );
}
export function compare(
  filters: Filters,
  query: string,
  ids: number[],
): Compared[] {
  return ids.map((id) => ({
    id,
    name: dictionaries[2][id],
    unreported: isUnreportedDistrict(dictionaries[2][id]),
    result: evaluate({ ...filters, 2: [id] }, query),
  }));
}
