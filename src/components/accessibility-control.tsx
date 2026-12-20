"use client";

import {
  Accessibility,
  Contrast,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Underline,
  X,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLanguage, useTranslations } from "@/components/language-provider";
import { usePathname } from "next/navigation";

type TextScale = 0 | 1 | 2;
type SpeechState = "idle" | "speaking" | "paused" | "unavailable";
type AccessibilityPreferences = {
  textScale: TextScale;
  textSpacing: boolean;
  highContrast: boolean;
  strongContrast: boolean;
  readableFont: boolean;
  dyslexiaFont: boolean;
  highlightLinks: boolean;
  simplifyLayout: boolean;
  reduceMotion: boolean;
  speechRate: 0.8 | 1 | 1.2;
};

const STORAGE_KEY = "mia-accessibility-v1";
const CHANGE_EVENT = "mia-accessibility-change";
const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  textScale: 0,
  textSpacing: false,
  highContrast: false,
  strongContrast: false,
  readableFont: false,
  dyslexiaFont: false,
  highlightLinks: false,
  simplifyLayout: false,
  reduceMotion: false,
  speechRate: 1,
};
const DEFAULT_SNAPSHOT = JSON.stringify(DEFAULT_PREFERENCES);
const languageCodes = {
  en: "en-US",
  fr: "fr-FR",
  de: "de-DE",
  nl: "nl-NL",
  es: "es-ES",
} as const;

