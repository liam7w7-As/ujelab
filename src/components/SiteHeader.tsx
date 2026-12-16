"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Download,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { useSession } from "../auth/SessionProvider";
import { InstitutionBrand } from "./Identity";
import { pageHref, SitePage } from "../navigation";

const navigation = [
  ["inicio", "Inicio"],
  ["nosotros", "Quiénes somos"],
  ["comunidad", "Comunidad"],
  ["actividades", "Actividades"],
];

export default function SiteHeader({
  page = "inicio",
  onDownload,
}: {
  page?: SitePage;
  onDownload?: () => void;
}) {
  const auth = useSession();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("inicio");
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const track = () => {
      const id = navigation
        .filter(
          ([id]) =>
            (document.getElementById(id)?.getBoundingClientRect().top ??
              Infinity) < 175,
        )
        .at(-1)?.[0];
      if (id) setActive(id);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", track, { passive: true });
    track();
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", track);
    };
  }, []);
  return (
    <header className="site-header" ref={header}>
      <div className="wrap site-nav">
        <InstitutionBrand />
        <nav
          className={"site-links" + (open ? " is-open" : "")}
          id="site-navigation"
          aria-label="Principal"
        >
          {navigation.map(([id, label]) => (
            <a
              key={id}
              href={
                page === "inicio"
                  ? "#" + id
                  : pageHref("inicio", id === "inicio" ? "" : "#" + id)
              }
              aria-current={
                page === "inicio" && active === id ? "location" : undefined
              }
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
          <a
            href={pageHref("iglesias")}
            aria-current={page === "iglesias" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Iglesias
          </a>
          <a
            href={pageHref("shop")}
            aria-current={page === "shop" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Shop
          </a>
          <a
            href={pageHref("talentos")}
            aria-current={page === "talentos" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Talentos
          </a>
          {page === "observatorio" && (
            <a
              href="#resultados"
              className="mobile-observatory"
              aria-current="page"
              onClick={() => setOpen(false)}
            >
              Observatorio
            </a>
          )}
        </nav>
        <div className="site-actions">
          <a
            className="header-account"
            href={pageHref(auth.session ? "cuenta" : "login")}
            aria-label={auth.session ? "Mi cuenta" : "Iniciar sesión"}
          >
            <UserRound size={17} />
            <span>{auth.session ? "Mi cuenta" : "Entrar"}</span>
          </a>
          {onDownload ? (
            <button className="site-action headerAction" onClick={onDownload}>
              <Download size={17} />
              <span>Descargar datos</span>
              <span className="short-label">Descargar</span>
            </button>
          ) : (
            <a
              href={pageHref("observatorio")}
              className="site-action"
              aria-label="Observatorio"
            >
              <ChartNoAxesCombined size={18} />
              <span>Observatorio</span>
              <span className="short-label">Observatorio</span>
              <ArrowUpRight size={17} />
            </a>
          )}
          <button
            className="site-menu"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            aria-controls="site-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>
    </header>
  );
}
