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
  listCmsCareerGalleryItems,
  saveCmsCareerGalleryItem,
} from "@/lib/cms/gallery-repository";
import { validateCmsCareerGalleryItem } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const items = await listCmsCareerGalleryItems(service.client);
    return NextResponse.json(
      { items },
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
  const validated = validateCmsCareerGalleryItem(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_gallery_item", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const id = await saveCmsCareerGalleryItem(service.client, null, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "create",
      "career_gallery_item",
      id,
      "Created a career gallery item",
    );
    revalidatePublicCmsPaths();
    return NextResponse.json(
      { id, warning: activityWarningResponse(logged) },
      { status: 201 },
    );
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
