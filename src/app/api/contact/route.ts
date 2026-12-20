import nodemailer from "nodemailer";
import {
  isValidEmail,
  validateContactPayload,
  type ContactInquiryType,
} from "@/lib/form-validation";
import { getContactRateLimitSubjectHash } from "@/lib/contact-rate-limit";
import { readJsonBody } from "@/lib/request-body";
import {
  createOrGetCmsContactMessage,
  consumeCmsContactRateLimit,
  setCmsContactDelivery,
} from "@/lib/cms/contact-repository";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import {
  isMissingSupabaseSchemaObject,
  isSupabasePermissionDenied,
} from "@/lib/supabase-errors";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 12 * 1024;
const inquiryLabels: Record<ContactInquiryType, string> = {
  "project-collaboration": "Project collaboration",
  "website-application-development": "Website or application development",
  "ui-ux-design": "UI/UX design",
  "internship-employment": "Internship or employment opportunity",
  "general-inquiry": "General inquiry",
  other: "Other",
};

function getSmtpConfiguration() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const secureValue = process.env.SMTP_SECURE?.trim().toLowerCase();
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASS?.replace(/\s/g, "");
  const from = process.env.SMTP_FROM?.trim();
  const recipient = process.env.CONTACT_TO_EMAIL?.trim();
  const confirmationValue =
    process.env.CONTACT_SEND_CONFIRMATION?.trim().toLowerCase() ?? "false";

  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    (secureValue !== "true" && secureValue !== "false") ||
    !user ||
    !password ||
    !from ||
    !recipient ||
    !isValidEmail(user) ||
    !isValidEmail(recipient) ||
    (confirmationValue !== "true" && confirmationValue !== "false")
  ) {
    return null;
  }

  const displayNameMatch = from?.match(/^([^<]+)<([^<>]+)>$/);
  const displayName = displayNameMatch?.[1]?.trim();
  const configuredFromAddress = displayNameMatch?.[2]?.trim() || from;
  const senderAddress =
    configuredFromAddress && isValidEmail(configuredFromAddress)
      ? configuredFromAddress
      : user;
  const senderAddressMatchesUser =
    senderAddress.toLowerCase() === user.toLowerCase();

  return {
    host,
    port,
    secure: secureValue === "true",
    user,
    password,
    from: displayName
      ? `${displayName} <${senderAddressMatchesUser ? user : user}>`
      : user,
    recipient,
    sendConfirmation: confirmationValue === "true",
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSafeErrorCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code.replace(/[^A-Z0-9_-]/gi, "").slice(0, 40) || "unknown";
  }
  return "unknown";
}

function getSubmissionDate() {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "full",
    timeStyle: "long",
    timeZone: "UTC",
  }).format(new Date());
}

