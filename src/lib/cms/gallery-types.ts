import type { CmsLocale } from "@/lib/cms/validation";

export type PublicCareerGalleryItem = {
  id: string;
  item_type: "image" | "video";
  category: string;
  event_date: string | null;
  location: string | null;
  video_provider: "youtube" | "vimeo" | null;
  video_id: string | null;
  is_featured: boolean;
  sort_order: number;
  translations: Array<{
    locale: CmsLocale;
    title: string;
    caption: string;
    description: string;
    alt_text: string;
  }>;
  media: {
    preview_url: string;
    width: number | null;
    height: number | null;
  } | null;
};
