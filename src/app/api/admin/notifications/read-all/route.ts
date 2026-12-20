import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { markAllAdminNotificationsRead } from "@/lib/cms/notifications";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;

  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const updated = await markAllAdminNotificationsRead(service.client);
    return NextResponse.json({ ok: true, updated });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
