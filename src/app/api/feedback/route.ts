import { createHmac } from "node:crypto";
import { revalidatePath } from "next/cache";
import { validateFeedbackPayload } from "@/lib/form-validation";
import { readJsonBody } from "@/lib/request-body";
import { submitFeedback } from "@/lib/feedback-repository";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 8 * 1024;

function getRequestAddress(request: Request) {
  const vercelForwardedFor = request.headers.get("x-vercel-forwarded-for");
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return (
    vercelForwardedFor ||
    forwardedFor ||
    realIp ||
    "unavailable"
  )
    .split(",")[0]
    .trim();
}

function getSubjectHash(request: Request) {
  const secret = process.env.FEEDBACK_RATE_LIMIT_SECRET;
  if (!secret) return null;

  return createHmac("sha256", secret)
    .update(getRequestAddress(request))
    .digest("hex");
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return Response.json({ error: "unsupported_media_type" }, { status: 415 });
  }

  const body = await readJsonBody(request, MAX_BODY_BYTES);
  if (!body.success) {
    return Response.json(
      { error: body.reason === "too-large" ? "request_too_large" : "invalid_json" },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }

  const validation = validateFeedbackPayload(body.value);
  if (!validation.success) {
    return Response.json(
      { error: "invalid_submission", fields: validation.errors },
      { status: 400 },
    );
  }

  const subjectHash = getSubjectHash(request);
  if (!subjectHash) {
    return Response.json({ error: "feedback_not_configured" }, { status: 503 });
  }

  let result: Awaited<ReturnType<typeof submitFeedback>>;
  try {
    result = await submitFeedback(validation.data, subjectHash);
  } catch {
    console.error("Feedback submission service is unavailable.");
    return Response.json({ error: "feedback_submission_failed" }, { status: 503 });
  }

  if (result === "unconfigured") {
    return Response.json({ error: "feedback_not_configured" }, { status: 503 });
  }
  if (result === "throttled") {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  if (result === "duplicate") {
    return Response.json({ error: "duplicate_submission" }, { status: 409 });
  }
  if (result === "migration-required") {
    return Response.json({ error: "feedback_migration_required" }, { status: 503 });
  }
  if (result === "permission-denied") {
    return Response.json({ error: "feedback_permission_denied" }, { status: 503 });
  }
  if (result === "error") {
    return Response.json({ error: "feedback_submission_failed" }, { status: 502 });
  }

  revalidatePath("/");
  const { id, author, quote, rating } = result.feedback;
  return Response.json(
    { ok: true, feedback: { id, author, quote, rating } },
    { status: 201 },
  );
}
