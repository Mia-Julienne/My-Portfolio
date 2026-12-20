import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import {
  deleteAdminNotification,
  markAdminNotificationRead,
} from "@/lib/cms/notifications";
import { isUuid } from "@/lib/cms/validation";

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const notification = await markAdminNotificationRead(service.client, id);
    if (!notification) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, notification });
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
    if (!(await deleteAdminNotification(service.client, id))) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
