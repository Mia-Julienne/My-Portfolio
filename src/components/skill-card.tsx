"use client";

import {
  Braces,
  Code2,
  Database,
  GitBranch,
  PenTool,
  Server,
  Smartphone,
  Sparkles,
  Webhook,
  Wrench,
} from "lucide-react";
import {
  siBlender,
  siCss,
  siClickup,
  siExpress,
  siFigma,
  siFlutter,
  siGit,
  siGithub,
  siGooglegemini,
  siHtml5,
  siJavascript,
  siMediapipe,
  siMongodb,
  siNextdotjs,
  siNodedotjs,
  siOllama,
  siPostgresql,
  siReact,
  siSharp,
  siStripe,
  siTailwindcss,
  siTypescript,
  type SimpleIcon,
} from "simple-icons";
import { faMicrosoft } from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-common-types";
import { BrandIcon } from "@/components/brand-icon";
import { useTranslations } from "@/components/language-provider";
import type { SkillCategoryKey } from "@/lib/site";

type SkillCardProps = {
  category: SkillCategoryKey | string;
  title: string;
  skills: readonly string[];
};

const categoryIcons = {
  frontend: Code2,
  backend: Server,
  database: Database,
  programming: Braces,
  integrations: Sparkles,
  mobile: Smartphone,
  design: PenTool,
  tools: Wrench,
  versionControl: GitBranch,
} satisfies Record<SkillCategoryKey, typeof Code2>;

const brandIcons: Record<string, SimpleIcon> = {
  React: siReact,
  "Next.js": siNextdotjs,
  HTML: siHtml5,
  CSS: siCss,
  "Tailwind CSS": siTailwindcss,
  "Node.js": siNodedotjs,
  "Express.js": siExpress,
  MongoDB: siMongodb,
  JavaScript: siJavascript,
  TypeScript: siTypescript,
  Figma: siFigma,
  Flutter: siFlutter,
  Git: siGit,
  GitHub: siGithub,
  "Gemini API": siGooglegemini,
  Ollama: siOllama,
  MediaPipe: siMediapipe,
  Stripe: siStripe,
  Blender: siBlender,
  ClickUp: siClickup,
  PostgreSQL: siPostgresql,
  "C#": siSharp,
};

const fontAwesomeBrandIcons: Record<string, IconDefinition> = {
  "Microsoft Word": faMicrosoft,
  "Microsoft Excel": faMicrosoft,
  PowerPoint: faMicrosoft,
};

const monochromeBrandSlugs = new Set(["nextdotjs", "github"]);

export function SkillCard({ category, title, skills }: SkillCardProps) {
  const t = useTranslations();
  const Icon =
    category in categoryIcons
      ? categoryIcons[category as SkillCategoryKey]
      : Webhook;

  return (
    <article className="skill-card" data-reveal>
      <div className="skill-card__heading">
        <span className="skill-card__icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.6} />
        </span>
        <h3>{title}</h3>
      </div>
      <ul className="skill-card__list">
        {skills.map((skill) => {
          const brand = brandIcons[skill];
          const fontAwesomeBrand = fontAwesomeBrandIcons[skill];

          return (
            <li key={skill}>
              {fontAwesomeBrand ? (
                <span
                  className="skill-card__brand skill-card__brand--font-awesome"
                  role="img"
                  aria-label={t.skills.brandIcon.replace("{technology}", skill)}
                >
                  <BrandIcon icon={fontAwesomeBrand} />
                </span>
              ) : brand ? (
                <svg
                  className="skill-card__brand"
                  viewBox="0 0 24 24"
                  role="img"
                  aria-label={t.skills.brandIcon.replace("{technology}", skill)}
                  data-brand={monochromeBrandSlugs.has(brand.slug) ? brand.slug : undefined}
                  style={{ "--brand-color": `#${brand.hex}` } as React.CSSProperties}
                >
                  <path d={brand.path} />
                </svg>
              ) : (
                <Webhook
                  className="skill-card__generic-icon"
                  aria-hidden="true"
                  size={17}
                  strokeWidth={1.7}
                />
              )}
              <span>{skill}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
