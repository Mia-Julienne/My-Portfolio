"use client";

import {
  ExternalLink,
  Mail,
  Phone,
} from "lucide-react";
import {
  faGithub,
  faLinkedinIn,
} from "@fortawesome/free-brands-svg-icons";
import { BrandIcon } from "@/components/brand-icon";
import { useTranslations } from "@/components/language-provider";
import type { SocialLink as SocialLinkData } from "@/lib/site";

type SocialLinksProps = {
  links: readonly SocialLinkData[];
  ariaLabel?: string;
};

function SocialIcon({ platform }: { platform: SocialLinkData["platform"] }) {
  if (platform === "github") {
    return <BrandIcon icon={faGithub} />;
  }

  if (platform === "linkedin") {
    return <BrandIcon icon={faLinkedinIn} />;
  }

  if (platform === "email") {
    return <Mail aria-hidden="true" size={18} strokeWidth={1.8} />;
  }

  if (platform === "phone") {
    return <Phone aria-hidden="true" size={18} strokeWidth={1.8} />;
  }

  return <ExternalLink aria-hidden="true" size={18} strokeWidth={1.8} />;
}

export function SocialLinks({ links, ariaLabel }: SocialLinksProps) {
  const t = useTranslations();
  if (links.length === 0) return null;

  return (
    <ul className="social-links" aria-label={ariaLabel ?? t.home.hero.connect}>
      {links.map((link) => (
        <li key={link.href}>
          <a
            className={`social-link social-link--${link.platform} icon-button`}
            href={link.href}
            target={
              link.platform === "github" ||
              link.platform === "linkedin" ||
              link.platform === "website"
                ? "_blank"
                : undefined
            }
            rel={
              link.platform === "github" ||
              link.platform === "linkedin" ||
              link.platform === "website"
                ? "noopener noreferrer"
                : undefined
            }
            aria-label={t.social[link.platform]}
            title={t.social[link.platform]}
          >
            <SocialIcon platform={link.platform} />
          </a>
        </li>
      ))}
    </ul>
  );
}
