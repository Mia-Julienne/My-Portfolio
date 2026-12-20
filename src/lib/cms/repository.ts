import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getCmsFailureCode } from "@/lib/cms/error-classification";
import { isMissingSupabaseRelation } from "@/lib/supabase-errors";
import {
  type CmsJourneyInput,
  type CmsAboutInput,
  type CmsProjectInput,
  type CmsServiceInput,
  type CmsSettingInput,
  type CmsSkillInput,
} from "@/lib/cms/validation";

export class CmsRepositoryError extends Error {
  readonly code: string;

  constructor(message: string, code = "cms_database_error") {
    super(message);
    this.name = "CmsRepositoryError";
    this.code = code;
  }
}

export type CmsProjectRow = {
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
  created_at: string;
  updated_at: string;
};

export type CmsJourneyRow = {
  id: string;
  entry_type: string;
  organization: string | null;
  start_date: string | null;
  end_date: string | null;
  external_url: string | null;
  media_asset_id: string | null;
  publication_status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CmsServiceRow = {
  id: string;
  slug: string;
  media_asset_id: string | null;
  publication_status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CmsSkillRow = {
  id: string;
  slug: string;
  category: string;
  icon_key: string | null;
  proficiency_label: string | null;
  publication_status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CmsProjectTranslationRow = CmsProjectInput["translation"] & {
  project_id: string;
};
export type CmsJourneyTranslationRow = CmsJourneyInput["translation"] & {
  journey_entry_id: string;
};
export type CmsServiceTranslationRow = CmsServiceInput["translation"] & {
  service_id: string;
};
export type CmsSkillTranslationRow = CmsSkillInput["translation"] & {
  skill_id: string;
};

type CmsRecord = Record<string, unknown>;

function assertQuery<T>(
  result: { data: T | null; error: { code?: string; message?: string } | null },
  operation: string,
): T {
  if (result.error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      result.error.code ?? "cms_database_error",
    );
  }
  if (result.data === null) {
    throw new CmsRepositoryError(`${operation} returned no data`);
  }
  return result.data;
}

function assertRows<T>(
  result: { data: T[] | null; error: { code?: string; message?: string } | null },
  operation: string,
): T[] {
  return assertQuery(result, operation);
}

function getId<T extends { id: string }>(
  result: { data: T | null; error: { code?: string; message?: string } | null },
  operation: string,
) {
  return assertQuery(result, operation).id;
}

function throwOnError(
  result: { error: { code?: string; message?: string } | null },
  operation: string,
) {
  if (result.error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      result.error.code ?? "cms_database_error",
    );
  }
}

function baseProject(input: CmsProjectInput) {
  return {
    slug: input.slug,
    project_type: input.project_type,
    publication_status: input.publication_status,
    is_featured: input.is_featured,
    show_on_home: input.show_on_home,
    sort_order: input.sort_order,
    category: input.category,
    completion_date: input.completion_date,
    live_url: input.live_url,
    repository_url: input.repository_url,
    technologies: input.technologies,
  };
}

function baseJourney(input: CmsJourneyInput) {
  return {
    entry_type: input.entry_type,
    organization: input.organization,
    start_date: input.start_date,
    end_date: input.end_date,
    external_url: input.external_url,
    media_asset_id: input.media_asset_id,
    publication_status: input.publication_status,
    sort_order: input.sort_order,
  };
}

function baseService(input: CmsServiceInput) {
  return {
    slug: input.slug,
    media_asset_id: input.media_asset_id,
    publication_status: input.publication_status,
    sort_order: input.sort_order,
  };
}

function baseSkill(input: CmsSkillInput) {
  return {
    slug: input.slug,
    category: input.category,
    icon_key: input.icon_key,
    proficiency_label: input.proficiency_label,
    publication_status: input.publication_status,
    sort_order: input.sort_order,
  };
}

export async function listCmsProjects(client: SupabaseClient) {
  const [
    projectResult,
    translationResult,
    mediaResult,
    mediaTranslationResult,
  ] = await Promise.all([
    client.from("cms_projects").select("*").order("sort_order").limit(500),
    client.from("cms_project_translations").select("*").limit(2500),
    client.from("cms_project_media").select("*").order("sort_order").limit(2500),
    client.from("cms_project_media_translations").select("*").limit(2500),
  ]);
  const projects = assertRows(projectResult, "Project list");
  const projectMedia = assertRows(mediaResult, "Project media list");
  const projectTranslations = assertRows(translationResult, "Project translations");
  const mediaTranslations = assertRows(mediaTranslationResult, "Project media translations");

  return projects.map((project) => ({
    ...project,
    translations: projectTranslations.filter(
      (translation) => translation.project_id === project.id,
    ),
    media: projectMedia
      .filter((media) => media.project_id === project.id)
      .map((media) => ({
        ...media,
        translations: mediaTranslations.filter(
          (translation) => translation.project_media_id === media.id,
        ),
      })),
  }));
}

async function syncProjectMedia(
  client: SupabaseClient,
  projectId: string,
  projectStatus: CmsProjectInput["publication_status"],
  locale: CmsProjectInput["translation"]["locale"],
  media: CmsProjectInput["media"],
) {
  const requestedIds = media.map((item) => item.media_asset_id);
  if (requestedIds.length > 0) {
    const assetResult = await client
      .from("cms_media_assets")
      .select("id,bucket_id,publication_status")
      .in("id", requestedIds);
    const assets = assertRows(assetResult, "Project media validation");
    if (assets.length !== requestedIds.length) {
      throw new CmsRepositoryError("A selected image is unavailable", "media_not_found");
    }
    if (
      projectStatus === "published" &&
      assets.some(
        (asset) =>
          asset.bucket_id !== "portfolio-media-public" ||
          asset.publication_status !== "published",
      )
    ) {
      throw new CmsRepositoryError(
        "Published projects require published public media",
        "media_not_published",
      );
    }
  }

  const currentResult = await client
    .from("cms_project_media")
    .select("id,media_asset_id,media_role,sort_order")
    .eq("project_id", projectId);
  const current = assertRows(currentResult, "Project media relationships");
  const oldCover = current.find((item) => item.media_role === "cover");
  const newCover = media.find((item) => item.media_role === "cover");
  if (
    oldCover &&
    oldCover.media_asset_id !== newCover?.media_asset_id
  ) {
    const unsetCover = await client
      .from("cms_project_media")
      .update({ media_role: "screenshot" })
      .eq("id", oldCover.id);
    throwOnError(unsetCover, "Project cover replacement");
  }

  if (media.length > 0) {
    const relationshipResult = await client
      .from("cms_project_media")
      .upsert(
        media.map((item) => ({
          project_id: projectId,
          media_asset_id: item.media_asset_id,
          media_role: item.media_role,
          sort_order: item.sort_order,
        })),
        { onConflict: "project_id,media_asset_id" },
      )
      .select("id,media_asset_id");
    const relationships = assertRows(relationshipResult, "Project media save");
    const translationsResult = await client
      .from("cms_project_media_translations")
      .upsert(
        relationships.map((relationship) => {
          const item = media.find(
            (entry) => entry.media_asset_id === relationship.media_asset_id,
          );
          return {
            project_media_id: relationship.id,
            locale,
            alt_text: item?.alt_text ?? "",
          };
        }),
        { onConflict: "project_media_id,locale" },
      );
    throwOnError(translationsResult, "Project media descriptions save");
  }

  const requestedSet = new Set(requestedIds);
  for (const existing of current) {
    if (!requestedSet.has(existing.media_asset_id)) {
      const deleteResult = await client
        .from("cms_project_media")
        .delete()
        .eq("id", existing.id);
      throwOnError(deleteResult, "Project media removal");
    }
  }
}

export async function saveCmsProject(
  client: SupabaseClient,
  id: string | null,
  input: CmsProjectInput,
) {
  const project = { ...baseProject(input), updated_at: new Date().toISOString() };
  const translation = {
    ...input.translation,
    project_id: id ?? undefined,
  };

  if (!id) {
    const inserted = await client
      .from("cms_projects")
      .insert(project)
      .select("id")
      .single();
    const projectId = getId(inserted, "Project creation");
    const translationResult = await client
      .from("cms_project_translations")
      .insert({ ...input.translation, project_id: projectId });
    if (translationResult.error) {
      const cleanup = await client.from("cms_projects").delete().eq("id", projectId);
      if (cleanup.error) {
        console.error("CMS project rollback failed.", cleanup.error.code ?? "unknown");
      }
      throw new CmsRepositoryError(
        "Project translation could not be saved",
        translationResult.error.code ?? "cms_translation_write_failed",
      );
    }
    try {
      await syncProjectMedia(
        client,
        projectId,
        input.publication_status,
        input.translation.locale,
        input.media,
      );
    } catch (error) {
      const cleanup = await client.from("cms_projects").delete().eq("id", projectId);
      if (cleanup.error) {
        console.error("CMS project rollback failed.", cleanup.error.code ?? "unknown");
      }
      throw error;
    }
    return projectId;
  }

  const updateResult = await client
    .from("cms_projects")
    .update(project)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  const existingId = updateResult.error
    ? null
    : updateResult.data?.id;
  if (updateResult.error) {
    throw new CmsRepositoryError(
      "Project update failed",
      updateResult.error.code ?? "cms_database_error",
    );
  }
  if (!existingId) throw new CmsRepositoryError("Project not found", "not_found");
  const translationResult = await client
    .from("cms_project_translations")
    .upsert({ ...translation, project_id: id }, { onConflict: "project_id,locale" });
  throwOnError(translationResult, "Project translation save");
  await syncProjectMedia(
    client,
    id,
    input.publication_status,
    input.translation.locale,
    input.media,
  );
  return id;
}

export async function deleteCmsProject(client: SupabaseClient, id: string) {
  const result = await client
    .from("cms_projects")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Project deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Project not found", "not_found");
}

export async function listCmsJourneyEntries(
  client: SupabaseClient,
  entryTypes?: readonly string[],
) {
  let query = client
    .from("cms_journey_entries")
    .select("*")
    .order("sort_order")
    .limit(500);
  if (entryTypes?.length) query = query.in("entry_type", [...entryTypes]);
  const [entryResult, translationResult] = await Promise.all([
    query,
    client.from("cms_journey_entry_translations").select("*").limit(2500),
  ]);
  const entries = assertRows(entryResult, "Journey entry list");
  const translations = assertRows(translationResult, "Journey translations");
  return entries.map((entry) => ({
    ...entry,
    translations: translations.filter(
      (translation) => translation.journey_entry_id === entry.id,
    ),
  }));
}

export async function saveCmsJourneyEntry(
  client: SupabaseClient,
  id: string | null,
  input: CmsJourneyInput,
) {
  const entry = { ...baseJourney(input), updated_at: new Date().toISOString() };
  await assertPublishedMedia(client, input.publication_status, input.media_asset_id);
  if (!id) {
    const inserted = await client
      .from("cms_journey_entries")
      .insert(entry)
      .select("id")
      .single();
    const entryId = getId(inserted, "Journey entry creation");
    const translationResult = await client
      .from("cms_journey_entry_translations")
      .insert({ ...input.translation, journey_entry_id: entryId });
    if (translationResult.error) {
      const cleanup = await client.from("cms_journey_entries").delete().eq("id", entryId);
      if (cleanup.error) {
        console.error("CMS journey entry rollback failed.", cleanup.error.code ?? "unknown");
      }
      throw new CmsRepositoryError(
        "Journey translation could not be saved",
        translationResult.error.code ?? "cms_translation_write_failed",
      );
    }
    return entryId;
  }

  const updateResult = await client
    .from("cms_journey_entries")
    .update(entry)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (updateResult.error) {
    throw new CmsRepositoryError(
      "Journey entry update failed",
      updateResult.error.code ?? "cms_database_error",
    );
  }
  if (!updateResult.data) throw new CmsRepositoryError("Journey entry not found", "not_found");
  const translationResult = await client
    .from("cms_journey_entry_translations")
    .upsert(
      { ...input.translation, journey_entry_id: id },
      { onConflict: "journey_entry_id,locale" },
    );
  throwOnError(translationResult, "Journey translation save");
  return id;
}

export async function deleteCmsJourneyEntry(client: SupabaseClient, id: string) {
  const result = await client
    .from("cms_journey_entries")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Journey entry deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Journey entry not found", "not_found");
}

export async function listCmsServices(client: SupabaseClient) {
  const [serviceResult, translationResult] = await Promise.all([
    client.from("cms_services").select("*").order("sort_order").limit(500),
    client.from("cms_service_translations").select("*").limit(2500),
  ]);
  const services = assertRows(serviceResult, "Service list");
  const translations = assertRows(translationResult, "Service translations");
  return services.map((service) => ({
    ...service,
    translations: translations.filter(
      (translation) => translation.service_id === service.id,
    ),
  }));
}

export async function saveCmsService(
  client: SupabaseClient,
  id: string | null,
  input: CmsServiceInput,
) {
  const service = { ...baseService(input), updated_at: new Date().toISOString() };
  await assertPublishedMedia(client, input.publication_status, input.media_asset_id);
  if (!id) {
    const inserted = await client
      .from("cms_services")
      .insert(service)
      .select("id")
      .single();
    const serviceId = getId(inserted, "Service creation");
    const translationResult = await client
      .from("cms_service_translations")
      .insert({ ...input.translation, service_id: serviceId });
    if (translationResult.error) {
      const cleanup = await client.from("cms_services").delete().eq("id", serviceId);
      if (cleanup.error) {
        console.error("CMS service rollback failed.", cleanup.error.code ?? "unknown");
      }
      throw new CmsRepositoryError(
        "Service translation could not be saved",
        translationResult.error.code ?? "cms_translation_write_failed",
      );
    }
    return serviceId;
  }

  const updateResult = await client
    .from("cms_services")
    .update(service)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (updateResult.error) {
    throw new CmsRepositoryError(
      "Service update failed",
      updateResult.error.code ?? "cms_database_error",
    );
  }
  if (!updateResult.data) throw new CmsRepositoryError("Service not found", "not_found");
  const translationResult = await client
    .from("cms_service_translations")
    .upsert({ ...input.translation, service_id: id }, { onConflict: "service_id,locale" });
  throwOnError(translationResult, "Service translation save");
  return id;
}

async function assertPublishedMedia(
  client: SupabaseClient,
  publicationStatus: "draft" | "published" | "archived",
  mediaAssetId: string | null,
) {
  if (publicationStatus !== "published" || !mediaAssetId) return;
  const result = await client
    .from("cms_media_assets")
    .select("id,bucket_id,publication_status")
    .eq("id", mediaAssetId)
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Published media validation failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) {
    throw new CmsRepositoryError("Selected media is unavailable", "media_not_found");
  }
  if (
    result.data.bucket_id !== "portfolio-media-public" ||
    result.data.publication_status !== "published"
  ) {
    throw new CmsRepositoryError(
      "Published content requires published public media",
      "media_not_published",
    );
  }
}

