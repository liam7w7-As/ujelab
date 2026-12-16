import { Point, Topic, names, pct } from './resultados'

function Ring({ items, total }: { items: Point[]; total: number }) {
  const colors = ['#1359bc', '#ffbf38', '#128298', '#7862b9']
  let start = 0
  return (
    <div className="donutBox">
      <div className="ring" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          {items.map(({ name, n }, i) => {
            const length = (100 * n) / total
            const offset = -start
            start += length
            return (
              <circle
                key={name}
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke={colors[i]}
                strokeWidth="17"
                pathLength="100"
                strokeDasharray={Math.max(0.1, length - 0.45) + ' ' + (100 - length + 0.45)}
                strokeDashoffset={offset}
              />
            )
          })}
        </svg>
        <div>
          <strong>{total}</strong>
          <small>Respuestas</small>
        </div>
      </div>
      <div className="legend">
        {items.map(({ name, n }, i) => (
          <div key={name}>
            <span>
              <i style={{ background: colors[i] }} />
              {name}
            </span>
            <strong>{pct(n, total)}</strong>
            <small> {n}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
export function Chart({
  id,
  items,
  total,
  table = false,
}: {
  id: Topic
  items: Point[]
  total: number
  table?: boolean
}) {
  const max = Math.max(...items.map((d) => d.n))
  return (
    <article className="chart">
      <h3>{names[id]}</h3>
      {!items.length ? (
        <p>El tamaño de este grupo permite mostrar solo el total de respuestas.</p>
      ) : table ? (
        <table>
          <thead>
            <tr>
              <th>Categoría</th>
              <th>Total</th>
              <th>%</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>{row.n}</td>
                <td>{pct(row.n, total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : ['genero', 'teologia', 'administrativa'].includes(id) && items.length <= 4 ? (
        <Ring items={items} total={total} />
      ) : (
        <div className="bars">
          {items.map(({ name, n }) => (
            <div className="bar" key={name}>
              <div>
                <span>{name.replace(' - ', ' – ')}</span>
                <strong>{n}</strong>
                <small>{pct(n, total)}</small>
              </div>
              <div className="track">
                <i style={{ width: (n / max) * 100 + '%' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}
