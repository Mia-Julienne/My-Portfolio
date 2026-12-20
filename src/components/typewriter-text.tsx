"use client";

import { useEffect, useState } from "react";
import { shouldReduceMotion } from "@/lib/motion";

type TypewriterTextProps = {
  phrases: readonly string[];
  accessibleText: string;
  className?: string;
  reserveWidth?: boolean;
};

const ACCESSIBILITY_CHANGE_EVENT = "mia-accessibility-change";

export function TypewriterText({
  phrases,
  accessibleText,
  className,
  reserveWidth = true,
}: TypewriterTextProps) {
  const firstPhrase = phrases[0] ?? "";
  const longestPhraseLength = Math.max(1, ...phrases.map((phrase) => phrase.length));
  const [reducedMotion, setReducedMotion] = useState(true);
  const [typingText, setTypingText] = useState(firstPhrase);
  const visibleText = reducedMotion ? firstPhrase : typingText;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    function updatePreference() {
      const accessibilityPreference =
        document.documentElement.dataset.reduceMotion === "true";
      setReducedMotion(
        shouldReduceMotion(mediaQuery.matches, accessibilityPreference),
      );
    }

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    window.addEventListener(ACCESSIBILITY_CHANGE_EVENT, updatePreference);

    return () => {
      mediaQuery.removeEventListener("change", updatePreference);
      window.removeEventListener(ACCESSIBILITY_CHANGE_EVENT, updatePreference);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || phrases.length === 0) return;

    let phraseIndex = 0;
    let characterIndex = firstPhrase.length;
    let deleting = true;
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      const phrase = phrases[phraseIndex] ?? "";
      characterIndex += deleting ? -1 : 1;
      setTypingText(phrase.slice(0, characterIndex));

      if (deleting && characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        timer = setTimeout(tick, 320);
        return;
      }

      if (!deleting && characterIndex >= phrase.length) {
        deleting = true;
        timer = setTimeout(tick, 1700);
        return;
      }

      timer = setTimeout(tick, deleting ? 38 : 76);
    }

    timer = setTimeout(tick, 900);
    return () => clearTimeout(timer);
  }, [firstPhrase, phrases, reducedMotion]);

  return (
    <span className={`typewriter${className ? ` ${className}` : ""}`}>
      <span className="visually-hidden">{accessibleText}</span>
      <span
        className="typewriter__visual"
        aria-hidden="true"
        style={reserveWidth ? { width: `${longestPhraseLength}ch` } : undefined}
      >
        {visibleText}
      </span>
    </span>
  );
}
