import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { pageHref } from "../navigation";
import { useSession } from "../auth/SessionProvider";
import { rememberTalentReturn } from "./state";
export function TalentFrame({
  children,
  demo = false,
}: {
  children: React.ReactNode;
  demo?: boolean;
}) {
  return (
    <div className="talent-page" id="inicio">
      <SiteHeader page="talentos" />
      <main id="contenido" tabIndex={-1}>
        {demo && (
          <div className="talent-demo-banner">
            Demostración · Perfiles y solicitudes ficticios.
            <a href={pageHref("demo", "?seccion=talentos")}>
              Revisar administración
              <ArrowRight size={13} />
            </a>
          </div>
        )}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
export function TalentGate({
  demo,
  target,
  children,
}: {
  demo: boolean;
  target: "profile" | "requests";
  children: React.ReactNode;
}) {
  const auth = useSession();
  if (!demo && auth.loading)
    return (
      <div className="talent-empty" role="status">
        <LoaderCircle className="spin" size={25} />
        Cargando tu cuenta…
      </div>
    );
  if (!demo && !auth.session)
    return (
      <div className="talent-empty">
        <LockKeyhole size={32} />
        <h2>Tu aporte empieza contigo.</h2>
        <p>
          Inicia sesión para{" "}
          {target === "profile"
            ? "completar tu perfil voluntario"
            : "consultar tus solicitudes"}{" "}
          en UJELAB.
        </p>
        <a
          className="talent-primary"
          href={pageHref("login")}
          onClick={() => rememberTalentReturn(target)}
        >
          Iniciar sesión
          <ArrowRight size={16} />
        </a>
        <a
          className="talent-text-link"
          href={pageHref("registro")}
          onClick={() => rememberTalentReturn(target)}
        >
          Crear una cuenta
        </a>
      </div>
    );
  if (!demo && !auth.access?.enabled)
    return (
      <p className="talent-alert">
        Tu cuenta necesita estar habilitada. Comunícate con la administración
        para revisar tu acceso.
      </p>
    );
  return <>{children}</>;
}
export function TalentBack({ demo }: { demo: boolean }) {
  return (
    <a
      className="talent-text-link"
      href={pageHref(demo ? "demo-talentos" : "talentos")}
    >
      <ArrowLeft size={15} />
      Volver a la red
    </a>
  );
}
