"use client";

import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { SectionHeading } from "@/components/section-heading";
import { SocialLinks } from "@/components/social-links";
import { useTranslations } from "@/components/language-provider";
import { siteConfig } from "@/lib/site";

export function ContactPageContent() {
  const t = useTranslations();

  const contactMethods = [
    {
      label: t.pages.contact.email,
      value: siteConfig.contact.email,
      href: siteConfig.contact.emailHref,
      Icon: Mail,
    },
    {
      label: t.pages.contact.phone,
      value: siteConfig.contact.phoneDisplay,
      href: siteConfig.contact.phoneHref,
      Icon: Phone,
    },
    {
      label: t.pages.contact.whatsapp,
      value: siteConfig.contact.phoneDisplay,
      href: `https://wa.me/${siteConfig.contact.whatsappNumber}`,
      Icon: MessageCircle,
      external: true,
    },
  ];

  return (
    <section className="contact-page content-width page-enter">
      <div className="contact-page__intro">
        <SectionHeading
          eyebrow={t.pages.contact.eyebrow}
          title={t.pages.contact.title}
          description={t.pages.contact.description}
          level={1}
          motion="words"
        />
        <p className="contact-page__location">
          <MapPin aria-hidden="true" size={16} />
          <span>{siteConfig.personal.location}</span>
        </p>
      </div>

      <div className="contact-page__aside">
        <div className="contact-methods">
          {contactMethods.map(({ label, value, href, Icon, external }) => {
            const content = (
              <>
                <span className="contact-method__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <span className="contact-method__copy">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </span>
                {href ? (
                  <ArrowUpRight
                    className="contact-method__arrow"
                    aria-hidden="true"
                    size={17}
                  />
                ) : null}
              </>
            );

            return href ? (
              <a
                className="contact-method"
                href={href}
                key={label}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
              >
                {content}
              </a>
            ) : (
              <div className="contact-method contact-method--static" key={label}>
                {content}
              </div>
            );
          })}
        </div>
        <SocialLinks links={siteConfig.socialLinks} />
        <ContactForm />
      </div>
    </section>
  );
}
