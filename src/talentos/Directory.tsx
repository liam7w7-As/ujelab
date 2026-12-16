"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  HandHeart,
  Leaf,
  LoaderCircle,
  MapPin,
  Music,
  Search,
  Share2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import {
  areas,
  kinds,
  durations,
  modalities,
  emptyFilters,
  Filters,
  matches,
  readFilters,
  writeFilters,
  initials,
} from "./model";
import { useTalentDirectory } from "./state";
import { TalentFrame } from "./Frame";
import TalentDetails from "./Details";
const areaIcons: Record<string, typeof Leaf> = {
  agro: Leaf,
  educacion: BookOpen,
  musica: Music,
  construccion: Wrench,
};
export default function TalentDirectory({ demo = false }: { demo?: boolean }) {
  const auth = useSession(),
    { data, state, reload, api } = useTalentDirectory(demo),
    [filters, setFilters] = useState<Filters>(emptyFilters),
    [ready, setReady] = useState(false),
    [limit, setLimit] = useState(12),
    [selected, setSelected] = useState(""),
    [share, setShare] = useState("");
  useEffect(() => {
    const read = () => {
      setFilters(readFilters(window.location.search));
      const p = new URLSearchParams(window.location.search);
      let id = p.get("perfil") ?? "";
      try {
        if (!id) id = sessionStorage.getItem("ujelab-talent-selected") ?? "";
        sessionStorage.removeItem("ujelab-talent-selected");
      } catch {}
      setSelected(id);
      setReady(true);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    if (ready) {
      const params = new URLSearchParams(writeFilters(filters));
      if (selected) params.set("perfil", selected);
      window.history.replaceState(
        {},
        "",
        window.location.pathname +
          (params.size ? "?" + params : "") +
          window.location.hash,
      );
    }
  }, [filters, selected, ready]);
  useEffect(() => {
    setLimit(12);
    setShare("");
  }, [filters]);
  const results = useMemo(
    () =>
      data.profiles
        .filter((p) => matches(p, filters))
        .sort((a, b) => a.display_name.localeCompare(b.display_name, "es")),
    [data.profiles, filters],
  );
  const districts = useMemo(
    () =>
      Array.from(
        new Map(
          data.profiles.map((p) => [p.district_id, p.district_name]),
        ).entries(),
      ).sort((a, b) => a[1].localeCompare(b[1], "es")),
    [data.profiles],
  );
  const selectedProfile = data.profiles.find((p) => p.id === selected),
    active = Object.entries(filters).some(([k, v]) =>
      k === "available" ? v : !!v,
    );
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));
  return (
    <TalentFrame demo={demo}>
      <a className="skip" href="#red">
        Saltar a los talentos
      </a>
      <section className="talent-hero">
        <div className="wrap talent-hero-grid">
          <div>
            <span className="talent-kicker">
              <i />
              RED DE TALENTOS Y PROFESIONALES
            </span>
            <h1>
              Tu talento también
              <br />
              puede <em>servir.</em>
            </h1>
            <p>
              Personas con profesiones, oficios y habilidades distintas. Una
              comunidad dispuesta a ponerlas al servicio de los demás.
            </p>
            <div className="talent-hero-actions">
              <a className="talent-primary" href="#red">
                Explorar la red
                <ArrowDown size={17} />
              </a>
              <a
                className="talent-outline"
                href={pageHref(demo ? "demo-mi-talento" : "mi-talento")}
              >
                Sumar mi talento
                <ArrowUpRight size={17} />
              </a>
            </div>
            <span className="talent-hero-foot">
              <HandHeart size={16} />
              El primer paso es conocer lo que podemos aportar.
            </span>
          </div>
          <div className="talent-network" aria-hidden="true">
            <svg viewBox="0 0 460 340">
              <path
                d="M230 167 91 71M230 167l142-83M230 167l-134 121M230 167l136 102M230 167 248 42"
                fill="none"
                stroke="#b8cbdb"
                strokeWidth="1.3"
                strokeDasharray="4 5"
              />
              <circle cx="230" cy="167" r="128" fill="none" stroke="#dae3eb" />
              <circle cx="230" cy="167" r="95" fill="none" stroke="#e1d5ba" />
            </svg>
            <div className="talent-network-center">
              <HandHeart size={34} />
              <strong>UJELAB</strong>
              <span>CONECTADOS PARA SERVIR</span>
            </div>
            <span className="talent-network-node node-one">
              <BriefcaseBusiness size={24} />
              <small>Profesiones</small>
            </span>
            <span className="talent-network-node node-two">
              <Music size={25} />
              <small>Talentos</small>
            </span>
            <span className="talent-network-node node-three">
              <Wrench size={25} />
              <small>Oficios</small>
            </span>
            <span className="talent-network-node node-four">
              <Leaf size={25} />
              <small>Servicio</small>
            </span>
            <span className="talent-network-label">UN MISMO PROPÓSITO.</span>
          </div>
        </div>
      </section>
      <section className="wrap talent-steps">
        <article>
          <span>01</span>
          <div>
            <strong>Comparte tu talento</strong>
            <p>Completa tu perfil voluntario y elige tu disponibilidad.</p>
          </div>
        </article>
        <article>
          <span>02</span>
          <div>
            <strong>Conectemos la comunidad</strong>
            <p>Los responsables revisan los perfiles y las solicitudes.</p>
          </div>
        </article>
        <article>
          <span>03</span>
          <div>
            <strong>Sirvamos juntos</strong>
            <p>Acuerda el apoyo y su duración con el equipo.</p>
          </div>
        </article>
      </section>
      <section className="wrap talent-directory" id="red">
        <div className="talent-section-heading">
          <div>
            <span className="talent-kicker">MUCHAS FORMAS DE APORTAR</span>
            <h2>Encuentra con quién colaborar.</h2>
            <p>
              Explora por habilidades, distrito y tiempo disponible para el
              servicio.
            </p>
          </div>
          <button
            className="talent-outline"
            aria-label="Compartir red de talentos"
            onClick={() => {
              const u = new URL(
                pageHref(demo ? "demo-talentos" : "talentos"),
                window.location.href,
              );
              u.search = writeFilters(filters);
              setShare(u.href);
              void navigator.clipboard?.writeText(u.href).catch(() => {});
            }}
          >
            <Share2 size={15} />
            <span>Compartir</span>
          </button>
        </div>
        {share && (
          <label className="talent-share">
            Enlace de esta consulta
            <input
              readOnly
              aria-label="Enlace de talentos"
              value={share}
              onFocus={(e) => e.target.select()}
            />
          </label>
        )}
        <div className="talent-filters">
          <label className="talent-search">
            <Search size={18} />
            <input
              aria-label="Buscar talentos"
              type="search"
              maxLength={180}
              placeholder="Profesión, oficio, habilidad o nombre…"
              value={filters.query}
              onChange={(e) => set("query", e.target.value)}
            />
          </label>
          <label>
            <span>Distrito</span>
            <select
              aria-label="Distrito de la red"
              value={filters.district}
              onChange={(e) => set("district", e.target.value)}
            >
              <option value="">Todos los distritos</option>
              {districts.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Área de apoyo</span>
            <select
              aria-label="Área de apoyo"
              value={filters.area}
              onChange={(e) => set("area", e.target.value)}
            >
              <option value="">Todas las áreas</option>
              {Object.entries(areas).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Tipo de aporte</span>
            <select
              aria-label="Tipo de aporte"
              value={filters.kind}
              onChange={(e) => set("kind", e.target.value)}
            >
              <option value="">Todos</option>
              {Object.entries(kinds).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Tiempo disponible</span>
            <select
              aria-label="Tiempo disponible"
              value={filters.duration}
              onChange={(e) => set("duration", e.target.value)}
            >
              <option value="">Cualquier plazo</option>
              {Object.entries(durations).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Modalidad</span>
            <select
              aria-label="Modalidad de apoyo"
              value={filters.modality}
              onChange={(e) => set("modality", e.target.value)}
            >
              <option value="">Todas las modalidades</option>
              {Object.entries(modalities).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="talent-result-row">
          <span role="status">
            {state === "ready"
              ? results.length +
                " " +
                (results.length === 1 ? "perfil" : "perfiles")
              : "Red en preparación"}
          </span>
          <div>
            <label className="talent-toggle">
              <input
                type="checkbox"
                checked={filters.available}
                onChange={(e) => set("available", e.target.checked)}
              />
              Con disponibilidad para solicitudes
            </label>
            {active && (
              <button
                className="talent-text-link"
                onClick={() => setFilters(emptyFilters)}
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
        {state === "loading" ? (
          <div className="talent-empty" role="status">
            <LoaderCircle size={25} className="spin" />
            Conectando talentos…
          </div>
        ) : state === "error" ? (
          <div className="talent-empty">
            <h3>No pudimos cargar la red.</h3>
            <button className="talent-primary" onClick={reload}>
              Volver a intentar
            </button>
          </div>
        ) : !data.profiles.length ? (
          <div className="talent-coming">
            <HandHeart size={39} />
            <h3>La red comienza con tu aporte.</h3>
            <p>
              Los perfiles aparecerán cuando sus participantes los completen y
              UJELAB los revise.
            </p>
            <a
              className="talent-primary"
              href={pageHref(demo ? "demo-mi-talento" : "mi-talento")}
            >
              Quiero participar
              <ArrowRight size={17} />
            </a>
            {!demo && (
              <a className="talent-text-link" href={pageHref("demo-talentos")}>
                Ver la demostración
              </a>
            )}
          </div>
        ) : !results.length ? (
          <div className="talent-empty">
            <Search size={29} />
            <h3>No encontramos perfiles con esos filtros.</h3>
            <p>Prueba otra habilidad o amplía la selección.</p>
            <button
              className="talent-outline"
              onClick={() => setFilters(emptyFilters)}
            >
              Ver toda la red
            </button>
          </div>
        ) : (
          <div className="talent-grid">
            {results.slice(0, limit).map((p) => {
              const Icon = areaIcons[p.area] ?? BriefcaseBusiness;
              return (
                <article key={p.id} className={"talent-card area-" + p.area}>
                  <div className="talent-card-top">
                    <span className="talent-avatar">
                      {initials(p.display_name)}
                    </span>
                    <span className="talent-area-label">
                      <Icon size={14} />
                      {areas[p.area]}
                    </span>
                  </div>
                  <span className="talent-kind">{kinds[p.kind]}</span>
                  <h3>{p.profession}</h3>
                  <p className="talent-person">{p.display_name}</p>
                  <p className="talent-location">
                    <MapPin size={12} />
                    {p.district_name}
                  </p>
                  <div className="talent-skill-tags">
                    {p.skills.slice(0, 3).map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                    {p.skills.length > 3 && <span>+{p.skills.length - 3}</span>}
                  </div>
                  <div className="talent-card-duration">
                    <span>
                      {p.durations.map((d) => durations[d]).join(" · ")}
                    </span>
                    <small>{modalities[p.modality]}</small>
                  </div>
                  <div className="talent-card-actions">
                    <span
                      className={
                        "talent-available" +
                        (!p.accepting_requests ? " paused" : "")
                      }
                    >
                      <i />
                      {p.accepting_requests
                        ? "Abierto a solicitudes"
                        : "Solicitudes en pausa"}
                    </span>
                    <button
                      aria-label={"Ver perfil de " + p.display_name}
                      onClick={() => setSelected(p.id)}
                    >
                      Conocer más
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {results.length > limit && (
          <button
            className="talent-load-more"
            onClick={() => setLimit((n) => n + 12)}
          >
            Conocer más talentos
            <ArrowDown size={15} />
          </button>
        )}
      </section>
      <section className="wrap talent-invitation">
        <Sparkles size={28} />
        <div>
          <h2>Lo que sabes puede hacer la diferencia.</h2>
          <p>
            Comparte tus habilidades y decidamos juntos cómo ponerlas al
            servicio de la comunidad.
          </p>
        </div>
        <a
          className="talent-primary"
          href={pageHref(demo ? "demo-mi-talento" : "mi-talento")}
        >
          Crear mi perfil
          <ArrowRight size={17} />
        </a>
      </section>
      {selectedProfile && (
        <TalentDetails
          key={selectedProfile.id + (auth.session?.user.id ?? "")}
          profile={selectedProfile}
          api={api}
          demo={demo}
          close={() => setSelected("")}
        />
      )}
      {selected && !selectedProfile && state === "ready" && (
        <p className="talent-unavailable" role="status">
          Este perfil ya no está disponible en la red pública.
          <button onClick={() => setSelected("")}>Cerrar</button>
        </p>
      )}
    </TalentFrame>
  );
}
export function DemoTalentDirectory() {
  return <TalentDirectory demo />;
}