export async function deleteCmsService(client: SupabaseClient, id: string) {
  const result = await client
    .from("cms_services")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Service deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Service not found", "not_found");
}

export async function listCmsSkills(client: SupabaseClient) {
  const [skillResult, translationResult] = await Promise.all([
    client.from("cms_skills").select("*").order("category").order("sort_order").limit(1000),
    client.from("cms_skill_translations").select("*").limit(5000),
  ]);
  const skills = assertRows(skillResult, "Skill list");
  const translations = assertRows(translationResult, "Skill translations");
  return skills.map((skill) => ({
    ...skill,
    translations: translations.filter(
      (translation) => translation.skill_id === skill.id,
    ),
  }));
}

export async function saveCmsSkill(
  client: SupabaseClient,
  id: string | null,
  input: CmsSkillInput,
) {
  const skill = { ...baseSkill(input), updated_at: new Date().toISOString() };
  if (!id) {
    const inserted = await client
      .from("cms_skills")
      .insert(skill)
      .select("id")
      .single();
    const skillId = getId(inserted, "Skill creation");
    const translationResult = await client
      .from("cms_skill_translations")
      .insert({ ...input.translation, skill_id: skillId });
    if (translationResult.error) {
      const cleanup = await client.from("cms_skills").delete().eq("id", skillId);
      if (cleanup.error) {
        console.error("CMS skill rollback failed.", cleanup.error.code ?? "unknown");
      }
      throw new CmsRepositoryError(
        "Skill translation could not be saved",
        translationResult.error.code ?? "cms_translation_write_failed",
      );
    }
    return skillId;
  }

  const updateResult = await client
    .from("cms_skills")
    .update(skill)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (updateResult.error) {
    throw new CmsRepositoryError(
      "Skill update failed",
      updateResult.error.code ?? "cms_database_error",
    );
  }
  if (!updateResult.data) throw new CmsRepositoryError("Skill not found", "not_found");
  const translationResult = await client
    .from("cms_skill_translations")
    .upsert({ ...input.translation, skill_id: id }, { onConflict: "skill_id,locale" });
  throwOnError(translationResult, "Skill translation save");
  return id;
}

