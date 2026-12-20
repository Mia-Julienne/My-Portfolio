import type { Metadata } from "next";
import { ContactPageContent } from "@/app/contact/contact-page";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("contact");

export default function ContactPage() {
  return <ContactPageContent />;
}
