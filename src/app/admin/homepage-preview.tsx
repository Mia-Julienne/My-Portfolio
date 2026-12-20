"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HomePage } from "@/app/home-page";
import { useLanguage } from "@/components/language-provider";
import type { CmsLocale } from "@/lib/cms/validation";
import type { FeedbackEntry, FeedbackLoadStatus } from "@/lib/site";
import type { Messages } from "@/i18n";

const localeNames: Record<CmsLocale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  nl: "Nederlands",
  es: "Español",
};

type HomepagePreviewProps = {
  feedback: readonly FeedbackEntry[];
  feedbackStatus: FeedbackLoadStatus;
  translations: Record<CmsLocale, Messages["home"]>;
};

export function HomepagePreview({
  feedback,
  feedbackStatus,
  translations,
}: HomepagePreviewProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <>
      <aside className="cms-home-preview-banner" aria-label="Homepage preview notice">
        <div className="cms-home-preview-banner__copy">
          <strong>Administrator preview</strong>
          <span>
            Showing saved CMS copy. The public homepage still uses the reviewed source content.
          </span>
        </div>
        <label className="cms-home-preview-banner__language">
          Preview language
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value as CmsLocale)}
          >
            {Object.entries(localeNames).map(([locale, name]) => (
              <option value={locale} key={locale}>{name}</option>
            ))}
          </select>
        </label>
        <Link
          className="button-link button-link--secondary"
          href="/admin/homepage"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to editor
        </Link>
      </aside>
      <HomePage
        feedback={feedback}
        feedbackStatus={feedbackStatus}
        previewTranslations={translations}
      />
    </>
  );
}
