"use client";

import { useRef, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Clock3,
  Files,
  Languages,
  Lightbulb,
  MessageSquare,
  Palette,
  Sparkles,
  UsersRound,
  Video,
  WandSparkles,
  GitBranch,
  type LucideIcon,
} from "lucide-react";
import {
  siBlender,
  siClickup,
  siFigma,
  siGooglegemini,
  siOllama,
  type SimpleIcon,
} from "simple-icons";
import { shouldReduceMotion } from "@/lib/motion";

export type SkillsCarouselGroup = {
  key: string;
  title: string;
  description: string;
  items: readonly string[];
};

type SkillsCarouselProps = {
  groups: readonly SkillsCarouselGroup[];
  regionLabel: string;
  previousLabel: string;
  nextLabel: string;
};

type SkillMark = SimpleIcon | LucideIcon;

const groupIcons: Record<SkillsCarouselGroup["key"], readonly SkillMark[]> = {
  ways: [UsersRound, MessageSquare, BrainCircuit, Lightbulb, Clock3],
  design: [siFigma, Palette, siBlender, Video],
  tools: [Files, siClickup, GitBranch],
  ai: [siGooglegemini, siOllama, Sparkles, WandSparkles],
  languages: [Languages, Languages],
};

function SkillIcon({ icon }: { icon: SkillMark }) {
  if ("path" in icon) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d={icon.path} />
      </svg>
    );
  }

  const Icon = icon;
  return <Icon aria-hidden="true" size={16} strokeWidth={1.7} />;
}

function prefersReducedMotion() {
  return shouldReduceMotion(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    document.documentElement.dataset.reduceMotion === "true",
  );
}

export function SkillsCarousel({
  groups,
  regionLabel,
  previousLabel,
  nextLabel,
}: SkillsCarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);

  function scrollByPage(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * track.clientWidth * 0.82,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function handleTrackKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scrollByPage(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <div className="skills-carousel">
      <div className="skills-carousel__controls">
        <span className="skills-carousel__hint">{regionLabel}</span>
        <div>
          <button
            className="icon-button skills-carousel__control"
            type="button"
            aria-label={previousLabel}
            aria-controls="skills-carousel-track"
            onClick={() => scrollByPage(-1)}
          >
            <ArrowLeft aria-hidden="true" size={18} />
          </button>
          <button
            className="icon-button skills-carousel__control"
            type="button"
            aria-label={nextLabel}
            aria-controls="skills-carousel-track"
            onClick={() => scrollByPage(1)}
          >
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        </div>
      </div>
      <ul
        className="skills-carousel__track"
        id="skills-carousel-track"
        ref={trackRef}
        tabIndex={0}
        aria-label={regionLabel}
        onKeyDown={handleTrackKeyDown}
      >
        {groups.map((group, groupIndex) => (
          <li
            className={`skills-carousel__item skills-carousel__item--${group.key}`}
            data-reveal
            key={group.key}
          >
            <article
              className="skills-carousel__card"
              aria-labelledby={`skills-carousel-${group.key}`}
            >
              <span className="skills-carousel__index" aria-hidden="true">
                0{groupIndex + 1} <span>/ 05</span>
              </span>
              <h3 id={`skills-carousel-${group.key}`}>{group.title}</h3>
              <p className="skills-carousel__description">{group.description}</p>
              <ul className="skills-carousel__skills">
                {group.items.map((item, index) => {
                  const Icon = groupIcons[group.key][index] ?? Sparkles;
                  return (
                    <li key={item}>
                      <span className="skills-carousel__skill-icon">
                        <SkillIcon icon={Icon} />
                      </span>
                      <span>{item}</span>
                    </li>
                  );
                })}
              </ul>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
