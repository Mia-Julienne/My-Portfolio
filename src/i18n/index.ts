import de from "./messages/de";
import en from "./messages/en";
import es from "./messages/es";
import fr from "./messages/fr";
import nl from "./messages/nl";
import type { Messages } from "./messages/en";

export const languages = ["en", "fr", "de", "nl", "es"] as const;
export type Language = (typeof languages)[number];
export type { Messages };

export const messages: Record<Language, Messages> = { en, fr, de, nl, es };

export function isLanguage(value: string | null): value is Language {
  return languages.some((language) => language === value);
}
