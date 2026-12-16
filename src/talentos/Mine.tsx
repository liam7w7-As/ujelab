"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  HandHeart,
  LoaderCircle,
  Save,
  Send,
} from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { demoDistricts } from "../admin/demo";
import { readableError } from "../admin/model";
import { realTalentApi } from "./api";
import { demoTalentApi } from "./demo";
import {
  areas,
  kinds,
  modalities,
  durations,
  durationHelp,
  states,
  ProfileInput,
  ContactInput,
  TalentRecord,
  emptyProfile,
  skillList,
  validateProfile,
  initials,
  missingSchema,
} from "./model";
import { TalentFrame, TalentGate, TalentBack } from "./Frame";
export default function MyTalent({ demo = false }: { demo?: boolean }) {
  const auth = useSession();
  return (
    <TalentFrame demo={demo}>
      <div className="wrap talent-personal">
        <TalentBack demo={demo} />
        <TalentGate demo={demo} target="profile">
          <ProfileEditor
            key={demo ? "demo" : auth.session?.user.id}
            demo={demo}
          />
        </TalentGate>
      </div>
    </TalentFrame>
  );
}
function ProfileEditor({ demo }: { demo: boolean }) {
  const auth = useSession(),
    api = useMemo(() => (demo ? demoTalentApi() : realTalentApi), [demo]),
    [record, setRecord] = useState<TalentRecord | null>(null),
    [profile, setProfile] = useState<ProfileInput>(emptyProfile()),
    [contact, setContact] = useState<ContactInput>({
      phone: "",
      contact_consent: false,
    }),
    [skills, setSkills] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [setup, setSetup] = useState(false);
  const districts = demo ? demoDistricts() : auth.districts;
  function hydrate(p: TalentRecord | null) {
    setRecord(p);
    if (p) {
      const { private: meta, status, created_at, ...form } = p;
      setProfile(form);
      setContact({ phone: meta.phone, contact_consent: meta.contact_consent });
      setSkills(p.skills.join(", "));
    } else
      setProfile({
        ...emptyProfile(
          demo ? (districts[0]?.id ?? "") : (auth.profile?.district_id ?? ""),
        ),
        display_name: demo
          ? "Mi nombre · Ejemplo"
          : (auth.profile?.full_name ?? ""),
      });
  }
  async function load() {
    setLoading(true);
    setError("");
    setSetup(false);
    try {
      hydrate(await api.mine());
    } catch (e) {
      if (missingSchema(e)) setSetup(true);
      else setError(readableError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [api]);
  async function save(submit: boolean) {
    if (busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const p = { ...profile, skills: skillList(skills) };
      validateProfile(p, contact, submit);
      await api.save(p, contact, submit);
      hydrate(await api.mine());
      setNotice(
        submit
          ? "Tu perfil se envió a revisión. Aparecerá en la red cuando los responsables lo aprueben."
          : "Borrador guardado. Puedes seguir completándolo cuando quieras.",
      );
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  async function withdraw() {
    if (!record || busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.withdraw(record.id, record.updated_at);
      hydrate(await api.mine());
      setNotice(
        "Tu perfil se retiró de la red y se eliminó el celular guardado para coordinar.",
      );
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <div className="talent-empty" role="status">
        <LoaderCircle className="spin" size={24} />
        Cargando tu perfil…
      </div>
    );
  if (setup)
    return (
      <div className="talent-empty">
        <HandHeart size={34} />
        <h2>Estamos preparando este espacio.</h2>
        <p>
          La inscripción de perfiles se habilitará cuando la administración
          active la red.
        </p>
        <button className="talent-outline" onClick={load}>
          Actualizar
        </button>
      </div>
    );
  return (
    <>
      <div className="talent-personal-heading">
        <div>
          <span className="talent-kicker">TU APORTE TIENE UN LUGAR</span>
          <h1>Mi perfil de talento.</h1>
          <p>
            Comparte lo que sabes hacer y el tiempo con el que puedes apoyar.
          </p>
        </div>
        {record && (
          <span className={"talent-badge " + record.status}>
            {states[record.status]}
          </span>
        )}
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
      {record?.private.review_note && (
        <div className="talent-review-note">
          <strong>Mensaje de tus responsables</strong>
          <p>{record.private.review_note}</p>
        </div>
      )}
      <div className="talent-editor-layout">
        <form
          className="talent-form talent-profile-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save(true);
          }}
        >
          <section>
            <span className="talent-form-number">01</span>
            <h2>Así quiero presentarme.</h2>
            <p>
              Estos datos aparecerán en tu perfil público si autorizas su
              publicación.
            </p>
            <label>
              Nombre para mostrar
              <input
                required
                minLength={2}
                maxLength={100}
                value={profile.display_name}
                onChange={(e) =>
                  setProfile({ ...profile, display_name: e.target.value })
                }
              />
              <small>Puedes usar tu nombre y la inicial de tu apellido.</small>
            </label>
            <div className="talent-fields-two">
              <label>
                Distrito
                <select
                  value={profile.district_id ?? ""}
                  onChange={(e) =>
                    setProfile({ ...profile, district_id: e.target.value })
                  }
                >
                  <option value="">Selecciona tu distrito</option>
                  {districts
                    .filter((d) => d.status !== "archived")
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                        {d.status === "planned" ? " · Previsto" : ""}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Tipo de aporte
                <select
                  value={profile.kind}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      kind: e.target.value as ProfileInput["kind"],
                    })
                  }
                >
                  {Object.entries(kinds).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Profesión, oficio o talento
              <input
                minLength={2}
                maxLength={120}
                placeholder="Ej. Agronomía, carpintería, música…"
                value={profile.profession}
                onChange={(e) =>
                  setProfile({ ...profile, profession: e.target.value })
                }
              />
            </label>
            <label>
              Área en la que puedes apoyar
              <select
                value={profile.area}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    area: e.target.value as ProfileInput["area"],
                  })
                }
              >
                {Object.entries(areas).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Habilidades <small>Separa cada una con una coma · hasta 12</small>
              <input
                maxLength={500}
                placeholder="Ej. Enseñanza, organización, primeros auxilios"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </label>
            <label>
              ¿Cómo te gustaría aportar?
              <textarea
                rows={5}
                maxLength={1600}
                placeholder="Cuéntanos tu experiencia y qué tipo de apoyo puedes ofrecer."
                value={profile.bio}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
              />
              <small>
                No incluyas teléfonos, correos ni direcciones en esta
                presentación pública.
              </small>
            </label>
          </section>
          <section>
            <span className="talent-form-number">02</span>
            <h2>Mi tiempo para servir.</h2>
            <p>
              La disponibilidad se acuerda para cada actividad. Puedes elegir
              varios plazos.
            </p>
            <fieldset className="talent-duration-choices">
              <legend>Tiempo disponible</legend>
              {Object.entries(durations).map(([id, label]) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={profile.durations.includes(
                      id as keyof typeof durations,
                    )}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        durations: e.target.checked
                          ? [...profile.durations, id as keyof typeof durations]
                          : profile.durations.filter((d) => d !== id),
                      })
                    }
                  />
                  <span>
                    <strong>{label}</strong>
                    <small>{durationHelp[id as keyof typeof durations]}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            <label>
              Modalidad de apoyo
              <select
                value={profile.modality}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    modality: e.target.value as ProfileInput["modality"],
                  })
                }
              >
                {Object.entries(modalities).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="talent-check">
              <input
                type="checkbox"
                checked={profile.accepting_requests}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    accepting_requests: e.target.checked,
                  })
                }
              />
              Estoy disponible para recibir nuevas solicitudes de colaboración.
            </label>
          </section>
          <section>
            <span className="talent-form-number">03</span>
            <h2>Tú eliges cómo participar.</h2>
            <label className="talent-check talent-consent">
              <input
                type="checkbox"
                checked={profile.public_consent}
                onChange={(e) =>
                  setProfile({ ...profile, public_consent: e.target.checked })
                }
              />
              Autorizo que UJELAB publique el nombre, distrito, presentación,
              habilidades y disponibilidad que completé en este perfil.
            </label>
            <label className="talent-check talent-consent">
              <input
                type="checkbox"
                checked={contact.contact_consent}
                onChange={(e) =>
                  setContact({ ...contact, contact_consent: e.target.checked })
                }
              />
              Autorizo compartir mi celular con la administración nacional y los
              responsables de mi distrito para coordinar apoyos.
            </label>
            <label>
              Celular reservado para los responsables
              <input
                inputMode="tel"
                maxLength={15}
                pattern="[0-9]{8,15}"
                disabled={!contact.contact_consent}
                value={contact.phone}
                placeholder="Solo números"
                onChange={(e) =>
                  setContact({
                    ...contact,
                    phone: e.target.value.replace(/\D/g, ""),
                  })
                }
              />
              <small>
                Este número no aparece en el directorio. Sin la autorización
                anterior, no se guardará un celular para coordinar.
              </small>
            </label>
          </section>
          <div className="talent-save-note">
            Los perfiles enviados pasan por revisión. Al guardar cambios en uno
            publicado, dejará de mostrarse hasta su nueva aprobación.
          </div>
          <div className="talent-form-actions">
            <button
              className="talent-outline"
              type="button"
              onClick={() => void save(false)}
              disabled={busy}
            >
              <Save size={16} />
              Guardar borrador
            </button>
            <button className="talent-primary" type="submit" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Send size={16} />
              )}
              Enviar a revisión
            </button>
          </div>
        </form>
        <aside>
          <div className="talent-profile-preview">
            <span className="talent-kicker">ASÍ SE VERÁ TU APORTE</span>
            <span className="talent-avatar">
              {initials(profile.display_name || "Mi perfil")}
            </span>
            <span className="talent-kind">{kinds[profile.kind]}</span>
            <h2>{profile.profession || "Tu profesión, oficio o talento"}</h2>
            <p>{profile.display_name || "Tu nombre"}</p>
            <small>
              {districts.find((d) => d.id === profile.district_id)?.name ??
                "Tu distrito"}
            </small>
            <div className="talent-skill-tags">
              {skillList(skills)
                .slice(0, 6)
                .map((s) => (
                  <span key={s}>{s}</span>
                ))}
            </div>
            <p className="talent-preview-help">
              El perfil se construye con lo que tú compartes. Las respuestas
              anónimas del censo no se convierten en perfiles personales.
            </p>
          </div>
          {record && ["published", "pending"].includes(record.status) && (
            <div className="talent-withdraw">
              <strong>Puedes retirarte cuando quieras.</strong>
              <p>
                Tu perfil dejará de mostrarse y se eliminará el celular guardado
                para coordinación.
              </p>
              <button
                className="talent-text-link"
                disabled={busy}
                onClick={() => void withdraw()}
              >
                Retirar mi perfil
              </button>
            </div>
          )}
          <a
            className="talent-text-link"
            href={pageHref(
              demo ? "demo-solicitudes-talento" : "solicitudes-talento",
            )}
          >
            Consultar mis solicitudes
            <ArrowRight size={15} />
          </a>
        </aside>
      </div>
    </>
  );
}
export function DemoMyTalent() {
  return <MyTalent demo />;
}
