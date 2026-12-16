import borders from './bolivia.json'
import { areas } from './resultados'

const pins = [
  { name: 'La Paz', x: 44, y: 176, labelX: -13, labelY: 151 },
  { name: 'Oruro', x: 54, y: 266, labelX: -18, labelY: 297 },
  { name: 'Cochabamba', x: 115, y: 218, labelX: 184, labelY: 156 },
  { name: 'Santa Cruz', x: 246, y: 220, labelX: 319, labelY: 195 },
]
export default function Mapa({ show }: { show: (name: string) => void }) {
  return (
    <div className="map">
      <svg viewBox="-101 -23 530 447" role="group" aria-label="Respuestas al censo por departamento">
        <defs>
          <linearGradient id="ocean" x2=".8" y2="1">
            <stop stopColor="#3088ee" stopOpacity=".62" />
            <stop offset="1" stopColor="#0047af" stopOpacity=".74" />
          </linearGradient>
          <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1.04" fill="#b5e4ff" opacity=".48" />
          </pattern>
          <radialGradient id="pinShine">
            <stop stopColor="#ffe06d" stopOpacity=".68" />
            <stop offset="1" stopColor="#f7b423" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="#b3daff" opacity=".18" strokeWidth=".8" aria-hidden="true">
          <circle cx="161" cy="204" r="202" />
          <circle cx="161" cy="204" r="234" strokeDasharray="2 7" />
          {[
            [-26, 60],
            [373, 90],
            [-52, 244],
            [298, 381],
            [225, 5],
            [18, 353],
            [401, 276],
          ].map(([x, y]) => (
            <path key={x} d={`M${x - 4} ${y}h8m-4 -4v8`} strokeWidth="1.7" />
          ))}
        </g>
        <g className="territory">
          {Object.entries(borders).map(([d, path]) => {
            const included = areas.some((a) => a.name === d)
            return (
              <g key={d} aria-hidden="true">
                <path fill={included ? 'url(#ocean)' : '#1551a0'} fillOpacity={included ? 1 : 0.43} d={path} />
                <path
                  fill="url(#dots)"
                  d={path}
                  stroke={included ? '#92ccff' : '#76b6f8'}
                  strokeWidth="1"
                  opacity={included ? 1 : 0.62}
                />
              </g>
            )
          })}
        </g>
        {pins.map(({ x, y, labelX, labelY, name }, i) => {
          const end = labelX < 0
          return (
            <g
              key={name}
              role="button"
              tabIndex={0}
              onClick={() => show(name)}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  show(name)
                }
              }}
              aria-label={'Ver respuestas de ' + name}
              className="pin"
            >
              <path
                d={`M${x} ${y} L${x + (end ? -1 : 1) * Math.abs(y - labelY)} ${labelY} H${labelX}`}
                stroke="#ffdb82"
                strokeWidth="1.35"
                fill="none"
              />
              <circle className="glow" cx={x} cy={y} r="26" fill="url(#pinShine)" />
              <circle
                cx={x}
                cy={y}
                r="13"
                stroke="#ffd269"
                fill="#f7b127"
                fillOpacity=".21"
                strokeOpacity=".84"
              />
              <circle
                className="wave"
                style={{ animationDelay: -0.81 * i + 's' }}
                cx={x}
                cy={y}
                r="12"
                stroke="#ffda78"
                fill="none"
              />
              <circle cx={x} cy={y} r="6.5" stroke="#fff3c3" strokeWidth="2" fill="#ffbb26" />
              <circle cx={x} cy={y} r="25" fill="transparent" />
              <text x={labelX + (end ? -8 : 8)} y={labelY + 5.4} textAnchor={end ? 'end' : 'start'}>
                {name}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
