"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Download, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PortfolioControls } from "@/components/portfolio-controls";
import { useTranslations } from "@/components/language-provider";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const t = useTranslations();

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function renderNavigation(mobile = false) {
    return siteConfig.navigation.map((item) => {
      const isCurrentPage = pathname === item.href;

      return (
        <li key={item.href}>
          <Link
            className={`navigation-link${isCurrentPage ? " navigation-link--active" : ""}`}
            href={item.href}
            aria-current={isCurrentPage ? "page" : undefined}
            onClick={mobile ? closeMenu : undefined}
          >
            {t.nav[item.key]}
          </Link>
        </li>
      );
    });
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t.nav.skip}
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link
            className="brand"
            href="/"
            aria-label={`${siteConfig.brand.name} — ${t.nav.home}`}
            onClick={closeMenu}
          >
            <Image
              className="brand__logo brand__logo--icon brand__logo--floating"
              src="/brand/mias-services-icon.png"
              alt=""
              width={1036}
              height={800}
              sizes="48px"
              priority
            />
            <span className="brand__name">{siteConfig.brand.name}</span>
          </Link>

          <nav className="desktop-navigation" aria-label={t.nav.main}>
            <ul>{renderNavigation()}</ul>
          </nav>

          <div className="site-header__utility">
            <PortfolioControls id="portfolio-language-desktop" />
            <a
              className="header-cv-link"
              href="/documents/Emma-Bidmia-CV.pdf"
              download
            >
              <Download aria-hidden="true" size={15} />
              <span>{t.nav.downloadCv}</span>
            </a>
          </div>

          <button
            className="menu-toggle"
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X aria-hidden="true" size={20} strokeWidth={1.7} />
            ) : (
              <Menu aria-hidden="true" size={20} strokeWidth={1.7} />
            )}
          </button>
        </div>

        <nav
          className={`mobile-navigation${menuOpen ? " mobile-navigation--open" : ""}`}
          id="mobile-primary-navigation"
          aria-label={t.nav.main}
          aria-hidden={!menuOpen}
          inert={!menuOpen}
        >
          <ul>{renderNavigation(true)}</ul>
          <a
            className="button-link button-link--secondary mobile-navigation__cv"
            href="/documents/Emma-Bidmia-CV.pdf"
            download
            onClick={closeMenu}
          >
            <Download aria-hidden="true" size={15} />
            {t.nav.downloadCv}
          </a>
          <PortfolioControls id="portfolio-language-mobile" />
        </nav>
      </header>
    </>
  );
}
