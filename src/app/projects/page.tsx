import type { Metadata } from "next";
import { ProjectsPageContent } from "@/app/projects/projects-page";
import { StructuredData } from "@/components/structured-data";
import { createPageMetadata } from "@/lib/seo";
import { createProjectsStructuredData } from "@/lib/structured-data";
import { getPublishedCmsProjects } from "@/lib/public-cms";

export const metadata: Metadata = createPageMetadata("projects");
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const cmsProjects = await getPublishedCmsProjects();
  return (
    <>
      <StructuredData data={createProjectsStructuredData()} />
      <ProjectsPageContent cmsProjects={cmsProjects} />
    </>
  );
}
