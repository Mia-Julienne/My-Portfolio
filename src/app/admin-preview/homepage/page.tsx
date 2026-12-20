import type { Metadata } from "next";
import { HomepagePreview } from "@/app/admin/homepage-preview";
import { getCmsServiceClient } from "@/lib/cms/api-response";
import { listCmsHomepageSections } from "@/lib/cms/homepage-repository";
import { buildCmsHomepagePreviewTranslations } from "@/lib/cms/homepage-preview";
import { getPublicFeedback } from "@/lib/feedback-repository";
import { requireAdminPage } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Homepage Preview",
  robots: { index: false, follow: false },
};

export default async function HomepagePreviewPage() {
  await requireAdminPage();
  const service = getCmsServiceClient();
  if (!service.ok) {
    return (
      <section className="homepage-preview-unavailable" role="status">
        <h1>Homepage preview unavailable</h1>
        <p>The CMS service is not configured for this environment.</p>
      </section>
    );
  }

  const [sections, feedback] = await Promise.all([
    listCmsHomepageSections(service.client),
    getPublicFeedback(),
  ]);
  const translations = buildCmsHomepagePreviewTranslations(sections);

  return (
    <HomepagePreview
      feedback={feedback.feedback}
      feedbackStatus={feedback.status}
      translations={translations}
    />
  );
}
