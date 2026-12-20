import { NextRequest, NextResponse } from "next/server";
import {
  clearAdminCookies,
  consumeAdminLoginAttempt,
  createAdminSession,
  createCsrfToken,
  getAdminCsrfCookieName,
  resetAdminLoginAttempt,
  isAdminConfigured,
  setAdminCookies,
  verifyAdminPassword,
  verifyAdminSession,
  getAdminSessionCookieName,
  isValidOrigin,
  timingSafeEqualText,
  shouldUseSecureCookies,
} from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { authenticated: false, configured: false },
      { status: 503 },
    );
  }

  const session = request.cookies.get(getAdminSessionCookieName())?.value;
  const authenticated = verifyAdminSession(session);
  if (authenticated) {
    const csrfToken =
      request.cookies.get(getAdminCsrfCookieName())?.value ?? createCsrfToken();
    const response = NextResponse.json({ authenticated: true, csrfToken });
    const secure = shouldUseSecureCookies(request.headers);
    response.cookies.set(getAdminCsrfCookieName(), csrfToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return response;
  }

  const csrfToken =
    request.cookies.get(getAdminCsrfCookieName())?.value ?? createCsrfToken();
  const response = NextResponse.json({
    authenticated: false,
    configured: true,
    csrfToken,
  });
  const secure = shouldUseSecureCookies(request.headers);
  response.cookies.set(getAdminCsrfCookieName(), csrfToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}

export async function POST(request: NextRequest) {
  if (!isValidOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "admin_not_configured" }, { status: 503 });
  }
  if (!consumeAdminLoginAttempt(request)) {
    return NextResponse.json({ error: "login_rate_limited" }, { status: 429 });
  }

  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "unsupported_media_type" }, { status: 415 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "invalid_submission" }, { status: 400 });
  }

  const { password, csrfToken } = body as {
    password?: unknown;
    csrfToken?: unknown;
  };
  const cookieToken = request.cookies.get(getAdminCsrfCookieName())?.value;
  if (typeof password !== "string" || !password) {
    return NextResponse.json({ error: "invalid_login" }, { status: 401 });
  }
  if (
    typeof csrfToken !== "string" ||
    !cookieToken ||
    !timingSafeEqualText(csrfToken, cookieToken)
  ) {
    return NextResponse.json({ error: "invalid_csrf" }, { status: 403 });
  }
  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "invalid_login" }, { status: 401 });
  }
  resetAdminLoginAttempt(request);

  const sessionToken = createAdminSession();
  if (!sessionToken) {
    return NextResponse.json({ error: "admin_not_configured" }, { status: 503 });
  }
  const newCsrfToken = createCsrfToken();
  const response = NextResponse.json({ authenticated: true, csrfToken: newCsrfToken });
  setAdminCookies(
    response,
    sessionToken,
    newCsrfToken,
    shouldUseSecureCookies(request.headers),
  );
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!isValidOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }
  const session = request.cookies.get(getAdminSessionCookieName())?.value;
  if (!verifyAdminSession(session)) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const csrfToken = request.headers.get("x-admin-csrf");
  const cookieToken = request.cookies.get(getAdminCsrfCookieName())?.value;
  if (
    !csrfToken ||
    !cookieToken ||
    !timingSafeEqualText(csrfToken, cookieToken)
  ) {
    return NextResponse.json({ error: "invalid_csrf" }, { status: 403 });
  }
  const response = NextResponse.json({ authenticated: false });
  clearAdminCookies(response, shouldUseSecureCookies(request.headers));
  return response;
}
