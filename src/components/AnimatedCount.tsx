"use client";

import { useEffect, useRef, useState } from "react";

export default function AnimatedCount({
  value,
  delay = 0,
  duration = 1600,
}: {
  value: number;
  delay?: number;
  duration?: number;
}) {
  const element = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const finish = () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      setDisplay(value);
    };
    const start = () => {
      observer?.disconnect();
      const started = performance.now() + delay;
      setDisplay(0);
      const tick = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - started) / duration));
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(progress === 1 ? value : Math.floor(value * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const respectMotion = () => {
      if (motion.matches) finish();
    };
    setDisplay(value);
    if (!motion.matches) {
      if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) start();
          },
          { threshold: 0.6 },
        );
        observer.observe(node);
      } else start();
    }
    motion.addEventListener("change", respectMotion);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      motion.removeEventListener("change", respectMotion);
    };
  }, [value, delay, duration]);

  return (
    <span className="animated-count" ref={element} data-value={value}>
      <span aria-hidden="true">{display}</span>
      <span className="count-accessible">{value}</span>
    </span>
  );
}
