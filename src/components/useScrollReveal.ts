"use client";

import { useEffect, type RefObject } from "react";

export default function useScrollReveal(
  root: RefObject<HTMLElement | null>,
  contentKey = "",
) {
  useEffect(() => {
    const nodes = root.current?.querySelectorAll<HTMLElement>("[data-enter]");
    if (!nodes) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const revealAll = () => {
      if (motion.matches)
        nodes.forEach((node) => node.classList.add("has-entered"));
    };
    if (motion.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("has-entered");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08 },
    );
    for (const node of nodes) {
      if (node.classList.contains("has-entered")) continue;
      node.classList.add("will-enter");
      observer.observe(node);
    }
    motion.addEventListener("change", revealAll);
    return () => {
      observer.disconnect();
      nodes.forEach((node) => node.classList.remove("will-enter"));
      motion.removeEventListener("change", revealAll);
    };
  }, [root, contentKey]);
}
