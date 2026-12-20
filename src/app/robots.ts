import type { MetadataRoute } from "next";
import { getProductionSiteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/admin-preview",
        "/api/admin",
        "/api/contact",
        "/api/feedback",
      ],
    },
    sitemap: `${getProductionSiteOrigin()}/sitemap.xml`,
  };
}
