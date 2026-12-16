"use client";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import { pageHref } from "../navigation";
export default function StatusPage({
  error = false,
  retry,
}: {
  error?: boolean;
  retry?: () => void;
}) {
  return (
    <div className="status-page" id="inicio">
      <SiteHeader />
      <main className="wrap status-main" id="contenido" tabIndex={-1}>
        <div className="status-orbit" aria-hidden="true">
          <span>{error ? "!" : "404"}</span>
          <i />
          <i />
        </div>
        <div className="status-copy">
          <span className="status-kicker">UJELAB · CONECTADOS PARA SERVIR</span>
          <h1>{error ? "Hagamos otro intento." : "Sigamos por aquí."}</h1>
          <p>
            {error
              ? "Esta página no pudo cargarse. Puedes volver a intentarlo o regresar al inicio."
              : "La página que buscas no está disponible o cambió de dirección. Puedes seguir explorando nuestra comunidad."}
          </p>
          <div className="status-actions">
            {retry ? (
              <button onClick={retry}>
                <RotateCcw size={17} />
                Volver a intentar
              </button>
            ) : (
              <a href={pageHref("inicio")}>
                <ArrowLeft size={17} />
                Volver al inicio
              </a>
            )}
            <a href={pageHref(error ? "inicio" : "observatorio")}>
              {error ? "Ir al inicio" : "Explorar el observatorio"}
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
