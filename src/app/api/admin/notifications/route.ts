import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { listAdminNotifications } from "@/lib/cms/notifications";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;

  const rawLimit = request.nextUrl.searchParams.get("limit") ?? "30";
  if (!/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 50) {
    return NextResponse.json({ error: "invalid_limit" }, { status: 400 });
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const snapshot = await listAdminNotifications(service.client, Number(rawLimit));
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
