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
  deleteCmsProject,
  saveCmsProject,
} from "@/lib/cms/repository";
import { isUuid, validateCmsProject } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsProject(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_project", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  try {
    await saveCmsProject(service.client, id, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "update",
      "project",
      id,
      `Updated project ${validated.data.slug}`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ ok: true, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  try {
    await deleteCmsProject(service.client, id);
    const logged = await addCmsActivity(
      service.client,
      "delete",
      "project",
      id,
      "Deleted a project",
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ ok: true, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
