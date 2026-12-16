"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, MapPin, Pause, Play } from "lucide-react";
import { data, districts, pct, slug } from "../resultados";
import { pageHref } from "../navigation";

const scopes = [
  { name: "", label: "Toda Bolivia", n: data.total },
  ...districts.map(({ name, n }) => ({ name, label: name, n })),
];

export default function CommunityCensus() {
  const board = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const scope = scopes[selected];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => {
      if (motion.matches) setPlaying(false);
    };
    const visibility = () => setPageVisible(!document.hidden);
    respectMotion();
    visibility();
    motion.addEventListener("change", respectMotion);
    document.addEventListener("visibilitychange", visibility);
    let observer: IntersectionObserver | undefined;
    if (board.current && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => setVisible(entry.isIntersecting),
        { threshold: 0.3 },
      );
      observer.observe(board.current);
    } else {
      setVisible(true);
    }
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", respectMotion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible || !pageVisible || hovered || focused) return;
    const timer = window.setInterval(
      () => setSelected((current) => (current + 1) % scopes.length),
      6500,
    );
    return () => window.clearInterval(timer);
  }, [playing, visible, pageVisible, hovered, focused, selected]);

  return (
    <div
      className="community-board"
      ref={board}
      data-reveal
      aria-label="Panorama del censo nacional y sus distritos"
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
      <div className="board-top">
        <span>
          <span className="board-dot" />
          Censo nacional
        </span>
        <span>{districts.length} distritos</span>
      </div>
      <label className="district-picker">
        <MapPin size={19} />
        <select
          aria-label="Explorar el censo nacional o un distrito"
          value={selected}
          onChange={(event) => {
            setSelected(Number(event.target.value));
            setPlaying(false);
          }}
        >
          {scopes.map((item, index) => (
            <option key={item.name} value={index}>
              {item.label}
            </option>
          ))}
        </select>
        <ChevronDown size={17} />
      </label>
      <div className="district-highlight" key={scope.name}>
        <div>
          <span className="district-scope">
            {scope.name ? "Nuestra juventud en" : "Panorama nacional"}
          </span>
          <h3>{scope.label}</h3>
          <strong>{scope.n}</strong>
          <span>
            {scope.name
              ? "respuestas al censo en este distrito"
              : "respuestas al censo nacional"}
          </span>
        </div>
        <div
          className="district-progress"
          style={
            {
              "--share": (scope.n / data.total) * 100 + "%",
            } as React.CSSProperties
          }
        >
          <span>
            <b>{pct(scope.n)}</b>
            <small>del censo</small>
          </span>
        </div>
      </div>
      <div className="board-bars" aria-hidden="true">
        {districts.map((district) => (
          <i
            key={district.name}
            className={
              !scope.name || scope.name === district.name ? "selected" : ""
            }
            style={{ height: (district.n / districts[0].n) * 72 + 8 + "%" }}
          />
        ))}
      </div>
      <div className="board-playback">
        <span>
          {selected === 0
            ? "Panorama nacional"
            : `Distrito ${selected} de ${districts.length}`}
        </span>
        <button
          type="button"
          aria-label={
            playing
              ? "Pausar recorrido automático"
              : "Reanudar recorrido automático"
          }
          onClick={() => setPlaying((current) => !current)}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? "Pausar" : "Reanudar"}
        </button>
      </div>
      <a
        className="board-link"
        href={pageHref(
          "observatorio",
          scope.name ? "?distrito=" + slug(scope.name) : "",
        )}
      >
        {scope.name
          ? `Explorar los resultados de ${scope.label}`
          : "Explorar todos los resultados"}
        <ArrowUpRight size={19} />
      </a>
    </div>
  );
}
