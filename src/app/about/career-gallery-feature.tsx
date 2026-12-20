import { connection } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { listCmsCareerGalleryItems } from "@/lib/cms/gallery-repository";
import type { PublicCareerGalleryItem } from "@/lib/cms/gallery-types";
import { CareerGallery } from "@/app/about/career-gallery";

export async function CareerGalleryFeature() {
  await connection();
  const service = createSupabaseServiceClient();
  if (!service) {
    console.error("Published career gallery is unavailable: Supabase server client is not configured.");
    return null;
  }

  let records;
  try {
    records = await listCmsCareerGalleryItems(service, true, 900);
  } catch (error) {
    console.error(
      "Published career gallery could not be loaded.",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }

  const items: PublicCareerGalleryItem[] = records.flatMap((record) => {
    if (!record.translations.length) return [];
    if (record.item_type === "image" && !record.media?.preview_url) {
      console.error("Published career gallery image has no available media URL.", record.id);
      return [];
    }
    const { id, item_type, category, event_date, location, video_provider,
      video_id, is_featured, sort_order, translations } = record;
    return [{
      id,
      item_type,
      category,
      event_date,
      location,
      video_provider,
      video_id,
      is_featured,
      sort_order,
      translations: translations.map(({ locale, title, caption, description, alt_text }) => ({
        locale,
        title,
        caption,
        description,
        alt_text,
      })),
      media: record.media?.preview_url
        ? {
            preview_url: record.media.preview_url,
            width: record.media.width,
            height: record.media.height,
          }
        : null,
    }];
  });
  return items.length ? <CareerGallery items={items} /> : null;
}