export async function deleteCmsSkill(client: SupabaseClient, id: string) {
  const result = await client
    .from("cms_skills")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Skill deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Skill not found", "not_found");
}

export async function listCmsSettings(client: SupabaseClient) {
  const [settingResult, translationResult] = await Promise.all([
    client.from("cms_site_settings").select("*").order("setting_key").limit(500),
    client.from("cms_site_setting_translations").select("*").limit(2500),
  ]);
  const settings = assertRows(settingResult, "Settings list");
  const translations = assertRows(translationResult, "Settings translations");
  return settings.map((setting) => ({
    ...setting,
    translations: translations.filter(
      (translation) => translation.site_setting_id === setting.id,
    ),
  }));
}

export async function saveCmsSetting(
  client: SupabaseClient,
  id: string | null,
  input: CmsSettingInput,
) {
  const value = { ...input, updated_at: new Date().toISOString() };
  if (!id) {
    const inserted = await client
      .from("cms_site_settings")
      .insert(value)
      .select("id")
      .single();
    return getId(inserted, "Setting creation");
  }
  const result = await client
    .from("cms_site_settings")
    .update(value)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Setting update failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Setting not found", "not_found");
  return id;
}

export async function deleteCmsSetting(client: SupabaseClient, id: string) {
  const result = await client
    .from("cms_site_settings")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Setting deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Setting not found", "not_found");
}

