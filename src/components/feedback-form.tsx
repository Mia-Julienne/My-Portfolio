"use client";

import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send, Star } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import {
  validateFeedbackPayload,
  type FormField,
  type ValidationCode,
} from "@/lib/form-validation";

type FeedbackFormValues = {
  name: string;
  email: string;
  message: string;
  rating: number | null;
};

type FormErrors = Partial<Record<FormField | "form", ValidationCode>>;
type SubmissionState =
  | "idle"
  | "sending"
  | "success"
  | "duplicate"
  | "failure"
  | "unavailable"
  | "rate-limited";

const INITIAL_VALUES: FeedbackFormValues = {
  name: "",
  email: "",
  message: "",
  rating: null,
};

function isPublishedFeedback(
  value: unknown,
): value is {
  id: string;
  author: string;
  quote: string;
  rating: number | null;
} {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.author === "string" &&
    typeof record.quote === "string" &&
    (typeof record.rating === "number" || record.rating === null)
  );
}

export function FeedbackForm() {
  const t = useTranslations();
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [state, setState] = useState<SubmissionState>("idle");
  const isSending = state === "sending";

  function updateField(
    field: "name" | "email" | "message",
    value: string,
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      delete next.form;
      return next;
    });
    if (state !== "sending") setState("idle");
  }

  function updateRating(rating: number) {
    setValues((current) => ({ ...current, rating }));
    setErrors((current) => {
      const next = { ...current };
      delete next.rating;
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
    const validation = validateFeedbackPayload({ ...values, website });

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
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      if (response.status === 409) {
        setState("duplicate");
        return;
      }
      if (!response.ok) {
        setState("failure");
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("ok" in result) ||
        result.ok !== true ||
        !("feedback" in result) ||
        !isPublishedFeedback(result.feedback)
      ) {
        setState("failure");
        return;
      }

      setValues(INITIAL_VALUES);
      setState("success");
    } catch {
      setState("failure");
    } finally {
      submittingRef.current = false;
    }
  }

  const statusMessages: Partial<Record<SubmissionState, string>> = {
    success: t.forms.feedback.success,
    duplicate: t.forms.feedback.duplicate,
    failure: t.forms.feedback.failure,
    unavailable: t.forms.feedback.unavailable,
    "rate-limited": t.forms.feedback.rateLimited,
  };
  const showRetry =
    state === "failure" ||
    state === "unavailable" ||
    state === "rate-limited";
  const errorMessage = (code: ValidationCode | undefined) =>
    code ? t.forms.feedback.validation[code] : "";
  const ratingMessage = (rating: number) =>
    t.forms.feedback.ratingValue.replace("{rating}", String(rating));

  return (
    <section
      className="feedback-form form-panel"
      aria-labelledby="feedback-form-title"
    >
      <div className="form-panel__heading">
        <h2 id="feedback-form-title">{t.forms.feedback.title}</h2>
        <p>{t.forms.requiredNote}</p>
      </div>
      <p className="feedback-form__review-note">{t.forms.feedback.publishNote}</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate aria-busy={isSending}>
        <div className="form-fields">
          <div className="form-field">
            <label htmlFor="feedback-name">
              {t.forms.feedback.name}
              <span aria-hidden="true" className="form-required-mark">
                *
              </span>
            </label>
            <input
              autoComplete="name"
              id="feedback-name"
              name="name"
              type="text"
              maxLength={100}
              required
              value={values.name}
              aria-invalid={Boolean(errors.name)}
              aria-describedby="feedback-name-error"
              onChange={(event) => updateField("name", event.target.value)}
            />
            <span className="form-field__error" id="feedback-name-error" aria-live="polite">
              {errorMessage(errors.name)}
            </span>
          </div>

          <div className="form-field">
            <label htmlFor="feedback-email">{t.forms.feedback.email}</label>
            <input
              autoComplete="email"
              id="feedback-email"
              name="email"
              type="email"
              maxLength={254}
              value={values.email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby="feedback-email-error"
              onChange={(event) => updateField("email", event.target.value)}
            />
            <span className="form-field__error" id="feedback-email-error" aria-live="polite">
              {errorMessage(errors.email)}
            </span>
          </div>

          <fieldset className="form-field form-rating">
            <legend>{t.forms.feedback.rating}</legend>
            <div className="form-rating__options">
              {Array.from({ length: 5 }, (_, index) => {
                const rating = index + 1;
                const selected = values.rating !== null && rating <= values.rating;

                return (
                  <label
                    className={`form-rating__option${selected ? " is-selected" : ""}`}
                    htmlFor={`feedback-rating-${rating}`}
                    key={rating}
                  >
                    <input
                      className="form-rating__input"
                      id={`feedback-rating-${rating}`}
                      name="rating"
                      type="radio"
                      value={rating}
                      checked={values.rating === rating}
                      aria-label={ratingMessage(rating)}
                      aria-describedby="feedback-rating-error"
                      onChange={() => updateRating(rating)}
                    />
                    <Star
                      className="form-rating__star"
                      aria-hidden="true"
                      size={24}
                      fill={selected ? "currentColor" : "none"}
                    />
                    <span className="visually-hidden">{ratingMessage(rating)}</span>
                  </label>
                );
              })}
            </div>
            <span className="form-field__error" id="feedback-rating-error" aria-live="polite">
              {errorMessage(errors.rating)}
            </span>
          </fieldset>

          <div className="form-field form-field--full">
            <label htmlFor="feedback-message">
              {t.forms.feedback.message}
              <span aria-hidden="true" className="form-required-mark">
                *
              </span>
            </label>
            <textarea
              id="feedback-message"
              name="message"
              rows={5}
              minLength={10}
              maxLength={2000}
              required
              value={values.message}
              aria-invalid={Boolean(errors.message)}
              aria-describedby="feedback-message-hint feedback-message-error"
              onChange={(event) => updateField("message", event.target.value)}
            />
            <span className="form-field__hint" id="feedback-message-hint">
              {t.forms.feedback.messageHint}
            </span>
            <span className="form-field__error" id="feedback-message-error" aria-live="polite">
              {errorMessage(errors.message)}
            </span>
          </div>
        </div>

        <div className="form-honeypot" aria-hidden="true">
          <input
            aria-label={t.forms.feedback.name}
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
              state === "success" ? "form-feedback--success" : "form-feedback--error"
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
            ? t.forms.feedback.sending
            : showRetry
              ? t.forms.feedback.retry
              : t.forms.feedback.submit}
        </button>
      </form>
    </section>
  );
}
