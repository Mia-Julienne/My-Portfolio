"use client";

import { Moon, Sun } from "lucide-react";
import {
  useLanguage,
  useTranslations,
} from "@/components/language-provider";
import { useTheme } from "@/components/theme-provider";
import { isLanguage, languages } from "@/i18n";

export function PortfolioControls({ id }: { id: string }) {
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations();

  function handleLanguageChange(value: string) {
    if (isLanguage(value)) setLanguage(value);
  }

  return (
    <div className="portfolio-controls">
      <label className="visually-hidden" htmlFor={id}>
        {t.nav.language}
      </label>
      <select
        className="language-select"
        id={id}
        value={language}
        title={t.nav.language}
        onChange={(event) => handleLanguageChange(event.currentTarget.value)}
      >
        {languages.map((code) => (
          <option value={code} key={code} label={t.languageNames[code]}>
            {code.toUpperCase()}
          </option>
        ))}
      </select>
      <button
        className="icon-button theme-toggle"
        type="button"
        aria-label={
          theme === "dark" ? t.theme.switchToLight : t.theme.switchToDark
        }
        title={theme === "dark" ? t.theme.switchToLight : t.theme.switchToDark}
        aria-pressed={theme === "light"}
        onClick={toggleTheme}
      >
        {theme === "dark" ? (
          <Sun aria-hidden="true" size={18} strokeWidth={1.7} />
        ) : (
          <Moon aria-hidden="true" size={18} strokeWidth={1.7} />
        )}
      </button>
    </div>
  );
}
