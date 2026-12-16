import borders from '../bolivia.json'
import { Bin, normalize, pct } from './engine'
import { MapPin } from 'lucide-react'

const positions: Record<string, [number, number]> = {
  'La Paz': [43, 165],
  Oruro: [59, 269],
  Cochabamba: [119, 226],
  'Santa Cruz': [245, 218],
  Pando: [60, 49],
  Beni: [146, 128],
  Potosí: [85, 329],
  Chuquisaca: [163, 313],
  Tarija: [171, 360],
}
export default function Territory({
  bins,
  total,
  selected,
  onPick,
}: {
  bins: Bin[]
  total: number
  selected: number[]
  onPick: (id: number) => void
}) {
  const max = Math.max(1, ...bins.map((b) => b.n))
  return (
    <article className="o-card territory-card">
      <div className="o-card-title">
        <h3>Respuestas por departamento</h3>
        <span>Mapa de Bolivia</span>
      </div>
      <div className="territory-layout">
        <svg
          className="census-map"
          viewBox="-8 -8 370 420"
          role="group"
          aria-label="Filtrar por departamento en el mapa de Bolivia"
        >
          {Object.entries(borders).map(([name, path]) => {
            const bin = bins.find((b) => normalize(b.name) === normalize(name))
            const active = !!bin && selected.includes(bin.id),
              [x, y] = positions[name]
            return (
              <g
                key={name}
                role={bin ? 'button' : undefined}
                tabIndex={bin ? 0 : undefined}
                aria-label={name + ', ' + (bin?.n ?? 0) + ' respuestas'}
                aria-pressed={bin ? active : undefined}
                onClick={() => bin && onPick(bin.id)}
                onKeyDown={(e) => {
                  if (bin && ['Enter', ' '].includes(e.key)) {
                    e.preventDefault()
                    onPick(bin.id)
                  }
                }}
              >
                <title>
                  {name} · {bin?.n ?? 0} respuestas
                </title>
                <path
                  d={path}
                  fill={active ? '#dfab45' : bin ? '#2d6abb' : '#eaf0f8'}
                  fillOpacity={bin && !active ? 0.45 + Math.sqrt(bin.n / max) * 0.5 : 1}
                  stroke={active ? '#a46f13' : '#ffffff'}
                  strokeWidth="1.8"
                />
                {bin && (
                  <>
                    <circle cx={x} cy={y} r="4.5" fill="#fff" stroke="#174d92" strokeWidth="1.4" />
                    <text
                      x={x + 8}
                      y={y + 4}
                      fontSize="11"
                      fill={active ? '#4b330f' : '#0f335f'}
                      stroke="#ffffff"
                      strokeWidth="2"
                      paintOrder="stroke"
                      fontWeight="700"
                    >
                      {bin.n}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>
        <div className="department-list">
          {bins.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={selected.includes(b.id)}
              onClick={() => onPick(b.id)}
            >
              <MapPin size={15} />
              <span>{b.name}</span>
              <b>{b.n}</b>
              <small>{pct(b.n, total)}</small>
            </button>
          ))}
          {!bins.length && <p>Sin respuestas para esta selección.</p>}
          <p className="o-fine">
            Selecciona un departamento para filtrar. El mapa representa departamentos, no ubicaciones de
            iglesias.
          </p>
        </div>
      </div>
    </article>
  )
}
