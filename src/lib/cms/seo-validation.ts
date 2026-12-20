import { siteConfig } from "@/lib/site";
import {
  pageMetadataDefaults,
  publicIndexablePages,
  type PublicPageKey,
} from "@/lib/seo";

export type CmsSeoPageKey = "default" | PublicPageKey;
export type CmsSeoMetadataInput = {
  page_key: CmsSeoPageKey;
  title: string;
  description: string;
  canonical_url: string | null;
  open_graph_title: string;
  open_graph_description: string;
  open_graph_image: string | null;
  twitter_card: "summary" | "summary_large_image";
  twitter_title: string;
  twitter_description: string;
  twitter_image: string | null;
  robots_index: boolean;
  robots_follow: boolean;
};

const pageKeys: readonly CmsSeoPageKey[] = [
  "default",
  ...publicIndexablePages.map((page) => page.key),
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, min: number, max: number) {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return cleaned.length >= min && cleaned.length <= max ? cleaned : null;
}

function validateCanonical(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    const localHttp =
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname);
    if (
      (url.protocol !== "https:" && !localHttp) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function validateSocialImage(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("..")) {
    return value;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function getCmsSeoSources(): Record<CmsSeoPageKey, CmsSeoMetadataInput> {
  const pageDefaults = Object.fromEntries(
    publicIndexablePages.map(({ key }) => {
      const metadata = pageMetadataDefaults[key];
      const openGraphTitle =
        key === "home"
          ? metadata.title
          : `${metadata.title} | ${siteConfig.brand.name}`;
      return [
        key,
        {
          page_key: key,
          title: metadata.title,
          description: metadata.description,
          canonical_url: null,
          open_graph_title: openGraphTitle,
          open_graph_description: metadata.description,
          open_graph_image: null,
          twitter_card: "summary_large_image",
          twitter_title: openGraphTitle,
          twitter_description: metadata.description,
          twitter_image: null,
          robots_index: true,
          robots_follow: true,
        },
      ];
    }),
  ) as Record<PublicPageKey, CmsSeoMetadataInput>;
  return {
    default: {
      page_key: "default",
      title: siteConfig.metadata.title,
      description: siteConfig.metadata.description,
      canonical_url: null,
      open_graph_title: siteConfig.metadata.title,
      open_graph_description: siteConfig.metadata.description,
      open_graph_image: null,
      twitter_card: "summary_large_image",
      twitter_title: siteConfig.metadata.title,
      twitter_description: siteConfig.metadata.description,
      twitter_image: null,
      robots_index: true,
      robots_follow: true,
    },
    ...pageDefaults,
  };
}

export function validateCmsSeoMetadata(input: unknown):
  | { success: true; data: CmsSeoMetadataInput }
  | { success: false; error: string } {
  if (!isRecord(input)) return { success: false, error: "invalid_body" };
  const fields = [
    "page_key",
    "title",
    "description",
    "canonical_url",
    "open_graph_title",
    "open_graph_description",
    "open_graph_image",
    "twitter_card",
    "twitter_title",
    "twitter_description",
    "twitter_image",
    "robots_index",
    "robots_follow",
  ];
  if (Object.keys(input).some((key) => !fields.includes(key))) {
    return { success: false, error: "unknown_field" };
  }
  const pageKey =
    typeof input.page_key === "string" &&
    pageKeys.includes(input.page_key as CmsSeoPageKey)
      ? (input.page_key as CmsSeoPageKey)
      : null;
  const title = cleanText(input.title, 1, 160);
  const description = cleanText(input.description, 1, 320);
  const canonicalUrl = validateCanonical(input.canonical_url);
  const openGraphTitle = cleanText(input.open_graph_title, 1, 160);
  const openGraphDescription = cleanText(input.open_graph_description, 1, 320);
  const openGraphImage = validateSocialImage(input.open_graph_image);
  const twitterCard = input.twitter_card ?? "summary_large_image";
  const twitterTitle = cleanText(input.twitter_title ?? input.open_graph_title, 1, 160);
  const twitterDescription = cleanText(
    input.twitter_description ?? input.open_graph_description,
    1,
    320,
  );
  const twitterImage = validateSocialImage(input.twitter_image ?? input.open_graph_image);
  if (
    !pageKey ||
    !title ||
    !description ||
    canonicalUrl === undefined ||
    !openGraphTitle ||
    !openGraphDescription ||
    openGraphImage === undefined ||
    (twitterCard !== "summary" && twitterCard !== "summary_large_image") ||
    !twitterTitle ||
    !twitterDescription ||
    twitterImage === undefined ||
    typeof input.robots_index !== "boolean" ||
    typeof input.robots_follow !== "boolean"
  ) {
    return { success: false, error: "invalid_seo_metadata" };
  }
  return {
    success: true,
    data: {
      page_key: pageKey,
      title,
      description,
      canonical_url: canonicalUrl,
      open_graph_title: openGraphTitle,
      open_graph_description: openGraphDescription,
      open_graph_image: openGraphImage,
      twitter_card: twitterCard,
      twitter_title: twitterTitle,
      twitter_description: twitterDescription,
      twitter_image: twitterImage,
      robots_index: input.robots_index,
      robots_follow: input.robots_follow,
    },
  };
}
