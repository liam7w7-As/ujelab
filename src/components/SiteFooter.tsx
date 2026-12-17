import { ArrowUp, ArrowUpRight } from "lucide-react";
import { InstitutionBrand } from "./Identity";
import { pageHref } from "../navigation";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <InstitutionBrand />
            <p>
              Unión Juventud Evangélica
              <br />
              de los Amigos de Bolivia.
            </p>
          </div>
          <nav aria-label="Enlaces del pie de página">
            <a href={pageHref("talentos")}>
              Red de talentos <ArrowUpRight size={15} />
            </a>
            <a href={pageHref("shop")}>
              UJELAB Shop <ArrowUpRight size={15} />
            </a>
            <a href={pageHref("inicio", "#nosotros")}>Quiénes somos</a>
            <a href={pageHref("inicio", "#organizacion")}>Organización</a>
            <a href={pageHref("inicio", "#comunidad")}>Nuestra comunidad</a>
            <a href={pageHref("inicio", "#actividades")}>Actividades</a>
            <a href={pageHref("iglesias")}>
              Iglesias <ArrowUpRight size={15} />
            </a>
            <a href={pageHref("observatorio")}>
              Observatorio <ArrowUpRight size={15} />
            </a>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>UJELAB · Juventud Los Amigos · Bolivia</span>
          <a href="#inicio">
            Volver arriba <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
