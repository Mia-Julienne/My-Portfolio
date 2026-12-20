import type { Metadata } from "next";
import { FeedbackPageContent } from "@/app/feedback/feedback-page";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("feedback");

export default function FeedbackPage() {
  return <FeedbackPageContent />;
}