export async function getCmsAbout(client: SupabaseClient) {
  const sectionResult = await client
    .from("cms_page_sections")
    .select("*")
    .eq("page_key", "about")
    .eq("section_key", "profile")
    .maybeSingle();
  if (sectionResult.error) {
    throw new CmsRepositoryError(
      "About section read failed",
      sectionResult.error.code ?? "cms_database_error",
    );
  }
  if (!sectionResult.data) return null;
  const translationResult = await client
    .from("cms_page_section_translations")
    .select("*")
    .eq("page_section_id", sectionResult.data.id)
    .limit(5);
  return {
    ...sectionResult.data,
    translations: assertRows(translationResult, "About translations"),
  };
}

export async function saveCmsAbout(
  client: SupabaseClient,
  input: CmsAboutInput,
) {
  const sectionResult = await client
    .from("cms_page_sections")
    .upsert(
      {
        page_key: "about",
        section_key: "profile",
        publication_status: input.publication_status,
        is_visible: input.publication_status === "published",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "page_key,section_key" },
    )
    .select("id")
    .single();
  const sectionId = getId(sectionResult, "About section save");
  const translationResult = await client
    .from("cms_page_section_translations")
    .upsert(
      {
        page_section_id: sectionId,
        locale: input.locale,
        content: input.content,
      },
      { onConflict: "page_section_id,locale" },
    );
  throwOnError(translationResult, "About translation save");
  return sectionId;
}

