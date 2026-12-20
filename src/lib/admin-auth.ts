import "server-only";

import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

const ADMIN_SESSION_COOKIE = "mia_admin_session";
const ADMIN_CSRF_COOKIE = "mia_admin_csrf";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientAddress(headers: Headers) {
  const forwarded = headers.get("x-vercel-forwarded-for");
  const xForwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  return (
    forwarded ||
    xForwarded ||
    realIp ||
    "unavailable"
  )
    .split(",")[0]
    .trim();
}

function getCredentials() {
  const password = process.env.ADMIN_PASSWORD?.trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!password || !sessionSecret || sessionSecret.length < 32) return null;
  return { password, sessionSecret };
}

function deriveCredentialDigest(value: string, sessionSecret: string) {
  return scryptSync(value, `mia-admin:${sessionSecret.slice(0, 32)}`, 64);
}

export function verifyAdminPassword(password: string) {
  const credentials = getCredentials();
  if (!credentials) return false;

  const supplied = deriveCredentialDigest(password, credentials.sessionSecret);
  const configured = deriveCredentialDigest(
    credentials.password,
    credentials.sessionSecret,
  );
  return timingSafeEqual(supplied, configured);
}

export function consumeAdminLoginAttempt(
  request: NextRequest,
  now = Date.now(),
) {
  return consumeAdminLoginAttemptFromHeaders(request.headers, now);
}

export function consumeAdminLoginAttemptFromHeaders(
  headers: Headers,
  now = Date.now(),
) {
  const key = getClientAddress(headers);
  const current = loginAttempts.get(key);

  if (current && current.resetAt > now && current.count >= 5) {
    return false;
  }

  if (!current || current.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    loginAttempts.set(key, {
      count: current.count + 1,
      resetAt: current.resetAt,
    });
  }

  for (const [address, record] of loginAttempts) {
    if (record.resetAt <= now) loginAttempts.delete(address);
  }

  return true;
}

export function resetAdminLoginAttemptsForTests() {
  loginAttempts.clear();
}

export function resetAdminLoginAttempt(request: NextRequest) {
  resetAdminLoginAttemptFromHeaders(request.headers);
}

export function resetAdminLoginAttemptFromHeaders(headers: Headers) {
  loginAttempts.delete(getClientAddress(headers));
}

function signPayload(payload: string, sessionSecret: string) {
  return createHmac("sha256", sessionSecret)
    .update(payload)
    .digest("base64url");
}

export function createAdminSession() {
  const credentials = getCredentials();
  if (!credentials) return null;

  const payload = Buffer.from(
    JSON.stringify({
      role: "admin",
      expiresAt: Date.now() + SESSION_DURATION_MS,
    }),
  ).toString("base64url");
  const signature = signPayload(payload, credentials.sessionSecret);
  return `${payload}.${signature}`;
}

export function verifyAdminSession(token: string | undefined) {
  const credentials = getCredentials();
  if (!credentials || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = signPayload(payload, credentials.sessionSecret);

  const signatureBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (
    signatureBytes.length !== expectedBytes.length ||
    !timingSafeEqual(signatureBytes, expectedBytes)
  ) {
    return false;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { role?: string; expiresAt?: number };
    return (
      data.role === "admin" &&
      typeof data.expiresAt === "number" &&
      data.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}

export function createCsrfToken() {
  return randomBytes(32).toString("base64url");
}

export function timingSafeEqualText(left: string, right: string) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return (
    leftBytes.length === rightBytes.length &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}

export function getAdminSessionCookieName() {
  return ADMIN_SESSION_COOKIE;
}

export function getAdminCsrfCookieName() {
  return ADMIN_CSRF_COOKIE;
}

export function isAdminConfigured() {
  return getCredentials() !== null;
}

export function isValidOrigin(request: NextRequest) {
  return isValidOriginHeaders(request.headers);
}

export function shouldUseSecureCookies(headers: Headers) {
  const forwardedProtoValue = headers.get("x-forwarded-proto");
  const forwardedProto = forwardedProtoValue
    ?.split(",")[0]
    .trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === "https";

  const host =
    headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    headers.get("host")?.trim();
  if (host) {
    try {
      const hostname = new URL(`http://${host}`).hostname.toLowerCase();
      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "[::1]" ||
        hostname === "::1"
      ) {
        return false;
      }
    } catch {
      // Fall through to origin/production detection.
    }
  }

  const origin = headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).protocol === "https:";
    } catch {
      return false;
    }
  }

  return process.env.NODE_ENV === "production";
}

export function isValidOriginHeaders(headers: Headers) {
  const origin = headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const host =
      headers.get("x-forwarded-host") || headers.get("host");
    return Boolean(host && originUrl.host === host);
  } catch {
    return false;
  }
}

export type AdminAuthorization =
  | { authorized: true }
  | {
      authorized: false;
      status: 401 | 403;
      error: "unauthorized" | "invalid_origin" | "invalid_csrf";
    };

export function authorizeAdminHeaders(input: {
  headers: Headers;
  sessionToken?: string;
  csrfCookie?: string;
  csrfHeader?: string;
  mutation: boolean;
}): AdminAuthorization {
  if (input.mutation && !isValidOriginHeaders(input.headers)) {
    return { authorized: false, status: 403, error: "invalid_origin" };
  }
  if (!verifyAdminSession(input.sessionToken)) {
    return { authorized: false, status: 401, error: "unauthorized" };
  }
  if (
    input.mutation &&
    (!input.csrfCookie ||
      !input.csrfHeader ||
      !timingSafeEqualText(input.csrfCookie, input.csrfHeader))
  ) {
    return { authorized: false, status: 403, error: "invalid_csrf" };
  }
  return { authorized: true };
}

export function setAdminCookies(
  response: NextResponse,
  sessionToken: string,
  csrfToken: string,
  secure = process.env.NODE_ENV === "production",
) {
  response.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });
  response.cookies.set(ADMIN_CSRF_COOKIE, csrfToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });
}

export function clearAdminCookies(
  response: NextResponse,
  secure = process.env.NODE_ENV === "production",
) {
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(ADMIN_CSRF_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
