"use client";

import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import type { Project } from "@/lib/site";

type ProjectCardProps = {
  project: Project;
  index: number;
};

export function ProjectCard({ project, index }: ProjectCardProps) {
  const t = useTranslations();
  const staticCopy =
    t.projects.items[
      project.slug as keyof typeof t.projects.items
    ];
  const copy = project.cmsCopy ?? staticCopy;
  if (!copy) return null;
  const projectClassName = `project-card project-card--${project.layout} project-card--${project.slug}`;

  return (
    <article className={projectClassName} data-reveal>
      <div className="project-card__visual">
        {project.screenshot ? (
          <Image
            src={project.screenshot.src}
            alt={project.screenshot.alt}
            width={project.screenshot.width}
            height={project.screenshot.height}
            sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 560px"
          />
        ) : (
          <div
            className="project-preview"
            role="img"
            aria-label={`${copy.name}. ${t.projects.imageUnavailable}.`}
          >
            <span className="project-preview__index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="project-preview__name" aria-hidden="true">
              {copy.name}
            </span>
            <span className="project-preview__descriptor" aria-hidden="true">
              {copy.platform}
            </span>
            <span className="project-preview__note" aria-hidden="true">
              {t.projects.imageUnavailable}
            </span>
          </div>
        )}
        <span className="project-card__index" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
          <ArrowDownRight size={16} strokeWidth={1.5} />
        </span>
      </div>

      <div className="project-card__body">
        <div className="project-card__heading">
          <div>
            <p className={`project-status project-status--${project.statusStyle}`}>
              <span aria-hidden="true" />
              {copy.status}
            </p>
            <h3>{copy.name}</h3>
            <p className="project-card__subtitle">{copy.platform}</p>
          </div>
        </div>
        <p className="project-card__description">{copy.description}</p>
        {project.technologies?.length ? (
          <ul className="tag-list" aria-label={`${t.projects.technologies}: ${copy.name}`}>
            {project.technologies.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
        ) : null}

        <div className="project-card__actions">
          {project.liveUrl ? (
            <a
              className="project-action"
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.projects.viewProject}: ${copy.name}`}
            >
              <span>{t.projects.viewProject}</span>
              <ArrowUpRight aria-hidden="true" size={15} />
            </a>
          ) : null}
          {project.repositoryUrl ? (
            <a
              className="project-action"
              href={project.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Repository: ${copy.name}`}
            >
              <span>Repository</span>
              <ArrowUpRight aria-hidden="true" size={15} />
            </a>
          ) : null}
          <details className="project-details">
            <summary className="project-action">
              <span>{t.projects.viewDetails}</span>
              <ChevronDown aria-hidden="true" size={15} />
            </summary>
            <p>{copy.detail}</p>
          </details>
        </div>
      </div>
    </article>
  );
}
