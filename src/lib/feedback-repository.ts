import "server-only";

import { createSupabasePublicClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import {
  isMissingSupabaseSchemaObject,
  isSupabasePermissionDenied,
} from "@/lib/supabase-errors";
import type { FeedbackEntry } from "@/lib/site";
import type { FeedbackPayload } from "@/lib/form-validation";

export type FeedbackReadResult = {
  feedback: FeedbackEntry[];
  status: "available" | "unconfigured" | "error";
};

export type FeedbackSubmitResult =
  | { status: "submitted"; feedback: FeedbackEntry }
  | "duplicate"
  | "unconfigured"
  | "throttled"
  | "migration-required"
  | "permission-denied"
  | "error";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFeedbackEntry(value: unknown): value is FeedbackEntry {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.author === "string" &&
    typeof value.quote === "string" &&
    (typeof value.rating === "number" || value.rating === null)
  );
}

export async function getPublicFeedback(): Promise<FeedbackReadResult> {
  const client = createSupabasePublicClient();
  if (!client) return { feedback: [], status: "unconfigured" };

  const { data, error } = await client
    .from("portfolio_feedback_public")
    .select("id,name,message,rating")
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    console.error("Public feedback could not be loaded.", error.code ?? "unknown");
    return { feedback: [], status: "error" };
  }
  if (data === null) {
    console.error("Public feedback returned no result set.");
    return { feedback: [], status: "error" };
  }

  const feedback = data.map((entry) => ({
    id: entry.id,
    author: entry.name,
    quote: entry.message,
    rating: entry.rating,
  }));

  return { feedback, status: "available" };
}

export async function submitFeedback(
  payload: FeedbackPayload,
  subjectHash: string,
): Promise<FeedbackSubmitResult> {
  const client = createSupabaseServiceClient();
  if (!client) return "unconfigured";

  const { data, error } = await client.rpc("submit_portfolio_feedback", {
    p_name: payload.name,
    p_email: payload.email,
    p_message: payload.message,
    p_rating: payload.rating,
    p_subject_hash: subjectHash,
  });

  if (error) {
    console.error("Feedback submission failed.", error.code ?? "unknown");
    if (isMissingSupabaseSchemaObject(error)) return "migration-required";
    if (isSupabasePermissionDenied(error)) return "permission-denied";
    return "error";
  }

  if (!isRecord(data) || typeof data.status !== "string") {
    console.error("Feedback submission returned an invalid response.");
    return "error";
  }

  if (data.status === "throttled") return "throttled";
  if (data.status === "duplicate") return "duplicate";
  if (
    data.status !== "submitted" ||
    data.approval_status !== "pending" ||
    !isRecord(data.feedback)
  ) {
    console.error("Feedback submission returned an invalid response.");
    return "error";
  }

  const feedback = {
    id: data.feedback.id,
    author: data.feedback.author,
    quote: data.feedback.quote,
    rating: data.feedback.rating,
  };
  if (!isFeedbackEntry(feedback)) {
    console.error("Feedback submission returned an invalid public record.");
    return "error";
  }

  return { status: "submitted", feedback };
}
