export const CMS_LOCALES = ["en", "fr", "de", "nl", "es"] as const;
export const CMS_ICON_OPTIONS = [
  "react",
  "nextdotjs",
  "html5",
  "css3",
  "tailwindcss",
  "nodedotjs",
  "express",
  "mongodb",
  "postgresql",
  "typescript",
  "javascript",
  "csharp",
  "flutter",
  "figma",
  "git",
  "github",
  "canva",
  "blender",
  "stripe",
  "google",
  "ollama",
] as const;
export type CmsLocale = (typeof CMS_LOCALES)[number];
export type CmsPublicationStatus = "draft" | "published" | "archived";
export type CmsProjectType =
  | "website"
  | "mobile_application"
  | "software_system"
  | "collaborative_project"
  | "personal_collection";
export type CmsJourneyType =
  | "education"
  | "experience"
  | "internship"
  | "achievement"
  | "certification"
  | "hackathon"
  | "award"
  | "milestone";

export type CmsProjectInput = {
  slug: string;
  project_type: CmsProjectType;
  publication_status: CmsPublicationStatus;
  is_featured: boolean;
  show_on_home: boolean;
  sort_order: number;
  category: string | null;
  completion_date: string | null;
  live_url: string | null;
  repository_url: string | null;
  technologies: string[];
  media: {
    media_asset_id: string;
    media_role: "cover" | "screenshot";
    sort_order: number;
    alt_text: string;
  }[];
  translation: {
    locale: CmsLocale;
    name: string;
    platform: string;
    status_label: string;
    description: string;
    details: string;
    challenges: string[];
    solutions: string[];
    outcomes: string[];
  };
};

export type CmsJourneyInput = {
  entry_type: CmsJourneyType;
  organization: string | null;
  start_date: string | null;
  end_date: string | null;
  external_url: string | null;
  media_asset_id: string | null;
  publication_status: CmsPublicationStatus;
  sort_order: number;
  translation: {
    locale: CmsLocale;
    title: string;
    description: string;
    date_label: string;
  };
};

export type CmsServiceInput = {
  slug: string;
  media_asset_id: string | null;
  publication_status: CmsPublicationStatus;
  sort_order: number;
  translation: {
    locale: CmsLocale;
    title: string;
    description: string;
    offerings: string[];
  };
};

export type CmsSkillInput = {
  slug: string;
  category: string;
  icon_key: string | null;
  proficiency_label: string | null;
  publication_status: CmsPublicationStatus;
  sort_order: number;
  translation: {
    locale: CmsLocale;
    name: string;
    description: string;
  };
};

export type CmsSettingInput = {
  setting_key: string;
  value: Record<string, unknown>;
  is_public: boolean;
  publication_status: CmsPublicationStatus;
};

export type CmsAboutInput = {
  locale: CmsLocale;
  publication_status: CmsPublicationStatus;
  content: {
    introduction: string;
    biography: string;
    career_objectives: string;
  };
};

export type CmsCareerGalleryInput = {
  item_type: "image" | "video";
  category: string;
  event_date: string | null;
  location: string | null;
  media_asset_id: string | null;
  video_provider: "youtube" | "vimeo" | null;
  video_id: string | null;
  is_featured: boolean;
  sort_order: number;
  publication_status: CmsPublicationStatus;
  translation: {
    locale: CmsLocale;
    title: string;
    caption: string;
    description: string;
    alt_text: string;
  };
};

export type CmsValidation<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const PROJECT_TYPES: readonly CmsProjectType[] = [
  "website",
  "mobile_application",
  "software_system",
  "collaborative_project",
  "personal_collection",
];
const JOURNEY_TYPES: readonly CmsJourneyType[] = [
  "education",
  "experience",
  "internship",
  "achievement",
  "certification",
  "hackathon",
  "award",
  "milestone",
];
const PUBLICATION_STATUSES: readonly CmsPublicationStatus[] = [
  "draft",
  "published",
  "archived",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(value).every((key) => keys.includes(key));
}

