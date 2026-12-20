"use server";

import { cookies, headers } from "next/headers";
import {
  consumeAdminLoginAttemptFromHeaders,
  createAdminSession,
  createCsrfToken,
  getAdminCsrfCookieName,
  getAdminSessionCookieName,
  isAdminConfigured,
  isValidOriginHeaders,
  resetAdminLoginAttemptFromHeaders,
  shouldUseSecureCookies,
  verifyAdminPassword,
} from "@/lib/admin-auth";

export async function loginAdmin(
  _previousState: {
    authenticated: boolean;
    configured: boolean;
    error: string | null;
  },
  formData: FormData,
) {
  const requestHeaders = await headers();
  if (!isValidOriginHeaders(requestHeaders)) {
    return { authenticated: false, configured: true, error: "invalid_origin" };
  }
  if (!isAdminConfigured()) {
    return {
      authenticated: false,
      configured: false,
      error: "admin_not_configured",
    };
  }
  if (!consumeAdminLoginAttemptFromHeaders(requestHeaders)) {
    return {
      authenticated: false,
      configured: true,
      error: "login_rate_limited",
    };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !password || !verifyAdminPassword(password)) {
    return { authenticated: false, configured: true, error: "invalid_login" };
  }

  resetAdminLoginAttemptFromHeaders(requestHeaders);
  const sessionToken = createAdminSession();
  if (!sessionToken) {
    return {
      authenticated: false,
      configured: false,
      error: "admin_not_configured",
    };
  }

  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    secure: shouldUseSecureCookies(requestHeaders),
    sameSite: "strict" as const,
    path: "/",
    maxAge: 8 * 60 * 60,
  };
  cookieStore.set(getAdminSessionCookieName(), sessionToken, cookieOptions);
  cookieStore.set(getAdminCsrfCookieName(), createCsrfToken(), cookieOptions);

  return { authenticated: true, configured: true, error: null };
}
