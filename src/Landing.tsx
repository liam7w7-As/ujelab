"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Church,
  Compass,
  Globe2,
  Heart,
  HeartHandshake,
  MapPin,
  Sparkles,
  UsersRound,
} from "lucide-react";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { UjelabMark, InelaMark } from "./components/Identity";
import ParticleField from "./components/ParticleField";
import ActivityGallery from "./components/ActivityGallery";
import { data, districts, pct, slug } from "./resultados";
import { pageHref } from "./navigation";

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("El Alto");
  const district = districts.find((d) => d.name === selected)!;
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    const scrollFrame = target
      ? requestAnimationFrame(() => target.scrollIntoView())
      : 0;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = root.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!nodes || media.matches || !("IntersectionObserver" in window))
      return () => cancelAnimationFrame(scrollFrame);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.08 },
    );
    for (const node of nodes) {
      node.classList.add("will-reveal");
      observer.observe(node);
    }
    const unhide = () =>
      nodes.forEach((node) => {
        if (media.matches) node.classList.add("is-visible");
      });
    media.addEventListener("change", unhide);
    return () => {
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      media.removeEventListener("change", unhide);
    };
  }, []);

  return (
    <div className="home-page" ref={root}>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <section className="home-hero" id="inicio">
          <div className="hero-ambient" aria-hidden="true" />
          <div className="hero-grid" aria-hidden="true" />
          <ParticleField />
          <div className="wrap home-hero-grid">
            <div className="home-hero-copy">
              <div className="home-eyebrow">
                <span className="bolivia-flag" aria-hidden="true" />
                Juventud Los Amigos · Bolivia
              </div>
              <h1>
                Una fe.
                <br />
                Una juventud.
                <br />
                <span>Toda Bolivia.</span>
              </h1>
              <p>
                Somos UJELAB. Crecemos en Cristo, compartimos nuestra fe y
                ponemos nuestros dones al servicio de los demás.
              </p>
              <div className="home-hero-actions">
                <a className="home-button button-gold" href="#nosotros">
                  Conoce UJELAB <ArrowRight size={20} />
                </a>
                <a className="hero-secondary" href={pageHref("observatorio")}>
                  Explora el censo <ArrowUpRight size={19} />
                </a>
              </div>
              <div className="hero-signature">
                <span />
                <small>
                  Unión Juventud Evangélica
                  <br />
                  de los Amigos de Bolivia
                </small>
              </div>
            </div>
            <div className="hero-emblem-stage">
              <div className="emblem-halo" aria-hidden="true" />
              <div className="emblem-orbit orbit-one" aria-hidden="true">
                <i />
              </div>
              <div className="emblem-orbit orbit-two" aria-hidden="true">
                <i />
              </div>
              <div className="emblem-corner corner-one" aria-hidden="true" />
              <div className="emblem-corner corner-two" aria-hidden="true" />
              <div className="emblem-float">
                <UjelabMark className="hero-emblem" />
              </div>
              <span className="orbit-label label-faith">
                <BookOpen size={17} />
                Fe
              </span>
              <span className="orbit-label label-community">
                <UsersRound size={18} />
                Comunidad
              </span>
              <span className="orbit-label label-service">
                <HeartHandshake size={18} />
                Servicio
              </span>
              <div className="emblem-caption">
                <span />
                Conectados para servir
              </div>
            </div>
          </div>
          <div className="wrap hero-bottom">
            <a href="#nosotros">
              <span>
                <ArrowDown size={15} />
              </span>
              Una comunidad por descubrir
            </a>
            <span className="hero-location">
              <MapPin size={14} />
              Bolivia
            </span>
          </div>
        </section>

        <section
          className="home-census-strip"
          aria-label="Panorama del censo nacional"
        >
          <div className="wrap census-strip-inner">
            <div className="census-strip-title">
              <span className="tiny-label">Conoce nuestra juventud</span>
              <a href={pageHref("observatorio")}>
                Censo nacional <ArrowUpRight size={17} />
              </a>
            </div>
            {[
              { n: data.total, label: "respuestas al censo" },
              { n: districts.length, label: "distritos representados" },
              {
                n: data.areas.filter((a) => a.name !== "Sin departamento")
                  .length,
                label: "departamentos con respuestas",
              },
            ].map((s) => (
              <div className="strip-stat" key={s.label}>
                <strong>{s.n}</strong>
                <span>{s.label}</span>
              </div>
            ))}
            <a
              className="strip-link"
              href={pageHref("observatorio")}
              aria-label="Ver los resultados del censo"
            >
              <ArrowUpRight size={23} />
            </a>
          </div>
        </section>

        <section className="home-identity home-section" id="nosotros">
          <div className="wrap identity-grid">
            <div className="identity-copy" data-reveal>
              <span className="section-label">Nuestra identidad</span>
              <h2>
                Una misma fe.
                <br />
                Muchas formas
                <br />
                de <em>servir.</em>
              </h2>
              <p>
                Somos la{" "}
                <strong>
                  Unión Juventud Evangélica de los Amigos de Bolivia
                </strong>
                , la organización juvenil nacional dependiente de INELA.
              </p>
              <p>
                Desde nuestras sociedades de jóvenes y distritos, nos
                acompañamos para crecer en la fe, compartir el evangelio y
                servir a nuestras comunidades.
              </p>
              <div
                className="identity-path"
                aria-label="Organización de la juventud Los Amigos"
              >
                <div>
                  <InelaMark />
                  <span>INELA</span>
                </div>
                <ArrowRight className="path-arrow" size={16} />
                <div>
                  <UjelabMark />
                  <span>UJELAB</span>
                </div>
                <ArrowRight className="path-arrow" size={16} />
                <div>
                  <UsersRound size={25} />
                  <span>Distritos</span>
                </div>
                <ArrowRight className="path-arrow" size={16} />
                <div>
                  <Church size={25} />
                  <span>Sociedades</span>
                </div>
              </div>
            </div>
            <div className="purpose-stack" data-reveal>
              <article className="purpose-card vision-card">
                <span className="purpose-icon">
                  <Compass size={25} strokeWidth={1.7} />
                </span>
                <div>
                  <span className="tiny-label">El camino que buscamos</span>
                  <h3>Nuestra visión</h3>
                  <p>
                    Llegar a formar líderes de excelencia, comprometidos en el
                    desarrollo de nuestra institución INELA, para responder a
                    los grandes desafíos, guiándolos a conocer la voluntad de
                    Dios en lo espiritual y social.
                  </p>
                </div>
              </article>
              <article className="purpose-card mission-card">
                <span className="purpose-icon">
                  <Heart size={25} strokeWidth={1.7} />
                </span>
                <div>
                  <span className="tiny-label">Lo que nos mueve</span>
                  <h3>Nuestra misión</h3>
                  <p>
                    Ser una juventud obediente a las ordenanzas de la Biblia,
                    fortaleciendo las verdades de la fe, distinguiéndonos como
                    jóvenes íntegros, proclamando que Jesucristo es la verdad y
                    la vida a través de un evangelismo dinámico.
                  </p>
                </div>
              </article>
              <p className="purpose-source">
                Reglamento UJELAB N.º 02 · Artículo 2.
              </p>
            </div>
          </div>
        </section>

        <section className="home-community home-section" id="comunidad">
          <div className="wrap community-grid">
            <div className="community-copy" data-reveal>
              <span className="section-label">Nuestra comunidad</span>
              <h2>
                Cada distrito.
                <br />
                Un mismo <em>corazón.</em>
              </h2>
              <p>
                UJELAB se vive en cada iglesia y en cada sociedad de jóvenes. El
                censo nos ayuda a conocer esa comunidad, sus talentos y su
                disposición para servir.
              </p>
              <a
                className="home-button button-blue"
                href={pageHref("observatorio")}
              >
                Conoce a nuestra juventud <ArrowUpRight size={19} />
              </a>
              <a className="community-map-link" href={pageHref("iglesias")}>
                Explorar el directorio de iglesias <MapPin size={16} />
              </a>
              <span className="public-note">
                <Globe2 size={16} />
                Resultados públicos y de libre consulta
              </span>
            </div>
            <div className="community-board" data-reveal>
              <div className="board-top">
                <span>
                  <span className="board-dot" />
                  Censo nacional
                </span>
                <span>UJELAB</span>
              </div>
              <label className="district-picker">
                <MapPin size={19} />
                <select
                  aria-label="Explorar un distrito"
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {districts.map((d) => (
                    <option key={d.name}>{d.name}</option>
                  ))}
                </select>
                <ChevronDown size={17} />
              </label>
              <div className="district-highlight" key={selected}>
                <div>
                  <strong>{district.n}</strong>
                  <span>respuestas de {district.name}</span>
                </div>
                <div
                  className="district-progress"
                  style={
                    {
                      "--share": (district.n / data.total) * 100 + "%",
                    } as React.CSSProperties
                  }
                >
                  <span>
                    <b>{pct(district.n)}</b>
                    <small>del censo</small>
                  </span>
                </div>
              </div>
              <div className="board-bars" aria-hidden="true">
                {districts.map((d) => (
                  <i
                    key={d.name}
                    className={selected === d.name ? "selected" : ""}
                    style={{ height: (d.n / districts[0].n) * 72 + 8 + "%" }}
                  />
                ))}
              </div>
              <a
                className="board-link"
                href={pageHref("observatorio", "?distrito=" + slug(selected))}
              >
                Explorar los resultados de {district.name}
                <ArrowUpRight size={19} />
              </a>
            </div>
          </div>
        </section>

        <section className="home-activities home-section" id="actividades">
          <div className="wrap">
            <div className="activities-heading" data-reveal>
              <div>
                <span className="section-label">Nuestra vida en comunidad</span>
                <h2>
                  Hay historias
                  <br />
                  que nos <em>unen.</em>
                </h2>
              </div>
              <p>
                La fe se comparte en los encuentros, en nuestras iglesias y en
                el servicio a los demás.
              </p>
            </div>
            <div data-reveal>
              <ActivityGallery />
            </div>
          </div>
        </section>

        <section className="home-invitation">
          <div className="invitation-orbit" aria-hidden="true" />
          <div className="wrap invitation-inner" data-reveal>
            <span className="invitation-icon">
              <Sparkles size={29} strokeWidth={1.6} />
            </span>
            <div>
              <span className="section-label">
                Una juventud con mucho por compartir
              </span>
              <h2>
                Conocer para
                <br />
                <em>servir mejor.</em>
              </h2>
              <p>
                Descubre la formación, los dones y los talentos de nuestra
                juventud en Bolivia.
              </p>
            </div>
            <a
              className="home-button button-gold"
              href={pageHref("observatorio")}
            >
              Ir al observatorio <ArrowUpRight size={20} />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