function cleanText(value: unknown, maxLength: number, required = false) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (cleaned.length > maxLength || (required && !cleaned)) return null;
  return cleaned;
}

function optionalText(value: unknown, maxLength: number) {
  if (value === null || value === undefined || value === "") return "";
  return cleanText(value, maxLength);
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function optionalDate(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  return isDate(value) ? value : undefined;
}

function optionalUrl(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function optionalUuid(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ? value
    : undefined;
}

function publicationStatus(value: unknown): CmsPublicationStatus | null {
  return typeof value === "string" &&
    PUBLICATION_STATUSES.includes(value as CmsPublicationStatus)
    ? (value as CmsPublicationStatus)
    : null;
}

function locale(value: unknown): CmsLocale | null {
  return typeof value === "string" && CMS_LOCALES.includes(value as CmsLocale)
    ? (value as CmsLocale)
    : null;
}

function sortOrder(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100_000
    ? value
    : null;
}

function stringList(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const items: string[] = [];
  for (const item of value) {
    const cleaned = cleanText(item, maxLength, true);
    if (cleaned === null) return null;
    items.push(cleaned);
  }
  return items;
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function validateCmsProject(input: unknown): CmsValidation<CmsProjectInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  const fields = [
    "slug", "project_type", "publication_status", "is_featured", "show_on_home",
    "sort_order", "category", "completion_date", "live_url", "repository_url",
    "technologies", "media", "translation",
  ];
  if (!onlyKeys(input, fields)) return { success: false, error: "unknown_field" };

  const slug = cleanText(input.slug, 120, true);
  const status = publicationStatus(input.publication_status);
  const order = sortOrder(input.sort_order);
  const category = optionalText(input.category, 100);
  const completionDate = optionalDate(input.completion_date);
  const liveUrl = optionalUrl(input.live_url);
  const repositoryUrl = optionalUrl(input.repository_url);
  const technologies = stringList(input.technologies, 40, 80);
  const media = validateProjectMedia(input.media);
  const rawTranslation = input.translation;
  if (
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    typeof input.project_type !== "string" ||
    !PROJECT_TYPES.includes(input.project_type as CmsProjectType) ||
    !status ||
    typeof input.is_featured !== "boolean" ||
    typeof input.show_on_home !== "boolean" ||
    order === null ||
    category === null ||
    completionDate === undefined ||
    liveUrl === undefined ||
    repositoryUrl === undefined ||
    technologies === null ||
    media === null ||
    !isRecord(rawTranslation)
  ) {
    return { success: false, error: "invalid_project" };
  }

  const translation = validateProjectTranslation(rawTranslation, status);
  if (!translation.success) return translation;

  return {
    success: true,
    data: {
      slug,
      project_type: input.project_type as CmsProjectType,
      publication_status: status,
      is_featured: input.is_featured,
      show_on_home: input.show_on_home,
      sort_order: order,
      category: category || null,
      completion_date: completionDate,
      live_url: liveUrl,
      repository_url: repositoryUrl,
      technologies,
      media,
      translation: translation.data,
    },
  };
}

function validateProjectMedia(value: unknown): CmsProjectInput["media"] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const media: CmsProjectInput["media"] = [];
  const ids = new Set<string>();
  let coverCount = 0;
  for (const item of value) {
    if (
      !isRecord(item) ||
      !onlyKeys(item, ["media_asset_id", "media_role", "sort_order", "alt_text"])
    ) {
      return null;
    }
    const id = optionalUuid(item.media_asset_id);
    const order = sortOrder(item.sort_order);
    const altText = cleanText(item.alt_text, 500, true);
    if (
      !id ||
      ids.has(id) ||
      (item.media_role !== "cover" && item.media_role !== "screenshot") ||
      order === null ||
      altText === null
    ) {
      return null;
    }
    if (item.media_role === "cover") coverCount += 1;
    if (coverCount > 1) return null;
    ids.add(id);
    media.push({
      media_asset_id: id,
      media_role: item.media_role,
      sort_order: order,
      alt_text: altText,
    });
  }
  return media;
}

function validateProjectTranslation(
  input: Record<string, unknown>,
  status: CmsPublicationStatus,
): CmsValidation<CmsProjectInput["translation"]> {
  if (
    !onlyKeys(input, [
      "locale", "name", "platform", "status_label", "description", "details",
      "challenges", "solutions", "outcomes",
    ])
  ) {
    return { success: false, error: "unknown_translation_field" };
  }
  const language = locale(input.locale);
  const name = cleanText(input.name, 160, status === "published");
  const platform = optionalText(input.platform, 120);
  const statusLabel = optionalText(input.status_label, 80);
  const description = optionalText(input.description, 1200);
  const details = optionalText(input.details, 5000);
  const challenges = stringList(input.challenges, 20, 500);
  const solutions = stringList(input.solutions, 20, 500);
  const outcomes = stringList(input.outcomes, 20, 500);
  if (
    !language ||
    name === null ||
    platform === null ||
    statusLabel === null ||
    description === null ||
    details === null ||
    challenges === null ||
    solutions === null ||
    outcomes === null
  ) {
    return { success: false, error: "invalid_project_translation" };
  }
  return {
    success: true,
    data: {
      locale: language,
      name,
      platform,
      status_label: statusLabel,
      description,
      details,
      challenges,
      solutions,
      outcomes,
    },
  };
}

export function validateCmsJourney(input: unknown): CmsValidation<CmsJourneyInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    !onlyKeys(input, [
      "entry_type", "organization", "start_date", "end_date", "external_url",
      "media_asset_id", "publication_status", "sort_order", "translation",
    ])
  ) {
    return { success: false, error: "unknown_field" };
  }
  const status = publicationStatus(input.publication_status);
  const order = sortOrder(input.sort_order);
  const organization = optionalText(input.organization, 200);
  const startDate = optionalDate(input.start_date);
  const endDate = optionalDate(input.end_date);
  const externalUrl = optionalUrl(input.external_url);
  const mediaAssetId = optionalUuid(input.media_asset_id);
  if (
    typeof input.entry_type !== "string" ||
    !JOURNEY_TYPES.includes(input.entry_type as CmsJourneyType) ||
    !status ||
    order === null ||
    organization === null ||
    startDate === undefined ||
    endDate === undefined ||
    (startDate && endDate && endDate < startDate) ||
    externalUrl === undefined ||
    mediaAssetId === undefined ||
    !isRecord(input.translation)
  ) {
    return { success: false, error: "invalid_journey_entry" };
  }
  const raw = input.translation;
  if (!onlyKeys(raw, ["locale", "title", "description", "date_label"])) {
    return { success: false, error: "unknown_translation_field" };
  }
  const language = locale(raw.locale);
  const title = cleanText(raw.title, 200, status === "published");
  const description = optionalText(raw.description, 3000);
  const dateLabel = optionalText(raw.date_label, 120);
  if (!language || title === null || description === null || dateLabel === null) {
    return { success: false, error: "invalid_journey_translation" };
  }
  return {
    success: true,
    data: {
      entry_type: input.entry_type as CmsJourneyType,
      organization: organization || null,
      start_date: startDate,
      end_date: endDate,
      external_url: externalUrl,
      media_asset_id: mediaAssetId,
      publication_status: status,
      sort_order: order,
      translation: {
        locale: language,
        title,
        description,
        date_label: dateLabel,
      },
    },
  };
}

