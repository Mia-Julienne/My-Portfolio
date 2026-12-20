import { createHash } from "node:crypto";
import { languages, messages, type Language } from "@/i18n";
import {
  CMS_LOCALES,
  type CmsJourneyType,
  type CmsProjectType,
} from "@/lib/cms/validation";
import { STATIC_CMS_JOURNEY_IDS } from "@/lib/cms/static-import-ids";
import {
  ABOUT_CMS_SKILL_CATEGORIES,
  getCmsProjectSlug,
  getCmsSkillSlug,
} from "@/lib/public-cms-content";
import { serviceCatalogKeys, siteConfig } from "@/lib/site";

const uuidNamespace = Buffer.from(
  "7c3d276c09cf5d5a9c704396f710e5b3",
  "hex",
);

function stableUuid(name: string) {
  const bytes = createHash("sha1")
    .update(Buffer.concat([uuidNamespace, Buffer.from(name)]))
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const projectTypes: Record<string, CmsProjectType> = {
  kora: "software_system",
  daintyBloom: "website",
  techSquad: "website",
  bankIn10Mb: "mobile_application",
  enviroGuard: "collaborative_project",
  internify: "software_system",
  dayra: "website",
  personalProjects: "personal_collection",
};

const skillIcons: Record<string, string> = {
  React: "react",
  "Next.js": "nextdotjs",
  HTML: "html5",
  CSS: "css3",
  "Tailwind CSS": "tailwindcss",
  "Node.js": "nodedotjs",
  "Express.js": "express",
  MongoDB: "mongodb",
  PostgreSQL: "postgresql",
  TypeScript: "typescript",
  JavaScript: "javascript",
  "C#": "csharp",
  Flutter: "flutter",
  Figma: "figma",
  Git: "git",
  GitHub: "github",
  Canva: "canva",
  Blender: "blender",
  Stripe: "stripe",
  Ollama: "ollama",
};

const aboutSkillSources = [
  { field: "softSkills", category: ABOUT_CMS_SKILL_CATEGORIES.ways },
  { field: "creativeItems", category: ABOUT_CMS_SKILL_CATEGORIES.design },
  { field: "toolItems", category: ABOUT_CMS_SKILL_CATEGORIES.tools },
  { field: "aiTools", category: ABOUT_CMS_SKILL_CATEGORIES.ai },
  { field: "languages", category: ABOUT_CMS_SKILL_CATEGORIES.languages },
] as const;

type StaticSkill = {
  id: string;
  slug: string;
  category: string;
  icon_key: string | null;
  proficiency_label: null;
  publication_status: "published";
  sort_order: number;
  translations: Array<{
    locale: Language;
    name: string;
    description: string;
  }>;
};

const timelineSources: Array<{
  key: keyof typeof messages.en.pages.about.journey.items;
  id: string;
  entryType: CmsJourneyType;
  organization: string | null;
}> = [
  {
    key: "university",
    id: STATIC_CMS_JOURNEY_IDS.university,
    entryType: "education",
    organization: null,
  },
  {
    key: "hnd",
    id: STATIC_CMS_JOURNEY_IDS.hnd,
    entryType: "milestone",
    organization: "VISHI Higher Institute",
  },
  {
    key: "kamiHackathon",
    id: STATIC_CMS_JOURNEY_IDS.kamiHackathon,
    entryType: "hackathon",
    organization: "CAMIHACK 2026",
  },
  {
    key: "btech",
    id: STATIC_CMS_JOURNEY_IDS.btech,
    entryType: "education",
    organization: "VISHI Higher Institute",
  },
  {
    key: "loopingBinary",
    id: STATIC_CMS_JOURNEY_IDS.loopingBinary,
    entryType: "experience",
    organization: "Looping Binary Company",
  },
];

const experienceSources = [
  {
    key: "techSquad",
    id: STATIC_CMS_JOURNEY_IDS.techSquad,
    entryType: "experience",
  },
  {
    key: "vishiHoldings",
    id: STATIC_CMS_JOURNEY_IDS.vishiHoldings,
    entryType: "internship",
  },
  {
    key: "pefscom",
    id: STATIC_CMS_JOURNEY_IDS.pefscom,
    entryType: "internship",
  },
] as const satisfies ReadonlyArray<{
  key: keyof typeof messages.en.pages.about.experience.items;
  id: string;
  entryType: CmsJourneyType;
}>;

export function buildStaticCmsImportRows() {
  if (CMS_LOCALES.join(",") !== languages.join(",")) {
    throw new Error("CMS and portfolio locale lists do not match.");
  }

  const projects = siteConfig.projects.map((project, index) => {
    const slug = getCmsProjectSlug(project.slug);
    const projectKey = project.slug as keyof typeof messages.en.projects.items;
    return {
      id: stableUuid(`mias-static-cms:project:${slug}`),
      slug,
      project_type: projectTypes[project.slug],
      publication_status: "published" as const,
      is_featured: project.featured,
      show_on_home: false,
      sort_order: index,
      category: null,
      completion_date: null,
      live_url: project.liveUrl ?? null,
      repository_url: null,
      technologies: [...(project.technologies ?? [])],
      translations: languages.map((locale) => {
        const translation = messages[locale].projects.items[projectKey];
        return {
          locale,
          name: translation.name,
          platform: translation.platform,
          status_label: translation.status,
          description: translation.description,
          details: translation.detail,
          challenges: [],
          solutions: [],
          outcomes: [],
        };
      }),
    };
  });

  const services = serviceCatalogKeys.map((slug, sort_order) => ({
    id: stableUuid(`mias-static-cms:service:${slug}`),
    slug,
    media_asset_id: null,
    publication_status: "published" as const,
    sort_order,
    translations: languages.map((locale) => {
      const translation = messages[locale].home.services.items[slug];
      return {
        locale,
        title: translation.title,
        description: translation.description,
        offerings: [...translation.offerings],
      };
    }),
  }));

  const skills: StaticSkill[] = [];
  const skillSlugs = new Set<string>();
  const addSkill = (
    category: string,
    nameByLocale: Record<(typeof languages)[number], string>,
    sort_order: number,
  ) => {
    const slug = getCmsSkillSlug(category, nameByLocale.en);
    if (skillSlugs.has(slug)) {
      throw new Error(`Duplicate static skill slug: ${slug}`);
    }
    skillSlugs.add(slug);
    skills.push({
      id: stableUuid(`mias-static-cms:skill:${slug}`),
      slug,
      category,
      icon_key: skillIcons[nameByLocale.en] ?? null,
      proficiency_label: null,
      publication_status: "published" as const,
      sort_order,
      translations: languages.map((locale) => ({
        locale,
        name: nameByLocale[locale],
        description: "",
      })),
    });
  };

  siteConfig.skillCategories.forEach((category) => {
    category.skills.forEach((name, sort_order) => {
      addSkill(
        category.key,
        Object.fromEntries(languages.map((locale) => [locale, name])) as Record<
          (typeof languages)[number],
          string
        >,
        sort_order,
      );
    });
  });

  aboutSkillSources.forEach(({ field, category }) => {
    const englishNames = messages.en.pages.about.capabilities[field];
    englishNames.forEach((_, sort_order) => {
      const names = Object.fromEntries(
        languages.map((locale) => [
          locale,
          messages[locale].pages.about.capabilities[field][sort_order],
        ]),
      ) as Record<(typeof languages)[number], string>;
      if (Object.values(names).some((name) => typeof name !== "string")) {
        throw new Error(`Static skill order differs between locales: ${category}`);
      }
      addSkill(category, names, sort_order);
    });
  });

  const journey = timelineSources.map((source, sort_order) => ({
    id: source.id,
    entry_type: source.entryType,
    organization: source.organization,
    start_date: null,
    end_date: null,
    external_url: null,
    media_asset_id: null,
    publication_status: "published" as const,
    sort_order,
    translations: languages.map((locale) => {
      const translation = messages[locale].pages.about.journey.items[source.key];
      return {
        locale,
        title: translation.title,
        description: translation.details,
        date_label: translation.date,
      };
    }),
  }));

  experienceSources.forEach((source, index) => {
    journey.push({
      id: source.id,
      entry_type: source.entryType,
      organization: messages.en.pages.about.experience.items[source.key].company,
      start_date: null,
      end_date: null,
      external_url: null,
      media_asset_id: null,
      publication_status: "published",
      sort_order: 100 + index,
      translations: languages.map((locale) => {
        const translation = messages[locale].pages.about.experience.items[source.key];
        return {
          locale,
          title: translation.role,
          description: translation.details.join("\n"),
          date_label: translation.period,
        };
      }),
    });
  });

  const about = {
    id: stableUuid("mias-static-cms:about:profile"),
    page_key: "about",
    section_key: "profile",
    publication_status: "published" as const,
    is_visible: true,
    sort_order: 0,
    translations: languages.map((locale) => ({
      locale,
      content: {
        introduction: messages[locale].pages.about.intro,
        biography: messages[locale].pages.about.profile.description,
        career_objectives: "",
      },
    })),
  };

  return { projects, services, skills, journey, about };
}
