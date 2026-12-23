import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";

export type PublicPageKey =
  | "home"
  | "about"
  | "projects"
  | "contact"
  | "feedback";

export const publicIndexablePages = [
  { key: "home", path: "/", priority: 1 },
  { key: "about", path: "/about", priority: 0.8 },
  { key: "projects", path: "/projects", priority: 0.9 },
  { key: "contact", path: "/contact", priority: 0.7 },
  { key: "feedback", path: "/feedback", priority: 0.5 },
] as const satisfies readonly {
  key: PublicPageKey;
  path: string;
  priority: number;
}[];

export const pageMetadataDefaults: Record<
  PublicPageKey,
  { title: string; description: string }
> = {
  home: {
    title: siteConfig.metadata.title,
    description: siteConfig.metadata.description,
  },
  about: {
    title: "About Emma Bidmia | Software Engineer",
    description:
      "Learn about Emma Bidmia's software engineering education, development experience, full-stack skills, projects, and creative work in Douala, Cameroon.",
  },
  projects: {
    title: "Software & Web Projects",
    description:
      "Explore Emma Bidmia's software projects, including KORA exam software, Dainty Bloom, TechSquad Cameroon, Dayra, and other web and mobile work.",
  },
  contact: {
    title: "Contact Emma Bidmia | Web Development",
    description:
      "Contact Emma Bidmia in Douala, Cameroon, about full-stack software engineering, website or mobile app development, management systems, or design work.",
  },
  feedback: {
    title: "Portfolio Feedback",
    description:
      "Share feedback about Emma Bidmia's portfolio or working together. Submissions are reviewed before approved feedback appears publicly.",
  },
};

export function getSiteOrigin(
  configuredUrl: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
) {
  if (configuredUrl === null) return null;

  const value = configuredUrl?.trim();
  if (!value) return siteConfig.siteUrl;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute URL.");
  }

  const isLocalHttp =
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");

  if (
    (url.protocol !== "https:" && !isLocalHttp) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL must be an HTTPS origin without a path, query, or credentials.",
    );
  }

  if (isLocalHttp) {
    return siteConfig.siteUrl;
  }

  return url.origin;
}

export function getProductionSiteOrigin(
  configuredUrl: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
) {
  return getSiteOrigin(configuredUrl) ?? siteConfig.siteUrl;
}

export function createPageMetadata(
  key: PublicPageKey,
  configuredUrl?: string | null,
): Metadata {
  const page = pageMetadataDefaults[key];
  const origin = getSiteOrigin(configuredUrl);
  const path = publicIndexablePages.find((item) => item.key === key)?.path;
  if (!path) throw new Error(`Missing public route metadata for "${key}".`);

  const canonical = origin ? new URL(path, origin).toString() : undefined;
  const imageUrl = origin
    ? new URL("/api/seo-image", origin).toString()
    : undefined;
  const socialTitle =
    key === "home"
      ? page.title
      : `${page.title} | ${siteConfig.brand.name}`;
  const image = imageUrl
    ? {
        url: imageUrl,
        width: 1200,
        height: 630,
        alt: `${siteConfig.brand.name} portfolio for ${siteConfig.personal.name}`,
      }
    : undefined;

  return {
    title:
      key === "home" ? { absolute: page.title } : page.title,
    description: page.description,
    ...(canonical ? { alternates: { canonical } } : {}),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      siteName: siteConfig.brand.name,
      title: socialTitle,
      description: page.description,
      locale: "en_US",
      ...(canonical ? { url: canonical } : {}),
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: page.description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
