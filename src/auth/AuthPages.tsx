"use client";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { InstitutionBrand, UjelabMark } from "../components/Identity";
import { pageHref, afterLoginHref } from "../navigation";
import { authRedirect, backendConfigured, getClient } from "./client";
import { useSession } from "./SessionProvider";
import { canAdmin, readableError, roleNames } from "../admin/model";
import { updateMyProfile } from "../admin/api";

export type AuthMode = "login" | "registro" | "recuperar";
const descriptions = {
  login: [
    "Qué bueno verte de nuevo.",
    "Tu comunidad, más cerca. Accede a tu cuenta de UJELAB.",
  ],
  registro: [
    "Tú también eres parte.",
    "Crea tu cuenta y conectemos el servicio de la juventud en Bolivia.",
  ],
  recuperar: [
    "Volvamos a conectar.",
    "Te ayudamos a recuperar el acceso a tu cuenta.",
  ],
};
export function StatusMessage({
  children,
  error = false,
}: {
  children: React.ReactNode;
  error?: boolean;
}) {
  return (
    <div
      className={"account-message" + (error ? " is-error" : "")}
      role={error ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
export function AccountFrame({
  children,
  compact = false,
}: {
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <main
      id="contenido"
      tabIndex={-1}
      className={"account-page" + (compact ? " account-compact" : "")}
    >
      <div className="account-top">
        <InstitutionBrand />
        <a href={pageHref("inicio")} className="account-back">
          <ArrowLeft size={16} />
          Volver al inicio
        </a>
      </div>
      <div className="account-layout">
        <aside className="account-story">
          <span className="account-eyebrow">
            <Sparkles size={15} />
            JUVENTUD LOS AMIGOS · BOLIVIA
          </span>
          <h1>
            Una misma fe.
            <br />
            Muchas formas
            <br />
            de <em>servir.</em>
          </h1>
          <p>
            Somos jóvenes de distintos distritos, unidos en Cristo y con un
            propósito compartido.
          </p>
          <UjelabMark className="account-shield" decorative />
          <div className="account-story-footer">
            <span className="account-live-dot" />
            Conectados para servir <span>UJELAB</span>
          </div>
        </aside>
        <section className="account-card">{children}</section>
      </div>
      <p className="account-bottom">
        <ShieldCheck size={15} />
        Una cuenta para la plataforma nacional UJELAB.
      </p>
    </main>
  );
}
function Password({
  label = "Contraseña",
  value,
  onChange,
  autoComplete = "current-password",
  required = true,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="account-field">
      <span>{label}</span>
      <div className="password-control">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={autoComplete === "current-password" ? 1 : 8}
          maxLength={128}
          required={required}
        />
        <button
          type="button"
          aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </label>
  );
}
export function AuthPage({ mode }: { mode: AuthMode }) {
  const auth = useSession();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [district, setDistrict] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const [file, setFile] = useState(false),
    [changing, setChanging] = useState(false);
  useEffect(() => {
    setFile(window.location.protocol === "file:");
    setChanging(
      new URLSearchParams(window.location.search).get("modo") === "cambiar",
    );
  }, []);
  const ready = backendConfigured && !file;
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const c = getClient();
      if (!c) throw new Error("Abre la versión web para utilizar tu cuenta.");
      if (mode === "registro") {
        if (!auth.schemaReady)
          throw new Error(
            "El registro se habilitará al completar la activación de UJELAB.",
          );
        const result = await c.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: authRedirect("/auth/confirmar/"),
            data: { full_name: name.trim(), district_id: district || null },
          },
        });
        if (result.error) throw result.error;
        if (result.data.session) {
          window.location.assign(afterLoginHref());
          return;
        }
        setSuccess(
          "Revisa tu correo para confirmar tu cuenta. Si ya estabas registrado, entra con tu contraseña o recupera el acceso.",
        );
      } else if (mode === "login") {
        const result = await c.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (result.error) throw result.error;
        await auth.reload();
        window.location.assign(afterLoginHref());
      } else if (changing) {
        if (!auth.session)
          throw new Error(
            "Abre el enlace de recuperación recibido en tu correo.",
          );
        const result = await c.auth.updateUser({ password });
        if (result.error) throw result.error;
        setSuccess(
          "Tu contraseña se actualizó. Ya puedes continuar con tu cuenta.",
        );
      } else {
        const result = await c.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: authRedirect("/recuperar/?modo=cambiar"),
        });
        if (result.error) throw result.error;
        setSuccess(
          "Si hay una cuenta con ese correo, recibirás un enlace para cambiar tu contraseña.",
        );
      }
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setError("");
    try {
      const c = getClient();
      if (!c || !auth.google)
        throw new Error("Google todavía no está habilitado en UJELAB.");
      const result = await c.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authRedirect("/auth/confirmar/"),
          queryParams: { prompt: "select_account" },
        },
      });
      if (result.error) throw result.error;
    } catch (e) {
      setError(readableError(e));
      setBusy(false);
    }
  }
  return (
    <AccountFrame>
      <span className="account-kicker">
        {mode === "login"
          ? "BIENVENIDO A UJELAB"
          : mode === "registro"
            ? "CREAR UNA CUENTA"
            : "RECUPERAR ACCESO"}
      </span>
      <h2>
        {changing && mode === "recuperar"
          ? "Elige tu nueva contraseña."
          : descriptions[mode][0]}
      </h2>
      <p className="account-intro">{descriptions[mode][1]}</p>
      {file && (
        <StatusMessage>
          Las cuentas necesitan la versión web. Abre el servidor local para
          acceder. Puedes revisar el{" "}
          <a href={pageHref("demo")}>panel de demostración</a> sin conexión.
        </StatusMessage>
      )}
      {!file && !backendConfigured && (
        <StatusMessage>
          La conexión de UJELAB está pendiente de configuración.
        </StatusMessage>
      )}
      {ready && !auth.loading && !auth.schemaReady && (
        <StatusMessage>
          La activación de las cuentas está pendiente. El registro estará
          disponible al instalar la base de UJELAB.
        </StatusMessage>
      )}
      {auth.session && mode !== "recuperar" && (
        <StatusMessage>
          Ya tienes una sesión abierta.{" "}
          <a href={pageHref("cuenta")}>
            Ir a mi cuenta <ArrowRight size={14} />
          </a>
        </StatusMessage>
      )}
      {mode !== "recuperar" && (
        <>
          <button
            className="google-access"
            type="button"
            onClick={google}
            disabled={!ready || !auth.schemaReady || !auth.google || busy}
          >
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.73-.06-1.42-.19-2.09H12v3.96h5.92a5.07 5.07 0 0 1-2.2 3.33v2.77h3.56c2.08-1.92 3.28-4.75 3.28-7.97Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.78l-3.56-2.77c-.98.66-2.23 1.06-3.72 1.06-2.87 0-5.3-1.94-6.17-4.55H2.15v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.83 13.96a6.6 6.6 0 0 1 0-3.92V7.2H2.15a11 11 0 0 0 0 9.6l3.68-2.84Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.49c1.62 0 3.07.56 4.22 1.65l3.16-3.16A10.59 10.59 0 0 0 12 1a11 11 0 0 0-9.85 6.2l3.68 2.84C6.7 7.43 9.13 5.49 12 5.49Z"
              />
            </svg>
            {auth.google ? "Continuar con Google" : "Google · próximamente"}
          </button>
          <div className="account-divider">
            <span>o continúa con tu correo</span>
          </div>
        </>
      )}
      <form onSubmit={submit} className="account-form">
        {mode === "registro" && (
          <>
            <label className="account-field">
              <span>Nombre y apellidos</span>
              <input
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={120}
                required
                placeholder="¿Cómo te llamas?"
              />
            </label>
            <label className="account-field">
              <span>
                Tu distrito <small>Opcional</small>
              </span>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              >
                <option value="">Lo elegiré después</option>
                {auth.districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                    {d.status === "planned" ? " · Previsto" : ""}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {!(mode === "recuperar" && changing) && (
          <label className="account-field">
            <span>Correo electrónico</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={254}
              placeholder="tu@correo.com"
            />
          </label>
        )}
        {(mode !== "recuperar" || changing) && (
          <Password
            value={password}
            onChange={setPassword}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            label={mode === "recuperar" ? "Nueva contraseña" : "Contraseña"}
          />
        )}
        {(mode === "registro" || changing) && (
          <small className="field-hint">Usa al menos 8 caracteres.</small>
        )}
        {mode === "login" && (
          <a className="account-forgot" href={pageHref("recuperar")}>
            Olvidé mi contraseña
          </a>
        )}
        {error && <StatusMessage error>{error}</StatusMessage>}
        {success && (
          <StatusMessage>
            <CheckCircle2 size={18} />
            {success}
          </StatusMessage>
        )}
        <button
          className="account-submit"
          type="submit"
          disabled={
            busy || !ready || (mode === "registro" && !auth.schemaReady)
          }
        >
          {busy ? <LoaderCircle className="spin" size={18} /> : null}
          {mode === "login"
            ? "Iniciar sesión"
            : mode === "registro"
              ? "Crear mi cuenta"
              : changing
                ? "Guardar contraseña"
                : "Enviar enlace"}
          <ArrowRight size={17} />
        </button>
      </form>
      {mode === "registro" && (
        <p className="account-note">
          <ShieldCheck size={17} />
          Tu cuenta es un nuevo registro. El censo anónimo conserva sus
          resultados originales.
        </p>
      )}
      <p className="account-switch">
        {mode === "login" ? (
          <>
            ¿Primera vez aquí?{" "}
            <a href={pageHref("registro")}>Crear una cuenta</a>
          </>
        ) : (
          <>
            ¿Ya tienes tu cuenta? <a href={pageHref("login")}>Iniciar sesión</a>
          </>
        )}
      </p>
    </AccountFrame>
  );
}
export function AccountPage() {
  const auth = useSession();
  const [name, setName] = useState(""),
    [district, setDistrict] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    if (auth.profile) {
      setName(auth.profile.full_name);
      setDistrict(auth.profile.district_id ?? "");
    }
  }, [auth.profile]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await updateMyProfile(name, district || null);
      await auth.reload();
      setSaved(true);
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  async function leave() {
    setBusy(true);
    setError("");
    try {
      await auth.signOut();
      window.location.assign(pageHref("login"));
    } catch (e) {
      setError(readableError(e));
      setBusy(false);
    }
  }
  return (
    <AccountFrame compact>
      {auth.loading ? (
        <Loading />
      ) : !auth.session ? (
        <>
          <span className="account-kicker">MI CUENTA</span>
          <h2>Primero, iniciemos sesión.</h2>
          <p className="account-intro">
            Accede para consultar y actualizar tu perfil.
          </p>
          <a className="account-submit" href={pageHref("login")}>
            Iniciar sesión
            <ArrowRight size={17} />
          </a>
          <p className="account-switch">
            <a href={pageHref("registro")}>Crear una cuenta</a>
          </p>
        </>
      ) : (
        <>
          <span className="account-avatar">
            <UserRound size={28} />
          </span>
          <span className="account-kicker">MI CUENTA · UJELAB</span>
          <h2>Hola, {auth.profile?.full_name.split(" ")[0] ?? "joven"}.</h2>
          <p className="account-intro">{auth.session.user.email}</p>
          {auth.error && <StatusMessage error>{auth.error}</StatusMessage>}
          {auth.access && !auth.access.enabled && (
            <StatusMessage error>
              Tu acceso está suspendido. Comunícate con la administración
              nacional.
            </StatusMessage>
          )}
          {auth.profile && (
            <form className="account-form" onSubmit={save}>
              <label className="account-field">
                <span>Nombre y apellidos</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  required
                />
              </label>
              <label className="account-field">
                <span>Distrito de tu perfil</span>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                >
                  <option value="">Sin especificar</option>
                  {auth.districts.map((d) => (
                    <option value={d.id} key={d.id}>
                      {d.name}
                      {d.status === "planned" ? " · Previsto" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <p className="account-note">
                Acceso ·{" "}
                {auth.access
                  ? roleNames[auth.access.role]
                  : "Pendiente de activación"}
                {auth.access?.role === "district_admin" && (
                  <>
                    {" "}
                    en{" "}
                    {auth.districts.find(
                      (d) => d.id === auth.access?.district_id,
                    )?.name ?? "tu distrito asignado"}
                  </>
                )}
              </p>
              {error && <StatusMessage error>{error}</StatusMessage>}
              {saved && (
                <StatusMessage>
                  <Check size={17} />
                  Perfil actualizado.
                </StatusMessage>
              )}
              <button
                className="account-submit"
                disabled={busy || !auth.access?.enabled}
              >
                {busy ? <LoaderCircle className="spin" size={17} /> : null}
                Guardar perfil
                <ArrowRight size={17} />
              </button>
            </form>
          )}
          <a className="account-secondary" href={pageHref("pedidos")}>
            Mis pedidos de UJELAB Shop
            <ArrowRight size={17} />
          </a>
          <a className="account-secondary" href={pageHref("mi-talento")}>
            Mi perfil de talento
            <ArrowRight size={17} />
          </a>
          <a
            className="account-secondary"
            href={pageHref("solicitudes-talento")}
          >
            Mis solicitudes de colaboración
            <ArrowRight size={17} />
          </a>
          {canAdmin(auth.access) && (
            <a className="account-secondary" href={pageHref("admin")}>
              Abrir administración
              <ArrowRight size={17} />
            </a>
          )}
          <button className="account-signout" onClick={leave} disabled={busy}>
            Cerrar sesión
          </button>
        </>
      )}
    </AccountFrame>
  );
}
export function Loading() {
  return (
    <div className="account-loading" role="status">
      <LoaderCircle size={24} className="spin" />
      Cargando tu cuenta…
    </div>
  );
}
export function ConfirmPage() {
  const auth = useSession(),
    [error, setError] = useState(""),
    [slow, setSlow] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1)),
      query = new URLSearchParams(window.location.search);
    const issue =
      params.get("error_description") ?? query.get("error_description");
    if (issue)
      setError(
        "El enlace no es válido o ya venció. Vuelve a solicitarlo desde el acceso.",
      );
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (auth.session && !auth.loading && !auth.error)
      window.location.replace(afterLoginHref());
  }, [auth.session, auth.loading, auth.error]);
  return (
    <AccountFrame compact>
      <span className="account-kicker">CONFIRMACIÓN</span>
      <h2>Conectando tu cuenta.</h2>
      {error || auth.error || slow ? (
        <>
          <StatusMessage error>
            {error ||
              auth.error ||
              "No pudimos completar el acceso. Abre el enlace en el mismo navegador donde creaste tu cuenta o inicia sesión de nuevo."}
          </StatusMessage>
          <a className="account-secondary" href={pageHref("login")}>
            Volver al acceso
            <ArrowRight size={17} />
          </a>
        </>
      ) : (
        <Loading />
      )}
    </AccountFrame>
  );
}
