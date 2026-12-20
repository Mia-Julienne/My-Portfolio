import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import {
  addCmsActivity,
  deleteCmsMediaMetadata,
  saveCmsMediaDescription,
} from "@/lib/cms/repository";
import {
  isUuid,
  validateCmsMediaDescription,
} from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsMediaDescription(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_media_description", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    await saveCmsMediaDescription(
      service.client,
      id,
      validated.data.locale,
      validated.data.alt_text,
    );
    const logged = await addCmsActivity(
      service.client,
      "update",
      "media_asset",
      id,
      `Updated image description (${validated.data.locale})`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({
      ok: true,
      warning: activityWarningResponse(logged),
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  try {
    const asset = await deleteCmsMediaMetadata(service.client, id);
    const removal = await service.client.storage
      .from(asset.bucket_id)
      .remove([asset.object_path]);
    if (removal.error) {
      console.error(
        "CMS media object cleanup failed.",
        removal.error.name ?? "storage_error",
        removal.error.statusCode ?? "unknown",
      );
    }
    const logged = await addCmsActivity(
      service.client,
      "delete",
      "media_asset",
      id,
      "Deleted a CMS staging image",
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({
      ok: true,
      warning: !removal.error
        ? activityWarningResponse(logged)
        : "storage_cleanup_failed",
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