function validIdempotencyKey(value: string | null): value is string {
  return value !== null &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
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

  const result = validateContactPayload(body.value);
  if (!result.success) {
    return Response.json({ error: "invalid_submission", fields: result.errors }, { status: 400 });
  }

  const submissionKey = request.headers.get("idempotency-key");
  if (!validIdempotencyKey(submissionKey)) {
    return Response.json({ error: "invalid_submission_key" }, { status: 400 });
  }

  const { name, email, subject, message } = result.data;
  const service = createSupabaseServiceClient();
  if (!service) {
    return Response.json({ error: "contact_persistence_unavailable" }, { status: 503 });
  }
  const subjectHash = getContactRateLimitSubjectHash(
    request,
    process.env.FEEDBACK_RATE_LIMIT_SECRET,
  );
  if (!subjectHash) {
    return Response.json({ error: "contact_rate_limit_not_configured" }, { status: 503 });
  }
  try {
    if (!(await consumeCmsContactRateLimit(service, subjectHash))) {
      return Response.json({ error: "rate_limited" }, { status: 429 });
    }
  } catch (error) {
    console.error(
      "Contact rate-limit service failed.",
      error instanceof Error && "code" in error ? error.code : "unknown",
    );
    if (isMissingSupabaseSchemaObject(error)) {
      return Response.json({ error: "contact_migration_required" }, { status: 503 });
    }
    if (isSupabasePermissionDenied(error)) {
      return Response.json({ error: "contact_permission_denied" }, { status: 503 });
    }
    return Response.json({ error: "contact_rate_limit_unavailable" }, { status: 503 });
  }

  let savedMessage: Awaited<ReturnType<typeof createOrGetCmsContactMessage>>;
  try {
    savedMessage = await createOrGetCmsContactMessage(service, {
      submission_key: submissionKey,
      sender_name: name,
      sender_email: email,
      inquiry_type: subject,
      message,
    });
  } catch (error) {
    console.error(
      "Contact message persistence failed.",
      error instanceof Error && "code" in error ? error.code : "unknown",
    );
    if (isSupabasePermissionDenied(error)) {
      return Response.json({ error: "contact_permission_denied" }, { status: 503 });
    }
    return Response.json(
      { error: isMissingSupabaseSchemaObject(error) ? "contact_migration_required" : "contact_persistence_failed" },
      { status: 503 },
    );
  }

  if (
    !savedMessage.created &&
    (
      savedMessage.message.sender_name !== name ||
      savedMessage.message.sender_email !== email ||
      savedMessage.message.inquiry_type !== subject ||
      savedMessage.message.message !== message
    )
  ) {
    return Response.json({ error: "idempotency_conflict" }, { status: 409 });
  }

  if (savedMessage.message.delivery_status === "accepted") {
    return Response.json({
      ok: true,
      stored: true,
      confirmationRequested: false,
      confirmationSent: false,
    });
  }

  const smtp = getSmtpConfiguration();
  if (!smtp) {
    return Response.json(
      { error: "contact_email_not_configured", stored: true },
      { status: 503 },
    );
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(inquiryLabels[subject]);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");
  const submissionDate = getSubmissionDate();
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    await transport.sendMail({
      from: smtp.from,
      to: smtp.recipient,
      replyTo: email,
      subject: `Portfolio inquiry: ${inquiryLabels[subject]}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Inquiry: ${inquiryLabels[subject]}`,
        `Submitted: ${submissionDate}`,
        "",
        "Message:",
        message,
      ].join("\n"),
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#211327"><h2 style="margin-bottom:20px">Portfolio inquiry</h2><p><strong>Name</strong><br>${safeName}</p><p><strong>Email</strong><br>${safeEmail}</p><p><strong>Inquiry</strong><br>${safeSubject}</p><p><strong>Submitted (UTC)</strong><br>${escapeHtml(submissionDate)}</p><p><strong>Message</strong></p><p>${safeMessage}</p></div>`,
    });
  } catch (error) {
    console.error("Contact email delivery failed.", getSafeErrorCode(error));
    try {
      await setCmsContactDelivery(
        service,
        savedMessage.message.id,
        "failed",
        getSafeErrorCode(error),
      );
    } catch (statusError) {
      console.error(
        "Contact email failure status could not be saved.",
        statusError instanceof Error && "code" in statusError ? statusError.code : "unknown",
      );
    }
    transport.close();
    return Response.json({ error: "email_delivery_failed" }, { status: 502 });
  }

  try {
    await setCmsContactDelivery(service, savedMessage.message.id, "accepted");
  } catch (error) {
    console.error(
      "Accepted contact email status could not be saved.",
      error instanceof Error && "code" in error ? error.code : "unknown",
    );
  }

  let confirmationSent = false;
  if (smtp.sendConfirmation) {
    try {
      await transport.sendMail({
        from: smtp.from,
        to: email,
        subject: "We received your portfolio inquiry",
        text: `Hello ${name},\n\nThank you for getting in touch. Your message has been received and will be reviewed.\n\nEmma`,
        html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#211327"><p>Hello ${safeName},</p><p>Thank you for getting in touch. Your message has been received and will be reviewed.</p><p>Emma</p></div>`,
      });
      confirmationSent = true;
    } catch (error) {
      console.error("Contact confirmation email failed.", getSafeErrorCode(error));
    }
  }

  transport.close();
  return Response.json(
    {
      ok: true,
      stored: true,
      confirmationRequested: smtp.sendConfirmation,
      confirmationSent,
    },
    { status: confirmationSent || !smtp.sendConfirmation ? 200 : 202 },
  );
}
