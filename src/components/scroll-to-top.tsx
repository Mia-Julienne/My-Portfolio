"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/components/language-provider";

const SCROLL_THRESHOLD = 480;

function prefersReducedMotion() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.reduceMotion === "true"
  );
}

export function ScrollToTop() {
  const t = useTranslations();
  const [visible, setVisible] = useState(false);
  const scrollingToTopRef = useRef(false);

  useEffect(() => {
    function updateVisibility() {
      setVisible(
        scrollingToTopRef.current
          ? window.scrollY > 0
          : window.scrollY > SCROLL_THRESHOLD,
      );
      if (scrollingToTopRef.current && window.scrollY === 0) {
        scrollingToTopRef.current = false;
      }
    }

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  function scrollToTop() {
    const reduceMotion = prefersReducedMotion();
    scrollingToTopRef.current = !reduceMotion;
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
    if (reduceMotion) {
      setVisible(false);
    }
  }

  return (
    <button
      className="scroll-to-top"
      type="button"
      aria-label={t.footer.scrollToTop}
      title={t.footer.scrollToTop}
      hidden={!visible}
      onClick={scrollToTop}
    >
      <ArrowUp aria-hidden="true" size={18} strokeWidth={2} />
    </button>
  );
}
