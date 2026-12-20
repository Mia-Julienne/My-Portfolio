import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { addCmsActivity } from "@/lib/cms/repository";
import {
  listCmsHomepageSections,
  saveCmsHomepageSection,
} from "@/lib/cms/homepage-repository";
import { validateCmsHomepageSection } from "@/lib/cms/studio-validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    return NextResponse.json(
      { sections: await listCmsHomepageSections(service.client) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsHomepageSection(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_homepage_section", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const id = await saveCmsHomepageSection(service.client, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "save",
      "homepage_section",
      id,
      `Saved homepage section ${validated.data.section_key}`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json(
      { id, warning: activityWarningResponse(logged) },
      { status: 200 },
    );
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
