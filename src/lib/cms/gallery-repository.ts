import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getCmsMediaPreviewUrl,
  CmsRepositoryError,
} from "@/lib/cms/repository";
import type { CmsCareerGalleryInput } from "@/lib/cms/validation";

type GalleryRow = Omit<CmsCareerGalleryInput, "translation"> & {
  id: string;
  created_at: string;
  updated_at: string;
};

type GalleryTranslation = CmsCareerGalleryInput["translation"] & {
  gallery_item_id: string;
};

type GalleryMedia = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
};

function throwOnError(
  error: { code?: string } | null,
  operation: string,
) {
  if (error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      error.code ?? "cms_database_error",
    );
  }
}

function assertRows<T>(
  result: { data: T[] | null; error: { code?: string } | null },
  operation: string,
) {
  throwOnError(result.error, operation);
  if (result.data === null) {
    throw new CmsRepositoryError(`${operation} returned no data`);
  }
  return result.data;
}

function verifyGalleryMedia(media: GalleryMedia) {
  if (
    (media.bucket_id !== "portfolio-media-staging" &&
      media.bucket_id !== "portfolio-media-public") ||
    !["image/jpeg", "image/png", "image/webp"].includes(media.mime_type) ||
    media.file_size_bytes <= 0 ||
    media.file_size_bytes > 8 * 1024 * 1024 ||
    media.object_path.startsWith("/") ||
    media.object_path.includes("..")
  ) {
    throw new CmsRepositoryError(
      "Gallery media is not a supported CMS image",
      "invalid_gallery_media",
    );
  }
}

export async function listCmsCareerGalleryItems(
  client: SupabaseClient,
  publishedOnly = false,
  signedUrlExpirySeconds = 600,
) {
  let itemsQuery = client
    .from("cms_career_gallery_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (publishedOnly) {
    itemsQuery = itemsQuery.eq("publication_status", "published");
  }

  const [itemsResult, translationsResult] = await Promise.all([
    itemsQuery,
    client
      .from("cms_career_gallery_translations")
      .select("*")
      .limit(2500),
  ]);
  const items = assertRows(itemsResult, "Career gallery list") as GalleryRow[];
  const translations = assertRows(
    translationsResult,
    "Career gallery translations",
  ) as GalleryTranslation[];
  const mediaIds = [...new Set(
    items.flatMap((item) => item.media_asset_id ? [item.media_asset_id] : []),
  )];
  const mediaResult = mediaIds.length
    ? await client
        .from("cms_media_assets")
        .select("id,bucket_id,object_path,mime_type,file_size_bytes,width,height")
        .in("id", mediaIds)
    : { data: [], error: null };
  const mediaRows = assertRows(mediaResult, "Career gallery media") as GalleryMedia[];
  const mediaWithUrls = await Promise.all(
    mediaRows.map(async (media) => {
      verifyGalleryMedia(media);
      return [
        media.id,
        {
          ...media,
          preview_url: await getCmsMediaPreviewUrl(
            client,
            media,
            signedUrlExpirySeconds,
          ),
        },
      ] as const;
    }),
  );
  const mediaUrlById = new Map(mediaWithUrls);

  return Promise.all(items.map(async (item) => {
    const media = item.media_asset_id
      ? mediaUrlById.get(item.media_asset_id) ?? null
      : null;
    if (item.item_type === "image" && !media) {
      throw new CmsRepositoryError(
        "Gallery image is missing its media asset",
        "invalid_gallery_media",
      );
    }
    return {
      ...item,
      translations: translations.filter(
        (translation) => translation.gallery_item_id === item.id,
      ),
      media,
    };
  }));
}

export async function saveCmsCareerGalleryItem(
  client: SupabaseClient,
  id: string | null,
  input: CmsCareerGalleryInput,
) {
  if (input.media_asset_id) {
    const mediaResult = await client
      .from("cms_media_assets")
      .select("id,bucket_id,object_path,mime_type,file_size_bytes,width,height")
      .eq("id", input.media_asset_id)
      .maybeSingle();
    throwOnError(mediaResult.error, "Career gallery media check");
    if (!mediaResult.data) {
      throw new CmsRepositoryError("Gallery media not found", "media_not_found");
    }
    verifyGalleryMedia(mediaResult.data as GalleryMedia);
  }

  const { translation, ...item } = input;
  const values = {
    ...item,
    updated_at: new Date().toISOString(),
  };
  const saved = id
    ? await client
        .from("cms_career_gallery_items")
        .update(values)
        .eq("id", id)
        .select("id")
        .maybeSingle()
    : await client
        .from("cms_career_gallery_items")
        .insert(values)
        .select("id")
        .single();
  throwOnError(saved.error, "Career gallery save");
  if (!saved.data) {
    throw new CmsRepositoryError("Career gallery item not found", "not_found");
  }
  const galleryItemId = saved.data.id as string;
  const translationResult = await client
    .from("cms_career_gallery_translations")
    .upsert(
      { gallery_item_id: galleryItemId, ...translation },
      { onConflict: "gallery_item_id,locale" },
    );
  throwOnError(translationResult.error, "Career gallery translation save");
  return galleryItemId;
}

export async function deleteCmsCareerGalleryItem(
  client: SupabaseClient,
  id: string,
) {
  const result = await client
    .from("cms_career_gallery_items")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  throwOnError(result.error, "Career gallery deletion");
  if (!result.data) {
    throw new CmsRepositoryError("Career gallery item not found", "not_found");
  }
}
