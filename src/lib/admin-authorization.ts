import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import {
  authorizeAdminHeaders,
  getAdminCsrfCookieName,
  getAdminSessionCookieName,
  verifyAdminSession,
} from "@/lib/admin-auth";
import type { AdminAuthorization } from "@/lib/admin-auth";

export type AdminApiAuthorization = AdminAuthorization;

export function authorizeAdminApi(
  request: NextRequest,
  mutation = false,
): AdminApiAuthorization {
  return authorizeAdminHeaders({
    headers: request.headers,
    sessionToken: request.cookies.get(getAdminSessionCookieName())?.value,
    csrfCookie: request.cookies.get(getAdminCsrfCookieName())?.value,
    csrfHeader: request.headers.get("x-admin-csrf") ?? undefined,
    mutation,
  });
}

export async function requireAdminPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getAdminSessionCookieName())?.value;
  if (!verifyAdminSession(token)) redirect("/admin/login");
}
