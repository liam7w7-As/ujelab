"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  ClipboardList,
  FileChartColumnIncreasing,
  LayoutDashboard,
  MapPin,
  ShoppingBag,
  HandHeart,
  LoaderCircle,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { InstitutionBrand } from "../components/Identity";
import { pageHref } from "../navigation";
import {
  Access,
  AdminApi,
  Audit,
  District,
  Edition,
  Person,
  Snapshot,
  makeSlug,
  normalize,
  readableError,
  roleNames,
  shortDate,
  statusNames,
} from "./model";
import { StatusMessage } from "../auth/AuthPages";
import type { ChurchAdminApi } from "../iglesias/model";
import ChurchAdmin from "../iglesias/ChurchAdmin";
import ShopAdmin from "../shop/ShopAdmin";
import type { ShopApi } from "../shop/model";
import TalentAdmin from "../talentos/Admin";
import type { TalentApi } from "../talentos/model";

type Section =
  | "resumen"
  | "distritos"
  | "personas"
  | "censo"
  | "historial"
  | "iglesias"
  | "shop"
  | "talentos";
const navigation: [Section, string, typeof LayoutDashboard][] = [
  ["resumen", "Resumen", LayoutDashboard],
  ["distritos", "Distritos", Building2],
  ["iglesias", "Iglesias y ubicaciones", MapPin],
  ["shop", "UJELAB Shop", ShoppingBag],
  ["talentos", "Red de talentos", HandHeart],
  ["personas", "Cuentas registradas", UsersRound],
  ["censo", "Ediciones del censo", FileChartColumnIncreasing],
  ["historial", "Historial", ClipboardList],
];
type Props = {
  api: AdminApi;
  churchApi: ChurchAdminApi;
  shopApi: ShopApi;
  talentApi: TalentApi;
  access: Access;
  name: string;
  demoTools?: React.ReactNode;
  onPermissionsChange: () => Promise<void>;
  onSignOut?: () => Promise<void>;
};
export default function AdminDashboard({
  api,
  churchApi,
  shopApi,
  talentApi,
  access,
  name,
  demoTools,
  onPermissionsChange,
  onSignOut,
}: Props) {
  const [data, setData] = useState<Snapshot | null>(null),
    [section, setSection] = useState<Section>("resumen"),
    [query, setQuery] = useState(""),
    [districtFilter, setDistrictFilter] = useState(""),
    [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [editDistrict, setEditDistrict] = useState<
      District | null | undefined
    >(),
    [editPerson, setEditPerson] = useState<Person | null>(null),
    [editEdition, setEditEdition] = useState<Edition | null | undefined>();
  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("seccion");
    if (
      target === "iglesias" ||
      target === "talentos" ||
      (target === "shop" && access.role === "national_admin" && access.enabled)
    )
      setSection(target);
  }, []);
  const national = access.role === "national_admin" && access.enabled;
  const scope = data?.districts.find((d) => d.id === access.district_id);
  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setData(await api.load());
    } catch (e) {
      setError(readableError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, [api]);
  function navigate(next: Section) {
    setSection(next);
    setQuery("");
    setDistrictFilter("");
    setRoleFilter("");
    setNotice("");
  }
  async function saved(message: string, permissions = false) {
    setNotice(message);
    await refresh();
    if (permissions) await onPermissionsChange();
  }
  async function signOut() {
    try {
      await onSignOut?.();
      window.location.assign(pageHref("login"));
    } catch (e) {
      setError(readableError(e));
    }
  }
  const people = (data?.people ?? []).filter(
    (p) =>
      (!query ||
        normalize(p.full_name + " " + p.id).includes(normalize(query))) &&
      (!districtFilter ||
        (districtFilter === "none"
          ? !p.district_id
          : p.district_id === districtFilter)) &&
      (!roleFilter ||
        (roleFilter === "disabled"
          ? !p.access?.enabled
          : p.access?.role === roleFilter)),
  );
  const districts = (data?.districts ?? []).filter(
    (d) =>
      (national || d.id === access.district_id) &&
      (!query ||
        normalize(d.name + " " + (d.department ?? "")).includes(
          normalize(query),
        )),
  );
  const title = navigation.find((x) => x[0] === section)![1];
  const districtName = (id: string | null) =>
    data?.districts.find((d) => d.id === id)?.name ?? "Sin distrito";
  return (
    <div className="admin-page">
      {demoTools && (
        <div className="admin-demo">
          {demoTools}
          <small>Los cambios se guardan solo en este navegador.</small>
        </div>
      )}
      <aside className="admin-sidebar">
        <InstitutionBrand />
        <div className="admin-workspace">
          <span className="admin-workspace-mark">
            <ShieldCheck size={20} />
          </span>
          <div>
            <small>ESPACIO DE GESTIÓN</small>
            <strong>
              {national
                ? "Administración nacional"
                : (scope?.name ?? "Administración distrital")}
            </strong>
          </div>
        </div>
        <nav aria-label="Administración">
          {navigation
            .filter(([key]) => national || !["historial", "shop"].includes(key))
            .map(([key, label, Icon]) => (
              <button
                key={key}
                aria-current={section === key ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                <Icon size={18} />
                {label}
                {key === "personas" && data && (
                  <span>{data.people.length}</span>
                )}
              </button>
            ))}
        </nav>
        <a href={pageHref("observatorio")} className="admin-observatory">
          <FileChartColumnIncreasing size={22} />
          <strong>Observatorio juvenil</strong>
          <span>Explora los resultados del censo nacional.</span>
          <ArrowUpRight size={17} />
        </a>
        <div className="admin-sidebar-bottom">
          <a href={pageHref("inicio")}>
            <ArrowLeft size={15} />
            Ir a la plataforma
          </a>
          <small>UJELAB · Conectados para servir</small>
        </div>
      </aside>
      <div className="admin-body">
        <header className="admin-header">
          <span>
            <span className="admin-breadcrumb">
              UJELAB <ChevronRight size={12} />
            </span>
            {title}
          </span>
          <div className="admin-identity">
            <span className="admin-initial">{name[0]?.toUpperCase()}</span>
            <div>
              <strong>{name}</strong>
              <small>{roleNames[access.role]}</small>
            </div>
            {onSignOut && (
              <button onClick={signOut} aria-label="Cerrar sesión">
                <LogOut size={17} />
              </button>
            )}
          </div>
        </header>
        <main className="admin-content" id="contenido" tabIndex={-1}>
          <div className="admin-heading">
            <div>
              <span className="admin-kicker">
                {national ? "VISTA NACIONAL" : "VISTA DISTRITAL"}
              </span>
              <h1>
                {section === "resumen" ? (
                  <>Cada dato, una oportunidad.</>
                ) : (
                  title
                )}
              </h1>
              <p>
                {section === "resumen"
                  ? "Organicemos nuestra comunidad para servir mejor."
                  : section === "distritos"
                    ? "Directorio institucional y responsables de cada distrito."
                    : section === "personas"
                      ? "Perfiles de quienes han creado una cuenta en la plataforma."
                      : section === "iglesias"
                        ? "Fichas y ubicaciones verificadas de las iglesias de cada distrito."
                        : section === "shop"
                          ? "Productos, pedidos y atención de UJELAB Shop."
                          : section === "talentos"
                            ? "Perfiles voluntarios, revisión y coordinación de colaboraciones."
                            : section === "censo"
                              ? "Registro de ediciones y preparación de futuras actualizaciones."
                              : "Cambios realizados por las cuentas de la plataforma."}
              </p>
            </div>
            <button
              className="admin-refresh"
              onClick={refresh}
              disabled={loading}
              aria-label="Actualizar datos"
            >
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              <span>Actualizar</span>
            </button>
          </div>
          {error && <StatusMessage error>{error}</StatusMessage>}
          {notice && (
            <StatusMessage>
              <Check size={16} />
              {notice}
            </StatusMessage>
          )}
          {loading && !data ? (
            <div className="admin-loading" role="status">
              <LoaderCircle className="spin" size={24} />
              Cargando administración…
            </div>
          ) : (
            data && (
              <>
                {section === "resumen" && (
                  <>
                    <div className="admin-stats">
                      <Stat
                        icon={UsersRound}
                        label="Cuentas registradas"
                        value={data.people.length}
                        detail={
                          national
                            ? "Usuarios de la plataforma"
                            : "Perfiles de tu distrito"
                        }
                      />
                      <Stat
                        icon={Building2}
                        label={
                          national ? "Distritos activos" : "Distrito asignado"
                        }
                        value={
                          national
                            ? data.districts.filter(
                                (d) => d.status === "active",
                              ).length
                            : (scope?.name ?? "—")
                        }
                        detail={
                          national
                            ? data.districts.filter(
                                (d) => d.status === "planned",
                              ).length + " previsto(s)"
                            : "Ámbito de tu permiso"
                        }
                      />
                      <Stat
                        icon={FileChartColumnIncreasing}
                        label="Respuestas del censo"
                        value={
                          data.editions.find((e) => e.status === "reference")
                            ?.response_count ?? 816
                        }
                        detail="Censo anónimo de referencia"
                      />
                    </div>
                    <section className="admin-feature">
                      <div>
                        <span className="admin-kicker">
                          UNA COMUNIDAD QUE CRECE
                        </span>
                        <h2>
                          {national
                            ? "Conectemos a nuestros distritos."
                            : "Acompañemos a nuestro distrito."}
                        </h2>
                        <p>
                          {national
                            ? "Mantén actualizado el directorio, asigna responsables y prepara el trabajo de las próximas gestiones."
                            : "Actualiza la información institucional y consulta los perfiles registrados de tu distrito."}
                        </p>
                        <button onClick={() => navigate("distritos")}>
                          Gestionar distritos
                          <ArrowRight size={16} />
                        </button>
                      </div>
                      <div className="admin-feature-orbit">
                        <Building2 size={42} />
                        <span>FE</span>
                        <span>UNIDAD</span>
                        <span>SERVICIO</span>
                      </div>
                    </section>
                    <div className="admin-overview-grid">
                      <section className="admin-panel">
                        <PanelHeading
                          title="Últimas cuentas"
                          action="Ver cuentas"
                          onAction={() => navigate("personas")}
                        />
                        <div className="admin-recent">
                          {data.people.slice(0, 4).map((p) => (
                            <div key={p.id}>
                              <span className="admin-initial">
                                {p.full_name[0]}
                              </span>
                              <div>
                                <strong>{p.full_name}</strong>
                                <small>{districtName(p.district_id)}</small>
                              </div>
                              <span className="admin-muted">
                                {shortDate(p.created_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                        {!data.people.length && (
                          <Empty text="Las cuentas aparecerán cuando los jóvenes se registren." />
                        )}
                      </section>
                      <section className="admin-panel admin-census-note">
                        <ShieldCheck size={25} />
                        <h3>Dos fuentes, dos propósitos.</h3>
                        <p>
                          Las{" "}
                          <strong>
                            {data.editions.find((e) => e.status === "reference")
                              ?.response_count ?? 816}{" "}
                            respuestas anónimas
                          </strong>{" "}
                          describen el censo físico. Las{" "}
                          <strong>{data.people.length} cuentas</strong>{" "}
                          corresponden a registros de la plataforma.
                        </p>
                        <p>
                          Crear una cuenta conserva el total histórico del
                          censo.
                        </p>
                        <a href={pageHref("observatorio")}>
                          Consultar el observatorio
                          <ArrowUpRight size={16} />
                        </a>
                      </section>
                    </div>
                  </>
                )}
                {section === "iglesias" && (
                  <ChurchAdmin
                    api={churchApi}
                    access={access}
                    districts={data.districts}
                    demo={!!demoTools}
                    onChanged={refresh}
                  />
                )}
                {section === "talentos" && (
                  <TalentAdmin
                    api={talentApi}
                    access={access}
                    districts={data.districts}
                    demo={!!demoTools}
                    onChanged={refresh}
                  />
                )}
                {section === "shop" && national && (
                  <ShopAdmin
                    api={shopApi}
                    demo={!!demoTools}
                    districts={data.districts}
                    onChanged={refresh}
                  />
                )}
                {section === "distritos" && (
                  <>
                    <div className="admin-toolbar">
                      <SearchBox
                        value={query}
                        onChange={setQuery}
                        placeholder="Buscar distrito…"
                      />
                      <span className="admin-muted">
                        {districts.length}{" "}
                        {districts.length === 1 ? "distrito" : "distritos"}
                      </span>
                      {national && (
                        <button
                          className="admin-primary"
                          onClick={() => setEditDistrict(null)}
                        >
                          <Plus size={16} />
                          Agregar distrito
                        </button>
                      )}
                    </div>
                    <div className="admin-district-grid">
                      {districts.map((d) => (
                        <article key={d.id} className="admin-district-card">
                          <div className="admin-district-top">
                            <span className="admin-district-icon">
                              <Building2 size={21} />
                            </span>
                            <Badge status={d.status} />
                          </div>
                          <h2>{d.name}</h2>
                          <p>{d.department || "Departamento por completar"}</p>
                          <div className="admin-district-details">
                            <span>Presidencia</span>
                            <strong>
                              {data.people.find((p) => p.id === d.president_id)
                                ?.full_name ??
                                (d.president_id
                                  ? "Responsable registrado"
                                  : "Por asignar")}
                            </strong>
                            <span>Cuentas registradas</span>
                            <strong>
                              {
                                data.people.filter(
                                  (p) => p.district_id === d.id,
                                ).length
                              }
                            </strong>
                          </div>
                          {d.description && (
                            <p className="admin-district-description">
                              {d.description}
                            </p>
                          )}
                          <button onClick={() => setEditDistrict(d)}>
                            <Settings2 size={15} />
                            Editar ficha
                            <ArrowRight size={15} />
                          </button>
                        </article>
                      ))}
                    </div>
                    {!districts.length && (
                      <Empty text="No se encontraron distritos para esta búsqueda." />
                    )}
                  </>
                )}
                {section === "personas" && (
                  <>
                    <div className="admin-toolbar">
                      <SearchBox
                        value={query}
                        onChange={setQuery}
                        placeholder="Buscar nombre o identificador…"
                      />
                      <select
                        aria-label="Filtrar cuentas por distrito"
                        value={districtFilter}
                        onChange={(e) => setDistrictFilter(e.target.value)}
                      >
                        <option value="">Todos los distritos</option>
                        <option value="none">Sin distrito</option>
                        {data.districts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      {national && (
                        <select
                          aria-label="Filtrar cuentas por permiso"
                          value={roleFilter}
                          onChange={(e) => setRoleFilter(e.target.value)}
                        >
                          <option value="">Todos los permisos</option>
                          <option value="member">Participante</option>
                          <option value="district_admin">Distrital</option>
                          <option value="national_admin">Nacional</option>
                          <option value="disabled">Acceso suspendido</option>
                        </select>
                      )}
                    </div>
                    <div className="admin-panel">
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <caption className="sr-only">
                            Cuentas registradas en UJELAB
                          </caption>
                          <thead>
                            <tr>
                              <th>Nombre</th>
                              <th>Distrito del perfil</th>
                              <th>
                                {national ? "Permiso y ámbito" : "Registro"}
                              </th>
                              <th>Fecha</th>
                              {national && (
                                <th>
                                  <span className="sr-only">Acciones</span>
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {people.map((p) => (
                              <tr key={p.id}>
                                <td>
                                  <div className="admin-person-name">
                                    <span className="admin-initial">
                                      {p.full_name[0]}
                                    </span>
                                    <div>
                                      <strong>{p.full_name}</strong>
                                      <small title={p.id}>
                                        ID · {p.id.slice(0, 8)}
                                      </small>
                                    </div>
                                  </div>
                                </td>
                                <td>{districtName(p.district_id)}</td>
                                <td>
                                  {p.access ? (
                                    <>
                                      <span
                                        className={
                                          "admin-role" +
                                          (!p.access.enabled
                                            ? " is-suspended"
                                            : "")
                                        }
                                      >
                                        {p.access.enabled
                                          ? roleNames[p.access.role]
                                          : "Suspendido"}
                                      </span>
                                      {p.access.role === "district_admin" && (
                                        <small className="admin-scope-label">
                                          {districtName(p.access.district_id)}
                                        </small>
                                      )}
                                    </>
                                  ) : (
                                    <span className="admin-muted">
                                      Perfil registrado
                                    </span>
                                  )}
                                </td>
                                <td>{shortDate(p.created_at)}</td>
                                {national && (
                                  <td>
                                    <button
                                      className="admin-text-button"
                                      onClick={() => setEditPerson(p)}
                                      aria-label={
                                        "Gestionar permisos de " + p.full_name
                                      }
                                    >
                                      Permisos
                                      <ChevronRight size={14} />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!people.length && (
                        <Empty text="No se encontraron cuentas con estos filtros." />
                      )}
                      <div className="admin-table-footer">
                        {people.length}{" "}
                        {people.length === 1 ? "cuenta" : "cuentas"} · Datos de
                        registro independientes del censo.
                      </div>
                    </div>
                  </>
                )}
                {section === "censo" && (
                  <>
                    <div className="admin-info">
                      <FileChartColumnIncreasing size={22} />
                      <div>
                        <strong>
                          El observatorio utiliza la edición de referencia.
                        </strong>
                        <p>
                          Aquí puedes preparar el registro de una próxima
                          edición. Sus respuestas y filtros se incorporarán al
                          integrar el nuevo archivo del censo.
                        </p>
                      </div>
                    </div>
                    {national && (
                      <div className="admin-toolbar">
                        <span className="admin-muted">
                          {data.editions.length} edición(es)
                        </span>
                        <button
                          className="admin-primary"
                          onClick={() => setEditEdition(null)}
                        >
                          <Plus size={16} />
                          Registrar edición
                        </button>
                      </div>
                    )}
                    <div className="admin-editions">
                      {data.editions.map((e) => (
                        <section
                          className="admin-panel admin-edition"
                          key={e.id}
                        >
                          <span className="admin-district-icon">
                            <FileChartColumnIncreasing size={22} />
                          </span>
                          <div>
                            <div className="admin-edition-title">
                              <h2>{e.title}</h2>
                              <Badge status={e.status} />
                            </div>
                            <p>
                              {e.description || "Descripción por completar."}
                            </p>
                            <small>
                              {e.response_count} respuestas ·{" "}
                              {e.year ?? "Año por confirmar"}
                            </small>
                          </div>
                          {national && e.status !== "reference" && (
                            <button
                              className="admin-text-button"
                              onClick={() => setEditEdition(e)}
                            >
                              Editar
                              <Settings2 size={15} />
                            </button>
                          )}
                          {e.status === "reference" && (
                            <a
                              className="admin-text-button"
                              href={pageHref("observatorio")}
                            >
                              Ver
                              <ArrowUpRight size={15} />
                            </a>
                          )}
                        </section>
                      ))}
                    </div>
                  </>
                )}
                {section === "historial" && national && (
                  <section className="admin-panel">
                    <PanelHeading title="Actividad reciente" />
                    <p className="admin-history-intro">
                      Últimos 100 cambios. El historial se genera
                      automáticamente y conserva el estado anterior y el nuevo.
                    </p>
                    <div className="admin-audit">
                      {data.audit.map((entry) => (
                        <AuditRow
                          key={entry.id}
                          entry={entry}
                          people={data.people}
                        />
                      ))}
                    </div>
                    {!data.audit.length && (
                      <Empty text="El historial aparecerá al guardar el primer cambio." />
                    )}
                  </section>
                )}
              </>
            )
          )}
          <footer className="admin-footer">
            <ShieldCheck size={14} />
            {demoTools
              ? "Entorno de demostración. Ninguna acción modifica la plataforma real."
              : "Permisos verificados por la base de datos de UJELAB."}
            <span>INELA · UJELAB</span>
          </footer>
        </main>
      </div>
      {editDistrict !== undefined && data && (
        <DistrictEditor
          initial={editDistrict}
          national={national}
          people={data.people}
          onClose={() => setEditDistrict(undefined)}
          onSave={async (value) => {
            await api.saveDistrict(value);
            setEditDistrict(undefined);
            await saved("Ficha del distrito actualizada.");
          }}
        />
      )}
      {editPerson && data && (
        <PermissionEditor
          person={editPerson}
          districts={data.districts}
          onClose={() => setEditPerson(null)}
          onSave={async (role, district, enabled) => {
            await api.setAccess(editPerson.id, role, district, enabled);
            setEditPerson(null);
            await saved(
              "Permisos actualizados.",
              editPerson.id === access.user_id,
            );
          }}
        />
      )}
      {editEdition !== undefined && (
        <EditionEditor
          initial={editEdition}
          onClose={() => setEditEdition(undefined)}
          onSave={async (value) => {
            await api.saveEdition(value);
            setEditEdition(undefined);
            await saved(
              "Edición registrada. El observatorio conserva su censo de referencia.",
            );
          }}
        />
      )}
    </div>
  );
}
function Stat({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof UsersRound;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <section className="admin-stat">
      <div>
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </section>
  );
}
function PanelHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="admin-panel-heading">
      <h2>{title}</h2>
      {action && (
        <button onClick={onAction}>
          {action}
          <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}
function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="admin-search">
      <Search size={17} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
      />
      {value && (
        <button onClick={() => onChange("")} aria-label="Limpiar búsqueda">
          <X size={15} />
        </button>
      )}
    </label>
  );
}
function Empty({ text }: { text: string }) {
  return <p className="admin-empty">{text}</p>;
}
function Badge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    ...statusNames,
    draft: "Borrador",
    reference: "Referencia",
  };
  return (
    <span className={"admin-badge status-" + status}>
      {labels[status] ?? status}
    </span>
  );
}
function Dialog({
  title,
  children,
  onClose,
  busy,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    titleId = "admin-dialog-heading";
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="admin-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="admin-dialog-heading">
        <div>
          <span className="admin-kicker">GESTIÓN UJELAB</span>
          <h2 id={titleId}>{title}</h2>
        </div>
        <button
          aria-label="Cerrar formulario"
          type="button"
          onClick={onClose}
          disabled={busy}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function useSave(action: () => Promise<void>) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, submit };
}
function FormActions({
  busy,
  onClose,
}: {
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <div className="admin-form-actions">
      <button type="button" onClick={onClose} disabled={busy}>
        Cancelar
      </button>
      <button className="admin-primary" disabled={busy}>
        {busy ? (
          <LoaderCircle size={16} className="spin" />
        ) : (
          <Check size={16} />
        )}
        Guardar cambios
      </button>
    </div>
  );
}
type DistrictInput = Parameters<AdminApi["saveDistrict"]>[0];
function DistrictEditor({
  initial,
  national,
  people,
  onClose,
  onSave,
}: {
  initial: District | null;
  national: boolean;
  people: Person[];
  onClose: () => void;
  onSave: (value: DistrictInput) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? ""),
    [slug, setSlug] = useState(initial?.slug ?? ""),
    [department, setDepartment] = useState(initial?.department ?? ""),
    [description, setDescription] = useState(initial?.description ?? ""),
    [status, setStatus] = useState<District["status"]>(
      initial?.status ?? "planned",
    ),
    [president, setPresident] = useState(initial?.president_id ?? "");
  const save = useSave(() =>
    onSave({
      id: initial?.id ?? "",
      name: name.trim(),
      slug,
      department: department.trim() || null,
      description: description.trim(),
      status,
      president_id: president || null,
    }),
  );
  return (
    <Dialog
      title={initial ? "Ficha de " + initial.name : "Agregar distrito"}
      onClose={onClose}
      busy={save.busy}
    >
      <form onSubmit={save.submit} className="account-form">
        <label className="account-field">
          <span>Nombre del distrito</span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!initial) setSlug(makeSlug(e.target.value));
            }}
            required
            minLength={2}
            maxLength={100}
            disabled={!national}
            autoFocus
          />
        </label>
        {national && (
          <label className="account-field">
            <span>Identificador</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              required
              maxLength={120}
            />
            <small>Minúsculas y guiones. Ejemplo · el-alto</small>
          </label>
        )}
        <div className="admin-form-grid">
          <label className="account-field">
            <span>Departamento</span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">Por completar</option>
              {[
                "La Paz",
                "Cochabamba",
                "Santa Cruz",
                "Oruro",
                "Potosí",
                "Chuquisaca",
                "Tarija",
                "Beni",
                "Pando",
              ].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="account-field">
            <span>Estado institucional</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              disabled={!national}
            >
              <option value="active">Activo</option>
              <option value="planned">Previsto</option>
              <option value="archived">Archivado</option>
            </select>
          </label>
        </div>
        <label className="account-field">
          <span>Descripción</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={4}
          />
          <small>Esta descripción forma parte del directorio público.</small>
        </label>
        {national && (
          <>
            <label className="account-field">
              <span>Presidente o presidenta</span>
              <select
                value={president}
                onChange={(e) => setPresident(e.target.value)}
              >
                <option value="">Por asignar</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
            </label>
            <p className="account-note">
              La persona debe tener una cuenta registrada. Sus permisos de
              administración se asignan en «Cuentas registradas».
            </p>
          </>
        )}
        {!national && (
          <p className="account-note">
            La nacional administra el nombre, el estado y la presidencia del
            distrito.
          </p>
        )}
        {save.error && <StatusMessage error>{save.error}</StatusMessage>}
        <FormActions busy={save.busy} onClose={onClose} />
      </form>
    </Dialog>
  );
}
function PermissionEditor({
  person,
  districts,
  onClose,
  onSave,
}: {
  person: Person;
  districts: District[];
  onClose: () => void;
  onSave: (
    role: Access["role"],
    district: string | null,
    enabled: boolean,
  ) => Promise<void>;
}) {
  const [role, setRole] = useState<Access["role"]>(
      person.access?.role ?? "member",
    ),
    [district, setDistrict] = useState(person.access?.district_id ?? ""),
    [enabled, setEnabled] = useState(person.access?.enabled ?? true);
  const save = useSave(() =>
    onSave(role, role === "district_admin" ? district : null, enabled),
  );
  return (
    <Dialog title="Permisos de la cuenta" onClose={onClose} busy={save.busy}>
      <form className="account-form" onSubmit={save.submit}>
        <p className="admin-editor-person">
          <span className="admin-initial">{person.full_name[0]}</span>
          {person.full_name}
        </p>
        <label className="account-field">
          <span>Permiso de acceso</span>
          <select
            autoFocus
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
          >
            <option value="member">Participante</option>
            <option value="district_admin">Administración distrital</option>
            <option value="national_admin">Administración nacional</option>
          </select>
        </label>
        {role === "district_admin" && (
          <label className="account-field">
            <span>Distrito que puede administrar</span>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              required
            >
              <option value="">Selecciona un distrito</option>
              {districts
                .filter((d) => d.status !== "archived" || d.id === district)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        <p className="account-note">
          {role === "national_admin"
            ? "Este permiso permite gestionar todos los distritos y conceder permisos a otras cuentas."
            : role === "district_admin"
              ? "Podrá editar la ficha y consultar los perfiles de su distrito asignado. El distrito de su perfil personal se administra por separado."
              : "Podrá acceder a su perfil y usar las funciones públicas de la plataforma."}
        </p>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          <span>
            Acceso habilitado
            <small>
              Desactívalo para suspender los permisos de esta cuenta.
            </small>
          </span>
        </label>
        {save.error && <StatusMessage error>{save.error}</StatusMessage>}
        <FormActions busy={save.busy} onClose={onClose} />
      </form>
    </Dialog>
  );
}
type EditionInput = Parameters<AdminApi["saveEdition"]>[0];
function EditionEditor({
  initial,
  onClose,
  onSave,
}: {
  initial: Edition | null;
  onClose: () => void;
  onSave: (value: EditionInput) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? ""),
    [year, setYear] = useState(initial?.year?.toString() ?? ""),
    [description, setDescription] = useState(initial?.description ?? ""),
    [count, setCount] = useState(initial?.response_count ?? 0),
    [status, setStatus] = useState<Edition["status"]>(
      initial?.status ?? "draft",
    );
  const save = useSave(() =>
    onSave({
      id: initial?.id ?? "",
      title: title.trim(),
      year: year ? Number(year) : null,
      description: description.trim(),
      response_count: count,
      status,
    }),
  );
  return (
    <Dialog
      title={initial ? "Editar edición" : "Registrar edición"}
      onClose={onClose}
      busy={save.busy}
    >
      <form className="account-form" onSubmit={save.submit}>
        <label className="account-field">
          <span>Título de la edición</span>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
            maxLength={120}
          />
        </label>
        <div className="admin-form-grid">
          <label className="account-field">
            <span>
              Año <small>Opcional</small>
            </span>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              min={1980}
              max={2200}
            />
          </label>
          <label className="account-field">
            <span>Respuestas previstas o recibidas</span>
            <input
              type="number"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              min={0}
              max={2147483647}
              required
            />
          </label>
        </div>
        <label className="account-field">
          <span>Descripción</span>
          <textarea
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="account-field">
          <span>Estado</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="draft">Borrador</option>
            <option value="archived">Archivado</option>
          </select>
        </label>
        <p className="account-note">
          Este registro prepara una edición futura. Publicar sus estadísticas
          requiere integrar y verificar las respuestas del nuevo censo.
        </p>
        {save.error && <StatusMessage error>{save.error}</StatusMessage>}
        <FormActions busy={save.busy} onClose={onClose} />
      </form>
    </Dialog>
  );
}
function AuditRow({ entry, people }: { entry: Audit; people: Person[] }) {
  const names: Record<string, string> = {
    ujelab_districts: "Distrito",
    ujelab_profiles: "Perfil",
    ujelab_access: "Permisos",
    ujelab_census_editions: "Edición del censo",
    ujelab_churches: "Iglesia",
    ujelab_church_sources: "Referencia de iglesia",
    ujelab_shop_settings: "Configuración de UJELAB Shop",
    ujelab_shop_categories: "Categoría de Shop",
    ujelab_shop_products: "Producto de Shop",
    ujelab_shop_orders: "Pedido de Shop",
    ujelab_talent_profiles: "Perfil de talento",
    ujelab_talent_private: "Revisión de talento",
    ujelab_talent_requests: "Solicitud de colaboración",
  };
  const next = entry.after_data ?? {},
    previous = entry.before_data ?? {};
  const label = String(
    next.display_name ??
      next.requester_name ??
      next.name ??
      next.full_name ??
      next.title ??
      next.reference_key ??
      people.find((p) => p.id === entry.entity_id)?.full_name ??
      previous.name ??
      previous.full_name ??
      previous.title ??
      entry.entity_id ??
      "Registro",
  );
  const changed = Array.from(
    new Set([...Object.keys(previous), ...Object.keys(next)]),
  ).filter(
    (k) =>
      JSON.stringify(previous[k]) !== JSON.stringify(next[k]) &&
      !["updated_at", "created_at", "id", "user_id"].includes(k),
  );
  const fields: Record<string, string> = {
    name: "Nombre",
    display_name: "Nombre público",
    profession: "Profesión, oficio o talento",
    skills: "Habilidades",
    durations: "Disponibilidad",
    modality: "Modalidad",
    accepting_requests: "Recibe solicitudes",
    public_consent: "Autoriza publicación",
    contact_consent: "Autoriza coordinación",
    review_note: "Mensaje de revisión",
    requester_name: "Solicitante",
    reply: "Respuesta de coordinación",
    slug: "Identificador",
    department: "Departamento",
    description: "Descripción",
    status: "Estado",
    president_id: "Presidencia",
    full_name: "Nombre",
    district_id: "Distrito",
    role: "Permiso",
    enabled: "Acceso habilitado",
    title: "Título",
    year: "Año",
    response_count: "Respuestas",
    source_hash: "Archivo de origen",
    society_name: "Sociedad de jóvenes",
    kind: "Tipo de organización",
    municipality: "Municipio",
    address: "Dirección",
    schedule: "Horarios",
    latitude: "Latitud",
    longitude: "Longitud",
    maps_url: "Google Maps",
    location_verified: "Ubicación confirmada",
    reviewed_at: "Fecha de confirmación",
    reviewed_by: "Responsable de confirmación",
    reference_key: "Referencia del censo",
    church_id: "Ficha de iglesia",
    price_cents: "Precio en centavos",
    stock: "Unidades disponibles",
    sku: "Código del producto",
    image_url: "Imagen",
    featured: "Destacado",
    category_id: "Categoría",
    whatsapp_number: "WhatsApp de atención",
    accepting_orders: "Recepción de pedidos",
    announcement: "Mensaje del catálogo",
    contact_name: "Contacto",
    contact_phone: "Celular de contacto",
    payment_status: "Registro del pago",
    total_cents: "Total en centavos",
  };
  const format = (v: unknown) =>
    v === undefined || v === null
      ? "Sin valor"
      : typeof v === "boolean"
        ? v
          ? "Sí"
          : "No"
        : String(v);
  return (
    <details className="admin-audit-row">
      <summary>
        <span className="admin-audit-dot" />
        <div>
          <strong>
            {names[entry.entity] ?? entry.entity} · {label}
          </strong>
          <small>
            {people.find((p) => p.id === entry.actor_id)?.full_name ??
              "Configuración inicial"}{" "}
            ·{" "}
            {entry.action === "insert"
              ? "Registro creado"
              : entry.action === "update"
                ? "Registro actualizado"
                : "Registro eliminado"}
          </small>
        </div>
        <time dateTime={entry.created_at}>{shortDate(entry.created_at)}</time>
        <ChevronRight size={16} />
      </summary>
      <dl>
        {changed.map((k) => (
          <div key={k}>
            <dt>{fields[k] ?? k}</dt>
            <dd>
              <span>{format(previous[k])}</span>
              <ArrowRight size={12} />
              <strong>{format(next[k])}</strong>
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
