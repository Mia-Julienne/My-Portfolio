import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { isUuid } from "@/lib/cms/validation";
import {
  CONTACT_INBOX_STATUSES,
  deleteCmsContactMessage,
  getCmsContactMessage,
  updateCmsContactMessageStatus,
} from "@/lib/cms/contact-repository";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const message = await getCmsContactMessage(service.client, id);
    if (!message) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ message }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  if (
    typeof parsed.body !== "object" ||
    parsed.body === null ||
    Array.isArray(parsed.body) ||
    Object.keys(parsed.body).length !== 1 ||
    !("status" in parsed.body) ||
    typeof parsed.body.status !== "string" ||
    !CONTACT_INBOX_STATUSES.includes(parsed.body.status as (typeof CONTACT_INBOX_STATUSES)[number])
  ) {
    return NextResponse.json({ error: "invalid_status" }, { status: 400 });
  }
  const status = parsed.body.status as (typeof CONTACT_INBOX_STATUSES)[number];
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const result = await updateCmsContactMessageStatus(service.client, id, status);
    if (!result) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ ok: true, status: result.inbox_status });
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
    const deleted = await deleteCmsContactMessage(service.client, id);
    if (!deleted) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
