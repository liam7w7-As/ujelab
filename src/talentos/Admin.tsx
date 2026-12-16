import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ClipboardList,
  Download,
  HandHeart,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { Access, District, readableError, shortDate } from "../admin/model";
import { pageHref } from "../navigation";
import { downloadCsv } from "../iglesias/model";
import {
  TalentApi,
  TalentRecord,
  TalentRequest,
  TalentSnapshot,
  areas,
  kinds,
  durations,
  modalities,
  states,
  requestStates,
  initials,
  missingSchema,
  normalize,
} from "./model";
export default function TalentAdmin({
  api,
  access,
  districts,
  demo,
  onChanged,
}: {
  api: TalentApi;
  access: Access;
  districts: District[];
  demo: boolean;
  onChanged: () => Promise<void>;
}) {
  const [data, setData] = useState<TalentSnapshot | null>(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [setup, setSetup] = useState(false),
    [notice, setNotice] = useState(""),
    [tab, setTab] = useState<"profiles" | "requests">("profiles"),
    [query, setQuery] = useState(""),
    [state, setState] = useState("pending"),
    [district, setDistrict] = useState(""),
    [selected, setSelected] = useState<TalentRecord | null>(null),
    [request, setRequest] = useState<TalentRequest | null>(null),
    [limit, setLimit] = useState(24);
  async function load() {
    setBusy(true);
    setError("");
    setSetup(false);
    try {
      setData(await api.admin());
    } catch (e) {
      if (missingSchema(e)) setSetup(true);
      else setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [api]);
  useEffect(() => setLimit(24), [query, state, tab, district]);
  async function changed(message: string) {
    await load();
    setNotice(message);
    await onChanged();
  }
  if (setup)
    return (
      <div className="talent-empty">
        <HandHeart size={35} />
        <h2>La red está lista para activarse.</h2>
        <p>
          Ejecuta la consulta de la fase 6 en el proyecto independiente de
          UJELAB y actualiza este panel.
        </p>
        <button className="talent-primary" onClick={load}>
          Actualizar red
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="talent-empty">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="talent-outline" onClick={load}>
              Volver a intentar
            </button>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" size={25} />
            Cargando la red de talentos…
          </>
        )}
      </div>
    );
  const districtName = (id: string | null) =>
    districts.find((d) => d.id === id)?.name ?? "Sin distrito";
  const profiles = data.profiles.filter(
    (p) =>
      (!state || p.status === state) &&
      (!district || p.district_id === district) &&
      (!query ||
        normalize(
          [
            p.display_name,
            p.profession,
            ...p.skills,
            districtName(p.district_id),
          ].join(" "),
        ).includes(normalize(query))),
  );
  const requests = data.requests.filter(
    (r) =>
      (!state || r.status === state) &&
      (!district ||
        data.profiles.find((p) => p.id === r.talent_id)?.district_id ===
          district) &&
      (!query ||
        normalize(
          r.title +
            " " +
            r.requester_name +
            " " +
            (data.profiles.find((p) => p.id === r.talent_id)?.display_name ??
              ""),
        ).includes(normalize(query))),
  );
  return (
    <div className="talent-admin">
      <div className="talent-admin-intro">
        <div>
          <span className="talent-kicker">
            PERSONAS QUE APORTAN, EQUIPOS QUE ACOMPAÑAN
          </span>
          <h2>Conectemos sus talentos.</h2>
          <p>
            {access.role === "national_admin"
              ? "Revisa los perfiles y acompaña las colaboraciones de todos los distritos."
              : "Revisa los perfiles y solicitudes del ámbito de tu distrito."}
          </p>
        </div>
        <a
          className="talent-outline"
          href={pageHref(demo ? "demo-talentos" : "talentos")}
        >
          Ver la red
          <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="talent-admin-stats">
        <article>
          <UsersRound size={19} />
          <strong>
            {data.profiles.filter((p) => p.status === "published").length}
          </strong>
          <span>Perfiles publicados</span>
        </article>
        <article>
          <ShieldCheck size={19} />
          <strong>
            {data.profiles.filter((p) => p.status === "pending").length}
          </strong>
          <span>Esperando revisión</span>
        </article>
        <article>
          <ClipboardList size={19} />
          <strong>
            {data.requests.filter((r) => r.status === "new").length}
          </strong>
          <span>Solicitudes por atender</span>
        </article>
      </div>
      {error && (
        <p role="alert" className="talent-alert error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="talent-alert success">
          <Check size={16} />
          {notice}
        </p>
      )}
      <div className="talent-admin-tabs">
        <button
          aria-pressed={tab === "profiles"}
          onClick={() => {
            setTab("profiles");
            setState("pending");
            setQuery("");
          }}
        >
          Perfiles y revisión
        </button>
        <button
          aria-pressed={tab === "requests"}
          onClick={() => {
            setTab("requests");
            setState("new");
            setQuery("");
          }}
        >
          Solicitudes de colaboración
          <span>{data.requests.filter((r) => r.status === "new").length}</span>
        </button>
      </div>
      <div className="talent-admin-toolbar">
        <label className="talent-search">
          <Search size={16} />
          <input
            aria-label="Buscar en la gestión de talentos"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "profiles"
                ? "Nombre, profesión o habilidad…"
                : "Actividad, perfil o solicitante…"
            }
          />
        </label>
        <select
          aria-label="Estado en la gestión de talentos"
          value={state}
          onChange={(e) => setState(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {Object.entries(tab === "profiles" ? states : requestStates).map(
            ([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ),
          )}
        </select>
        {access.role === "national_admin" && (
          <select
            aria-label="Distrito en la gestión de talentos"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="">Todos los distritos</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
        <button
          className="talent-outline"
          onClick={load}
          disabled={busy}
          aria-label="Actualizar talentos"
        >
          <RefreshCw size={15} />
        </button>
        {tab === "profiles" && (
          <button
            className="talent-outline"
            disabled={!profiles.length}
            onClick={() =>
              downloadCsv("UJELAB-red-talentos.csv", [
                [
                  "Nombre mostrado",
                  "Distrito",
                  "Aporte",
                  "Tipo",
                  "Área",
                  "Habilidades",
                  "Disponibilidad",
                  "Modalidad",
                  "Estado",
                ],
                ...profiles.map((p) => [
                  p.display_name,
                  districtName(p.district_id),
                  p.profession,
                  kinds[p.kind],
                  areas[p.area],
                  p.skills.join(", "),
                  p.durations.map((d) => durations[d]).join(", "),
                  modalities[p.modality],
                  states[p.status],
                ]),
              ])
            }
          >
            <Download size={15} />
            Exportar perfiles
          </button>
        )}
      </div>
      {tab === "profiles" ? (
        <div className="talent-admin-profiles">
          {profiles.slice(0, limit).map((p) => (
            <article key={p.id}>
              <span className="talent-avatar">{initials(p.display_name)}</span>
              <div>
                <span className={"talent-badge " + p.status}>
                  {states[p.status]}
                </span>
                <h3>{p.display_name}</h3>
                <p>
                  {p.profession || "Presentación por completar"} ·{" "}
                  {districtName(p.district_id)}
                </p>
                <small>{areas[p.area]}</small>
              </div>
              <button className="talent-outline" onClick={() => setSelected(p)}>
                Revisar perfil
                <ArrowUpRight size={14} />
              </button>
            </article>
          ))}
          {!profiles.length && (
            <p className="talent-empty">No hay perfiles con esta selección.</p>
          )}
        </div>
      ) : (
        <div className="talent-admin-requests">
          {requests.slice(0, limit).map((r) => (
            <button key={r.id} onClick={() => setRequest(r)}>
              <span>
                <strong>{r.title}</strong>
                <small>
                  {r.requester_name} →{" "}
                  {data.profiles.find((p) => p.id === r.talent_id)
                    ?.display_name ?? "Perfil retirado"}
                </small>
              </span>
              <span className={"talent-badge " + r.status}>
                {requestStates[r.status]}
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {!requests.length && (
            <p className="talent-empty">
              Las solicitudes aparecerán aquí cuando se envíen desde la red.
            </p>
          )}
        </div>
      )}
      {(tab === "profiles" ? profiles : requests).length > limit && (
        <button
          className="talent-load-more"
          onClick={() => setLimit((n) => n + 24)}
        >
          Mostrar más registros
        </button>
      )}
      {selected && (
        <ReviewDialog
          profile={selected}
          district={districtName(selected.district_id)}
          api={api}
          close={() => setSelected(null)}
          saved={() => changed("Revisión guardada.")}
        />
      )}
      {request && (
        <RequestDialog
          request={request}
          profile={data.profiles.find((p) => p.id === request.talent_id)}
          api={api}
          close={() => setRequest(null)}
          saved={() => changed("Solicitud actualizada.")}
        />
      )}
    </div>
  );
}
function ContactLink({ phone, label }: { phone: string; label: string }) {
  const p = phone.length === 8 ? "591" + phone : phone;
  return phone ? (
    <a
      className="talent-text-link"
      href={"https://wa.me/" + p}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}: {phone}
      <ArrowUpRight size={13} />
    </a>
  ) : (
    <span className="talent-private-hint">Celular no disponible</span>
  );
}
function ReviewDialog({
  profile: p,
  district,
  api,
  close,
  saved,
}: {
  profile: TalentRecord;
  district: string;
  api: TalentApi;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [action, setAction] = useState<"approve" | "changes" | "hide">(
      p.status === "published" ? "hide" : "approve",
    ),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const canReview = ["pending", "published"].includes(p.status);
  return (
    <dialog
      ref={ref}
      className="talent-review-dialog"
      aria-labelledby="talent-review-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <div>
          <span className="talent-kicker">REVISIÓN DEL PERFIL</span>
          <h2 id="talent-review-title">{p.display_name}</h2>
          <p>
            {district} · {states[p.status]}
          </p>
        </div>
        <button aria-label="Cerrar revisión" disabled={busy} onClick={close}>
          <X size={21} />
        </button>
      </header>
      <div className="talent-review-body">
        <span className="talent-badge">
          {kinds[p.kind]} · {areas[p.area]}
        </span>
        <h3>{p.profession || "Presentación por completar"}</h3>
        <p className="talent-bio">{p.bio || "Sin presentación."}</p>
        <div className="talent-skill-tags">
          {p.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <p className="talent-review-availability">
          {p.durations.map((d) => durations[d]).join(" · ")} ·{" "}
          {modalities[p.modality]}
        </p>
        <div className="talent-private-panel">
          <strong>Contacto reservado para coordinación</strong>
          <ContactLink
            phone={p.private.phone}
            label="Contactar al participante"
          />
          <span>
            {p.public_consent
              ? "Publicación autorizada"
              : "Sin autorización de publicación"}{" "}
            ·{" "}
            {p.private.contact_consent
              ? "Contacto autorizado"
              : "Contacto no autorizado"}
          </span>
        </div>
        {p.private.review_note && (
          <div className="talent-review-note">
            <strong>Revisión anterior</strong>
            <p>{p.private.review_note}</p>
          </div>
        )}
        {canReview ? (
          <form
            className="talent-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                await api.review(p.id, action, note, p.updated_at);
                await saved();
                close();
              } catch (e) {
                setError(readableError(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {error && (
              <p role="alert" className="talent-alert error">
                {error}
              </p>
            )}
            <label>
              Acción de revisión
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as typeof action)}
              >
                {p.status === "pending" ? (
                  <>
                    <option value="approve">Aprobar publicación</option>
                    <option value="changes">
                      Solicitar cambios al participante
                    </option>
                  </>
                ) : (
                  <option value="hide">Retirar la publicación</option>
                )}
              </select>
            </label>
            <label>
              Mensaje para el participante{" "}
              <small>
                {action === "approve" ? "Opcional" : "Explica el motivo"}
              </small>
              <textarea
                rows={3}
                maxLength={1000}
                minLength={action === "approve" ? undefined : 5}
                required={action !== "approve"}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <p>
              Revisa con el participante el contenido y la autorización. La
              revisión del perfil no acredita sus títulos o certificaciones.
            </p>
            <button className="talent-primary" disabled={busy}>
              {busy ? "Guardando revisión…" : "Guardar revisión"}
            </button>
          </form>
        ) : (
          <p className="talent-alert">
            El participante debe enviar su perfil a revisión antes de que pueda
            publicarse.
          </p>
        )}
      </div>
    </dialog>
  );
}
function RequestDialog({
  request: r,
  profile: p,
  api,
  close,
  saved,
}: {
  request: TalentRequest;
  profile: TalentRecord | undefined;
  api: TalentApi;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [state, setState] = useState(r.status),
    [reply, setReply] = useState(r.reply),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const allowed =
    r.status === "new"
      ? ["new", "coordinating", "declined", "cancelled"]
      : r.status === "coordinating"
        ? ["coordinating", "agreed", "declined", "cancelled"]
        : r.status === "agreed"
          ? ["agreed", "completed", "cancelled"]
          : [r.status];
  return (
    <dialog
      ref={ref}
      className="talent-review-dialog"
      aria-labelledby="talent-request-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <div>
          <span className="talent-kicker">COORDINACIÓN DE APOYO</span>
          <h2 id="talent-request-title">{r.title}</h2>
          <p>{shortDate(r.created_at)}</p>
        </div>
        <button aria-label="Cerrar solicitud" disabled={busy} onClick={close}>
          <X size={21} />
        </button>
      </header>
      <div className="talent-review-body">
        <p className="talent-bio">{r.description}</p>
        <div className="talent-private-panel">
          <strong>Solicitante · {r.requester_name}</strong>
          <ContactLink
            phone={r.requester_phone}
            label="Contactar al solicitante"
          />
          <strong>Perfil · {p?.display_name ?? "Perfil retirado"}</strong>
          {p?.private.phone ? (
            <ContactLink
              phone={p.private.phone}
              label="Contactar al participante"
            />
          ) : (
            <span>
              El participante retiró su contacto o no está disponible.
            </span>
          )}
        </div>
        <form
          className="talent-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api.changeRequest(r.id, state, reply, r.updated_at);
              await saved();
              close();
            } catch (e) {
              setError(readableError(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {error && (
            <p className="talent-alert error" role="alert">
              {error}
            </p>
          )}
          <label>
            Estado de coordinación
            <select
              value={state}
              onChange={(e) => setState(e.target.value as typeof state)}
            >
              {allowed.map((id) => (
                <option key={id} value={id}>
                  {requestStates[id as keyof typeof requestStates]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Respuesta visible para el solicitante
            <textarea
              rows={4}
              maxLength={1000}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Indica el avance de la coordinación o el siguiente paso."
            />
          </label>
          <p>
            Acuerda el apoyo con ambas partes y evita incluir datos privados del
            participante en la respuesta.
          </p>
          <button className="talent-primary" disabled={busy}>
            {busy ? "Actualizando…" : "Guardar coordinación"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
