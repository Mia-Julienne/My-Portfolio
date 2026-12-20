"use client";

import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/lib/site";
import { SocialLinks } from "@/components/social-links";
import { useTranslations } from "@/components/language-provider";

export function SiteFooter() {
  const t = useTranslations();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__identity">
          <Link
            className="brand brand--footer"
            href="/"
            aria-label={`${siteConfig.brand.name} — ${t.nav.home}`}
          >
            <Image
              className="brand__logo brand__logo--complete brand__logo--floating"
              src="/brand/mias-services-tech-logo.png"
              alt=""
              width={1254}
              height={1254}
              sizes="(max-width: 390px) 68px, 76px"
            />
            <span className="footer-brand__name">{siteConfig.brand.name}</span>
          </Link>
          <p>{t.footer.description}</p>
          <p>{t.footer.location}</p>
        </div>

        <nav className="footer-navigation" aria-label={t.nav.footer}>
          <p className="footer-section__heading">{t.footer.quickLinks}</p>
          <ul>
            {siteConfig.navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{t.nav[item.key]}</Link>
              </li>
            ))}
            <li>
              <a href="/documents/Emma-Bidmia-CV.pdf" download>
                {t.nav.downloadCv}
              </a>
            </li>
          </ul>
        </nav>

        <div className="site-footer__connect">
          <p className="footer-section__heading">{t.footer.connect}</p>
          <SocialLinks
            links={siteConfig.socialLinks}
            ariaLabel={t.footer.connect}
          />
        </div>

        <div className="site-footer__bottom">
          <p>{t.footer.copyright.replace("{year}", String(currentYear))}</p>
          <p>{t.footer.closing}</p>
        </div>
      </div>
    </footer>
  );
}
