import {
  CMS_LOCALES,
  type CmsLocale,
  type CmsPublicationStatus,
} from "@/lib/cms/validation";
import { messages, type Messages } from "@/i18n";

const HOME_SECTION_KEYS = Object.keys(messages.en.home) as Array<keyof Messages["home"]>;
const PUBLICATION_STATUSES: readonly CmsPublicationStatus[] = [
  "draft",
  "published",
  "archived",
];

export type CmsHomepageSectionInput = {
  section_key: keyof Messages["home"];
  publication_status: CmsPublicationStatus;
  is_visible: boolean;
  sort_order: number;
  translations: Record<CmsLocale, unknown>;
};
export type CmsTranslationInput = {
  locale: CmsLocale;
  content: Messages;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validTranslationShape(source: unknown, candidate: unknown, depth = 0): boolean {
  if (depth > 8) return false;
  if (typeof source === "string") {
    return typeof candidate === "string" &&
      candidate.length <= 3000 &&
      !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(candidate) &&
      (source.trim().length === 0 || candidate.trim().length > 0);
  }
  if (typeof source === "number") {
    return typeof candidate === "number" && Number.isFinite(candidate);
  }
  if (typeof source === "boolean") return typeof candidate === "boolean";
  if (Array.isArray(source)) {
    return Array.isArray(candidate) &&
      candidate.length === source.length &&
      source.every((entry, index) =>
        validTranslationShape(entry, candidate[index], depth + 1),
      );
  }
  if (!isRecord(source) || !isRecord(candidate)) return false;
  const sourceKeys = Object.keys(source);
  return sourceKeys.length === Object.keys(candidate).length &&
    sourceKeys.every((key) =>
      key in candidate &&
      validTranslationShape(source[key], candidate[key], depth + 1),
    );
}

export function getCmsHomepageSource() {
  return messages;
}

export function getCmsHomepageSectionKeys() {
  return [...HOME_SECTION_KEYS];
}

export function validateCmsHomepageSection(
  input: unknown,
):
  | { success: true; data: CmsHomepageSectionInput }
  | { success: false; error: string } {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  const allowed = [
    "section_key",
    "publication_status",
    "is_visible",
    "sort_order",
    "translations",
  ];
  if (Object.keys(input).some((key) => !allowed.includes(key))) {
    return { success: false, error: "unknown_field" };
  }

  if (
    typeof input.section_key !== "string" ||
    !HOME_SECTION_KEYS.includes(input.section_key as keyof Messages["home"]) ||
    typeof input.publication_status !== "string" ||
    !PUBLICATION_STATUSES.includes(input.publication_status as CmsPublicationStatus) ||
    typeof input.is_visible !== "boolean" ||
    typeof input.sort_order !== "number" ||
    !Number.isInteger(input.sort_order) ||
    input.sort_order < 0 ||
    input.sort_order > 100_000 ||
    !isRecord(input.translations)
  ) {
    return { success: false, error: "invalid_homepage_section" };
  }
  const translations = input.translations as Record<string, unknown>;
  const locales = Object.keys(translations);
  if (
    locales.length !== CMS_LOCALES.length ||
    !CMS_LOCALES.every((locale) => locale in translations)
  ) {
    return { success: false, error: "incomplete_translations" };
  }
  for (const locale of CMS_LOCALES) {
    const source =
      messages[locale].home[input.section_key as keyof Messages["home"]];
    if (!validTranslationShape(source, translations[locale])) {
      return { success: false, error: `invalid_translation_${locale}` };
    }
  }
  return {
    success: true,
    data: {
      section_key: input.section_key as keyof Messages["home"],
      publication_status: input.publication_status as CmsPublicationStatus,
      is_visible: input.is_visible,
      sort_order: input.sort_order,
      translations: translations as Record<CmsLocale, unknown>,
    },
  };
}

export function getCmsTranslationSources() {
  return messages;
}

export function validateCmsTranslation(
  input: unknown,
):
  | { success: true; data: CmsTranslationInput }
  | { success: false; error: string } {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    Object.keys(input).some((key) => !["locale", "content"].includes(key)) ||
    typeof input.locale !== "string" ||
    !CMS_LOCALES.includes(input.locale as CmsLocale)
  ) {
    return { success: false, error: "invalid_translation" };
  }
  const language = input.locale as CmsLocale;
  if (!validTranslationShape(messages[language], input.content)) {
    return { success: false, error: "invalid_translation_content" };
  }
  return {
    success: true,
    data: {
      locale: language,
      content: input.content as Messages,
    },
  };
}
