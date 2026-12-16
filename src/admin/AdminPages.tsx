"use client";
import { useState, useMemo } from "react";
import { ArrowRight, FlaskConical, LockKeyhole } from "lucide-react";
import { AccountFrame, Loading, StatusMessage } from "../auth/AuthPages";
import { useSession } from "../auth/SessionProvider";
import { pageHref } from "../navigation";
import { canAdmin } from "./model";
import { realAdminApi } from "./api";
import { demoApi, demoIdentity, resetDemo } from "./demo";
import AdminDashboard from "./AdminDashboard";
import { realChurchApi } from "../iglesias/api";
import { demoChurchApi, resetChurchDemo } from "../iglesias/demo";
import { demoDistricts } from "./demo";
import { realShopApi } from "../shop/api";
import { demoShopApi, resetShopDemo } from "../shop/demo";
import { realTalentApi } from "../talentos/api";
import { demoTalentApi, resetTalentDemo } from "../talentos/demo";

export default function AdminPage() {
  const auth = useSession();
  if (auth.loading)
    return (
      <AccountFrame compact>
        <Loading />
      </AccountFrame>
    );
  if (!auth.session)
    return (
      <AccountFrame compact>
        <span className="account-kicker">ADMINISTRACIÓN UJELAB</span>
        <h2>Un espacio para servir.</h2>
        <p className="account-intro">
          Inicia sesión con una cuenta autorizada para gestionar la plataforma.
        </p>
        <a className="account-submit" href={pageHref("login")}>
          Iniciar sesión
          <ArrowRight size={17} />
        </a>
        <a className="account-secondary" href={pageHref("demo")}>
          <FlaskConical size={17} />
          Revisar demostración
          <ArrowRight size={16} />
        </a>
      </AccountFrame>
    );
  if (!canAdmin(auth.access))
    return (
      <AccountFrame compact>
        <span className="account-avatar">
          <LockKeyhole size={25} />
        </span>
        <span className="account-kicker">ADMINISTRACIÓN UJELAB</span>
        <h2>
          {auth.access?.enabled === false
            ? "Acceso suspendido."
            : "Tu cuenta está registrada."}
        </h2>
        <p className="account-intro">
          {auth.access?.enabled === false
            ? "Comunícate con la administración nacional para revisar tu acceso."
            : "Para entrar a este panel necesitas un permiso concedido por la administración nacional."}
        </p>
        {auth.error && <StatusMessage error>{auth.error}</StatusMessage>}
        <a className="account-submit" href={pageHref("cuenta")}>
          Ir a mi cuenta
          <ArrowRight size={17} />
        </a>
      </AccountFrame>
    );
  return (
    <AdminDashboard
      api={realAdminApi}
      churchApi={realChurchApi}
      shopApi={realShopApi}
      talentApi={realTalentApi}
      access={auth.access!}
      name={auth.profile?.full_name ?? "Mi cuenta"}
      onPermissionsChange={auth.reload}
      onSignOut={auth.signOut}
    />
  );
}
export function DemoAdminPage() {
  const [mode, setMode] = useState<"national" | "district">("national"),
    [revision, setRevision] = useState(0);
  const api = useMemo(() => demoApi(mode), [mode, revision]),
    identity = demoIdentity(mode);
  const churches = useMemo(
    () => demoChurchApi(mode, demoDistricts),
    [mode, revision],
  );
  const shop = useMemo(() => demoShopApi(mode), [mode, revision]);
  const talents = useMemo(() => demoTalentApi(mode), [mode, revision]);
  const tools = (
    <>
      <span>
        <FlaskConical size={16} />
        Demostración · Datos de ejemplo
      </span>
      <label>
        Revisar como{" "}
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
        >
          <option value="national">Nacional</option>
          <option value="district">Distrital · El Alto</option>
        </select>
      </label>
      <button
        onClick={() => {
          resetDemo();
          resetChurchDemo();
          resetShopDemo();
          resetTalentDemo();
          setRevision((v) => v + 1);
        }}
      >
        Restablecer ejemplo
      </button>
    </>
  );
  return (
    <AdminDashboard
      key={mode + "-" + revision}
      api={api}
      churchApi={churches}
      shopApi={shop}
      talentApi={talents}
      access={identity.access}
      name={identity.person.full_name}
      demoTools={tools}
      onPermissionsChange={async () => setRevision((v) => v + 1)}
    />
  );
}
