"use client";

import { FeedbackForm } from "@/components/feedback-form";
import { SectionHeading } from "@/components/section-heading";
import { useTranslations } from "@/components/language-provider";

export function FeedbackPageContent() {
  const t = useTranslations();

  return (
    <section className="feedback-page content-width page-enter">
      <SectionHeading
        eyebrow={t.pages.feedback.eyebrow}
        title={t.pages.feedback.title}
        description={t.pages.feedback.description}
        level={1}
        motion="words"
      />
      <FeedbackForm />
    </section>
  );
}
