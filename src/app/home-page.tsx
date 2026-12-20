"use client";

import Image from "next/image";
import {
  ArrowUpRight,
  MapPin,
} from "lucide-react";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { ButtonLink } from "@/components/button-link";
import { TypewriterText } from "@/components/typewriter-text";
import { FeedbackSection } from "@/components/feedback-section";
import { AcademicHighlights } from "@/components/academic-highlights";
import { AnnouncementTicker } from "@/components/announcement-ticker";
import { BrandIcon } from "@/components/brand-icon";
import { useLanguage, useTranslations } from "@/components/language-provider";
import { SectionHeading } from "@/components/section-heading";
import { SkillCard } from "@/components/skill-card";
import { SocialLinks } from "@/components/social-links";
import { ProfessionalFocus } from "@/components/professional-focus";
import { ServicesCarousel } from "@/components/services-carousel";
import {
  siteConfig,
  type FeedbackEntry,
  type FeedbackLoadStatus,
} from "@/lib/site";
import type { CmsLocale } from "@/lib/cms/validation";
import type { Messages } from "@/i18n";
import {
  ABOUT_CMS_SKILL_CATEGORIES,
  getCmsTranslation,
  mergeCmsSkillNames,
  type PublicCmsService,
  type PublicCmsSkill,
} from "@/lib/public-cms-content";

type HomePageProps = {
  feedback: readonly FeedbackEntry[];
  feedbackStatus: FeedbackLoadStatus;
  previewTranslations?: Record<CmsLocale, Messages["home"]>;
  cmsServices?: PublicCmsService[] | null;
  cmsSkills?: PublicCmsSkill[] | null;
};

