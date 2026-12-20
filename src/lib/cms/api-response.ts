import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { authorizeAdminApi } from "@/lib/admin-authorization";
import { getCmsFailureCode } from "@/lib/cms/error-classification";
import { CmsRepositoryError } from "@/lib/cms/repository";
import { readJsonBody } from "@/lib/request-body";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export async function readCmsJson(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "unsupported_media_type" }, { status: 415 }),
    };
  }
  const parsed = await readJsonBody(request, 128_000);
  if (!parsed.success) {
    return {
      ok: false as const,
      response:
        parsed.reason === "too-large"
          ? NextResponse.json({ error: "request_too_large" }, { status: 413 })
          : NextResponse.json({ error: "invalid_json" }, { status: 400 }),
    };
  }
  return { ok: true as const, body: parsed.value };
}

export function getCmsServiceClient() {
  const client = createSupabaseServiceClient();
  if (!client) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "supabase_not_configured" }, { status: 503 }),
    };
  }
  return { ok: true as const, client };
}

export function cmsErrorResponse(error: unknown) {
  if (error instanceof CmsRepositoryError) {
    if (error.code === "not_found") {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    if (error.code === "media_in_use") {
      return NextResponse.json({ error: "media_in_use" }, { status: 409 });
    }
    if (error.code === "media_read_only") {
      return NextResponse.json({ error: "media_read_only" }, { status: 409 });
    }
    if (error.code === "media_not_published") {
      return NextResponse.json({ error: "media_not_published" }, { status: 409 });
    }
    if (error.code === "media_not_found") {
      return NextResponse.json({ error: "media_not_found" }, { status: 404 });
    }
    if (error.code === "invalid_gallery_media") {
      return NextResponse.json({ error: "invalid_gallery_media" }, { status: 400 });
    }
    if (error.code === "23505") {
      return NextResponse.json({ error: "duplicate_key" }, { status: 409 });
    }
    if (error.code === "23514") {
      return NextResponse.json({ error: "invalid_content" }, { status: 400 });
    }
    if (error.code === "cms_count_unavailable") {
      return NextResponse.json({ error: error.code }, { status: 502 });
    }
    if (error.code === "cms_response_invalid") {
      return NextResponse.json({ error: error.code }, { status: 502 });
    }
  }
  const code = getCmsFailureCode(error);
  const statusByCode: Record<string, number> = {
    cms_table_missing: 503,
    cms_relation_unavailable: 503,
    cms_column_unavailable: 503,
    cms_function_unavailable: 503,
    cms_permission_denied: 403,
    cms_authorization_failed: 503,
    cms_network_unavailable: 503,
    cms_request_timeout: 504,
  };
  if (statusByCode[code]) {
    return NextResponse.json({ error: code }, { status: statusByCode[code] });
  }
  console.error(
    "CMS database operation failed.",
    error instanceof CmsRepositoryError
      ? error.code
      : getCmsFailureCode(error),
  );
  return NextResponse.json(
    { error: "cms_operation_failed", code },
    { status: error instanceof CmsRepositoryError ? 502 : 500 },
  );
}

export function activityWarningResponse(logged: boolean) {
  return logged ? undefined : "activity_log_failed";
}

export function requireCmsApiAdmin(
  request: NextRequest,
  mutation = false,
) {
  const authorization = authorizeAdminApi(request, mutation);
  return authorization.authorized
    ? null
    : NextResponse.json(
        { error: authorization.error },
        { status: authorization.status },
      );
}
