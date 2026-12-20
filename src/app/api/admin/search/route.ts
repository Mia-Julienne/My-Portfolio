import { NextRequest, NextResponse } from "next/server";
import {
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { listCmsContactMessages } from "@/lib/cms/contact-repository";
import { listCmsCareerGalleryItems } from "@/lib/cms/gallery-repository";
import {
  listCmsJourneyEntries,
  listCmsProjects,
  listCmsServices,
  listCmsSkills,
  type CmsJourneyRow,
  type CmsJourneyTranslationRow,
  type CmsProjectRow,
  type CmsProjectTranslationRow,
  type CmsServiceRow,
  type CmsServiceTranslationRow,
  type CmsSkillRow,
  type CmsSkillTranslationRow,
} from "@/lib/cms/repository";

export const runtime = "nodejs";

type SearchResult = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  href: string;
};

function matches(query: string, values: unknown[]) {
  const text = values.filter((value) => typeof value === "string").join(" ").toLocaleLowerCase();
  return text.includes(query);
}

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;

  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  const query = rawQuery
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} @.+-]/gu, "")
    .trim()
    .slice(0, 100)
    .toLocaleLowerCase();
  if (query.length < 2) {
    return NextResponse.json({ results: [], sourceErrors: [] });
  }

  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  const results: SearchResult[] = [];
  const sourceErrors: string[] = [];
  const sources = await Promise.allSettled([
    listCmsProjects(service.client),
    listCmsServices(service.client),
    listCmsSkills(service.client),
    listCmsJourneyEntries(service.client),
    listCmsCareerGalleryItems(service.client),
    listCmsContactMessages(service.client, { search: rawQuery, page: 1, pageSize: 10 }),
    service.client
      .from("portfolio_feedback")
      .select("id,name,message,approval_status,created_at")
      .or(`name.ilike.%${query}%,message.ilike.%${query}%`)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const sourceNames = [
    "Projects",
    "Services",
    "Skills",
    "About, education and achievements",
    "Career gallery",
    "Contact messages",
    "Feedback",
  ];
  sources.forEach((source, index) => {
    if (source.status === "rejected") sourceErrors.push(sourceNames[index]);
  });

  const projects = sources[0];
  if (projects.status === "fulfilled") {
    const projectRows = projects.value as Array<CmsProjectRow & { translations: CmsProjectTranslationRow[] }>;
    for (const project of projectRows) {
      const translations = project.translations;
      const translation = translations.find((item) => item.locale === "en") ?? translations[0];
      if (matches(query, [project.slug, project.category, project.technologies?.join(" "), ...translations.flatMap((item) => [item.name, item.description])])) {
        results.push({
          id: project.id,
          kind: "Project",
          title: translation?.name ?? project.slug,
          detail: project.publication_status,
          href: `/admin/projects?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  const services = sources[1];
  if (services.status === "fulfilled") {
    const serviceRows = services.value as Array<CmsServiceRow & { translations: CmsServiceTranslationRow[] }>;
    for (const serviceItem of serviceRows) {
      const translation = serviceItem.translations.find((item) => item.locale === "en") ?? serviceItem.translations[0];
      if (matches(query, [serviceItem.slug, ...serviceItem.translations.flatMap((item) => [item.title, item.description])])) {
        results.push({
          id: serviceItem.id,
          kind: "Service",
          title: translation?.title ?? serviceItem.slug,
          detail: serviceItem.publication_status,
          href: `/admin/services?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  const skills = sources[2];
  if (skills.status === "fulfilled") {
    const skillRows = skills.value as Array<CmsSkillRow & { translations: CmsSkillTranslationRow[] }>;
    for (const skill of skillRows) {
      const translation = skill.translations.find((item) => item.locale === "en") ?? skill.translations[0];
      if (matches(query, [skill.slug, skill.category, ...skill.translations.map((item) => item.name)])) {
        results.push({
          id: skill.id,
          kind: "Skill",
          title: translation?.name ?? skill.slug,
          detail: skill.category,
          href: `/admin/skills?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  const journey = sources[3];
  if (journey.status === "fulfilled") {
    const journeyRows = journey.value as Array<CmsJourneyRow & { translations: CmsJourneyTranslationRow[] }>;
    for (const entry of journeyRows) {
      const translation = entry.translations.find((item) => item.locale === "en") ?? entry.translations[0];
      if (matches(query, [entry.entry_type, entry.organization, ...entry.translations.flatMap((item) => [item.title, item.description])])) {
        const group = ["education", "experience", "internship"].includes(entry.entry_type) ? "about" : "achievements";
        results.push({
          id: entry.id,
          kind: entry.entry_type,
          title: translation?.title ?? entry.entry_type,
          detail: entry.publication_status,
          href: `/admin/${group}?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  const gallery = sources[4];
  if (gallery.status === "fulfilled") {
    for (const item of gallery.value) {
      if (matches(query, [item.category, item.location, ...item.translations.flatMap((translation) => [translation.title, translation.caption, translation.description])])) {
        const translation = item.translations.find((entry) => entry.locale === "en") ?? item.translations[0];
        results.push({
          id: item.id,
          kind: "Gallery",
          title: translation?.title ?? item.category,
          detail: item.publication_status,
          href: `/admin/gallery?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  const contacts = sources[5];
  if (contacts.status === "fulfilled") {
    for (const message of contacts.value.messages) {
      results.push({
        id: message.id,
        kind: "Contact message",
        title: message.sender_name,
        detail: message.message.slice(0, 120),
        href: `/admin/messages?q=${encodeURIComponent(rawQuery)}`,
      });
    }
  }

  const feedback = sources[6];
  if (feedback.status === "fulfilled") {
    if (feedback.value.error) {
      sourceErrors.push("Feedback");
    } else {
      for (const item of feedback.value.data ?? []) {
        results.push({
          id: item.id,
          kind: "Feedback",
          title: item.name,
          detail: item.message.slice(0, 120),
          href: `/admin/feedback?q=${encodeURIComponent(rawQuery)}`,
        });
      }
    }
  }

  return NextResponse.json(
    { results: results.slice(0, 50), sourceErrors: [...new Set(sourceErrors)] },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
