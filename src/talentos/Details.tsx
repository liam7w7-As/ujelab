import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { readableError } from "../admin/model";
import {
  areas,
  durations,
  durationHelp,
  initials,
  kinds,
  modalities,
  PublicTalent,
  RequestInput,
  TalentApi,
  requestKey,
  clearRequestKey,
} from "./model";
import { demoTalentMember } from "./demo";
import { rememberTalentReturn } from "./state";
export default function TalentDetails({
  profile: p,
  demo,
  api,
  close,
}: {
  profile: PublicTalent;
  demo: boolean;
  api: TalentApi;
  close: () => void;
}) {
  const auth = useSession(),
    ref = useRef<HTMLDialogElement>(null),
    [formOpen, setFormOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState(""),
    [details, setDetails] = useState<RequestInput>({
      title: "",
      description: "",
      requester_name: demo
        ? "Participante de prueba"
        : (auth.profile?.full_name ?? ""),
      requester_phone: demo ? "70000000" : "",
      consent: false,
    });
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const user = demo ? demoTalentMember : auth.session!.user.id;
      await api.send(p.id, details, requestKey(user, p.id));
      clearRequestKey(user, p.id);
      setDone(true);
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  const active = demo || (auth.session && auth.access?.enabled);
  return (
    <dialog
      ref={ref}
      className="talent-detail-dialog"
      aria-labelledby="talent-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header className={"talent-detail-header area-" + p.area}>
        <button
          type="button"
          className="talent-close"
          aria-label="Cerrar perfil de talento"
          disabled={busy}
          onClick={close}
        >
          <X size={21} />
        </button>
        <span className="talent-avatar">{initials(p.display_name)}</span>
        <span className="talent-kicker">{areas[p.area]}</span>
        <h2 id="talent-detail-title">{p.display_name}</h2>
        <p>{p.profession}</p>
        <span>
          <MapPin size={13} />
          {p.district_name}
          {p.department ? " · " + p.department : ""}
        </span>
      </header>
      <div className="talent-detail-body">
        {done ? (
          <div className="talent-success">
            <CheckCircle2 size={36} />
            <h3>Tu solicitud está en camino.</h3>
            <p>
              Los responsables de UJELAB revisarán la propuesta y coordinarán el
              acercamiento. Puedes seguir su respuesta en Mis solicitudes.
            </p>
            <a
              className="talent-primary"
              href={pageHref(
                demo ? "demo-solicitudes-talento" : "solicitudes-talento",
              )}
            >
              Ver mis solicitudes
              <ArrowRight size={16} />
            </a>
          </div>
        ) : formOpen && active ? (
          <form className="talent-form" onSubmit={submit}>
            <button
              className="talent-text-link"
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              <ArrowLeft size={14} />
              Volver al perfil
            </button>
            <h3>Cuéntanos cómo podemos colaborar.</h3>
            <p>
              La solicitud llegará a los responsables de UJELAB del distrito de
              este perfil.
            </p>
            {error && (
              <p className="talent-alert error" role="alert">
                {error}
              </p>
            )}
            <label>
              Actividad o proyecto
              <input
                required
                minLength={4}
                maxLength={120}
                placeholder="Ej. Jornada de apoyo comunitario"
                value={details.title}
                onChange={(e) =>
                  setDetails({ ...details, title: e.target.value })
                }
              />
            </label>
            <label>
              ¿Qué apoyo necesitas?
              <textarea
                required
                rows={4}
                minLength={30}
                maxLength={1500}
                placeholder="Explica el propósito, la localidad y el tiempo que requerirá."
                value={details.description}
                onChange={(e) =>
                  setDetails({ ...details, description: e.target.value })
                }
              />
            </label>
            <div className="talent-fields-two">
              <label>
                Nombre de contacto
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  value={details.requester_name}
                  onChange={(e) =>
                    setDetails({ ...details, requester_name: e.target.value })
                  }
                />
              </label>
              <label>
                Celular de contacto
                <input
                  required
                  inputMode="tel"
                  pattern="[0-9]{8,15}"
                  maxLength={15}
                  autoComplete="tel"
                  value={details.requester_phone}
                  onChange={(e) =>
                    setDetails({
                      ...details,
                      requester_phone: e.target.value.replace(/\D/g, ""),
                    })
                  }
                />
              </label>
            </div>
            <label className="talent-check">
              <input
                type="checkbox"
                required
                checked={details.consent}
                onChange={(e) =>
                  setDetails({ ...details, consent: e.target.checked })
                }
              />
              Autorizo que la administración nacional y los responsables del
              distrito de este perfil utilicen mis datos para coordinar esta
              solicitud.
            </label>
            <button
              key="send-request"
              type="submit"
              className="talent-primary"
              disabled={busy}
            >
              {busy ? <LoaderCircle className="spin" size={17} /> : null}
              {busy ? "Enviando solicitud…" : "Enviar a los responsables"}
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <>
            <div className="talent-detail-badges">
              <span>{kinds[p.kind]}</span>
              <span>{modalities[p.modality]}</span>
              <span>
                <ShieldCheck size={13} />
                Perfil revisado
              </span>
            </div>
            <h3>Así puedo aportar.</h3>
            <p className="talent-bio">{p.bio}</p>
            <div className="talent-skill-tags">
              {p.skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <h3>Disponibilidad para servir</h3>
            <div className="talent-duration-list">
              {p.durations.map((d) => (
                <div key={d}>
                  <strong>{durations[d]}</strong>
                  <p>{durationHelp[d]}</p>
                </div>
              ))}
            </div>
            <p className="talent-contact-note">
              El acercamiento se coordina mediante UJELAB. El celular de este
              participante queda reservado para sus responsables.
            </p>
            {!p.accepting_requests ? (
              <p className="talent-alert">
                Este perfil tiene pausadas las nuevas solicitudes.
              </p>
            ) : active ? (
              <button
                key="start-request"
                type="button"
                className="talent-primary"
                onClick={(e) => {
                  e.preventDefault();
                  setFormOpen(true);
                }}
              >
                Solicitar colaboración
                <ArrowRight size={17} />
              </button>
            ) : (
              <a
                className="talent-primary"
                href={pageHref("login")}
                onClick={() => rememberTalentReturn("red", p.id)}
              >
                Iniciar sesión para coordinar
                <ArrowRight size={16} />
              </a>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
