import "server-only";

import { CMS_LOCALES, type CmsLocale } from "@/lib/cms/validation";
import { validateCmsHomepageSection } from "@/lib/cms/studio-validation";
import { messages, type Messages } from "@/i18n";

type CmsHomepagePreviewSection = {
  section_key: string;
  publication_status: string;
  is_visible: boolean;
  sort_order: number;
  translations: Record<string, unknown>;
};

export function buildCmsHomepagePreviewTranslations(
  sections: readonly CmsHomepagePreviewSection[],
): Record<CmsLocale, Messages["home"]> {
  const preview = Object.fromEntries(
    CMS_LOCALES.map((locale) => [locale, { ...messages[locale].home }]),
  ) as Record<CmsLocale, Messages["home"]>;

  for (const section of sections) {
    const validated = validateCmsHomepageSection({
      section_key: section.section_key,
      publication_status: section.publication_status,
      is_visible: section.is_visible,
      sort_order: section.sort_order,
      translations: section.translations,
    });
    if (!validated.success) {
      throw new Error("Stored homepage section failed content validation");
    }

    const key = validated.data.section_key;
    for (const locale of CMS_LOCALES) {
      Object.assign(preview[locale], {
        [key]: validated.data.translations[locale],
      });
    }
  }

  return preview;
}
