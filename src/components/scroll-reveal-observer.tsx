"use client";

import { useEffect } from "react";

export function ScrollRevealObserver() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (
      targets.length === 0 ||
      prefersReducedMotion ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          entry.target.classList.add("is-revealed");
          currentObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    for (const target of targets) {
      if (target.getBoundingClientRect().top < window.innerHeight * 0.9) {
        target.classList.add("is-revealed");
      } else {
        target.classList.add("reveal-target");
        observer.observe(target);
      }
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
