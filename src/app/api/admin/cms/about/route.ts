import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { addCmsActivity, getCmsAbout, saveCmsAbout } from "@/lib/cms/repository";
import { validateCmsAbout } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const about = await getCmsAbout(service.client);
    return NextResponse.json({ about });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsAbout(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_about", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const id = await saveCmsAbout(service.client, validated.data);
    const logged = await addCmsActivity(
      service.client,
      validated.data.publication_status === "published" ? "publish" : "update",
      "about",
      id,
      `Updated About content (${validated.data.locale})`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ id, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
