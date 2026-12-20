import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { listCmsActivity } from "@/lib/cms/repository";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const activity = await listCmsActivity(service.client);
    return NextResponse.json({ activity }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
