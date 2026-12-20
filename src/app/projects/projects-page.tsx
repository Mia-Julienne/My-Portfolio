"use client";

import { SectionHeading } from "@/components/section-heading";
import { useTranslations } from "@/components/language-provider";
import { ProjectCard } from "@/components/project-card";
import { siteConfig } from "@/lib/site";
import { useLanguage } from "@/components/language-provider";
import {
  getCmsProjectSlug,
  getCmsTranslation,
  type PublicCmsProject,
} from "@/lib/public-cms-content";
import type { Project } from "@/lib/site";
import type { CmsLocale } from "@/lib/cms/validation";

export function ProjectsPageContent({
  cmsProjects,
}: {
  cmsProjects: PublicCmsProject[] | null;
}) {
  const t = useTranslations();
  const { language } = useLanguage();
  const cmsProjectList = cmsProjects ?? [];
  const cmsBySlug = new Map(cmsProjectList.map((cms) => [cms.slug, cms]));
  const cmsRendered: Project[] = cmsProjectList.map((cms, index) => {
    const translation = getCmsTranslation(
      cms.translations,
      language as CmsLocale,
      "locale",
    );
    const coverRelation = cms.media.find((item) => item.media_role === "cover");
    const cover = coverRelation?.asset;
    const coverTranslation = getCmsTranslation(
      coverRelation?.translations ?? [],
      language as CmsLocale,
      "locale",
    );
    const fallback = siteConfig.projects.find(
      (item) => getCmsProjectSlug(item.slug) === cms.slug,
    );
    const staticCopy = fallback
      ? t.projects.items[fallback.slug as keyof typeof t.projects.items]
      : null;
    const fallbackScreenshot: Project["screenshot"] =
      fallback && "screenshot" in fallback
        ? (fallback.screenshot as Project["screenshot"])
        : undefined;
    const name = translation?.name ?? fallback?.name ?? cms.slug;

    return {
      slug: fallback?.slug ?? cms.slug,
      name,
      statusStyle: cms.live_url ? "live" : fallback?.statusStyle ?? "neutral",
      layout: cms.is_featured
        ? "featured"
        : fallback?.layout ?? (index % 2 === 0 ? "standard" : "narrow"),
      featured: cms.is_featured,
      technologies:
        cms.technologies.length
          ? cms.technologies
          : fallback?.technologies ?? [],
      liveUrl: cms.live_url ?? fallback?.liveUrl,
      repositoryUrl: cms.repository_url ?? undefined,
      screenshot: cover?.preview_url
        ? {
            src: cover.preview_url,
            alt: coverTranslation?.alt_text ||
              translation?.name ||
              name,
            width: typeof cover.width === "number" ? cover.width : 1200,
            height: typeof cover.height === "number" ? cover.height : 750,
          }
        : fallbackScreenshot,
      cmsCopy: {
        name,
        platform: translation?.platform ?? staticCopy?.platform ?? "",
        status: translation?.status_label ??
          staticCopy?.status ??
          t.projects.status.neutral,
        description: translation?.description ??
          staticCopy?.description ??
          "",
        detail: translation?.details ?? staticCopy?.detail ?? "",
      },
    };
  });

  const fallbackProjects: Project[] = siteConfig.projects
    .filter((fallback) => !cmsBySlug.has(getCmsProjectSlug(fallback.slug)))
    .map((fallback) => fallback);
  const projects: Project[] = cmsProjects === null
    ? [...siteConfig.projects]
    : [...cmsRendered, ...fallbackProjects];

  return (
    <section className="projects-page content-width page-enter">
      <div className="projects-page__heading">
        <SectionHeading
          eyebrow={t.pages.projects.eyebrow}
          title={t.pages.projects.title}
          description={t.pages.projects.description}
          level={1}
          motion="words"
        />
        <span className="projects-page__index" aria-hidden="true">
          01 <span>—</span>           {String(projects.length).padStart(2, "0")}
        </span>
      </div>
      <div className="project-grid project-grid--page">
        {projects.map((project, index) => (
          <ProjectCard key={project.slug} project={project} index={index} />
        ))}
      </div>
    </section>
  );
}
