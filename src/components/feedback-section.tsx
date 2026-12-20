"use client";

import { ButtonLink } from "@/components/button-link";
import { useTranslations } from "@/components/language-provider";
import { SectionHeading } from "@/components/section-heading";
import type { FeedbackEntry, FeedbackLoadStatus } from "@/lib/site";
import { ArrowUpRight, Star } from "lucide-react";

type FeedbackSectionProps = {
  feedback: readonly FeedbackEntry[];
  status: FeedbackLoadStatus | "loading";
};

function getReviewerInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";

  const first = parts[0].slice(0, 1);
  const last = parts.length > 1 ? parts[parts.length - 1].slice(0, 1) : "";
  return `${first}${last}`.toLocaleUpperCase();
}

function FeedbackRating({
  rating,
  ratingLabel,
  ratingStars,
}: {
  rating: number;
  ratingLabel: string;
  ratingStars: string;
}) {
  return (
    <span
      className="feedback-card__rating"
      aria-label={`${ratingLabel}: ${rating} ${ratingStars}`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          size={14}
          fill={index < rating ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

function ReviewerIdentity({
  entry,
  ratingLabel,
  ratingStars,
}: {
  entry: FeedbackEntry;
  ratingLabel: string;
  ratingStars: string;
}) {
  return (
    <span className="feedback-reviewer">
      <span className="feedback-avatar" aria-hidden="true">
        {getReviewerInitials(entry.author)}
      </span>
      <span className="feedback-reviewer__details">
        <span className="feedback-reviewer__name">{entry.author}</span>
        {entry.rating !== null ? (
          <FeedbackRating
            rating={entry.rating}
            ratingLabel={ratingLabel}
            ratingStars={ratingStars}
          />
        ) : null}
      </span>
    </span>
  );
}

export function FeedbackSection({ feedback, status }: FeedbackSectionProps) {
  const t = useTranslations();
  return (
    <section
      className="feedback-section content-width"
      aria-labelledby="feedback-title"
      data-reveal
    >
      <SectionHeading
        eyebrow={t.home.feedback.eyebrow}
        title={t.home.feedback.title}
        titleId="feedback-title"
      />

      {status === "loading" ? (
        <div className="feedback-empty feedback-loading" role="status" aria-busy="true">
          <p>{t.home.feedback.loading}</p>
        </div>
      ) : status !== "available" ? (
        <div className="feedback-empty" role="status">
          <p>{t.home.feedback.loadError}</p>
          <ButtonLink href="/feedback" variant="secondary">
            {t.home.feedback.leave}
            <ArrowUpRight aria-hidden="true" size={15} />
          </ButtonLink>
        </div>
      ) : feedback.length ? (
        <div className="feedback-showcase">
          {feedback.map((entry) => (
            <figure className="feedback-card" key={entry.id}>
              <blockquote>{entry.quote}</blockquote>
              <figcaption className="feedback-card__caption">
                <ReviewerIdentity
                  entry={entry}
                  ratingLabel={t.home.feedback.ratingLabel}
                  ratingStars={t.home.feedback.ratingStars}
                />
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="feedback-empty" data-reveal>
          <p>{t.home.feedback.empty}</p>
          <ButtonLink href="/feedback" variant="secondary">
            {t.home.feedback.leave}
            <ArrowUpRight aria-hidden="true" size={15} />
          </ButtonLink>
        </div>
      )}
    </section>
  );
}
