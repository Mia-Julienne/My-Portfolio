import type { MetadataRoute } from "next";
import { getProductionSiteOrigin, publicIndexablePages } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getProductionSiteOrigin();

  return publicIndexablePages.map(({ path, priority }) => ({
    url: new URL(path, origin).toString(),
    priority,
  }));
}
