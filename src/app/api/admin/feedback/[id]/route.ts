import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdminApi } from "@/lib/admin-authorization";
import { addCmsActivity } from "@/lib/cms/repository";
import { isUuid } from "@/lib/cms/validation";
import { readJsonBody } from "@/lib/request-body";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function requireMutationAuthorization(request: NextRequest) {
  const authorization = authorizeAdminApi(request, true);
  return authorization.authorized
    ? null
    : NextResponse.json(
        { error: authorization.error },
        { status: authorization.status },
      );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = requireMutationAuthorization(request);
  if (denied) return denied;

  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "unsupported_media_type" }, { status: 415 });
  }
  const body = await readJsonBody(request, 2_048);
  if (!body.success) {
    return NextResponse.json(
      { error: body.reason === "too-large" ? "request_too_large" : "invalid_json" },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }
  if (
    typeof body.value !== "object" ||
    body.value === null ||
    Array.isArray(body.value) ||
    Object.keys(body.value).some((key) => key !== "action")
  ) {
    return NextResponse.json({ error: "invalid_submission" }, { status: 400 });
  }
  const action = (body.value as { action?: unknown }).action;
  if (action !== "approve" && action !== "reject" && action !== "revoke") {
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const client = createSupabaseServiceClient();
  if (!client) {
    return NextResponse.json({ error: "admin_not_configured" }, { status: 503 });
  }

  const status =
    action === "approve" ? "approved" : action === "reject" ? "rejected" : "pending";
  let updateQuery = client
    .from("portfolio_feedback")
    .update({ approval_status: status })
    .eq("id", id);
  if (action === "revoke") {
    updateQuery = updateQuery.eq("approval_status", "approved");
  }
  const { data, error } = await updateQuery
    .select("id,approval_status")
    .maybeSingle();
  if (error) {
    console.error("Admin feedback update failed.", error.code ?? "unknown");
    return NextResponse.json({ error: "feedback_update_failed" }, { status: 502 });
  }
  if (!data) {
    return NextResponse.json({ error: "feedback_not_found" }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true, feedback: data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = requireMutationAuthorization(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const client = createSupabaseServiceClient();
  if (!client) {
    return NextResponse.json({ error: "admin_not_configured" }, { status: 503 });
  }

  const { data, error } = await client
    .from("portfolio_feedback")
    .delete()
    .eq("id", id)
    .eq("approval_status", "approved")
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("Admin feedback delete failed.", error.code ?? "unknown");
    return NextResponse.json({ error: "feedback_delete_failed" }, { status: 502 });
  }
  if (!data) {
    return NextResponse.json({ error: "feedback_not_found" }, { status: 404 });
  }

  const logged = await addCmsActivity(
    client,
    "delete",
    "feedback",
    id,
    "Deleted approved feedback",
  );
  revalidatePath("/");
  return NextResponse.json({
    ok: true,
    warning: logged ? undefined : "activity_log_failed",
  });
}
