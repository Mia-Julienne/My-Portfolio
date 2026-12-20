export class AdminApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number) {
    super(code);
    this.name = "AdminApiError";
    this.code = code;
    this.status = status;
  }
}

type AdminRequestOptions = {
  method?: string;
  csrfToken?: string;
  body?: unknown;
  timeoutMs?: number;
};

const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;

export async function adminRequest<T>(
  url: string,
  options: AdminRequestOptions = {},
): Promise<T> {
  const headers = new Headers();
  const method = options.method ?? "GET";
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }
  if (method !== "GET") {
    if (!options.csrfToken) throw new AdminApiError("csrf_not_ready", 403);
    headers.set("x-admin-csrf", options.csrfToken);
  }
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
  );
  try {
    const response = await fetch(url, {
      method,
      credentials: "same-origin",
      headers,
      body,
      signal: controller.signal,
    });
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      if (controller.signal.aborted) {
        throw new AdminApiError("request_timeout", 408);
      }
      throw new AdminApiError("invalid_server_response", response.status);
    }
    if (!response.ok) {
      const code =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "cms_operation_failed";
      throw new AdminApiError(code, response.status);
    }
    return payload as T;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AdminApiError("request_timeout", 408);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function adminErrorMessage(error: unknown) {
  if (!(error instanceof AdminApiError)) {
    return "The request could not be completed. Check your connection and try again.";
  }
  switch (error.code) {
    case "unauthorized":
      return "Your administrator session is no longer valid. Sign in again to continue.";
    case "invalid_origin":
      return "The request origin could not be verified. Reload the dashboard and try again.";
    case "invalid_csrf":
      return "The secure session token could not be verified. Reload the dashboard and try again.";
    case "supabase_not_configured":
      return "CMS access is not configured. Set the server-only Supabase secret key.";
    case "cms_migration_required":
      return "CMS tables are unavailable in the configured Supabase schema. Verify the remote migration history and API schema exposure.";
    case "cms_table_missing":
      return "This CMS table is missing from the configured Supabase schema. Apply the approved CMS migration before using this module.";
    case "cms_relation_unavailable":
      return "This CMS table is unavailable through the Supabase API schema cache. Confirm that it exists in public and is exposed to the Data API; apply the approved migration if it is missing.";
    case "cms_column_unavailable":
      return "The Supabase API schema is missing a column required by this CMS module. Verify the matching migration and schema cache.";
    case "cms_function_unavailable":
      return "A database function required by this CMS operation is unavailable. Verify its migration and API schema cache.";
    case "cms_permission_denied":
      return "Supabase denied access to this CMS source. Verify the server role's grants and row-level security policies.";
    case "cms_authorization_failed":
      return "Supabase rejected the server authorization. Verify the server-side role configuration without exposing its credentials.";
    case "cms_network_unavailable":
      return "The CMS could not reach Supabase. Check the connection and retry.";
    case "cms_request_timeout":
      return "The Supabase request timed out. Check the connection and retry.";
    case "cms_count_unavailable":
      return "The data source did not return a record count, so no zero was assumed. Retry the request.";
    case "cms_response_invalid":
      return "The data source returned an invalid response. Retry the request.";
    case "request_timeout":
      return "The server did not respond in time. Check the connection and retry.";
    case "invalid_csrf":
    case "csrf_not_ready":
      return "The secure session token is not ready. Refresh the dashboard and try again.";
    case "media_not_published":
      return "Projects using uploaded draft images must stay drafts until a public media workflow is configured.";
    case "media_in_use":
      return "This image is linked to content. Remove those links before deleting it.";
    case "media_read_only":
      return "Only unused CMS staging uploads can be deleted. Existing public media is protected.";
    case "media_storage_unavailable":
      return "The private CMS Storage bucket is unavailable. Follow the Storage setup steps in the README.";
    case "storage_cleanup_failed":
      return "The media record was removed, but the Storage object could not be cleaned up.";
    case "activity_log_failed":
      return "The content change was saved, but its activity entry could not be recorded.";
    case "duplicate_key":
      return "That slug or setting key is already in use.";
    case "not_found":
      return "This item no longer exists. Reload the list and try again.";
    default:
      return "The CMS could not complete this operation. Review the values and try again.";
  }
}

export function responseWarningMessage(warning: unknown) {
  if (warning === "activity_log_failed" || warning === "storage_cleanup_failed") {
    return adminErrorMessage(new AdminApiError(warning, 200));
  }
  return "";
}
