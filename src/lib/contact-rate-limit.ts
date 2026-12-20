import { createHmac } from "node:crypto";

function getRequestAddress(request: Request) {
  const vercelForwardedFor = request.headers.get("x-vercel-forwarded-for");
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return (vercelForwardedFor || forwardedFor || realIp || "unavailable")
    .split(",")[0]
    .trim();
}

export function getContactRateLimitSubjectHash(
  request: Request,
  secret: string | undefined,
) {
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`contact:${getRequestAddress(request)}`)
    .digest("hex");
}