export async function addCmsActivity(
  client: SupabaseClient,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
) {
  const result = await client.from("cms_admin_activity").insert({
    actor: "admin",
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
  });
  if (result.error) {
    console.error("CMS activity log failed.", result.error.code ?? "unknown");
    return false;
  }
  return true;
}

export async function listCmsActivity(client: SupabaseClient, limit = 100) {
  const safeLimit = Number.isInteger(limit)
    ? Math.max(1, Math.min(limit, 200))
    : 100;
  const result = await client
    .from("cms_admin_activity")
    .select("id,actor,action,entity_type,entity_id,summary,created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(safeLimit);
  return assertRows(result, "Recent activity list");
}

export async function getCmsOverview(client: SupabaseClient) {
  const [
    projectsTotal,
    publishedProjects,
    draftProjects,
    journeyEntries,
    services,
    publishedServices,
    skills,
    publishedSkills,
    galleryItems,
    publishedGalleryItems,
    pendingFeedback,
    approvedFeedback,
    unreadMessages,
    unreadNotifications,
    activity,
  ] = await Promise.allSettled([
      client.from("cms_projects").select("id", { count: "exact", head: true }),
      client.from("cms_projects").select("id", { count: "exact", head: true }).eq("publication_status", "published"),
      client.from("cms_projects").select("id", { count: "exact", head: true }).eq("publication_status", "draft"),
      client.from("cms_journey_entries").select("id", { count: "exact", head: true }),
      client.from("cms_services").select("id", { count: "exact", head: true }),
      client.from("cms_services").select("id", { count: "exact", head: true }).eq("publication_status", "published"),
      client.from("cms_skills").select("id", { count: "exact", head: true }),
      client.from("cms_skills").select("id", { count: "exact", head: true }).eq("publication_status", "published"),
      client.from("cms_career_gallery_items").select("id", { count: "exact", head: true }),
      client.from("cms_career_gallery_items").select("id", { count: "exact", head: true }).eq("publication_status", "published"),
      client.from("portfolio_feedback").select("id", { count: "exact", head: true }).eq("approval_status", "pending"),
      client.from("portfolio_feedback").select("id", { count: "exact", head: true }).eq("approval_status", "approved"),
      client.from("cms_contact_messages").select("id", { count: "exact", head: true }).eq("inbox_status", "unread"),
      client.from("cms_admin_notifications").select("id", { count: "exact", head: true }).is("read_at", null),
      client.from("cms_admin_activity").select("*").order("created_at", { ascending: false }).limit(8),
    ]);

  const sourceErrors: Record<string, string> = {};
  type CountResult = {
    count: number | null;
    error: { code?: string } | null;
  };
  function countValue(
    source: string,
    result: PromiseSettledResult<CountResult>,
  ) {
    if (result.status === "rejected") {
      sourceErrors[source] ??= getCmsFailureCode(result.reason);
      return null;
    }
    if (result.value.error) {
      sourceErrors[source] ??= getCmsFailureCode(result.value.error);
      return null;
    }
    if (result.value.count === null) {
      sourceErrors[source] ??= "cms_count_unavailable";
      return null;
    }
    return result.value.count;
  }

  let recentActivity: CmsRecord[] | null;
  if (activity.status === "rejected") {
    sourceErrors.activity = getCmsFailureCode(activity.reason);
    recentActivity = null;
  } else if (activity.value.error) {
    sourceErrors.activity = getCmsFailureCode(activity.value.error);
    recentActivity = null;
  } else if (activity.value.data === null) {
    sourceErrors.activity = "cms_response_invalid";
    recentActivity = null;
  } else {
    recentActivity = activity.value.data;
  }

  const projectCounts = [
    countValue("projects", projectsTotal),
    countValue("projects", publishedProjects),
    countValue("projects", draftProjects),
  ];
  const serviceCounts = [
    countValue("services", services),
    countValue("services", publishedServices),
  ];
  const skillCounts = [
    countValue("skills", skills),
    countValue("skills", publishedSkills),
  ];
  const galleryCounts = [
    countValue("gallery", galleryItems),
    countValue("gallery", publishedGalleryItems),
  ];
  const feedbackCounts = [
    countValue("feedback", pendingFeedback),
    countValue("feedback", approvedFeedback),
  ];
  const [projectsTotalValue, projectsPublishedValue, projectsDraftValue] =
    sourceErrors.projects ? [null, null, null] : projectCounts;
  const [servicesTotalValue, servicesPublishedValue] = sourceErrors.services
    ? [null, null]
    : serviceCounts;
  const [skillsTotalValue, skillsPublishedValue] = sourceErrors.skills
    ? [null, null]
    : skillCounts;
  const [galleryTotalValue, galleryPublishedValue] = sourceErrors.gallery
    ? [null, null]
    : galleryCounts;
  const [pendingFeedbackValue, approvedFeedbackValue] = sourceErrors.feedback
    ? [null, null]
    : feedbackCounts;

  return {
    projectsTotal: projectsTotalValue,
    projectsPublished: projectsPublishedValue,
    projectsDraft: projectsDraftValue,
    journeyEntries: countValue("journey", journeyEntries),
    servicesTotal: servicesTotalValue,
    servicesPublished: servicesPublishedValue,
    skillsTotal: skillsTotalValue,
    skillsPublished: skillsPublishedValue,
    galleryTotal: galleryTotalValue,
    galleryPublished: galleryPublishedValue,
    pendingFeedback: pendingFeedbackValue,
    approvedFeedback: approvedFeedbackValue,
    unreadMessages: countValue("messages", unreadMessages),
    unreadNotifications: countValue("notifications", unreadNotifications),
    recentActivity,
    sourceErrors,
  };
}

export type CmsMediaRow = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  publication_status: string;
  created_at: string;
  updated_at: string;
  translations: CmsRecord[];
  preview_url: string | null;
};

