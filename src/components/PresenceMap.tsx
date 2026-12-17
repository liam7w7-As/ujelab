import { useId } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import borders from "../bolivia.json";
import { areas } from "../resultados";
import { pageHref } from "../navigation";
import AnimatedCount from "./AnimatedCount";
import { districtCatalog } from "../content/distritos";

const labels = [
  { name: "La Paz", x: -23, y: 133, line: "M10 144 36 166" },
  { name: "Oruro", x: -24, y: 300, line: "M14 282 51 262" },
  { name: "Cochabamba", x: 171, y: 160, line: "M180 171 121 217" },
  { name: "Santa Cruz", x: 229, y: 318, line: "M269 295 252 240" },
];

export default function PresenceMap() {
  const id = useId();
  const active = `${id}-active`;
  const title = `${id}-title`;
  const description = `${id}-description`;
  return (
    <figure className="hero-presence">
      <div className="presence-heading">
        <span>
          <MapPin size={15} /> Una juventud, muchos lugares
        </span>
        <span className="presence-country">BO</span>
      </div>
      <div className="presence-map-stage">
        <div className="presence-glow" aria-hidden="true" />
        <svg
          className="presence-map"
          viewBox="-54 -12 455 432"
          role="img"
          aria-labelledby={`${title} ${description}`}
        >
          <title id={title}>UJELAB en Bolivia</title>
          <desc id={description}>
            {`UJELAB reúne ${districtCatalog.length} distritos. Los departamentos con información recibida son ${areas.map((area) => area.name).join(", ")}. Caranavi está pendiente de información. Las áreas resaltadas representan departamentos, no ubicaciones exactas de iglesias.`}
          </desc>
          <defs>
            <linearGradient id={active} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#287bb5" />
              <stop offset="1" stopColor="#124879" />
            </linearGradient>
          </defs>
          <g className="presence-map-grid" aria-hidden="true">
            <circle cx="163" cy="202" r="176" />
            <circle cx="163" cy="202" r="207" strokeDasharray="2 9" />
            <path d="M-40 202H392M163 0V410" />
          </g>
          <g className="presence-departments">
            {Object.entries(borders).map(([name, path]) => {
              const represented = areas.some((area) => area.name === name);
              return (
                <path
                  key={name}
                  d={path}
                  className={represented ? "is-represented" : undefined}
                  fill={represented ? `url(#${active})` : "#123963"}
                >
                  <title>
                    {represented
                      ? `${name} · nuestra juventud está presente`
                      : name}
                  </title>
                </path>
              );
            })}
          </g>
          <g className="presence-map-labels" aria-hidden="true">
            {labels
              .filter((label) => areas.some((area) => area.name === label.name))
              .map((label) => (
                <g key={label.name}>
                  <path d={label.line} />
                  <text x={label.x} y={label.y}>
                    {label.name}
                  </text>
                </g>
              ))}
          </g>
        </svg>
        <div className="presence-map-note">
          <span /> Una comunidad que nos conecta
        </div>
      </div>
      <figcaption className="presence-caption">
        <div>
          <strong>
            <AnimatedCount value={districtCatalog.length} />
            <span> distritos</span>
          </strong>
          <span>
            <AnimatedCount value={areas.length} delay={220} /> departamentos
            con información recibida
          </span>
        </div>
        <a
          href={pageHref("iglesias")}
          aria-label="Explorar el directorio de iglesias de UJELAB"
        >
          Explorar directorio <ArrowUpRight size={17} />
        </a>
      </figcaption>
    </figure>
  );
}