export function HomePage({
  feedback,
  feedbackStatus,
  previewTranslations,
  cmsServices,
  cmsSkills,
}: HomePageProps) {
  const sourceTranslations = useTranslations();
  const { language } = useLanguage();
  const t = previewTranslations
    ? { ...sourceTranslations, home: previewTranslations[language] }
    : sourceTranslations;

  return (
    <div className="page-enter">
      <section className="home-hero content-width" aria-labelledby="home-title">
        <div className="home-hero__copy">
          <p className="eyebrow home-hero__eyebrow">
            <span>{t.home.hero.label}</span>
            <span className="eyebrow-divider" aria-hidden="true" />
            <span>{siteConfig.personal.location}</span>
          </p>
          <h1 className="home-hero__title" id="home-title">
            <TypewriterText
              key={t.home.hero.titlePhrases[0]}
              className="typewriter--headline"
              phrases={t.home.hero.titlePhrases}
              accessibleText={t.home.hero.title}
              reserveWidth={false}
            />
          </h1>
          <p className="home-hero__intro hero-reveal hero-reveal--first">
            {t.home.hero.intro}
          </p>
          <p className="home-hero__supporting hero-reveal hero-reveal--second">
            {t.home.hero.supporting}
          </p>

          <div className="home-hero__role-cycle">
            <span className="home-hero__role-label">
              {t.home.hero.roleLabel}
            </span>
            <TypewriterText
              key={t.typing.phrases[0]}
              phrases={t.typing.phrases}
              accessibleText={t.typing.accessibleText}
            />
          </div>

          <div className="home-hero__actions hero-reveal hero-reveal--third">
            <ButtonLink href="/projects">
              {t.home.hero.viewWork}
              <ArrowUpRight aria-hidden="true" size={16} />
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary">
              {t.home.hero.contact}
            </ButtonLink>
          </div>

          <div className="home-hero__connections hero-reveal">
            <span>{t.home.hero.connect}</span>
            <div className="home-hero__contact-links">
              <a
                className="contact-icon-link contact-icon-link--whatsapp"
                href={`https://wa.me/${siteConfig.contact.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.home.contact.whatsapp}
                title={t.home.contact.whatsapp}
              >
                <BrandIcon icon={faWhatsapp} />
              </a>
              <SocialLinks links={siteConfig.socialLinks} />
            </div>
          </div>
        </div>

        <figure className="home-hero__portrait hero-image-reveal">
          <span className="portrait-orbits" aria-hidden="true">
            <span className="portrait-orbit portrait-orbit--ring" />
          </span>
          <span className="portrait-index" aria-hidden="true">
            {siteConfig.brand.monogram} <span>—</span> 01
          </span>
          <Image
            src="/images/processed/home-hero-transparent.png"
            alt={t.accessibility.portrait.replace(
              "{name}",
              siteConfig.personal.name,
            )}
            width={960}
            height={1280}
            sizes="(max-width: 600px) 72vw, (max-width: 820px) 42vw, (max-width: 1200px) 35vw, 410px"
            priority
          />
          <figcaption>
            <MapPin aria-hidden="true" size={13} />
            <span>{siteConfig.personal.location}</span>
          </figcaption>
          <span className="portrait-rule" aria-hidden="true" />
        </figure>
      </section>

      <AcademicHighlights />
      <AnnouncementTicker />

      <ProfessionalFocus />
      <ServicesCarousel cmsServices={cmsServices} />

      <section
        className="expertise-section content-width"
        aria-labelledby="expertise-title"
      >
        <div className="editorial-section-heading">
          <SectionHeading
            eyebrow={t.home.expertise.eyebrow}
            title={t.home.expertise.title}
            titleId="expertise-title"
            reveal
          />
          <p className="editorial-section-heading__aside" data-reveal>
            {t.home.expertise.description}
          </p>
        </div>
        <div className="expertise-grid">
          {(() => {
            const categories: Array<{
              key: string;
              title: string;
              skills: readonly string[];
            }> = siteConfig.skillCategories.map((category) => {
              return {
                key: category.key,
                title: t.skills.categories[category.key],
                skills: mergeCmsSkillNames(
                  cmsSkills ?? null,
                  category.key,
                  category.skills,
                  (skill) =>
                    getCmsTranslation(
                      skill.translations,
                      language as CmsLocale,
                      "locale",
                    )?.name ?? null,
                ),
              };
            });
            const knownCategories = new Set<string>(
              [
                ...siteConfig.skillCategories.map((category) => category.key),
                ...Object.values(ABOUT_CMS_SKILL_CATEGORIES),
              ],
            );
            const unknownGroups = new Map<string, string[]>();
            cmsSkills?.forEach((skill) => {
              if (knownCategories.has(skill.category)) return;
              const name = getCmsTranslation(
                skill.translations,
                language as CmsLocale,
                "locale",
              )?.name;
              if (!name) return;
              unknownGroups.set(
                skill.category,
                [...(unknownGroups.get(skill.category) ?? []), name],
              );
            });
            unknownGroups.forEach((skills, category) => {
              categories.push({
                key: `tools-${category}`,
                title: category,
                skills,
              });
            });
            return categories;
          })().map((category) => (
            <SkillCard
              key={category.key}
              category={category.key}
              title={category.title}
              skills={category.skills}
            />
          ))}
        </div>
      </section>

      <section className="about-preview content-width" aria-labelledby="about-title">
        <div className="about-preview__copy" data-reveal>
          <SectionHeading
            eyebrow={t.home.aboutPreview.eyebrow}
            title={t.home.aboutPreview.title}
            titleId="about-title"
          />
          <p>{t.home.aboutPreview.description}</p>
          <ButtonLink href="/about" variant="secondary">
            {t.home.aboutPreview.readMore}
            <ArrowUpRight aria-hidden="true" size={15} />
          </ButtonLink>
        </div>
        <div className="about-preview__note" data-reveal>
          <span className="about-preview__mark" aria-hidden="true">
            MS<span>.</span>
          </span>
          <p>
            <MapPin aria-hidden="true" size={14} />
            {siteConfig.personal.location}
          </p>
          <span>{t.roles.softwareEngineer}</span>
        </div>
      </section>

      <FeedbackSection feedback={feedback} status={feedbackStatus} />

      <section
        className="contact-cta content-width"
        aria-labelledby="contact-title"
      >
        <div className="contact-cta__copy" data-reveal>
          <p className="eyebrow">{t.home.contact.eyebrow}</p>
          <h2 id="contact-title">{t.home.contact.title}</h2>
          <p>{t.home.contact.description}</p>
        </div>
        <div className="contact-cta__actions" data-reveal>
          <ButtonLink href="/contact">
            {t.home.contact.action}
            <ArrowUpRight aria-hidden="true" size={16} />
          </ButtonLink>
          <a
            className="button-link button-link--secondary"
            href={`https://wa.me/${siteConfig.contact.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <BrandIcon
              className="brand-icon--compact"
              icon={faWhatsapp}
            />
            {t.home.contact.whatsapp}
          </a>
        </div>
      </section>
    </div>
  );
}
