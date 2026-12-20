"use client";

import { useTranslations } from "@/components/language-provider";

export function AnnouncementTicker() {
  const t = useTranslations();

  return (
    <section
      className="announcement-ticker"
      aria-label={t.home.tickerLabel}
    >
      <div className="announcement-ticker__viewport">
        <div className="announcement-ticker__track">
          <ul className="announcement-ticker__group">
            {t.home.ticker.map((announcement) => (
              <li key={announcement}>{announcement}</li>
            ))}
          </ul>
          <ul
            className="announcement-ticker__group announcement-ticker__group--duplicate"
            aria-hidden="true"
          >
            {t.home.ticker.map((announcement) => (
              <li key={announcement}>{announcement}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
