"use client";

import {
  BriefcaseBusiness,
  Code2,
  GraduationCap,
  Trophy,
} from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { useTranslations } from "@/components/language-provider";
import { useLanguage } from "@/components/language-provider";
import { getCmsTranslation, type PublicCmsJourney } from "@/lib/public-cms-content";
import {
  STATIC_CMS_JOURNEY_IDS,
  STATIC_CMS_TIMELINE_IDS,
} from "@/lib/cms/static-import-ids";
import type { CmsLocale } from "@/lib/cms/validation";

const milestones = [
  { key: "university", kind: "education", Icon: GraduationCap },
  { key: "hnd", kind: "project", Icon: Code2 },
  { key: "kamiHackathon", kind: "hackathon", Icon: Trophy },
  { key: "btech", kind: "education", Icon: GraduationCap },
  { key: "loopingBinary", kind: "development", Icon: BriefcaseBusiness },
] as const;

const staticJourneyIds: Record<
  (typeof milestones)[number]["key"],
  string
> = {
  university: STATIC_CMS_JOURNEY_IDS.university,
  hnd: STATIC_CMS_JOURNEY_IDS.hnd,
  kamiHackathon: STATIC_CMS_JOURNEY_IDS.kamiHackathon,
  btech: STATIC_CMS_JOURNEY_IDS.btech,
  loopingBinary: STATIC_CMS_JOURNEY_IDS.loopingBinary,
};

export function JourneyTimeline({
  cmsJourney,
}: {
  cmsJourney?: PublicCmsJourney[] | null;
}) {
  const t = useTranslations();
  const { language } = useLanguage();
  const journey = t.pages.about.journey;
  const cmsMilestones = (cmsJourney ?? [])
    .filter(
      (entry) =>
        STATIC_CMS_TIMELINE_IDS.has(entry.id) ||
        (entry.entry_type !== "experience" && entry.entry_type !== "internship"),
    )
    .map((entry) => {
    const translation = getCmsTranslation(
      entry.translations,
      language as CmsLocale,
      "locale",
    );
    const kind =
      entry.entry_type === "education"
        ? "education"
        : entry.entry_type === "hackathon" ||
            entry.entry_type === "achievement" ||
            entry.entry_type === "award"
          ? "hackathon"
          : "development";
    const category =
      kind === "education"
        ? journey.categories.education
        : kind === "hackathon"
          ? journey.categories.hackathon
          : journey.categories.project;
    return {
      key: `cms-${entry.id}`,
      kind,
      Icon: kind === "education"
        ? GraduationCap
        : kind === "hackathon"
          ? Trophy
          : BriefcaseBusiness,
      date: translation?.date_label ||
        (entry.start_date
          ? entry.start_date.slice(0, 4)
          : ""),
      category,
      title: translation?.title || entry.organization || t.pages.about.journey.title,
      summary: translation?.description || "",
      details: translation?.description || "",
      cms: true,
      id: entry.id,
      sortOrder: entry.sort_order,
    };
  });
  const cmsMilestonesById = new Map<string, (typeof cmsMilestones)[number]>(
    cmsMilestones.map((entry) => [entry.id, entry]),
  );
  const staticMilestones = milestones.map(({ key, kind, Icon }, index) => {
    const item = journey.items[key];
    const cmsEntry = cmsMilestonesById.get(staticJourneyIds[key]);
    if (cmsEntry) return cmsEntry;
    return {
      key,
      kind,
      Icon,
      date: item.date,
      category: journey.categories[kind],
      title: item.title,
      summary: item.summary,
      details: item.details,
      cms: false,
      id: staticJourneyIds[key],
      sortOrder: index,
    };
  });
  const additionalCmsMilestones = cmsMilestones.filter(
    (entry) => !STATIC_CMS_TIMELINE_IDS.has(entry.id),
  );
  const renderedMilestones =
    cmsJourney === null
      ? staticMilestones
      : [...staticMilestones, ...additionalCmsMilestones].sort(
          (left, right) => left.sortOrder - right.sortOrder,
        );

  return (
    <section className="journey-section content-width" aria-labelledby="journey-title">
      <div className="journey-section__heading">
        <SectionHeading
          eyebrow={journey.eyebrow}
          title={journey.title}
          titleId="journey-title"
          description={journey.description}
        />
        <p className="journey-section__progression">{journey.progression}</p>
      </div>

      <ol className="journey-timeline">
        {renderedMilestones.map((item) => {
          const { key, kind, Icon } = item;

          return (
            <li
              className={`journey-node journey-node--${kind}`}
              data-reveal
              key={key}
            >
              <span className="journey-node__icon" aria-hidden="true">
                <Icon size={17} strokeWidth={1.7} />
              </span>
              <details className="journey-card">
                <summary>
                  <span className="journey-card__date">{item.date}</span>
                  <span className="journey-card__category">
                    {item.category}
                  </span>
                  <strong>{item.title}</strong>
                  <span className="journey-card__summary">{item.summary}</span>
                  <span className="journey-card__toggle" aria-hidden="true">
                    +
                  </span>
                </summary>
                <div className="journey-card__details">
                  <p>{item.details}</p>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
