"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/components/language-provider";

const QUALIFICATION_FINAL = 3;
const JOURNEY_FINAL = 2026;
const JOURNEY_START = 2023;
const ANIMATION_DURATION_MS = 1500;
const JOURNEY_TIMINGS = [
  { year: 2024, delay: 500 },
  { year: 2025, delay: 1000 },
  { year: JOURNEY_FINAL, delay: 1500 },
] as const;

function prefersReducedMotion() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.reduceMotion === "true"
  );
}

export function AcademicHighlights() {
  const t = useTranslations();
  const sectionRef = useRef<HTMLElement>(null);
  const hasAnimatedRef = useRef(false);
  const [qualification, setQualification] = useState(QUALIFICATION_FINAL);
  const [journeyYear, setJourneyYear] = useState(JOURNEY_FINAL);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let animationFrame = 0;
    const yearTimers: number[] = [];
    let observer: IntersectionObserver | null = null;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    function showFinalValues() {
      window.cancelAnimationFrame(animationFrame);
      setQualification(QUALIFICATION_FINAL);
      setJourneyYear(JOURNEY_FINAL);
    }

    function animateCounters() {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;

      if (prefersReducedMotion()) {
        showFinalValues();
        return;
      }

      setQualification(0);
      setJourneyYear(JOURNEY_START);
      const startTime = performance.now();

      function tick(now: number) {
        const progress = Math.min(
          (now - startTime) / ANIMATION_DURATION_MS,
          1,
        );
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        setQualification(Math.round(QUALIFICATION_FINAL * easedProgress));
        if (progress < 1) {
          animationFrame = window.requestAnimationFrame(tick);

          for (const timing of JOURNEY_TIMINGS) {
            yearTimers.push(
              window.setTimeout(() => setJourneyYear(timing.year), timing.delay),
            );
          }
        }
      }

      animationFrame = window.requestAnimationFrame(tick);
    }

    function handlePreferenceChange() {
      if (prefersReducedMotion()) showFinalValues();
    }

    const preferenceObserver = new MutationObserver(handlePreferenceChange);
    preferenceObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduce-motion"],
    });
    mediaQuery.addEventListener("change", handlePreferenceChange);

    if (prefersReducedMotion()) {
      showFinalValues();
    } else if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries, currentObserver) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          currentObserver.disconnect();
          animateCounters();
        },
        { threshold: 0.25 },
      );
      observer.observe(section);
    } else {
      showFinalValues();
    }

    return () => {
      observer?.disconnect();
      preferenceObserver.disconnect();
      mediaQuery.removeEventListener("change", handlePreferenceChange);
      window.cancelAnimationFrame(animationFrame);
      for (const timer of yearTimers) window.clearTimeout(timer);
    };
  }, []);

  return (
    <section
      className="academic-highlights content-width"
      aria-label={t.home.academic.sectionLabel}
      ref={sectionRef}
      data-reveal
    >
      <div className="academic-highlights__grid">
        <article className="academic-highlight">
          <p className="academic-highlight__value">
            <span aria-hidden="true">BAC+</span>
            <span
              className="academic-highlight__counter"
              aria-hidden="true"
              data-counter="qualification"
            >
              {qualification}
            </span>
            <span
              className="academic-highlight__qualification"
              aria-hidden="true"
            >
              {" (BTech)"}
            </span>
            <span className="visually-hidden">BAC+3 (BTech)</span>
          </p>
          <p className="academic-highlight__description">
            {t.home.academic.qualificationDescription}
          </p>
        </article>

        <article className="academic-highlight">
          <p className="academic-highlight__value academic-highlight__value--journey">
            <span
              className="academic-highlight__counter academic-highlight__counter--year"
              data-counter="journey"
              key={journeyYear}
            >
              {journeyYear}
            </span>
            <span className="visually-hidden">
              {t.home.academic.journeyAccessible}
            </span>
          </p>
          <p className="academic-highlight__description">
            {t.home.academic.journeyDescription}
          </p>
        </article>
      </div>
    </section>
  );
}
