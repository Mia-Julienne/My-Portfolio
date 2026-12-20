"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { isLanguage, messages, type Language } from "@/i18n";

const STORAGE_KEY = "mia-language";
const CHANGE_EVENT = "mia-language-change";
let inMemoryLanguage: Language = "en";

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({
  language: "en",
  setLanguage: () => undefined,
});

function getLanguageSnapshot(): Language {
  try {
    const storedLanguage = window.localStorage.getItem(STORAGE_KEY);
    if (isLanguage(storedLanguage)) return storedLanguage;
  } catch {
    return inMemoryLanguage;
  }
  return inMemoryLanguage;
}

function getServerLanguage(): Language {
  return "en";
}

function subscribeToLanguage(onChange: () => void) {
  function syncLanguage() {
    document.documentElement.lang = getLanguageSnapshot();
    onChange();
  }

  window.addEventListener(CHANGE_EVENT, syncLanguage);
  window.addEventListener("storage", syncLanguage);

  return () => {
    window.removeEventListener(CHANGE_EVENT, syncLanguage);
    window.removeEventListener("storage", syncLanguage);
  };
}

export function LanguageProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguage,
  );
  const setLanguage = useCallback((nextLanguage: Language) => {
    inMemoryLanguage = nextLanguage;
    document.documentElement.lang = nextLanguage;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLanguage);
    } catch {
      window.dispatchEvent(new Event(CHANGE_EVENT));
      return;
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslations() {
  const { language } = useLanguage();
  return messages[language];
}