export async function getCmsMediaPreviewUrl(
  client: SupabaseClient,
  asset: Pick<CmsMediaRow, "bucket_id" | "object_path">,
  signedUrlExpirySeconds = 600,
) {
  if (
    asset.bucket_id !== "portfolio-media-public" &&
    asset.bucket_id !== "portfolio-media-staging"
  ) {
    throw new CmsRepositoryError("Unknown media bucket", "media_storage_invalid");
  }
  const storage = client.storage.from(asset.bucket_id);
  const urlResult =
    asset.bucket_id === "portfolio-media-public"
      ? storage.getPublicUrl(asset.object_path)
      : await storage.createSignedUrl(asset.object_path, signedUrlExpirySeconds);
  const previewUrl =
    "data" in urlResult && urlResult.data
      ? "publicUrl" in urlResult.data
        ? urlResult.data.publicUrl
        : urlResult.data.signedUrl
      : null;
  if (!previewUrl && "error" in urlResult && urlResult.error) {
    console.error("CMS media preview URL failed.", urlResult.error.name ?? "unknown");
  }
  return previewUrl;
}

export async function listCmsMedia(client: SupabaseClient): Promise<CmsMediaRow[]> {
  const [assetResult, translationResult] = await Promise.all([
    client.from("cms_media_assets").select("*").order("created_at", { ascending: false }).limit(500),
    client.from("cms_media_asset_translations").select("*").limit(2500),
  ]);
  const assets = assertRows(assetResult, "Media list") as Omit<CmsMediaRow, "translations" | "preview_url">[];
  const translations = assertRows(translationResult, "Media translations");
  return Promise.all(
    assets.map(async (asset) => {
      return {
        ...asset,
        translations: translations.filter(
          (translation) => translation.media_asset_id === asset.id,
        ),
        preview_url: await getCmsMediaPreviewUrl(client, asset),
      };
    }),
  );
}

