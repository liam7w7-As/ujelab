"use client";

import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Church,
  Compass,
  Globe2,
  Heart,
  MapPin,
  Sparkles,
  UsersRound,
} from "lucide-react";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { UjelabMark, InelaMark } from "./components/Identity";
import ParticleField from "./components/ParticleField";
import ActivityGallery from "./components/ActivityGallery";
import CommunityCensus from "./components/CommunityCensus";
import PresenceMap from "./components/PresenceMap";
import AnimatedCount from "./components/AnimatedCount";
import OrganizationChart from "./components/OrganizationChart";
import { districtCatalog } from "./content/distritos";
import { data } from "./resultados";
import { pageHref } from "./navigation";

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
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
                CENSO
                <br />
                <span>2026</span>
              </h1>
              <blockquote className="hero-verse">
                <p>
                  Porque somos hechura suya, criados en Cristo Jesús para buenas
                  obras, las cuales Dios preparó para que anduviésemos en ellas.
                </p>
                <cite>Efesios 2:10</cite>
              </blockquote>
              <div className="home-hero-actions">
                <a className="home-button button-gold" href="#nosotros">
                  Conoce UJELAB <ArrowRight size={20} />
                </a>
                <a className="hero-secondary" href={pageHref("observatorio")}>
                  Explora el Observatorio <ArrowUpRight size={19} />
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
            <PresenceMap />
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
          id="juventud-en-cifras"
          aria-label="Nuestra comunidad en cifras"
        >
          <div className="wrap census-strip-inner">
            <div className="census-strip-title">
              <span className="tiny-label">UJELAB en Bolivia</span>
              <a href={pageHref("observatorio")}>
                Nuestra comunidad <ArrowUpRight size={17} />
              </a>
            </div>
            {[
              { n: data.total, label: "jóvenes" },
              { n: districtCatalog.length, label: "distritos" },
              {
                n: data.areas.filter((a) => a.name !== "Sin departamento")
                  .length,
                label: "departamentos",
              },
            ].map((s, index) => (
              <div className="strip-stat" key={s.label}>
                <strong>
                  <AnimatedCount value={s.n} delay={index * 220} />
                </strong>
                <span>{s.label}</span>
              </div>
            ))}
            <a
              className="strip-link"
              href={pageHref("observatorio")}
              aria-label="Conocer a nuestra juventud en el Observatorio"
            >
              <ArrowUpRight size={23} />
            </a>
          </div>
          <div className="wrap strip-source">
            <span>
              16 distritos en nuestra organización · información recibida de 15.
              Caranavi tiene su información pendiente.
              <a href={pageHref("observatorio")}>
                {" "}
                Conoce más en el Observatorio.
              </a>
            </span>
          </div>
        </section>

        <section className="home-identity home-section" id="nosotros">
          <div className="wrap identity-grid">
            <div className="identity-copy" data-reveal>
              <span className="section-label">Nuestra identidad</span>
              <h2>
                UJELAB
                <br />
                <em>SOMOS TODOS</em>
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
              <a className="identity-organization-link" href="#organizacion">
                Ver nuestro organigrama <ArrowDown size={17} />
              </a>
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

        <OrganizationChart />

        <section className="home-community home-section" id="comunidad">
          <div className="wrap community-grid">
            <div className="community-copy" data-reveal>
              <span className="section-label">Nuestra comunidad</span>
              <h2 className="mobilizing-title">
                UJELAB
                <br />
                <em>
                  MOVILIZANDO-
                  <wbr />
                  ENVIANDO
                </em>
              </h2>
              <p>
                UJELAB se vive en cada iglesia y en cada sociedad de jóvenes.
                Conocernos nos acerca, nos ayuda a descubrir nuestros talentos y
                nos inspira a servir juntos.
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
                Conoce nuestra comunidad, sus dones y sus talentos
              </span>
            </div>
            <CommunityCensus />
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