export function validateCmsService(input: unknown): CmsValidation<CmsServiceInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    !onlyKeys(input, [
      "slug", "media_asset_id", "publication_status", "sort_order", "translation",
    ])
  ) {
    return { success: false, error: "unknown_field" };
  }
  const slug = cleanText(input.slug, 120, true);
  const mediaAssetId = optionalUuid(input.media_asset_id);
  const status = publicationStatus(input.publication_status);
  const order = sortOrder(input.sort_order);
  if (
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    mediaAssetId === undefined ||
    !status ||
    order === null ||
    !isRecord(input.translation)
  ) {
    return { success: false, error: "invalid_service" };
  }
  const raw = input.translation;
  if (!onlyKeys(raw, ["locale", "title", "description", "offerings"])) {
    return { success: false, error: "unknown_translation_field" };
  }
  const language = locale(raw.locale);
  const title = cleanText(raw.title, 160, status === "published");
  const description = optionalText(raw.description, 1200);
  const offerings = stringList(raw.offerings, 30, 200);
  if (!language || title === null || description === null || offerings === null) {
    return { success: false, error: "invalid_service_translation" };
  }
  return {
    success: true,
    data: {
      slug,
      media_asset_id: mediaAssetId,
      publication_status: status,
      sort_order: order,
      translation: { locale: language, title, description, offerings },
    },
  };
}

