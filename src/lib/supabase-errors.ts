export function getSupabaseErrorCode(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return null;
}

export type SupabaseErrorCategory =
  | "missing_relation"
  | "relation_unavailable"
  | "column_missing"
  | "function_unavailable"
  | "permission_denied"
  | "authentication_failed"
  | "network_unavailable"
  | "request_timeout"
  | "other";

const NETWORK_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "FETCH_ERROR",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const TIMEOUT_ERROR_CODES = new Set(["ETIMEDOUT", "UND_ERR_HEADERS_TIMEOUT"]);

export function classifySupabaseError(error: unknown): SupabaseErrorCategory {
  let current = error;
  for (let depth = 0; depth < 4; depth += 1) {
    if (typeof current !== "object" || current === null) break;

    const code = getSupabaseErrorCode(current);
    if (code === "42P01") return "missing_relation";
    if (code === "PGRST205") return "relation_unavailable";
    if (code === "PGRST204") return "column_missing";
    if (code === "PGRST202") return "function_unavailable";
    if (code === "42501") return "permission_denied";
    if (code === "PGRST301") return "authentication_failed";
    if (code && TIMEOUT_ERROR_CODES.has(code)) return "request_timeout";
    if (code && NETWORK_ERROR_CODES.has(code)) return "network_unavailable";

    const name =
      "name" in current && typeof current.name === "string" ? current.name : "";
    if (name === "AbortError" || name === "TimeoutError") {
      return "request_timeout";
    }
    if (name === "FetchError" || name === "NetworkError") {
      return "network_unavailable";
    }
    if (
      current instanceof TypeError &&
      /fetch|network/i.test(current.message)
    ) {
      return "network_unavailable";
    }

    current = "cause" in current ? current.cause : null;
  }
  return "other";
}

export function isMissingSupabaseRelation(error: unknown): boolean {
  return ["42P01", "PGRST205"].includes(
    getSupabaseErrorCode(error) ?? "",
  );
}

export function isMissingSupabaseColumn(error: unknown): boolean {
  return getSupabaseErrorCode(error) === "PGRST204";
}

export function isMissingSupabaseFunction(error: unknown): boolean {
  return getSupabaseErrorCode(error) === "PGRST202";
}

export function isMissingSupabaseSchemaObject(error: unknown): boolean {
  return (
    isMissingSupabaseRelation(error) ||
    isMissingSupabaseColumn(error) ||
    isMissingSupabaseFunction(error)
  );
}

export function isSupabasePermissionDenied(error: unknown): boolean {
  return ["42501", "PGRST301"].includes(
    getSupabaseErrorCode(error) ?? "",
  );
}
