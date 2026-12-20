import { NextRequest, NextResponse } from "next/server";
import {
  authorizeAdminApi,
} from "@/lib/admin-authorization";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import {
  isMissingSupabaseSchemaObject,
  isSupabasePermissionDenied,
} from "@/lib/supabase-errors";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authorization = authorizeAdminApi(request);
  if (!authorization.authorized) {
    return NextResponse.json(
      { error: authorization.error },
      { status: authorization.status },
    );
  }

  const status = request.nextUrl.searchParams.get("status") ?? "pending";
  if (!["pending", "approved", "rejected", "all"].includes(status)) {
    return NextResponse.json({ error: "invalid_status" }, { status: 400 });
  }
  const sort = request.nextUrl.searchParams.get("sort") ?? "newest";
  if (sort !== "newest" && sort !== "oldest") {
    return NextResponse.json({ error: "invalid_sort" }, { status: 400 });
  }
  const rawLimit = request.nextUrl.searchParams.get("limit") ?? "100";
  const rawOffset = request.nextUrl.searchParams.get("offset") ?? "0";
  if (
    !/^\d+$/.test(rawLimit) ||
    !/^\d+$/.test(rawOffset) ||
    Number(rawLimit) < 1 ||
    Number(rawLimit) > 100 ||
    Number(rawOffset) > 100_000
  ) {
    return NextResponse.json({ error: "invalid_pagination" }, { status: 400 });
  }
  const limit = Number(rawLimit);
  const offset = Number(rawOffset);

  const client = createSupabaseServiceClient();
  if (!client) {
    return NextResponse.json({ error: "admin_not_configured" }, { status: 503 });
  }

  let query = client
    .from("portfolio_feedback")
    .select("id,name,email,message,rating,approval_status,created_at", { count: "exact" })
    .order("created_at", { ascending: sort === "oldest" })
    .range(offset, offset + limit - 1);
  if (status !== "all") query = query.eq("approval_status", status);

  const { data, error, count } = await query;
  if (error) {
    console.error("Admin feedback list failed.", error.code ?? "unknown");
    if (isMissingSupabaseSchemaObject(error)) {
      return NextResponse.json({ error: "feedback_migration_required" }, { status: 503 });
    }
    if (isSupabasePermissionDenied(error)) {
      return NextResponse.json({ error: "feedback_permission_denied" }, { status: 503 });
    }
    return NextResponse.json({ error: "feedback_list_failed" }, { status: 502 });
  }
  if (data === null) {
    return NextResponse.json({ error: "feedback_response_invalid" }, { status: 502 });
  }
  if (count === null) {
    return NextResponse.json({ error: "feedback_count_unavailable" }, { status: 502 });
  }

  return NextResponse.json(
    { feedback: data, count, limit, offset },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
