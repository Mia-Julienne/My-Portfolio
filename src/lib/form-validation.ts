export const contactInquiryTypes = [
  "project-collaboration",
  "website-application-development",
  "ui-ux-design",
  "internship-employment",
  "general-inquiry",
  "other",
] as const;

export type ContactInquiryType = (typeof contactInquiryTypes)[number];
export type FormField = "name" | "email" | "subject" | "message" | "rating";
export type ValidationCode =
  | "required"
  | "tooShort"
  | "tooLong"
  | "invalidEmail"
  | "invalidChoice"
  | "invalidRating"
  | "invalidType"
  | "unknownField"
  | "honeypot";

type ValidationResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      errors: Partial<Record<FormField | "form", ValidationCode>>;
    };

export type ContactPayload = {
  name: string;
  email: string;
  subject: ContactInquiryType;
  message: string;
};

export type FeedbackPayload = {
  name: string;
  email: string | null;
  message: string;
  rating: number | null;
};

const EMAIL_PATTERN =
  /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stripControlCharacters(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function cleanSingleLine(value: string) {
  return stripControlCharacters(value.replace(/[\r\n\t]+/g, " ")).trim();
}

function cleanMessage(value: string) {
  return stripControlCharacters(value.replace(/\r\n?/g, "\n")).trim();
}

function hasOnlyFields(
  value: Record<string, unknown>,
  allowedFields: readonly string[],
) {
  return Object.keys(value).every((field) => allowedFields.includes(field));
}

export function isValidEmail(value: string) {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

export function validateContactPayload(
  input: unknown,
): ValidationResult<ContactPayload> {
  if (!isRecord(input)) {
    return { success: false, errors: { form: "invalidType" } };
  }

  if (!hasOnlyFields(input, ["name", "email", "subject", "message", "website"])) {
    return { success: false, errors: { form: "unknownField" } };
  }

  if (typeof input.website === "string" && input.website.trim()) {
    return { success: false, errors: { form: "honeypot" } };
  }

  const errors: Partial<Record<FormField, ValidationCode>> = {};
  const name = typeof input.name === "string" ? cleanSingleLine(input.name) : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const subject = input.subject;
  const message =
    typeof input.message === "string" ? cleanMessage(input.message) : "";

  if (!name) errors.name = "required";
  else if (name.length > 120) errors.name = "tooLong";

  if (!email) errors.email = "required";
  else if (!isValidEmail(email)) errors.email = "invalidEmail";

  if (typeof subject !== "string" || !contactInquiryTypes.includes(subject as ContactInquiryType)) {
    errors.subject = "invalidChoice";
  }

  if (!message) errors.message = "required";
  else if (message.length < 20) errors.message = "tooShort";
  else if (message.length > 4000) errors.message = "tooLong";

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      name,
      email,
      subject: subject as ContactInquiryType,
      message,
    },
  };
}

export function validateFeedbackPayload(
  input: unknown,
): ValidationResult<FeedbackPayload> {
  if (!isRecord(input)) {
    return { success: false, errors: { form: "invalidType" } };
  }

  if (!hasOnlyFields(input, ["name", "email", "message", "rating", "website"])) {
    return { success: false, errors: { form: "unknownField" } };
  }

  if (typeof input.website === "string" && input.website.trim()) {
    return { success: false, errors: { form: "honeypot" } };
  }

  const errors: Partial<Record<FormField, ValidationCode>> = {};
  const name = typeof input.name === "string" ? cleanSingleLine(input.name) : "";
  const rawEmail = typeof input.email === "string" ? input.email.trim() : "";
  const email = rawEmail || null;
  const message =
    typeof input.message === "string" ? cleanMessage(input.message) : "";
  const rating =
    input.rating === undefined || input.rating === null || input.rating === ""
      ? null
      : input.rating;

  if (!name) errors.name = "required";
  else if (name.length > 100) errors.name = "tooLong";

  if (rawEmail && !isValidEmail(rawEmail)) errors.email = "invalidEmail";

  if (!message) errors.message = "required";
  else if (message.length < 10) errors.message = "tooShort";
  else if (message.length > 2000) errors.message = "tooLong";

  if (
    rating !== null &&
    (typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5)
  ) {
    errors.rating = "invalidRating";
  }

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      name,
      email,
      message,
      rating: rating as number | null,
    },
  };
}
