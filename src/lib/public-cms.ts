import "server-only";

import { cache } from "react";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { CMS_LOCALES, type CmsLocale } from "@/lib/cms/validation";
import {
  listCmsJourneyEntries,
  getCmsAbout,
  listCmsMedia,
  listCmsProjects,
  listCmsServices,
  listCmsSkills,
} from "@/lib/cms/repository";
import {
  isPublishedCmsRecord,
  type PublicCmsAbout,
  type PublicCmsProject,
  type PublicCmsService,
  type PublicCmsSkill,
  type PublicCmsJourney,
} from "@/lib/public-cms-content";

export {
  getCmsTranslation,
  isPublishedCmsRecord,
} from "@/lib/public-cms-content";

function parseAboutContent(value: unknown): PublicCmsAbout["translations"][number]["content"] | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const content = value as Record<string, unknown>;
  if (
    typeof content.introduction !== "string" ||
    typeof content.biography !== "string" ||
    typeof content.career_objectives !== "string"
  ) {
    return null;
  }
  return {
    introduction: content.introduction,
    biography: content.biography,
    career_objectives: content.career_objectives,
  };
}

export const getPublishedCmsAbout = cache(async (): Promise<PublicCmsAbout | null> => {
  const client = createSupabaseServiceClient();
  if (!client) return null;

  try {
    const section = await getCmsAbout(client);
    if (
      !section ||
      section.publication_status !== "published" ||
      section.is_visible !== true
    ) {
      return null;
    }

    const translations = section.translations.flatMap(
      (entry: { locale: string; content: unknown }) => {
      const content = parseAboutContent(entry.content);
      if (
        !content ||
        !CMS_LOCALES.includes(entry.locale as CmsLocale)
      ) {
        return [];
      }
      return [{ locale: entry.locale as CmsLocale, content }];
      },
    );

    return {
      id: section.id,
      publication_status: section.publication_status,
      is_visible: section.is_visible,
      translations,
    };
  } catch (error) {
    console.error(
      "Published CMS About profile could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
});

export const getPublishedCmsProjects = cache(async (): Promise<PublicCmsProject[] | null> => {
  const client = createSupabaseServiceClient();
  if (!client) return null;

  try {
    const projects = await listCmsProjects(client);
    let mediaAssets: Awaited<ReturnType<typeof listCmsMedia>> = [];
    try {
      mediaAssets = await listCmsMedia(client);
    } catch (mediaError) {
      console.error(
        "CMS project media could not be loaded.",
        mediaError instanceof Error ? mediaError.name : "unknown",
      );
    }
    const mediaById = new Map(
      mediaAssets
        .filter((asset) =>
          asset.publication_status === "published" &&
          asset.bucket_id === "portfolio-media-public",
        )
        .map((asset) => [asset.id, asset]),
    );

    return projects
      .filter(isPublishedCmsRecord)
      .sort((left, right) =>
        left.sort_order - right.sort_order ||
        left.slug.localeCompare(right.slug),
      )
      .map((project) => ({
        ...project,
        translations: project.translations,
        media: project.media.map((relation: {
          media_asset_id: string;
          media_role: "cover" | "screenshot";
          sort_order: number;
          translations?: Array<{ locale: string; alt_text: string }>;
        }) => ({
          ...relation,
          translations: (relation.translations ?? []).map((entry) => ({
            locale: entry.locale as CmsLocale,
            alt_text: entry.alt_text,
          })),
          asset:
            mediaById.get(relation.media_asset_id)?.bucket_id === "portfolio-media-public"
              ? mediaById.get(relation.media_asset_id) ?? null
              : null,
        })),
      }));
  } catch (error) {
    console.error(
      "Published CMS projects could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
});

export const getPublishedCmsServices = cache(async (): Promise<PublicCmsService[] | null> => {
  const client = createSupabaseServiceClient();
  if (!client) return null;

  try {
    const services = await listCmsServices(client);
    let mediaAssets: Awaited<ReturnType<typeof listCmsMedia>> = [];
    try {
      mediaAssets = await listCmsMedia(client);
    } catch (mediaError) {
      console.error(
        "CMS service media could not be loaded.",
        mediaError instanceof Error ? mediaError.name : "unknown",
      );
    }
    const mediaById = new Map(
      mediaAssets
        .filter((asset) =>
          asset.publication_status === "published" &&
          asset.bucket_id === "portfolio-media-public",
        )
        .map((asset) => [asset.id, asset]),
    );
    return services
      .filter(isPublishedCmsRecord)
      .sort((left, right) =>
        left.sort_order - right.sort_order ||
        left.slug.localeCompare(right.slug),
      )
      .map((service) => ({
        ...service,
        translations: service.translations,
        media:
          service.media_asset_id
            ? mediaById.get(service.media_asset_id) ?? null
            : null,
      }));
  } catch (error) {
    console.error(
      "Published CMS services could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
});

export const getPublishedCmsSkills = cache(async (): Promise<PublicCmsSkill[] | null> => {
  const client = createSupabaseServiceClient();
  if (!client) return null;

  try {
    const skills = await listCmsSkills(client);
    return skills
      .filter(isPublishedCmsRecord)
      .sort((left, right) =>
        left.category.localeCompare(right.category) ||
        left.sort_order - right.sort_order ||
        left.slug.localeCompare(right.slug),
      )
      .map((skill) => ({
        ...skill,
        translations: skill.translations,
      }));
  } catch (error) {
    console.error(
      "Published CMS skills could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
});

export const getPublishedCmsJourney = cache(async (): Promise<PublicCmsJourney[] | null> => {
  const client = createSupabaseServiceClient();
  if (!client) return null;

  try {
    const entries = await listCmsJourneyEntries(client);
    let mediaAssets: Awaited<ReturnType<typeof listCmsMedia>> = [];
    try {
      mediaAssets = await listCmsMedia(client);
    } catch (mediaError) {
      console.error(
        "CMS journey media could not be loaded.",
        mediaError instanceof Error ? mediaError.name : "unknown",
      );
    }
    const mediaById = new Map(
      mediaAssets
        .filter((asset) =>
          asset.publication_status === "published" &&
          asset.bucket_id === "portfolio-media-public",
        )
        .map((asset) => [asset.id, asset]),
    );
    return entries
      .filter(isPublishedCmsRecord)
      .sort((left, right) =>
        left.sort_order - right.sort_order ||
        (left.start_date ?? "").localeCompare(right.start_date ?? ""),
      )
      .map((entry) => ({
        ...entry,
        translations: entry.translations,
        media:
          entry.media_asset_id
            ? mediaById.get(entry.media_asset_id) ?? null
            : null,
      }));
  } catch (error) {
    console.error(
      "Published CMS journey could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
});