export function validateCmsSkill(input: unknown): CmsValidation<CmsSkillInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    !onlyKeys(input, [
      "slug", "category", "icon_key", "proficiency_label", "publication_status",
      "sort_order", "translation",
    ])
  ) {
    return { success: false, error: "unknown_field" };
  }
  const slug = cleanText(input.slug, 120, true);
  const category = cleanText(input.category, 100, true);
  const iconKey = optionalText(input.icon_key, 80);
  const proficiency = optionalText(input.proficiency_label, 80);
  const status = publicationStatus(input.publication_status);
  const order = sortOrder(input.sort_order);
  if (
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !category ||
    iconKey === null ||
    (iconKey !== "" && !CMS_ICON_OPTIONS.includes(iconKey as (typeof CMS_ICON_OPTIONS)[number])) ||
    proficiency === null ||
    !status ||
    order === null ||
    !isRecord(input.translation)
  ) {
    return { success: false, error: "invalid_skill" };
  }
  const raw = input.translation;
  if (!onlyKeys(raw, ["locale", "name", "description"])) {
    return { success: false, error: "unknown_translation_field" };
  }
  const language = locale(raw.locale);
  const name = cleanText(raw.name, 120, status === "published");
  const description = optionalText(raw.description, 1200);
  if (!language || name === null || description === null) {
    return { success: false, error: "invalid_skill_translation" };
  }
  return {
    success: true,
    data: {
      slug,
      category,
      icon_key: iconKey || null,
      proficiency_label: proficiency || null,
      publication_status: status,
      sort_order: order,
      translation: { locale: language, name, description },
    },
  };
}

export function validateCmsSetting(input: unknown): CmsValidation<CmsSettingInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    !onlyKeys(input, ["setting_key", "value", "is_public", "publication_status"])
  ) {
    return { success: false, error: "unknown_field" };
  }

  const settingKey = cleanText(input.setting_key, 120, true);
  const status = publicationStatus(input.publication_status);
  if (
    !settingKey ||
    !/^[a-z0-9][a-z0-9._-]*$/.test(settingKey) ||
    !status ||
    typeof input.is_public !== "boolean" ||
    !isRecord(input.value) ||
    JSON.stringify(input.value).length > 20_000
  ) {
    return { success: false, error: "invalid_setting" };
  }
  return {
    success: true,
    data: {
      setting_key: settingKey,
      value: input.value,
      is_public: input.is_public,
      publication_status: status,
    },
  };
}

export function validateCmsAbout(input: unknown): CmsValidation<CmsAboutInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (!onlyKeys(input, ["locale", "publication_status", "content"])) {
    return { success: false, error: "unknown_field" };
  }
  const language = locale(input.locale);
  const status = publicationStatus(input.publication_status);
  if (
    !language ||
    !status ||
    !isRecord(input.content) ||
    !onlyKeys(input.content, ["introduction", "biography", "career_objectives"])
  ) {
    return { success: false, error: "invalid_about" };
  }
  const introduction = cleanText(input.content.introduction, 1000, status === "published");
  const biography = cleanText(input.content.biography, 8000, status === "published");
  const careerObjectives = optionalText(input.content.career_objectives, 5000);
  if (
    introduction === null ||
    biography === null ||
    careerObjectives === null
  ) {
    return { success: false, error: "invalid_about_content" };
  }
  return {
    success: true,
    data: {
      locale: language,
      publication_status: status,
      content: {
        introduction,
        biography,
        career_objectives: careerObjectives,
      },
    },
  };
}