export async function insertCmsMedia(
  client: SupabaseClient,
  input: {
    bucket_id: "portfolio-media-staging";
    object_path: string;
    mime_type: string;
    file_size_bytes: number;
    width: number | null;
    height: number | null;
    locale: string;
    alt_text: string;
  },
) {
  const { locale, alt_text: altText, ...asset } = input;
  const inserted = await client
    .from("cms_media_assets")
    .insert(asset)
    .select("id")
    .single();
  const id = getId(inserted, "Media metadata creation");
  const translationResult = await client
    .from("cms_media_asset_translations")
    .insert({ media_asset_id: id, locale, alt_text: altText });
  if (translationResult.error) {
    const cleanup = await client.from("cms_media_assets").delete().eq("id", id);
    if (cleanup.error) {
      console.error("CMS media metadata rollback failed.", cleanup.error.code ?? "unknown");
    }
    throw new CmsRepositoryError(
      "Media description could not be saved",
      translationResult.error.code ?? "cms_translation_write_failed",
    );
  }
  return id;
}

export async function saveCmsMediaDescription(
  client: SupabaseClient,
  id: string,
  locale: string,
  altText: string,
) {
  const asset = await client
    .from("cms_media_assets")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (asset.error) {
    throw new CmsRepositoryError(
      "Media asset read failed",
      asset.error.code ?? "cms_database_error",
    );
  }
  if (!asset.data) throw new CmsRepositoryError("Media asset not found", "not_found");
  const result = await client
    .from("cms_media_asset_translations")
    .upsert(
      { media_asset_id: id, locale, alt_text: altText },
      { onConflict: "media_asset_id,locale" },
    );
  throwOnError(result, "Media alt text save");
}

