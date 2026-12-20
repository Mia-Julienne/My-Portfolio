"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import { SectionHeading } from "@/components/section-heading";

export function ProfessionalFocus() {
  const t = useTranslations();

  return (
    <section
      className="focus-section content-width"
      aria-labelledby="highlights-title"
    >
      <div className="editorial-section-heading focus-section__heading">
        <SectionHeading
          eyebrow={t.home.highlights.eyebrow}
          title={t.home.highlights.title}
          titleId="highlights-title"
          motion="words"
          reveal
        />
        <p className="editorial-section-heading__aside" data-reveal>
          {t.home.highlights.description}
        </p>
      </div>

      <ol className="focus-sequence">
        {t.home.highlights.items.map((focus, index) => (
          <li
            className={`focus-stage focus-stage--${index + 1}`}
            data-reveal
            key={focus.title}
          >
            <div className="focus-stage__content">
              <span className="focus-stage__number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>{focus.title}</h3>
                <p>{focus.description}</p>
              </div>
            </div>
            {index < t.home.highlights.items.length - 1 ? (
              <ArrowRight
                className="focus-stage__arrow"
                aria-hidden="true"
                size={17}
                strokeWidth={1.5}
              />
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
