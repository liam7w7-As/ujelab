"use client";

import { useId, useState } from "react";
import { ChevronDown, Search, X, SlidersHorizontal } from "lucide-react";
import { fields, filterGroups } from "./schema";
import { census, dictionaries, Filters, normalize, toggle } from "./engine";
import { isUnreportedDistrict } from "../content/distritos";

type Props = {
  filters: Filters;
  facets: number[][];
  onChange: (filters: Filters) => void;
};
function Field({
  index,
  filters,
  facets,
  onChange,
}: { index: number } & Props) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(""),
    [limit, setLimit] = useState(30);
  const label = fields[index].label,
    selected = filters[index] ?? [],
    id = useId();
  const options = dictionaries[index]
    .map((name, id) => ({ name, id, n: facets[index][id] }))
    .filter((o) => normalize(o.name).includes(normalize(search)))
    .sort(
      (a, b) =>
        Number(selected.includes(b.id)) - Number(selected.includes(a.id)) ||
        b.n - a.n ||
        a.name.localeCompare(b.name, "es"),
    );
  return (
    <div className="facet" data-field={index}>
      <button
        type="button"
        className="facet-toggle"
        aria-expanded={open}
        aria-controls={id}
        aria-label={"Filtrar por " + label}
        onClick={() => setOpen(!open)}
      >
        <span>
          <b>{label}</b>
          <small>
            {selected.length === 0
              ? "Todas las respuestas"
              : selected.length === 1
                ? dictionaries[index][selected[0]]
                : selected.length + " opciones seleccionadas"}
          </small>
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="facet-options" id={id}>
          {dictionaries[index].length > 7 && (
            <label className="facet-search">
              <Search size={14} />
              <input
                type="search"
                aria-label={"Buscar en " + label}
                placeholder="Buscar opción"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(30);
                }}
              />
            </label>
          )}
          <div
            className="facet-values"
            role="group"
            aria-label={"Opciones de " + label}
          >
            {options.slice(0, limit).map((o) => (
              <label
                key={o.id}
                className={
                  (selected.includes(o.id) ? "is-selected " : "") +
                  (o.n === 0 && !(index === 2 && isUnreportedDistrict(o.name))
                    ? "is-empty"
                    : "")
                }
              >
                <input
                  type="checkbox"
                  checked={selected.includes(o.id)}
                  onChange={() => onChange(toggle(filters, index, o.id))}
                />
                <span title={o.name}>
                  {o.name}
                  {index === 2 && isUnreportedDistrict(o.name) && (
                    <small className="facet-unreported">
                      Sin información recibida
                    </small>
                  )}
                </span>
                <b>{index === 2 && isUnreportedDistrict(o.name) ? "—" : o.n}</b>
              </label>
            ))}
            {!options.length && <p>No se encontró esa opción.</p>}
          </div>
          <div className="facet-bottom">
            {options.length > limit && (
              <button type="button" onClick={() => setLimit(limit + 30)}>
                Mostrar más ({options.length})
              </button>
            )}
            {!!selected.length && (
              <button
                type="button"
                onClick={() => {
                  const next = { ...filters };
                  delete next[index];
                  onChange(next);
                }}
              >
                Limpiar este filtro
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default function FilterFields(props: Props) {
  const [search, setSearch] = useState("");
  const selectionCount = Object.values(props.filters).reduce(
    (n, v) => n + v.length,
    0,
  );
  return (
    <div className="filters-form">
      <div className="filters-title">
        <h2>
          <SlidersHorizontal size={18} />
          Filtros <span>22</span>
        </h2>
        {!!selectionCount && (
          <button
            type="button"
            onClick={() => props.onChange({})}
            aria-label="Limpiar los 22 filtros"
          >
            <X size={14} />
            Limpiar
          </button>
        )}
      </div>
      <p className="filters-help">
        Combina filtros. Dentro de cada uno puedes elegir varias opciones.
      </p>
      <label className="filter-locator">
        <Search size={16} />
        <input
          type="search"
          placeholder="Buscar un filtro"
          aria-label="Buscar un filtro"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {filterGroups.map((name, group) => {
        const members = fields
          .map((f, index) => ({ ...f, index }))
          .filter(
            (f) =>
              f.group === group &&
              normalize(
                f.label +
                  " " +
                  f.key +
                  " " +
                  census.headers[f.index] +
                  " " +
                  name,
              ).includes(normalize(search)),
          );
        const count = members.reduce(
          (n, f) => n + (props.filters[f.index]?.length ?? 0),
          0,
        );
        return (
          members.length > 0 && (
            <details
              className="filter-section"
              key={name}
              open={!!search || group === 0 || count > 0}
            >
              <summary>
                {name}
                <span>
                  {count || ""}
                  <ChevronDown size={14} />
                </span>
              </summary>
              {members.map((field) => (
                <Field key={field.index} index={field.index} {...props} />
              ))}
            </details>
          )
        );
      })}
      {search &&
        !fields.some((f) =>
          normalize(
            f.label +
              " " +
              f.key +
              " " +
              census.headers[fields.indexOf(f)] +
              " " +
              filterGroups[f.group],
          ).includes(normalize(search)),
        ) && <p className="filters-help">No se encontró ese filtro.</p>}
    </div>
  );
}
