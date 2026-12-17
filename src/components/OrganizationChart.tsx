import {
  ArrowDown,
  ArrowUpRight,
  Church,
  Network,
  UsersRound,
} from "lucide-react";
import { districtCatalog } from "../content/distritos";
import { pageHref } from "../navigation";
import { UjelabMark } from "./Identity";

export default function OrganizationChart() {
  return (
    <section
      className="home-organization home-section"
      id="organizacion"
      aria-labelledby="organization-title"
    >
      <div className="wrap">
        <div className="organization-heading" data-reveal>
          <div>
            <span className="section-label">Nuestra organización</span>
            <h2 id="organization-title">
              Así nos <em>organizamos.</em>
            </h2>
          </div>
          <p>
            Una directiva nacional, 16 distritos y las sociedades de jóvenes que
            dan vida a UJELAB en cada comunidad.
          </p>
        </div>
        <div className="organization-chart" aria-label="Organigrama de UJELAB">
          <div className="organization-national" data-reveal>
            <UjelabMark className="emblem-uje" decorative />
            <div>
              <span>UJELAB</span>
              <h3>Directiva nacional</h3>
            </div>
            <Network size={27} aria-hidden="true" />
          </div>
          <div className="organization-connector" aria-hidden="true">
            <ArrowDown size={20} />
          </div>
          <div className="organization-level-label">
            <span />
            Distritos · Directivas distritales
            <span />
          </div>
          <ol className="organization-districts">
            {districtCatalog.map((district) => (
              <li key={district.name} data-reveal>
                <a
                  href={pageHref("observatorio", "?distrito=" + district.slug)}
                  className={district.reported ? "" : "is-unreported"}
                >
                  <span className="organization-number">
                    {String(district.number).padStart(2, "0")}
                  </span>
                  <div>
                    <small>Distrito</small>
                    <h3>{district.label}</h3>
                    <span>
                      {district.reported
                        ? "Directiva distrital"
                        : "Sin información recibida"}
                    </span>
                  </div>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
          <div className="organization-connector" aria-hidden="true">
            <ArrowDown size={20} />
          </div>
          <div className="organization-societies" data-reveal>
            <div>
              <UsersRound size={27} />
              <div>
                <h3>Sociedades de jóvenes</h3>
                <p>Sus directivas acompañan la vida de cada sociedad.</p>
              </div>
            </div>
            <ArrowDown
              className="organization-society-arrow"
              size={20}
              aria-hidden="true"
            />
            <div>
              <Church size={27} />
              <div>
                <h3>Sociedades de jóvenes dependientes</h3>
                <p>Con sus respectivas directivas.</p>
              </div>
            </div>
          </div>
        </div>
        <p className="organization-note">
          Caranavi forma parte de la organización y está pendiente de entrega de
          información. Cochabamba figura como distrito número 16.
        </p>
      </div>
    </section>
  );
}
