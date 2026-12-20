import type { Metadata } from "next";
import { HomePage as HomeContent } from "@/app/home-page";
import { getPublicFeedback } from "@/lib/feedback-repository";
import { createPageMetadata } from "@/lib/seo";
import {
  getPublishedCmsServices,
  getPublishedCmsSkills,
} from "@/lib/public-cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createPageMetadata("home");

export default async function HomePage() {
  const [
    { feedback, status },
    cmsServices,
    cmsSkills,
  ] = await Promise.all([
    getPublicFeedback(),
    getPublishedCmsServices(),
    getPublishedCmsSkills(),
  ]);
  return (
    <HomeContent
      feedback={feedback}
      feedbackStatus={status}
      cmsServices={cmsServices}
      cmsSkills={cmsSkills}
    />
  );
}
