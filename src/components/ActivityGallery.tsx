"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  Images,
  LayoutGrid,
  Pause,
  Play,
  X,
} from "lucide-react";
import { activities } from "../content/actividades";
import useMotionPreferences from "./useMotionPreferences";

export default function ActivityGallery() {
  const gallery = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(0);
  const [opened, setOpened] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const { reduced, pageVisible } = useMotionPreferences();
  const running =
    playing &&
    !reduced &&
    pageVisible &&
    visible &&
    !hovered &&
    !focused &&
    !opened;
  const photo = activities[active];
  const enlarged = activities[lightbox];
  const move = (step: number) => {
    setActive(
      (current) => (current + step + activities.length) % activities.length,
    );
    setPlaying(false);
  };
  const show = (index: number) => {
    setLightbox(index);
    setOpened(true);
    dialog.current?.showModal();
  };

  useEffect(() => {
    if (!gallery.current || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(gallery.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % activities.length),
      7000,
    );
    return () => window.clearInterval(timer);
  }, [running, active]);
  useEffect(() => {
    if (!visible) return;
    const next = new window.Image();
    next.src = activities[(active + 1) % activities.length].src;
  }, [visible, active]);
  useEffect(() => {
    if (!opened) return;
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prior;
    };
  }, [opened]);

  return (
    <div className="activity-gallery" ref={gallery}>
      <div
        className="gallery-stage"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(false);
        }}
      >
        <div className="gallery-feature">
          <button
            className="gallery-feature-open"
            onClick={() => show(active)}
            aria-label={`Ampliar fotografía: ${photo.title}`}
          >
            <img
              key={photo.id}
              className="gallery-feature-image"
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
            <span className="gallery-feature-shade" />
            <span className="gallery-badge">
              <Images size={15} /> Galería nacional
            </span>
            <span className="gallery-expand">
              <Expand size={20} />
            </span>
            <span
              className="gallery-feature-caption"
              key={photo.id + "-caption"}
            >
              <small>La fe se vive juntos</small>
              <strong>{photo.title}</strong>
              <span>
                Abre la fotografía para verla completa{" "}
                <ArrowUpRight size={15} />
              </span>
            </span>
          </button>
          <div className="gallery-arrows">
            <button
              type="button"
              aria-label="Fotografía destacada anterior"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={21} />
            </button>
            <span>
              {String(active + 1).padStart(2, "0")} <i>/</i> {activities.length}
            </span>
            <button
              type="button"
              aria-label="Fotografía destacada siguiente"
              onClick={() => move(1)}
            >
              <ChevronRight size={21} />
            </button>
          </div>
          <span
            className="gallery-clock"
            key={`${active}-${running}`}
            aria-hidden="true"
          >
            <i style={{ animationPlayState: running ? "running" : "paused" }} />
          </span>
        </div>
        <div className="gallery-side">
          {[1, 2].map((step) => {
            const index = (active + step) % activities.length;
            const next = activities[index];
            return (
              <button
                type="button"
                key={step}
                className="gallery-preview"
                onClick={() => show(index)}
                aria-label={`Ampliar fotografía: ${next.title}`}
              >
                <img
                  key={next.id}
                  src={next.thumbnail}
                  alt={next.alt}
                  loading="lazy"
                  width={480}
                  height={320}
                />
                <span>
                  <strong>{next.title}</strong>
                  <ArrowUpRight size={19} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="gallery-toolbar">
        <p>
          <span /> {activities.length} fotografías · Una misma comunidad
        </p>
        <div>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPlaying((current) => !current)}
              aria-label={
                playing
                  ? "Pausar galería automática"
                  : "Reanudar galería automática"
              }
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
              {playing ? "Pausar" : "Reproducir"}
            </button>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="gallery-album"
            onClick={() => setExpanded((current) => !current)}
          >
            <LayoutGrid size={16} />{" "}
            {expanded ? "Ocultar álbum" : "Ver álbum completo"}
          </button>
        </div>
      </div>
      <div
        className="gallery-thumbnails"
        role="group"
        aria-label="Elegir fotografía destacada"
      >
        {activities.map((item, index) => (
          <button
            type="button"
            key={item.id}
            aria-label={`Mostrar fotografía ${index + 1}: ${item.title}`}
            aria-pressed={active === index}
            onClick={() => {
              setActive(index);
              setPlaying(false);
            }}
          >
            <img
              src={item.thumbnail}
              alt=""
              width={120}
              height={80}
              loading="lazy"
            />
            <span>{String(index + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </div>
      {expanded && (
        <div className="gallery-album" id="gallery-album">
          {activities.map((item, index) => (
            <button
              type="button"
              className="gallery-album-card"
              key={item.id}
              onClick={() => show(index)}
              aria-label={`Ampliar fotografía ${index + 1}: ${item.title}`}
            >
              <img
                src={item.thumbnail}
                alt={item.alt}
                loading="lazy"
                width={480}
                height={320}
              />
              <span>
                <small>{String(index + 1).padStart(2, "0")}</small>
                <strong>{item.title}</strong>
                <ArrowUpRight size={17} />
              </span>
            </button>
          ))}
        </div>
      )}
      <dialog
        className="gallery-lightbox"
        ref={dialog}
        aria-label="Galería nacional de fotografías de UJELAB"
        onClose={() => setOpened(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setLightbox(
              (current) =>
                (current +
                  (event.key === "ArrowRight" ? 1 : -1) +
                  activities.length) %
                activities.length,
            );
          }
        }}
      >
        <div className="gallery-lightbox-header">
          <span>
            <Images size={18} /> UJELAB · Nuestra vida en comunidad
          </span>
          <button
            type="button"
            aria-label="Cerrar galería"
            onClick={() => dialog.current?.close()}
          >
            <X size={24} />
          </button>
        </div>
        <div className="gallery-lightbox-image">
          <img
            key={enlarged.id}
            src={enlarged.src}
            alt={enlarged.alt}
            width={enlarged.width}
            height={enlarged.height}
          />
          <button
            type="button"
            className="gallery-lightbox-prev"
            aria-label="Foto anterior"
            onClick={() =>
              setLightbox(
                (current) =>
                  (current - 1 + activities.length) % activities.length,
              )
            }
          >
            <ChevronLeft size={29} />
          </button>
          <button
            type="button"
            className="gallery-lightbox-next"
            aria-label="Foto siguiente"
            onClick={() =>
              setLightbox((current) => (current + 1) % activities.length)
            }
          >
            <ChevronRight size={29} />
          </button>
        </div>
        <div className="gallery-lightbox-caption" aria-live="polite">
          <div>
            <h3>{enlarged.title}</h3>
            <p>{enlarged.description}</p>
          </div>
          <span>
            {lightbox + 1} / {activities.length}
          </span>
        </div>
      </dialog>
    </div>
  );
}
