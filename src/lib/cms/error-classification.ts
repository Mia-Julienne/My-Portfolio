import {
  classifySupabaseError,
  getSupabaseErrorCode,
} from "@/lib/supabase-errors";

const CMS_ERROR_CODES = {
  missing_relation: "cms_table_missing",
  relation_unavailable: "cms_relation_unavailable",
  column_missing: "cms_column_unavailable",
  function_unavailable: "cms_function_unavailable",
  permission_denied: "cms_permission_denied",
  authentication_failed: "cms_authorization_failed",
  network_unavailable: "cms_network_unavailable",
  request_timeout: "cms_request_timeout",
} as const;

export function getCmsFailureCode(error: unknown): string {
  const category = classifySupabaseError(error);
  if (category !== "other") return CMS_ERROR_CODES[category];
  return getSupabaseErrorCode(error) ?? "cms_operation_failed";
}
