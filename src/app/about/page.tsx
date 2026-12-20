import type { Metadata } from "next";
import { Suspense } from "react";
import { CareerGalleryFeature } from "@/app/about/career-gallery-feature";
import { AboutPageContent } from "@/app/about/about-page";
import { StructuredData } from "@/components/structured-data";
import { createPageMetadata } from "@/lib/seo";
import { createProfilePageStructuredData } from "@/lib/structured-data";
import {
  getPublishedCmsAbout,
  getPublishedCmsJourney,
  getPublishedCmsProjects,
  getPublishedCmsSkills,
} from "@/lib/public-cms";

export const metadata: Metadata = createPageMetadata("about");
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [cmsJourney, cmsSkills, cmsProjects, cmsAbout] = await Promise.all([
    getPublishedCmsJourney(),
    getPublishedCmsSkills(),
    getPublishedCmsProjects(),
    getPublishedCmsAbout(),
  ]);
  return (
    <>
      <StructuredData data={createProfilePageStructuredData()} />
      <AboutPageContent
        cmsJourney={cmsJourney}
        cmsSkills={cmsSkills}
        cmsProjects={cmsProjects}
        cmsAbout={cmsAbout}
        careerGallery={
          <Suspense fallback={null}>
            <CareerGalleryFeature />
          </Suspense>
        }
      />
    </>
  );
}