export function parseCmsCareerVideoUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "www.youtube-nocookie.com"
    ) {
      const id =
        url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})$/)?.[1];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id)
        ? { provider: "youtube" as const, id }
        : null;
    }
    if (host === "youtu.be") {
      const id = url.pathname.slice(1);
      return /^[A-Za-z0-9_-]{11}$/.test(id)
        ? { provider: "youtube" as const, id }
        : null;
    }
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const id =
        url.pathname.match(/^\/(?:video\/)?(\d{1,12})\/?$/)?.[1];
      return id ? { provider: "vimeo" as const, id } : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function validateCmsCareerGalleryItem(
  input: unknown,
): CmsValidation<CmsCareerGalleryInput> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (
    !onlyKeys(input, [
      "item_type",
      "category",
      "event_date",
      "location",
      "media_asset_id",
      "video_url",
      "is_featured",
      "sort_order",
      "publication_status",
      "translation",
    ])
  ) {
    return { success: false, error: "unknown_field" };
  }
  const type = input.item_type === "image" || input.item_type === "video"
    ? input.item_type
    : null;
  const category = cleanText(input.category, 80, true)?.toLowerCase();
  const eventDate = optionalDate(input.event_date);
  const location = optionalText(input.location, 180);
  const mediaAssetId = optionalUuid(input.media_asset_id);
  const status = publicationStatus(input.publication_status);
  const order = sortOrder(input.sort_order);
  const video =
    type === "video" ? parseCmsCareerVideoUrl(input.video_url) : null;
  const imageHasInvalidVideoUrl =
    type === "image" &&
    input.video_url !== undefined &&
    input.video_url !== null &&
    input.video_url !== "";
  if (
    !type ||
    !category ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category) ||
    eventDate === undefined ||
    location === null ||
    mediaAssetId === undefined ||
    !status ||
    order === null ||
    typeof input.is_featured !== "boolean" ||
    imageHasInvalidVideoUrl ||
    (type === "image" && !mediaAssetId) ||
    (type === "video" && (!video || !input.video_url))
  ) {
    return { success: false, error: "invalid_gallery_item" };
  }
  if (!isRecord(input.translation)) {
    return { success: false, error: "invalid_gallery_translation" };
  }
  const rawTranslation = input.translation;
  if (
    !onlyKeys(rawTranslation, [
      "locale",
      "title",
      "caption",
      "description",
      "alt_text",
    ])
  ) {
    return { success: false, error: "unknown_translation_field" };
  }
  const language = locale(rawTranslation.locale);
  const title = cleanText(rawTranslation.title, 160, true);
  const caption = optionalText(rawTranslation.caption, 500);
  const description = optionalText(rawTranslation.description, 3000);
  const altText = optionalText(rawTranslation.alt_text, 500);
  if (
    !language ||
    title === null ||
    caption === null ||
    description === null ||
    altText === null ||
    ((type === "image" || mediaAssetId !== null) && !altText)
  ) {
    return { success: false, error: "invalid_gallery_translation" };
  }
  return {
    success: true,
    data: {
      item_type: type,
      category,
      event_date: eventDate ?? null,
      location: location || null,
      media_asset_id: mediaAssetId,
      video_provider: video?.provider ?? null,
      video_id: video?.id ?? null,
      is_featured: input.is_featured,
      sort_order: order,
      publication_status: status,
      translation: {
        locale: language,
        title,
        caption,
        description,
        alt_text: altText,
      },
    },
  };
}

export function validateCmsMediaDescription(input: unknown): CmsValidation<{
  locale: CmsLocale;
  alt_text: string;
}> {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  if (!onlyKeys(input, ["locale", "alt_text"])) {
    return { success: false, error: "unknown_field" };
  }
  const language = locale(input.locale);
  const altText = cleanText(input.alt_text, 500, true);
  if (!language || !altText) {
    return { success: false, error: "invalid_media_description" };
  }
  return { success: true, data: { locale: language, alt_text: altText } };
}