export async function deleteCmsMediaMetadata(client: SupabaseClient, id: string) {
  const assetResult = await client
    .from("cms_media_assets")
    .select("bucket_id,object_path")
    .eq("id", id)
    .maybeSingle();
  if (assetResult.error) {
    throw new CmsRepositoryError(
      "Media asset read failed",
      assetResult.error.code ?? "cms_database_error",
    );
  }
  if (!assetResult.data) throw new CmsRepositoryError("Media asset not found", "not_found");
  if (assetResult.data.bucket_id !== "portfolio-media-staging") {
    throw new CmsRepositoryError("Only CMS staging media can be deleted", "media_read_only");
  }

  const references = await Promise.all([
    client.from("cms_project_media").select("id").eq("media_asset_id", id).limit(1),
    client.from("cms_services").select("id").eq("media_asset_id", id).limit(1),
    client.from("cms_journey_entries").select("id").eq("media_asset_id", id).limit(1),
    client.from("cms_career_gallery_items").select("id").eq("media_asset_id", id).limit(1),
  ]);
  const galleryTableUnavailable = isMissingSupabaseRelation(
    references[3].error,
  );
  // The new reference table is absent until its additive migration is applied.
  const checkedReferences = galleryTableUnavailable
    ? references.slice(0, 3)
    : references;
  const failed = checkedReferences.find((result) => result.error);
  if (failed?.error) {
    throw new CmsRepositoryError(
      "Media usage check failed",
      failed.error.code ?? "cms_database_error",
    );
  }
  if (checkedReferences.some((result) => (result.data?.length ?? 0) > 0)) {
    throw new CmsRepositoryError("Media is still in use", "media_in_use");
  }
  const result = await client
    .from("cms_media_assets")
    .delete()
    .eq("id", id)
    .select("bucket_id,object_path")
    .maybeSingle();
  if (result.error) {
    throw new CmsRepositoryError(
      "Media metadata deletion failed",
      result.error.code ?? "cms_database_error",
    );
  }
  if (!result.data) throw new CmsRepositoryError("Media asset not found", "not_found");
  return result.data as { bucket_id: string; object_path: string };
}
