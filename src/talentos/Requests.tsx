"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, ClipboardList, LoaderCircle } from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { shortDate, readableError } from "../admin/model";
import { TalentRequest, requestStates, missingSchema } from "./model";
import { realTalentApi } from "./api";
import { demoTalentApi } from "./demo";
import { TalentFrame, TalentGate, TalentBack } from "./Frame";
export default function MyTalentRequests({ demo = false }: { demo?: boolean }) {
  const auth = useSession();
  return (
    <TalentFrame demo={demo}>
      <div className="wrap talent-personal">
        <TalentBack demo={demo} />
        <TalentGate demo={demo} target="requests">
          <RequestList
            key={demo ? "demo" : auth.session?.user.id}
            demo={demo}
          />
        </TalentGate>
      </div>
    </TalentFrame>
  );
}
function RequestList({ demo }: { demo: boolean }) {
  const api = useMemo(() => (demo ? demoTalentApi() : realTalentApi), [demo]),
    [requests, setRequests] = useState<TalentRequest[]>([]),
    [busy, setBusy] = useState(true),
    [changing, setChanging] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  async function load() {
    setBusy(true);
    setError("");
    try {
      setRequests(await api.requests());
    } catch (e) {
      setError(
        missingSchema(e)
          ? "Las solicitudes de la red se habilitarán próximamente."
          : readableError(e),
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [api]);
  async function cancel(r: TalentRequest) {
    setChanging(r.id);
    setError("");
    setNotice("");
    try {
      await api.changeRequest(r.id, "cancelled", "", r.updated_at);
      await load();
      setNotice("La solicitud se canceló.");
    } catch (e) {
      setError(readableError(e));
    } finally {
      setChanging("");
    }
  }
  return (
    <>
      <div className="talent-personal-heading">
        <div>
          <span className="talent-kicker">COLABORAR EMPIEZA CONVERSANDO</span>
          <h1>Mis solicitudes.</h1>
          <p>
            Revisa las propuestas que enviaste y la respuesta de los
            responsables.
          </p>
        </div>
        <button className="talent-outline" disabled={busy} onClick={load}>
          Actualizar
        </button>
      </div>
      {error && (
        <p className="talent-alert error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="talent-alert success" role="status">
          <Check size={16} />
          {notice}
        </p>
      )}
      {busy ? (
        <div className="talent-empty" role="status">
          <LoaderCircle className="spin" size={25} />
          Consultando tus solicitudes…
        </div>
      ) : !requests.length ? (
        <div className="talent-coming">
          <ClipboardList size={35} />
          <h2>Tu próxima colaboración puede empezar aquí.</h2>
          <p>
            Explora la red y cuéntanos qué apoyo necesita tu actividad o
            proyecto.
          </p>
          <a
            className="talent-primary"
            href={pageHref(demo ? "demo-talentos" : "talentos")}
          >
            Explorar talentos
            <ArrowRight size={16} />
          </a>
        </div>
      ) : (
        <div className="talent-request-grid">
          {requests
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((r) => (
              <article key={r.id}>
                <header>
                  <span className={"talent-badge " + r.status}>
                    {requestStates[r.status]}
                  </span>
                  <span>{shortDate(r.created_at)}</span>
                </header>
                <h2>{r.title}</h2>
                <p>{r.description}</p>
                <div className="talent-request-reply">
                  <strong>Respuesta de UJELAB</strong>
                  <p>
                    {r.reply ||
                      "Tu propuesta está pendiente de atención. Los responsables coordinarán el acercamiento."}
                  </p>
                </div>
                {r.status === "new" && (
                  <button
                    className="talent-text-link"
                    disabled={!!changing}
                    onClick={() => void cancel(r)}
                  >
                    {changing === r.id ? "Cancelando…" : "Cancelar solicitud"}
                  </button>
                )}
              </article>
            ))}
        </div>
      )}
    </>
  );
}
export function DemoTalentRequests() {
  return <MyTalentRequests demo />;
}
