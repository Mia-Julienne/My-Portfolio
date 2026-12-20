import { NextRequest, NextResponse } from "next/server";
import {
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import {
  CONTACT_INBOX_STATUSES,
  listCmsContactMessages,
} from "@/lib/cms/contact-repository";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;

  const params = request.nextUrl.searchParams;
  const rawStatus = params.get("status") ?? "all";
  if (
    rawStatus !== "all" &&
    !CONTACT_INBOX_STATUSES.includes(rawStatus as (typeof CONTACT_INBOX_STATUSES)[number])
  ) {
    return NextResponse.json({ error: "invalid_status" }, { status: 400 });
  }
  const rawPage = params.get("page") ?? "1";
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : Number.NaN;
  if (!Number.isInteger(page) || page < 1 || page > 10000) {
    return NextResponse.json({ error: "invalid_page" }, { status: 400 });
  }
  const rawPageSize = params.get("page_size") ?? "25";
  const pageSize = /^\d{1,2}$/.test(rawPageSize) ? Number(rawPageSize) : Number.NaN;
  if (![10, 25, 50].includes(pageSize)) {
    return NextResponse.json({ error: "invalid_page_size" }, { status: 400 });
  }
  const rawOrder = params.get("order") ?? "newest";
  if (rawOrder !== "newest" && rawOrder !== "oldest") {
    return NextResponse.json({ error: "invalid_order" }, { status: 400 });
  }
  const search = params.get("q") ?? "";
  if (search.length > 200) {
    return NextResponse.json({ error: "search_too_long" }, { status: 400 });
  }

  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const result = await listCmsContactMessages(service.client, {
      status: rawStatus === "all" ? undefined : rawStatus as (typeof CONTACT_INBOX_STATUSES)[number],
      search,
      page,
      pageSize,
      order: rawOrder,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