function parsePreferences(value: string): AccessibilityPreferences {
  try {
    const stored: unknown = JSON.parse(value);
    if (typeof stored !== "object" || stored === null) {
      return DEFAULT_PREFERENCES;
    }

    const preferences = stored as Partial<AccessibilityPreferences>;
    return {
      textScale:
        preferences.textScale === 1 || preferences.textScale === 2
          ? preferences.textScale
          : 0,
      textSpacing: preferences.textSpacing === true,
      highContrast: preferences.highContrast === true,
      strongContrast: preferences.strongContrast === true,
      readableFont: preferences.readableFont === true,
      dyslexiaFont: preferences.dyslexiaFont === true,
      highlightLinks: preferences.highlightLinks === true,
      simplifyLayout: preferences.simplifyLayout === true,
      reduceMotion: preferences.reduceMotion === true,
      speechRate:
        preferences.speechRate === 0.8 ||
        preferences.speechRate === 1 ||
        preferences.speechRate === 1.2
          ? preferences.speechRate
          : 1,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SNAPSHOT;
  } catch {
    return DEFAULT_SNAPSHOT;
  }
}

function getServerSnapshot() {
  return DEFAULT_SNAPSHOT;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function applyPreferences(preferences: AccessibilityPreferences) {
  const root = document.documentElement;
  if (preferences.textScale === 0) {
    delete root.dataset.textScale;
  } else {
    root.dataset.textScale =
      preferences.textScale === 1 ? "large" : "largest";
  }
  root.dataset.textSpacing = String(preferences.textSpacing);
  root.dataset.highContrast = String(preferences.highContrast);
  root.dataset.strongContrast = String(preferences.strongContrast);
  root.dataset.readableFont = String(preferences.readableFont);
  root.dataset.dyslexiaFont = String(preferences.dyslexiaFont);
  root.dataset.highlightLinks = String(preferences.highlightLinks);
  root.dataset.simplifyLayout = String(preferences.simplifyLayout);
  root.dataset.reduceMotion = String(preferences.reduceMotion);
}

function getReadableText() {
  const main = document.querySelector<HTMLElement>("main");
  if (!main) return "";

  const clone = main.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll(
      "script, style, [aria-hidden='true'], [hidden], .visually-hidden, button, input, select, textarea",
    )
    .forEach((element) => element.remove());

  return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function AccessibilityControl() {
  const t = useTranslations();
  const { language } = useLanguage();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [speechState, setSpeechState] = useState<SpeechState>("idle");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelledSpeechRef = useRef(false);
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const preferences = parsePreferences(snapshot);

  useLayoutEffect(() => {
    applyPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const supported =
      "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    const initializeTimer = window.setTimeout(() => {
      setSpeechSupported(supported);
      if (!supported) setSpeechState("unavailable");
    }, 0);
    if (!supported) {
      return () => window.clearTimeout(initializeTimer);
    }

    function loadVoices() {
      setVoices(window.speechSynthesis.getVoices());
    }

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.clearTimeout(initializeTimer);
      cancelledSpeechRef.current = true;
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  useEffect(() => {
    if (!speechSupported) return;
    cancelledSpeechRef.current = true;
    window.speechSynthesis.cancel();
    const resetTimer = window.setTimeout(() => setSpeechState("idle"), 0);
    return () => window.clearTimeout(resetTimer);
  }, [pathname, language, speechSupported]);

  useEffect(() => {
    if (!isOpen) return;

    panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function updatePreferences(
    changes: Partial<AccessibilityPreferences>,
    message = t.accessibility.changed,
  ) {
    const nextPreferences = { ...preferences, ...changes };
    const nextSnapshot = JSON.stringify(nextPreferences);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextSnapshot);
    } catch {
      applyPreferences(nextPreferences);
      setAnnouncement(message);
      return;
    }

    applyPreferences(nextPreferences);
    setAnnouncement(message);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  function startReadAloud() {
    if (!speechSupported) {
      setSpeechState("unavailable");
      setAnnouncement(t.accessibility.speechUnavailable);
      return;
    }

    const text = getReadableText();
    if (!text) {
      setAnnouncement(t.accessibility.speechUnavailable);
      return;
    }

    window.speechSynthesis.cancel();
    cancelledSpeechRef.current = false;
    const utterance = new SpeechSynthesisUtterance(text);
    const languageCode = languageCodes[language];
    utterance.lang = languageCode;
    utterance.rate = preferences.speechRate;
    const matchingVoice = voices.find((voice) =>
      voice.lang.toLowerCase().startsWith(language),
    );
    if (matchingVoice) utterance.voice = matchingVoice;

    utterance.onstart = () => {
      setSpeechState("speaking");
      setAnnouncement(t.accessibility.speechStarted);
    };
    utterance.onend = () => {
      setSpeechState("idle");
      setAnnouncement(t.accessibility.speechFinished);
    };
    utterance.onerror = () => {
      if (cancelledSpeechRef.current) return;
      setSpeechState("idle");
      setAnnouncement(t.accessibility.speechUnavailable);
    };

    window.speechSynthesis.speak(utterance);
  }

  function toggleReadAloud() {
    if (!speechSupported) {
      setAnnouncement(t.accessibility.speechUnavailable);
      return;
    }

    if (speechState === "speaking") {
      window.speechSynthesis.pause();
      setSpeechState("paused");
      setAnnouncement(t.accessibility.speechPaused);
    } else if (speechState === "paused") {
      window.speechSynthesis.resume();
      setSpeechState("speaking");
      setAnnouncement(t.accessibility.speechResumed);
    } else {
      startReadAloud();
    }
  }

  function stopReadAloud() {
    if (!speechSupported) return;
    cancelledSpeechRef.current = true;
    window.speechSynthesis.cancel();
    setSpeechState("idle");
    setAnnouncement(t.accessibility.speechStopped);
  }

  const textSizeLabel = [
    t.accessibility.normalText,
    t.accessibility.largeText,
    t.accessibility.largestText,
  ][preferences.textScale];

  const speechButtonLabel =
    speechState === "speaking"
      ? t.accessibility.speechPause
      : speechState === "paused"
        ? t.accessibility.speechResume
        : t.accessibility.speechStart;

  return (
    <div className={`accessibility-control${isOpen ? " is-open" : ""}`}>
      {isOpen ? (
        <div
          className="accessibility-panel"
          id="accessibility-panel"
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label={t.accessibility.title}
        >
          <div className="accessibility-panel__heading">
            <h2>{t.accessibility.title}</h2>
            <button
              className="icon-button accessibility-panel__close"
              type="button"
              aria-label={t.accessibility.close}
              title={t.accessibility.close}
              onClick={() => {
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <X aria-hidden="true" size={17} />
            </button>
          </div>

          <div className="accessibility-panel__section">
            <h3>{t.accessibility.visualAdjustments}</h3>
            <div className="accessibility-text-size">
              <span>{t.accessibility.textSize}</span>
              <div>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={t.accessibility.decreaseText}
                  title={t.accessibility.decreaseText}
                  disabled={preferences.textScale === 0}
                  onClick={() =>
                    updatePreferences({
                      textScale: Math.max(
                        0,
                        preferences.textScale - 1,
                      ) as TextScale,
                    })
                  }
                >
                  <Minus aria-hidden="true" size={16} />
                </button>
                <span className="visually-hidden" aria-live="polite">
                  {textSizeLabel}
                </span>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={t.accessibility.increaseText}
                  title={t.accessibility.increaseText}
                  disabled={preferences.textScale === 2}
                  onClick={() =>
                    updatePreferences({
                      textScale: Math.min(
                        2,
                        preferences.textScale + 1,
                      ) as TextScale,
                    })
                  }
                >
                  <Plus aria-hidden="true" size={16} />
                </button>
              </div>
            </div>

            {[
              ["textSpacing", t.accessibility.textSpacing, Underline],
              ["highContrast", t.accessibility.highContrast, Contrast],
              ["strongContrast", t.accessibility.strongContrast, Contrast],
              ["readableFont", t.accessibility.readableFont, Accessibility],
              ["dyslexiaFont", t.accessibility.dyslexiaFont, Accessibility],
              ["highlightLinks", t.accessibility.highlightLinks, Underline],
              ["simplifyLayout", t.accessibility.simplifyLayout, Accessibility],
              ["reduceMotion", t.accessibility.reduceMotion, Accessibility],
            ].map(([key, label, Icon]) => {
              const preferenceKey = key as Exclude<
                keyof AccessibilityPreferences,
                "textScale" | "speechRate"
              >;
              const IconComponent = Icon as typeof Accessibility;

              return (
                <button
                  className="accessibility-option"
                  type="button"
                  role="switch"
                  aria-checked={preferences[preferenceKey]}
                  key={preferenceKey}
                  onClick={() =>
                    updatePreferences({
                      [preferenceKey]: !preferences[preferenceKey],
                    })
                  }
                >
                  <IconComponent aria-hidden="true" size={17} />
                  <span>{label as string}</span>
                  <span className="accessibility-option__state" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="accessibility-panel__section accessibility-speech">
            <h3>{t.accessibility.readAloud}</h3>
            <label htmlFor="accessibility-speech-rate">
              {t.accessibility.speechRate}
            </label>
            <select
              id="accessibility-speech-rate"
              value={preferences.speechRate}
              onChange={(event) =>
                updatePreferences({
                  speechRate: Number(event.target.value) as 0.8 | 1 | 1.2,
                })
              }
            >
              <option value="0.8">{t.accessibility.speechSlow}</option>
              <option value="1">{t.accessibility.speechNormal}</option>
              <option value="1.2">{t.accessibility.speechFast}</option>
            </select>
            <div className="accessibility-speech__controls">
              <button
                className="accessibility-speech__button"
                type="button"
                disabled={!speechSupported}
                onClick={toggleReadAloud}
              >
                {speechState === "speaking" ? (
                  <Pause aria-hidden="true" size={16} />
                ) : (
                  <Play aria-hidden="true" size={16} />
                )}
                {speechButtonLabel}
              </button>
              <button
                className="accessibility-speech__button"
                type="button"
                disabled={!speechSupported || speechState === "idle"}
                onClick={stopReadAloud}
              >
                <Square aria-hidden="true" size={15} />
                {t.accessibility.speechStop}
              </button>
            </div>
            <p className="accessibility-speech__status" aria-live="polite">
              {announcement}
            </p>
          </div>

          <button
            className="accessibility-reset"
            type="button"
            onClick={() =>
              updatePreferences(
                DEFAULT_PREFERENCES,
                t.accessibility.resetComplete,
              )
            }
          >
            <RotateCcw aria-hidden="true" size={15} />
            {t.accessibility.reset}
          </button>
        </div>
      ) : null}
      <button
        className="accessibility-trigger"
        ref={triggerRef}
        type="button"
        aria-label={isOpen ? t.accessibility.close : t.accessibility.open}
        aria-expanded={isOpen}
        aria-controls="accessibility-panel"
        title={isOpen ? t.accessibility.close : t.accessibility.open}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? (
          <X aria-hidden="true" size={19} />
        ) : (
          <Accessibility aria-hidden="true" size={20} />
        )}
      </button>
    </div>
  );
}
