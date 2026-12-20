"use client";

import { MessageCircle } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import { siteConfig } from "@/lib/site";

export function WhatsAppButton() {
  const t = useTranslations();
  const url = `https://wa.me/${siteConfig.contact.whatsappNumber}`;

  return (
    <a
      className="whatsapp-button"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.home.contact.whatsapp}
      title={t.home.contact.whatsapp}
    >
      <MessageCircle aria-hidden="true" size={19} strokeWidth={1.8} />
      <span>{t.pages.contact.whatsapp}</span>
    </a>
  );
}
