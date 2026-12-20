"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { useLanguage, useTranslations } from "@/components/language-provider";
import type { PublicCareerGalleryItem } from "@/lib/cms/gallery-types";

function embedUrl(item: PublicCareerGalleryItem) {
  if (!item.video_provider || !item.video_id) return null;
  return item.video_provider === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${item.video_id}`
    : `https://player.vimeo.com/video/${item.video_id}`;
}

function categoryLabel(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function CareerGallery({ items }: { items: PublicCareerGalleryItem[] }) {
  const { language } = useLanguage();
  const t = useTranslations();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [category, setCategory] = useState("all");
  const [year, setYear] = useState("all");

  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category))].sort(),
    [items],
  );
  const years = useMemo(
    () => [...new Set(items.flatMap((item) => item.event_date ? [item.event_date.slice(0, 4)] : []))]
      .sort((left, right) => right.localeCompare(left)),
    [items],
  );
  const filteredItems = useMemo(
    () => items.filter((item) =>
      (category === "all" || item.category === category) &&
      (year === "all" || item.event_date?.startsWith(year)),
    ),
    [items, category, year],
  );
  const selectedItem =
    selectedIndex === null ? null : filteredItems[selectedIndex] ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedItem && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!selectedItem && dialog.open) {
      dialog.close();
      triggerRef.current?.focus();
    }
  }, [selectedItem]);

  function translationFor(item: PublicCareerGalleryItem) {
    return (
      item.translations.find((entry) => entry.locale === language) ??
      item.translations.find((entry) => entry.locale === "en") ??
      item.translations[0]
    );
  }

  function closeViewer() {
    setSelectedIndex(null);
  }

  function moveSelection(direction: -1 | 1) {
    setSelectedIndex((current) => {
      if (current === null || filteredItems.length < 2) return current;
      return (current + direction + filteredItems.length) % filteredItems.length;
    });
  }

  return (
    <section className="career-gallery content-width" aria-labelledby="career-gallery-title">
      <div className="career-gallery__heading">
        <SectionHeading
          eyebrow={t.pages.about.gallery.eyebrow}
          title={t.pages.about.gallery.title}
          titleId="career-gallery-title"
          motion="words"
        />
        <p>{t.pages.about.gallery.description}</p>
      </div>
      <div className="career-gallery__filters">
        <label>
          <span>{t.pages.about.gallery.categoryLabel}</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">{t.pages.about.gallery.allCategories}</option>
            {categories.map((value) => <option value={value} key={value}>{categoryLabel(value)}</option>)}
          </select>
        </label>
        {years.length ? (
          <label>
            <span>{t.pages.about.gallery.yearLabel}</span>
            <select value={year} onChange={(event) => setYear(event.target.value)}>
              <option value="all">{t.pages.about.gallery.allYears}</option>
              {years.map((value) => <option value={value} key={value}>{value}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      {!filteredItems.length ? (
        <p className="career-gallery__empty" role="status">{t.pages.about.gallery.noResults}</p>
      ) : (
        <div className="career-gallery__grid">
          {filteredItems.map((item, index) => {
            const text = translationFor(item);
            return (
              <button
                className={`career-gallery__item${item.is_featured ? " is-featured" : ""}`}
                type="button"
                key={item.id}
                aria-label={`${t.pages.about.gallery.open}: ${text.title}`}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedIndex(index);
                }}
              >
                <span className="career-gallery__visual">
                  {item.media?.preview_url ? (
                    <Image
                      src={item.media.preview_url}
                      alt=""
                      width={item.media.width ?? 960}
                      height={item.media.height ?? 640}
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                      loading="lazy"
                      unoptimized
                    />
                  ) : (
                    <span className="career-gallery__video-placeholder">
                      <Play size={24} aria-hidden="true" />
                      <span>{t.pages.about.gallery.videoLabel}</span>
                    </span>
                  )}
                  {item.item_type === "video" ? (
                    <span className="career-gallery__play" aria-hidden="true"><Play size={16} fill="currentColor" /></span>
                  ) : null}
                  {item.is_featured ? (
                    <span className="career-gallery__featured">{t.pages.about.gallery.featured}</span>
                  ) : null}
                </span>
                <span className="career-gallery__item-copy">
                  <span className="career-gallery__item-meta">
                    <span>{categoryLabel(item.category)}</span>
                    {item.event_date ? <time dateTime={item.event_date}>{item.event_date.slice(0, 4)}</time> : null}
                  </span>
                  <strong>{text.title}</strong>
                  {text.caption ? <span>{text.caption}</span> : null}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <dialog
        className="career-gallery__dialog"
        ref={dialogRef}
        aria-label={selectedItem ? translationFor(selectedItem).title : t.pages.about.gallery.title}
        onCancel={(event) => {
          event.preventDefault();
          closeViewer();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeViewer();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") moveSelection(-1);
          if (event.key === "ArrowRight") moveSelection(1);
        }}
        onClose={() => setSelectedIndex(null)}
      >
        {selectedItem ? (() => {
          const text = translationFor(selectedItem);
          const videoSrc = embedUrl(selectedItem);
          return (
            <article className="career-gallery__viewer">
              <header className="career-gallery__viewer-header">
                <div>
                  <p>{categoryLabel(selectedItem.category)}{selectedItem.event_date ? ` · ${selectedItem.event_date.slice(0, 4)}` : ""}</p>
                  <h2>{text.title}</h2>
                </div>
                <button className="career-gallery__viewer-close" ref={closeRef} type="button" aria-label={t.pages.about.gallery.close} onClick={closeViewer}>
                  <X size={20} aria-hidden="true" />
                </button>
              </header>
              <div className="career-gallery__viewer-media">
                {videoSrc ? (
                  <iframe
                    src={videoSrc}
                    title={text.title}
                    allow="fullscreen; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : selectedItem.media?.preview_url ? (
                  <Image
                    src={selectedItem.media.preview_url}
                    alt={text.alt_text}
                    width={selectedItem.media.width ?? 1200}
                    height={selectedItem.media.height ?? 800}
                    unoptimized
                    priority
                  />
                ) : null}
              </div>
              <div className="career-gallery__viewer-copy">
                {text.caption ? <p className="career-gallery__caption">{text.caption}</p> : null}
                {text.description ? <p>{text.description}</p> : null}
                {selectedItem.location ? <p>{selectedItem.location}</p> : null}
              </div>
              {filteredItems.length > 1 ? (
                <nav className="career-gallery__viewer-nav" aria-label={t.pages.about.gallery.title}>
                  <button type="button" onClick={() => moveSelection(-1)} aria-label={t.pages.about.gallery.previous}><ArrowLeft size={17} aria-hidden="true" /> {t.pages.about.gallery.previous}</button>
                  <button type="button" onClick={() => moveSelection(1)} aria-label={t.pages.about.gallery.next}>{t.pages.about.gallery.next} <ArrowRight size={17} aria-hidden="true" /></button>
                </nav>
              ) : null}
            </article>
          );
        })() : null}
      </dialog>
    </section>
  );
}
