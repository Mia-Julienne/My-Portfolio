import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsLocale } from "@/lib/cms/validation";
import { CmsRepositoryError } from "@/lib/cms/repository";
import {
  getCmsHomepageSectionKeys,
  getCmsHomepageSource,
  type CmsHomepageSectionInput,
} from "@/lib/cms/studio-validation";

function throwOnError(error: { code?: string } | null, operation: string) {
  if (error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      error.code ?? "cms_database_error",
    );
  }
}

export async function listCmsHomepageSections(client: SupabaseClient) {
  const [sectionsResult, translationsResult] = await Promise.all([
    client
      .from("cms_page_sections")
      .select("id,page_key,section_key,publication_status,is_visible,sort_order,updated_at")
      .eq("page_key", "home")
      .order("sort_order", { ascending: true })
      .limit(100),
    client.from("cms_page_section_translations")
      .select("page_section_id,locale,content")
      .limit(500),
  ]);
  throwOnError(sectionsResult.error, "Homepage section list");
  throwOnError(translationsResult.error, "Homepage translations");

  const sections = sectionsResult.data ?? [];
  const storedTranslations = translationsResult.data ?? [];
  const defaults = getCmsHomepageSource();
  return getCmsHomepageSectionKeys().map((key, index) => {
    const section = sections.find((item) => item.section_key === key);
    const translations = Object.fromEntries(
      CMS_LOCALES.map((locale) => {
        const stored = section
          ? storedTranslations.find(
              (item) =>
                item.page_section_id === section.id &&
                item.locale === locale,
            )?.content
          : null;
        const source = defaults[locale].home[key];
        return [locale, stored ?? source];
      }),
    );
    return {
      id: section?.id ?? null,
      page_key: "home" as const,
      section_key: key,
      publication_status: section?.publication_status ?? "draft",
      is_visible: section?.is_visible ?? true,
      sort_order: section?.sort_order ?? index * 10,
      updated_at: section?.updated_at ?? null,
      translations,
      source_translations: Object.fromEntries(
        CMS_LOCALES.map((locale) => [locale, defaults[locale].home[key]]),
      ),
    };
  });
}

export async function saveCmsHomepageSection(
  client: SupabaseClient,
  input: CmsHomepageSectionInput,
) {
  const currentResult = await client
    .from("cms_page_sections")
    .select("id,publication_status,is_visible,sort_order")
    .eq("page_key", "home")
    .eq("section_key", input.section_key)
    .maybeSingle();
  throwOnError(currentResult.error, "Homepage section lookup");

  if (currentResult.data) {
    const currentTranslations = await client
      .from("cms_page_section_translations")
      .select("locale,content")
      .eq("page_section_id", currentResult.data.id)
      .limit(5);
    throwOnError(currentTranslations.error, "Homepage version snapshot");
    const versions = await client
      .from("cms_content_versions")
      .select("version_number")
      .eq("entity_type", "homepage_section")
      .eq("entity_id", currentResult.data.id)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    throwOnError(versions.error, "Homepage version lookup");
    const versionNumber = (versions.data?.version_number ?? 0) + 1;
    const snapshot = await client.from("cms_content_versions").insert({
      entity_type: "homepage_section",
      entity_id: currentResult.data.id,
      version_number: versionNumber,
      snapshot: {
        ...currentResult.data,
        translations: currentTranslations.data ?? [],
      },
    });
    throwOnError(snapshot.error, "Homepage version snapshot");
  }

  const saved = await client
    .from("cms_page_sections")
    .upsert(
      {
        page_key: "home",
        section_key: input.section_key,
        publication_status: input.publication_status,
        is_visible: input.is_visible,
        sort_order: input.sort_order,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "page_key,section_key" },
    )
    .select("id")
    .single();
  throwOnError(saved.error, "Homepage section save");
  if (!saved.data) {
    throw new CmsRepositoryError("Homepage section save returned no data");
  }
  const sectionId = saved.data.id as string;
  const localeWrites = await Promise.all(
    CMS_LOCALES.map((locale) =>
      client.from("cms_page_section_translations").upsert(
        {
          page_section_id: sectionId,
          locale,
          content: input.translations[locale],
        },
        { onConflict: "page_section_id,locale" },
      ),
    ),
  );
  const translationError = localeWrites.find((result) => result.error)?.error;
  throwOnError(translationError ?? null, "Homepage section translations save");

  if (!currentResult.data) {
    const snapshot = await client.from("cms_content_versions").insert({
      entity_type: "homepage_section",
      entity_id: sectionId,
      version_number: 1,
      snapshot: {
        publication_status: input.publication_status,
        is_visible: input.is_visible,
        sort_order: input.sort_order,
        translations: input.translations,
      },
    });
    throwOnError(snapshot.error, "Homepage initial version snapshot");
  }
  return sectionId;
}

const CMS_LOCALES: readonly CmsLocale[] = ["en", "fr", "de", "nl", "es"];
