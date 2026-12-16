'use client'

import { useState } from 'react'
import { ArrowDown, Search, ChevronUp } from 'lucide-react'
import { Bin, pct, normalize } from './engine'
import { fields } from './schema'

type Props = {
  field: number
  bins: Bin[]
  total: number
  table?: boolean
  selected?: number[]
  onPick?: (field: number, id: number) => void
  compact?: boolean
}
export default function Distribution({
  field,
  bins,
  total,
  table = false,
  selected = [],
  onPick,
  compact = false,
}: Props) {
  const [expanded, setExpanded] = useState(false),
    [query, setQuery] = useState(''),
    [limit, setLimit] = useState(15)
  const top = compact ? 7 : 8
  const tail = bins.slice(top).reduce((s, b) => s + b.n, 0)
  const summary = tail ? [...bins.slice(0, top), { id: -1, name: 'Otras respuestas', n: tail }] : bins
  const searching = expanded || table
  const rows = searching
    ? bins.filter((b) => normalize(b.name).includes(normalize(query))).slice(0, limit)
    : summary
  const max = Math.max(1, ...bins.map((b) => b.n))
  const chartKey = field + '-' + bins.map((b) => b.id + ':' + b.n).join(',')
  const pick = (id: number) => {
    if (id >= 0) onPick?.(field, id)
  }
  return (
    <article className={'o-card distribution' + (compact ? ' is-compact' : '')} data-indicator={field}>
      <div className="o-card-title">
        <h3>{fields[field].label}</h3>
        <span>
          {bins.length} {bins.length === 1 ? 'categoría' : 'categorías'}
        </span>
      </div>
      {!total ? (
        <div className="chart-empty">Sin respuestas para esta selección.</div>
      ) : (
        <>
          {searching && bins.length > 12 && (
            <label className="distribution-search">
              <Search size={14} />
              <input
                type="search"
                placeholder="Buscar categoría"
                aria-label={'Buscar categoría en ' + fields[field].label}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setLimit(15)
                }}
              />
            </label>
          )}
          {table || expanded ? (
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
                  {rows.map((b) => (
                    <tr key={b.id}>
                      <td>
                        {onPick ? (
                          <button
                            type="button"
                            aria-pressed={selected.includes(b.id)}
                            onClick={() => pick(b.id)}
                          >
                            {b.name}
                          </button>
                        ) : (
                          b.name
                        )}
                      </td>
                      <td>{b.n}</td>
                      <td>{pct(b.n, total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && <p>No se encontró esa categoría.</p>}
            </div>
          ) : field === 1 ? (
            <div className="o-ring-layout">
              <div
                className="o-ring"
                aria-hidden="true"
                style={{
                  background:
                    'conic-gradient(' +
                    summary
                      .map((b, i) => {
                        const prior = summary.slice(0, i).reduce((s, v) => s + v.n, 0)
                        return (
                          ['#195cba', '#e8b34c', '#2295a6'][b.id % 3] +
                          ' ' +
                          (prior / total) * 100 +
                          '% ' +
                          ((prior + b.n) / total) * 100 +
                          '%'
                        )
                      })
                      .join(',') +
                    ')',
                }}
              >
                <div>
                  <b>{total}</b>
                  <small>respuestas</small>
                </div>
              </div>
              <div className="o-ring-legend">
                {summary.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => pick(b.id)}
                    disabled={!onPick}
                    aria-pressed={selected.includes(b.id)}
                  >
                    <i style={{ background: ['#195cba', '#e8b34c', '#2295a6'][b.id % 3] }} />
                    <span>
                      {b.name}
                      <strong>
                        {pct(b.n, total)}
                        <small>{b.n}</small>
                      </strong>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="o-bars" key={chartKey}>
              {rows.map((b) => (
                <button
                  className="o-bar"
                  key={b.id}
                  type="button"
                  onClick={() => pick(b.id)}
                  disabled={!onPick || b.id < 0}
                  aria-pressed={selected.includes(b.id)}
                  title={b.id < 0 ? 'Agrupa las categorías restantes' : b.name}
                >
                  <span>
                    <span>{b.name}</span>
                    <b>{b.n}</b>
                    <small>{pct(b.n, total)}</small>
                  </span>
                  <span className="o-track">
                    <i style={{ width: (b.n / max) * 100 + '%' }} />
                  </span>
                </button>
              ))}
            </div>
          )}
          {bins.length > top && (!compact || table) && (
            <div className="distribution-bottom">
              {!table && (
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(!expanded)
                    setQuery('')
                    setLimit(15)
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
              {(table || expanded) &&
                bins.filter((b) => normalize(b.name).includes(normalize(query))).length > rows.length && (
                  <button type="button" onClick={() => setLimit(limit + 20)}>
                    Mostrar más
                  </button>
                )}
            </div>
          )}
        </>
      )}
    </article>
  )
}
