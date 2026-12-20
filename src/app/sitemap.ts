import type { MetadataRoute } from "next";
import { getSiteOrigin, publicIndexablePages } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  if (!origin) return [];

  return publicIndexablePages.map(({ path, priority }) => ({
    url: new URL(path, origin).toString(),
    priority,
  }));
}
