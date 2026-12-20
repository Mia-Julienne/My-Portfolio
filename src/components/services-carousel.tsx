"use client";

import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ButtonLink } from "@/components/button-link";
import { useTranslations } from "@/components/language-provider";
import { SectionHeading } from "@/components/section-heading";
import { useLanguage } from "@/components/language-provider";
import { getCmsTranslation, type PublicCmsService } from "@/lib/public-cms-content";
import { serviceCatalogKeys } from "@/lib/site";
import type { CmsLocale } from "@/lib/cms/validation";

const serviceImages = {
  web: "/images/services/web-development.svg",
  mobile: "/images/services/mobile-development.svg",
  management: "/images/services/management-systems.svg",
  uiux: "/images/services/uiux-development.svg",
  graphic: "/images/services/graphic-design.svg",
  video: "/images/services/video-editing.svg",
} as const;

function prefersReducedMotion() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.reduceMotion === "true"
  );
}

export function ServicesCarousel({
  cmsServices,
}: {
  cmsServices?: PublicCmsService[] | null;
}) {
  const t = useTranslations();
  const { language } = useLanguage();
  const trackRef = useRef<HTMLUListElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [canPrevious, setCanPrevious] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const cmsBySlug = new Map(
    (cmsServices ?? []).map((service) => [service.slug, service]),
  );
  const cmsServiceList = (cmsServices ?? []).map((cms) => {
    const translation = getCmsTranslation(
      cms.translations,
      language as CmsLocale,
      "locale",
    );
    const fallback = serviceCatalogKeys.includes(
      cms.slug as (typeof serviceCatalogKeys)[number],
    )
      ? t.home.services.items[
          cms.slug as (typeof serviceCatalogKeys)[number]
        ]
      : null;
    return {
      key: cms.slug,
      title: translation?.title ?? fallback?.title ?? cms.slug,
      description: translation?.description ?? fallback?.description ?? "",
      offerings: translation?.offerings?.length
        ? translation.offerings
        : fallback?.offerings ?? [],
      imageSrc:
        cms.media?.preview_url &&
        cms.media.bucket_id === "portfolio-media-public"
          ? cms.media.preview_url
          : fallback
          ? serviceImages[cms.slug as (typeof serviceCatalogKeys)[number]]
            : serviceImages.web,
      imageAlt: fallback?.imageAlt ??
        translation?.title ??
        cms.slug,
    };
  });
  const fallbackServiceList = serviceCatalogKeys
    .filter((key) => !cmsBySlug.has(key))
    .map((key) => {
      const fallback = t.home.services.items[key];
      return {
        key,
        title: fallback.title,
        description: fallback.description,
        offerings: fallback.offerings,
        imageSrc: serviceImages[key],
        imageAlt: fallback.imageAlt,
      };
    });
  const serviceList = cmsServices === null
    ? serviceCatalogKeys.map((key) => {
        const fallback = t.home.services.items[key];
        return {
          key,
          title: fallback.title,
          description: fallback.description,
          offerings: fallback.offerings,
          imageSrc: serviceImages[key],
          imageAlt: fallback.imageAlt,
        };
      })
    : [...cmsServiceList, ...fallbackServiceList];
  const currentProgressText = t.home.services.progress
    .replace("{current}", String(currentIndex + 1))
    .replace("{total}", String(serviceList.length));

  const updateControls = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const cards = Array.from(track.children) as HTMLElement[];
    const firstCard = cards[0];
    if (!firstCard) return;

    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const step = firstCard.getBoundingClientRect().width + gap;
    const index = Math.round(track.scrollLeft / step);

    setCurrentIndex(
      Math.min(Math.max(index, 0), Math.max(track.children.length - 1, 0)),
    );
    setCanPrevious(track.scrollLeft > 2);
    setCanNext(track.scrollLeft < track.scrollWidth - track.clientWidth - 2);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new ResizeObserver(updateControls);
    observer.observe(track);
    track.addEventListener("scroll", updateControls, { passive: true });
    updateControls();

    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateControls);
    };
  }, [updateControls]);

  function scrollToIndex(index: number) {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;

    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    const maxIndex = Math.max(
      0,
      Math.floor((track.scrollWidth - track.clientWidth) / step),
    );
    const boundedIndex = Math.min(Math.max(index, 0), maxIndex);

    setCurrentIndex(boundedIndex);
    setCanPrevious(boundedIndex > 0);
    setCanNext(boundedIndex < maxIndex);

    track.scrollTo({
      left: card.offsetLeft - track.offsetLeft,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scrollToIndex(
      Math.min(
        Math.max(
          currentIndex + (event.key === "ArrowLeft" ? -1 : 1),
          0,
        ),
        serviceList.length - 1,
      ),
    );
  }


  return (
    <section
      className="services-section content-width"
      aria-labelledby="services-title"
    >
      <div className="section-heading-row services-section__heading" data-reveal>
        <SectionHeading
          eyebrow={t.home.services.eyebrow}
          title={t.home.services.title}
          titleId="services-title"
          description={t.home.services.description}
        />
        <ButtonLink
          className="section-heading-row__action"
          href="/projects"
          variant="secondary"
        >
          {t.home.services.viewProjects}
          <ArrowUpRight aria-hidden="true" size={15} />
        </ButtonLink>
      </div>

      <div className="services-carousel">
        <div className="services-carousel__controls">
          <span className="services-carousel__progress" aria-live="polite">
            {currentProgressText}
          </span>
          <div>
            <button
              className="icon-button services-carousel__control"
              type="button"
              aria-label={t.home.services.previous}
              aria-controls="services-carousel-track"
              disabled={!canPrevious}
              onClick={() => scrollToIndex(currentIndex - 1)}
            >
              <ArrowLeft aria-hidden="true" size={18} />
            </button>
            <button
              className="icon-button services-carousel__control"
              type="button"
              aria-label={t.home.services.next}
              aria-controls="services-carousel-track"
              disabled={!canNext}
              onClick={() => scrollToIndex(currentIndex + 1)}
            >
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          </div>
        </div>

        <ul
          className="services-carousel__track"
          id="services-carousel-track"
          ref={trackRef}
          tabIndex={0}
          aria-label={t.home.services.carouselLabel}
          aria-roledescription="carousel"
          onKeyDown={handleKeyDown}
        >
          {serviceList.map((service) => {
            return (
              <li
                className="services-carousel__slide"
                aria-label={service.title}
                key={service.key}
              >
                <article className="service-card">
                  <div className="service-card__visual">
                    <Image
                      src={service.imageSrc}
                      alt={service.imageAlt ?? service.title}
                      width={1200}
                      height={750}
                      sizes="(max-width: 760px) 86vw, (max-width: 1100px) 42vw, 360px"
                    />
                  </div>
                  <div className="service-card__copy">
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <ul>
                      {service.offerings.map((offering) => (
                        <li key={offering}>{offering}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>

        <div className="services-carousel__pagination" aria-label={t.home.services.paginationLabel}>
          {serviceList.map((service, index) => (
            <button
              className={`services-carousel__dot${index === currentIndex ? " is-current" : ""}`}
              type="button"
              aria-label={t.home.services.goTo.replace(
                "{service}",
                service.title,
              )}
              aria-current={index === currentIndex ? "true" : undefined}
              key={service.key}
              onClick={() => scrollToIndex(index)}
            />
          ))}
        </div>
      </div>

    </section>
  );
}
