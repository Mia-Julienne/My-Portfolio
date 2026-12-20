"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { JourneyTimeline } from "@/components/journey-timeline";
import { SectionHeading } from "@/components/section-heading";
import { TypewriterText } from "@/components/typewriter-text";
import { useTranslations } from "@/components/language-provider";
import {
  SkillsCarousel,
  type SkillsCarouselGroup,
} from "@/components/skills-carousel";
import { SocialLinks } from "@/components/social-links";
import { siteConfig } from "@/lib/site";
import { useLanguage } from "@/components/language-provider";
import {
  ABOUT_CMS_SKILL_CATEGORIES,
  getCmsProjectSlug,
  getCmsTranslation,
  mergeCmsSkillNames,
  type PublicCmsAbout,
  type PublicCmsJourney,
  type PublicCmsProject,
  type PublicCmsSkill,
} from "@/lib/public-cms-content";
import {
  STATIC_CMS_EXPERIENCE_IDS,
  STATIC_CMS_JOURNEY_IDS,
  STATIC_CMS_TIMELINE_IDS,
} from "@/lib/cms/static-import-ids";
import type { CmsLocale } from "@/lib/cms/validation";

export function AboutPageContent({
  careerGallery,
  cmsJourney,
  cmsSkills,
  cmsProjects,
  cmsAbout,
}: {
  careerGallery: ReactNode;
  cmsJourney: PublicCmsJourney[] | null;
  cmsSkills: PublicCmsSkill[] | null;
  cmsProjects: PublicCmsProject[] | null;
  cmsAbout: PublicCmsAbout | null;
}) {
  const t = useTranslations();
  const { language } = useLanguage();
  const staticExperienceSources = [
    { key: "techSquad", id: STATIC_CMS_JOURNEY_IDS.techSquad },
    { key: "vishiHoldings", id: STATIC_CMS_JOURNEY_IDS.vishiHoldings },
    { key: "pefscom", id: STATIC_CMS_JOURNEY_IDS.pefscom },
  ] as const;
  const cmsJourneyById = new Map<string, PublicCmsJourney>(
    (cmsJourney ?? []).map((entry) => [entry.id, entry]),
  );
  const experienceItems = [
    ...staticExperienceSources.map(({ key, id }) => {
      const fallback = t.pages.about.experience.items[key];
      const entry = cmsJourneyById.get(id);
      if (!entry) return { key: id, ...fallback };
      const translation = getCmsTranslation(
        entry.translations,
        language as CmsLocale,
        "locale",
      );
      return {
        key: id,
        company: entry.organization ?? fallback.company,
        role: translation?.title ?? fallback.role,
        period: translation?.date_label ?? fallback.period,
        details: translation
          ? translation.description.split(/\r?\n/).filter(Boolean)
          : fallback.details,
      };
    }),
    ...(cmsJourney ?? [])
      .filter(
        (entry) =>
          (entry.entry_type === "experience" || entry.entry_type === "internship") &&
          !STATIC_CMS_EXPERIENCE_IDS.has(entry.id) &&
          !STATIC_CMS_TIMELINE_IDS.has(entry.id),
      )
      .map((entry) => {
        const translation = getCmsTranslation(
          entry.translations,
          language as CmsLocale,
          "locale",
        );
        return {
          key: entry.id,
          company: entry.organization ?? translation?.title ?? "",
          role: translation?.title ?? "",
          period: translation?.date_label ?? "",
          details: translation?.description.split(/\r?\n/).filter(Boolean) ?? [],
        };
      }),
  ];
  const capabilityGroups: SkillsCarouselGroup[] = [
    {
      key: "ways",
      title: t.pages.about.capabilities.softSkillsLabel,
      description: t.pages.about.capabilities.softSkillsDescription,
      items: t.pages.about.capabilities.softSkills,
    },
    {
      key: "design",
      title: t.pages.about.capabilities.creativeLabel,
      description: t.pages.about.capabilities.creativeDescription,
      items: t.pages.about.capabilities.creativeItems,
    },
    {
      key: "tools",
      title: t.pages.about.capabilities.toolsLabel,
      description: t.pages.about.capabilities.toolsDescription,
      items: t.pages.about.capabilities.toolItems,
    },
    {
      key: "ai",
      title: t.pages.about.capabilities.aiLabel,
      description: t.pages.about.capabilities.aiDescription,
      items: t.pages.about.capabilities.aiTools,
    },
    {
      key: "languages",
      title: t.pages.about.capabilities.languagesLabel,
      description: t.pages.about.capabilities.languagesDescription,
      items: t.pages.about.capabilities.languages,
    },
  ].map((group) => ({
    ...group,
    items: mergeCmsSkillNames(
      cmsSkills,
      ABOUT_CMS_SKILL_CATEGORIES[group.key as keyof typeof ABOUT_CMS_SKILL_CATEGORIES],
      group.items,
      (skill) =>
        getCmsTranslation(
          skill.translations,
          language as CmsLocale,
          "locale",
        )?.name ?? null,
    ),
  }));

  const knownCapabilityKeys = new Set<string>(
    [
      ...siteConfig.skillCategories.map((category) => category.key),
      ...Object.values(ABOUT_CMS_SKILL_CATEGORIES),
    ],
  );
  const unknownCmsSkills = new Map<string, string[]>();
  cmsSkills?.forEach((skill) => {
    if (knownCapabilityKeys.has(skill.category)) return;
    const name = getCmsTranslation(
      skill.translations,
      language as CmsLocale,
      "locale",
    )?.name;
    if (name) {
      unknownCmsSkills.set(
        skill.category,
        [...(unknownCmsSkills.get(skill.category) ?? []), name],
      );
    }
  });
  unknownCmsSkills.forEach((items, category) => {
    capabilityGroups.push({
      key: "tools",
      title: category,
      description: "",
      items,
    });
  });

  const roles = [
    t.roles.softwareEngineer,
    t.roles.fullStack,
    t.roles.webMobile,
    t.roles.graphicDesign,
  ];
  const aboutTranslation =
    cmsAbout?.publication_status === "published" && cmsAbout.is_visible
      ? cmsAbout.translations.find(
          (translation) => translation.locale === language,
        ) ??
        cmsAbout.translations.find(
          (translation) => translation.locale === "en",
        ) ??
        cmsAbout.translations[0] ??
        null
      : null;
  const aboutIntro =
    aboutTranslation?.content.introduction ?? t.pages.about.intro;
  const aboutBiography =
    aboutTranslation?.content.biography ?? t.pages.about.profile.description;
  const cmsProjectsBySlug = new Map(
    (cmsProjects ?? []).map((project) => [project.slug, project]),
  );

  return (
    <div className="page-enter">
      <section className="about-page content-width" aria-labelledby="about-title">
        <div className="about-page__copy">
          <SectionHeading
            eyebrow={t.pages.about.eyebrow}
            title={t.pages.about.title}
            titleId="about-title"
            level={1}
            motion="words"
          />
          <p className="about-page__intro">{aboutIntro}</p>
          <p className="about-page__typing">
            <TypewriterText
              key={t.typing.phrases[0]}
              phrases={t.typing.phrases}
              accessibleText={t.typing.accessibleText}
            />
          </p>
          <ul className="about-page__roles" aria-label={t.pages.about.rolesLabel}>
            {roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <p className="about-page__location">
            <MapPin aria-hidden="true" size={15} />
            {t.pages.about.location}
          </p>
          <div className="about-page__actions">
            <ButtonLink href="/projects">
              {t.nav.projects}
              <ArrowUpRight aria-hidden="true" size={15} />
            </ButtonLink>
            <ButtonLink
              href="/documents/Emma-Bidmia-CV.pdf"
              variant="secondary"
              download
            >
              {t.pages.about.cv}
            </ButtonLink>
          </div>
        </div>
        <figure className="about-page__portrait">
          <span className="portrait-orbits portrait-orbits--about" aria-hidden="true">
            <span className="portrait-orbit portrait-orbit--ring" />
          </span>
          <span className="portrait-index" aria-hidden="true">
            {siteConfig.brand.monogram} <span>—</span> 02
          </span>
          <Image
            src="/images/processed/about-hero-transparent.png"
            alt={t.accessibility.portrait.replace(
              "{name}",
              siteConfig.personal.name,
            )}
            width={1124}
            height={1280}
            sizes="(max-width: 760px) 78vw, (max-width: 1100px) 38vw, 390px"
          />
          <figcaption>{siteConfig.personal.location}</figcaption>
        </figure>
      </section>

      <JourneyTimeline cmsJourney={cmsJourney} />
      {careerGallery}

      <section
        className="about-profile content-width"
        aria-labelledby="about-profile-title"
      >
        <SectionHeading
          eyebrow={t.pages.about.profile.eyebrow}
          title={t.pages.about.profile.title}
          titleId="about-profile-title"
          motion="words"
        />
        <div className="about-profile__copy">
          <p>{aboutBiography}</p>
          <p className="about-profile__fund">
            {t.pages.about.profile.employmentFund}
          </p>
          <SocialLinks links={siteConfig.socialLinks} />
        </div>
      </section>

      <section
        className="about-experience content-width"
        aria-labelledby="about-experience-title"
      >
        <SectionHeading
          eyebrow={t.pages.about.experience.eyebrow}
          title={t.pages.about.experience.title}
          titleId="about-experience-title"
          motion="words"
        />
        <div className="about-experience__grid">
          {experienceItems.map((item, index) => (
            <article
              className={`about-experience__card${index === 0 ? " about-experience__card--lead" : ""}`}
              data-reveal
              key={item.key}
            >
              <p className="about-experience__period">{item.period}</p>
              <h3>{item.role}</h3>
              <p className="about-experience__company">{item.company}</p>
              <ul>
                {item.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section
        className="about-capabilities content-width"
        aria-labelledby="about-capabilities-title"
      >
        <SectionHeading
          eyebrow={t.pages.about.capabilities.eyebrow}
          title={t.pages.about.capabilities.title}
          titleId="about-capabilities-title"
          motion="words"
        />
        <SkillsCarousel
          groups={capabilityGroups}
          regionLabel={t.pages.about.capabilities.carouselLabel}
          previousLabel={t.pages.about.capabilities.previous}
          nextLabel={t.pages.about.capabilities.next}
        />
        <aside className="about-study-note" data-reveal>
          <h3>{t.pages.about.capabilities.studyLabel}</h3>
          <p>{t.pages.about.capabilities.studyDescription}</p>
        </aside>
      </section>

      <section
        className="about-work content-width"
        aria-labelledby="about-work-title"
      >
        <div className="about-work__heading">
          <SectionHeading
            eyebrow={t.home.selectedWork.eyebrow}
            title={t.pages.about.workTitle}
            titleId="about-work-title"
            motion="words"
          />
          <p>{t.pages.about.workIntro}</p>
        </div>
        <ol className="about-work__list">
          {siteConfig.projects.slice(0, 3).map((project, index) => {
            const cmsProject = cmsProjectsBySlug.get(
              getCmsProjectSlug(project.slug),
            );
            const translation = cmsProject
              ? getCmsTranslation(
                  cmsProject.translations,
                  language as CmsLocale,
                  "locale",
                )
              : null;
            const title =
              translation?.name ??
              t.projects.items[
                project.slug as keyof typeof t.projects.items
              ].name;
            return (
              <li key={project.slug}>
                <span aria-hidden="true">0{index + 1}</span>
                <strong>{title}</strong>
                <Link
                  href="/projects"
                  aria-label={`${t.nav.projects}: ${title}`}
                >
                  <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
