import type { CmsLocale } from "@/lib/cms/validation";

export type PublicCmsMedia = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  publication_status: string;
  preview_url: string | null;
  translations: Array<{
    locale: CmsLocale;
    alt_text: string;
  }>;
};

export type PublicCmsProject = {
  id: string;
  slug: string;
  project_type: string;
  publication_status: string;
  is_featured: boolean;
  show_on_home: boolean;
  sort_order: number;
  category: string | null;
  completion_date: string | null;
  live_url: string | null;
  repository_url: string | null;
  technologies: string[];
  translations: Array<{
    locale: CmsLocale;
    name: string;
    platform: string;
    status_label: string;
    description: string;
    details: string;
  }>;
  media: Array<{
    media_asset_id: string;
    media_role: "cover" | "screenshot";
    sort_order: number;
    translations: Array<{
      locale: CmsLocale;
      alt_text: string;
    }>;
    asset: PublicCmsMedia | null;
  }>;
};

export type PublicCmsService = {
  id: string;
  slug: string;
  media_asset_id: string | null;
  publication_status: string;
  sort_order: number;
  translations: Array<{
    locale: CmsLocale;
    title: string;
    description: string;
    offerings: string[];
  }>;
  media: PublicCmsMedia | null;
};

export type PublicCmsSkill = {
  id: string;
  slug: string;
  category: string;
  icon_key: string | null;
  proficiency_label: string | null;
  publication_status: string;
  sort_order: number;
  translations: Array<{
    locale: CmsLocale;
    name: string;
    description: string;
  }>;
};

export type PublicCmsAbout = {
  id: string;
  publication_status: string;
  is_visible: boolean;
  translations: Array<{
    locale: CmsLocale;
    content: {
      introduction: string;
      biography: string;
      career_objectives: string;
    };
  }>;
};

export const ABOUT_CMS_SKILL_CATEGORIES = {
  ways: "about-ways",
  design: "about-design",
  tools: "about-tools",
  ai: "about-ai",
  languages: "about-languages",
} as const;

export type PublicCmsJourney = {
  id: string;
  entry_type: string;
  organization: string | null;
  start_date: string | null;
  end_date: string | null;
  external_url: string | null;
  media_asset_id: string | null;
  publication_status: string;
  sort_order: number;
  translations: Array<{
    locale: CmsLocale;
    title: string;
    description: string;
    date_label: string;
  }>;
  media: PublicCmsMedia | null;
};

const projectSlugAliases: Record<string, string> = {
  daintyBloom: "dainty-bloom",
  techSquad: "tech-squad",
  bankIn10Mb: "bank-in-10mb",
  enviroGuard: "enviro-guard",
  personalProjects: "personal-projects",
};

export function createCmsSlug(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCmsProjectSlug(sourceSlug: string) {
  return projectSlugAliases[sourceSlug] ?? createCmsSlug(sourceSlug);
}

export function getCmsSkillSlug(category: string, name: string) {
  return `${createCmsSlug(category)}-${createCmsSlug(name)}`;
}

export function getCmsTranslation<T>(
  translations: readonly T[],
  locale: CmsLocale,
  localeField: keyof T,
) {
  const entries = translations as readonly (T & Record<string, unknown>)[];
  function usable(entry: T & Record<string, unknown>) {
    const contentFields = [
      "name",
      "title",
      "description",
      "details",
      "platform",
      "status_label",
      "offerings",
      "alt_text",
      "caption",
      "date_label",
    ];
    return contentFields.some((field) => {
      const value = entry[field];
      if (typeof value === "string") return value.trim().length > 0;
      if (Array.isArray(value)) return value.length > 0;
      return false;
    });
  }
  return (
    entries.find((entry) =>
      entry[localeField] === locale && usable(entry),
    ) ??
    entries.find((entry) =>
      entry[localeField] === "en" && usable(entry),
    ) ??
    entries.find(usable) ??
    null
  ) as T | null;
}

export function isPublishedCmsRecord(record: { publication_status: string }) {
  return record.publication_status === "published";
}

export function mergeUniqueStrings(
  primary: readonly string[],
  fallback: readonly string[],
) {
  const unique = new Map<string, string>();
  for (const value of [...primary, ...fallback]) {
    const trimmed = value.trim();
    if (trimmed) unique.set(trimmed.toLocaleLowerCase(), trimmed);
  }
  return [...unique.values()];
}

export function mergeCmsSkillNames(
  records: readonly PublicCmsSkill[] | null,
  category: string,
  fallback: readonly string[],
  getName: (record: PublicCmsSkill) => string | null,
) {
  if (records === null) return [...fallback];

  const categoryRecords = records.filter((record) => record.category === category);
  const importedSlugs = new Set(categoryRecords.map((record) => record.slug));
  const importedNames = categoryRecords
    .map(getName)
    .filter((name): name is string => Boolean(name));
  const remainingFallback = fallback.filter(
    (name) => !importedSlugs.has(getCmsSkillSlug(category, name)),
  );

  return mergeUniqueStrings(importedNames, remainingFallback);
}
