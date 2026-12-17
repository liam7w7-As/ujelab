"use client";

import { useRef } from "react";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  ClipboardList,
  Target,
} from "lucide-react";
import { censusContext } from "../content/censo-contexto";
import { districtCatalog } from "../content/distritos";
import useScrollReveal from "../components/useScrollReveal";

export default function CensusPurpose() {
  const root = useRef<HTMLElement>(null);
  useScrollReveal(root);
  const reported = districtCatalog.filter(
    (district) => district.reported,
  ).length;

  return (
    <section
      className="o-purpose"
      id="proposito-del-censo"
      aria-labelledby="census-purpose-title"
      ref={root}
    >
      <div className="wrap">
        <div className="o-purpose-heading" data-enter>
          <div>
            <span className="kicker">
              Censo UJELAB 2026 · Nuestro propósito
            </span>
            <h2 id="census-purpose-title">Por qué hicimos el censo</h2>
            <p>
              Conocer a nuestra juventud para planificar mejor y fortalecer
              nuestra misión de servir y apoyar a la iglesia.
            </p>
          </div>
          <a href="#resultados">
            Consultar resultados <ArrowDown size={18} />
          </a>
        </div>
        <div className="o-purpose-grid">
          <article className="o-purpose-general" data-enter>
            <span className="o-purpose-icon">
              <Target size={27} aria-hidden="true" />
            </span>
            <h3>Objetivo general</h3>
            <p>{censusContext.general}</p>
            <span className="o-purpose-signature">
              Conocer para servir mejor
            </span>
          </article>
          <details className="o-purpose-objectives" open data-enter>
            <summary>
              <h3>Objetivos específicos</h3>
              <ChevronDown size={21} aria-hidden="true" />
            </summary>
            <ol>
              {censusContext.objectives.map((objective, index) => (
                <li key={objective.title}>
                  <span className="o-purpose-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h4>{objective.title}</h4>
                  <p>{objective.description}</p>
                </li>
              ))}
            </ol>
          </details>
        </div>
        <div className="o-purpose-method" data-enter>
          <ClipboardList size={25} aria-hidden="true" />
          <div>
            <h3>Cómo se realizó el estudio</h3>
            <p>{censusContext.methodology}</p>
          </div>
        </div>
        <div className="o-purpose-scope">
          <p>
            <strong>Alcance de esta edición.</strong> UJELAB cuenta con{" "}
            {districtCatalog.length} distritos; se recibió información de{" "}
            {reported}. Caranavi está pendiente de entrega de datos. Los
            resultados describen a quienes respondieron.
          </p>
          <p>
            Los objetivos corresponden al proyecto del censo. Esta consulta
            pública presenta cifras agrupadas del censo físico anónimo.
          </p>
          <a href="#resultados">
            Explorar el Observatorio <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}
