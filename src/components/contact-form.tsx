"use client";

import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import {
  contactInquiryTypes,
  validateContactPayload,
  type FormField,
  type ValidationCode,
} from "@/lib/form-validation";

type ContactFormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type FormErrors = Partial<Record<FormField | "form", ValidationCode>>;
type SubmissionState =
  | "idle"
  | "sending"
  | "success"
  | "confirmation-warning"
  | "failure"
  | "unavailable"
  | "rate-limited";

const INITIAL_VALUES: ContactFormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function isContactResponse(
  value: unknown,
): value is {
  ok: true;
  confirmationRequested: boolean;
  confirmationSent: boolean;
  stored: true;
} {
  return (
    typeof value === "object" &&
    value !== null &&
    "ok" in value &&
    value.ok === true &&
    "confirmationRequested" in value &&
    typeof value.confirmationRequested === "boolean" &&
    "confirmationSent" in value &&
    typeof value.confirmationSent === "boolean" &&
    "stored" in value &&
    value.stored === true
  );
}

export function ContactForm() {
  const t = useTranslations();
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const submissionKeyRef = useRef<string | null>(null);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [state, setState] = useState<SubmissionState>("idle");
  const isSending = state === "sending";

  function updateField(field: keyof ContactFormValues, value: string) {
    submissionKeyRef.current = null;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      delete next.form;
      return next;
    });
    if (state !== "sending") setState("idle");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const website =
      formRef.current?.querySelector<HTMLInputElement>('[name="website"]')
        ?.value ?? "";
    const validation = validateContactPayload({ ...values, website });

    if (!validation.success) {
      setErrors(validation.errors);
      setState("idle");
      const firstInvalidField = Object.keys(validation.errors).find(
        (field) => field !== "form",
      );
      if (firstInvalidField) {
        formRef.current
          ?.querySelector<HTMLElement>(`[name="${firstInvalidField}"]`)
          ?.focus();
      }
      return;
    }

    setErrors({});
    setState("sending");
    submittingRef.current = true;

    try {
      submissionKeyRef.current ??= crypto.randomUUID();
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": submissionKeyRef.current,
        },
        body: JSON.stringify({ ...validation.data, website }),
      });

      if (response.status === 503) {
        setState("unavailable");
        return;
      }
      if (response.status === 429) {
        setState("rate-limited");
        return;
      }
      if (!response.ok) {
        setState("failure");
        return;
      }

      const result: unknown = await response.json();
      if (!isContactResponse(result)) {
        setState("failure");
        return;
      }

      setValues(INITIAL_VALUES);
      submissionKeyRef.current = null;
      setState(
        result.confirmationRequested && !result.confirmationSent
          ? "confirmation-warning"
          : "success",
      );
    } catch {
      setState("failure");
    } finally {
      submittingRef.current = false;
    }
  }

  const statusMessages: Partial<Record<SubmissionState, string>> = {
    success: t.forms.contact.success,
    "confirmation-warning": t.forms.contact.confirmationWarning,
    failure: t.forms.contact.failure,
    unavailable: t.forms.contact.unavailable,
    "rate-limited": t.forms.contact.rateLimited,
  };
  const showRetry =
    state === "failure" ||
    state === "unavailable" ||
    state === "rate-limited";
  const errorMessage = (code: ValidationCode | undefined) =>
    code ? t.forms.contact.validation[code] : "";
  const requiredMark = (
    <span aria-hidden="true" className="form-required-mark">
      *
    </span>
  );

  return (
    <section
      className="contact-form form-panel"
      aria-labelledby="contact-form-title"
    >
      <div className="form-panel__heading">
        <h2 id="contact-form-title">{t.forms.contact.title}</h2>
        <p>{t.forms.requiredNote}</p>
      </div>
      <form ref={formRef} onSubmit={handleSubmit} noValidate aria-busy={isSending}>
        <div className="form-fields form-fields--two-column">
          <div className="form-field">
            <label htmlFor="contact-name">
              {t.forms.contact.name} {requiredMark}
            </label>
            <input
              autoComplete="name"
              id="contact-name"
              name="name"
              type="text"
              maxLength={120}
              required
              value={values.name}
              aria-invalid={Boolean(errors.name)}
              aria-describedby="contact-name-error"
              onChange={(event) => updateField("name", event.target.value)}
            />
            <span className="form-field__error" id="contact-name-error" aria-live="polite">
              {errorMessage(errors.name)}
            </span>
          </div>

          <div className="form-field">
            <label htmlFor="contact-email">
              {t.forms.contact.email} {requiredMark}
            </label>
            <input
              autoComplete="email"
              id="contact-email"
              name="email"
              type="email"
              maxLength={254}
              required
              value={values.email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby="contact-email-error"
              onChange={(event) => updateField("email", event.target.value)}
            />
            <span className="form-field__error" id="contact-email-error" aria-live="polite">
              {errorMessage(errors.email)}
            </span>
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="contact-subject">
              {t.forms.contact.subject} {requiredMark}
            </label>
            <select
              id="contact-subject"
              name="subject"
              required
              value={values.subject}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby="contact-subject-error"
              onChange={(event) => updateField("subject", event.target.value)}
            >
              <option value="">{t.forms.contact.subjectPlaceholder}</option>
              {contactInquiryTypes.map((subject) => (
                <option key={subject} value={subject}>
                  {t.forms.contact.subjects[subject]}
                </option>
              ))}
            </select>
            <span className="form-field__error" id="contact-subject-error" aria-live="polite">
              {errorMessage(errors.subject)}
            </span>
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="contact-message">
              {t.forms.contact.message} {requiredMark}
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              minLength={20}
              maxLength={4000}
              required
              value={values.message}
              aria-invalid={Boolean(errors.message)}
              aria-describedby="contact-message-hint contact-message-error"
              onChange={(event) => updateField("message", event.target.value)}
            />
            <span className="form-field__hint" id="contact-message-hint">
              {t.forms.contact.messageHint}
            </span>
            <span className="form-field__error" id="contact-message-error" aria-live="polite">
              {errorMessage(errors.message)}
            </span>
          </div>
        </div>

        <div className="form-honeypot" aria-hidden="true">
          <input
            aria-label={t.forms.contact.name}
            autoComplete="off"
            name="website"
            tabIndex={-1}
            type="text"
          />
        </div>

        {errors.form ? (
          <p className="form-feedback form-feedback--error" role="alert">
            {errorMessage(errors.form)}
          </p>
        ) : null}
        {statusMessages[state] ? (
          <p
            className={`form-feedback ${
              state === "success"
                ? "form-feedback--success"
                : state === "confirmation-warning"
                  ? "form-feedback--warning"
                  : "form-feedback--error"
            }`}
            role={state === "success" ? "status" : "alert"}
            aria-live={state === "success" ? "polite" : "assertive"}
          >
            {statusMessages[state]}
          </p>
        ) : null}

        <button className="form-submit" type="submit" disabled={isSending}>
          {isSending ? (
            <LoaderCircle aria-hidden="true" size={17} className="form-submit__spinner" />
          ) : (
            <Send aria-hidden="true" size={16} />
          )}
          {isSending
            ? t.forms.contact.sending
            : showRetry
              ? t.forms.contact.retry
              : t.forms.contact.submit}
        </button>
      </form>
    </section>
  );
}
