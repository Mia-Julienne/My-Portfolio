import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { getCmsOverview } from "@/lib/cms/repository";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const overview = await getCmsOverview(service.client);
    return NextResponse.json({ overview });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
