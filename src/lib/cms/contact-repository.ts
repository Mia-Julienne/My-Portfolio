import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { CmsRepositoryError } from "@/lib/cms/repository";

export const CONTACT_INBOX_STATUSES = [
  "unread",
  "read",
  "replied",
  "archived",
  "spam",
] as const;
export type ContactInboxStatus = (typeof CONTACT_INBOX_STATUSES)[number];

export type CmsContactMessage = {
  id: string;
  sender_name: string;
  sender_email: string;
  inquiry_type: string;
  message: string;
  inbox_status: ContactInboxStatus;
  delivery_status: "pending" | "accepted" | "failed";
  delivery_error_code: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
};

const CONTACT_MESSAGE_COLUMNS =
  "id,sender_name,sender_email,inquiry_type,message,inbox_status,delivery_status,delivery_error_code,delivered_at,created_at,updated_at";

function throwOnError(error: { code?: string } | null, operation: string) {
  if (error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      error.code ?? "cms_database_error",
    );
  }
}

export async function createOrGetCmsContactMessage(
  client: SupabaseClient,
  input: {
    submission_key: string;
    sender_name: string;
    sender_email: string;
    inquiry_type: string;
    message: string;
  },
) {
  const saved = await client
    .from("cms_contact_messages")
    .upsert(
      { ...input, inbox_status: "unread", delivery_status: "pending" },
      { onConflict: "submission_key", ignoreDuplicates: true },
    )
    .select(CONTACT_MESSAGE_COLUMNS)
    .maybeSingle();
  throwOnError(saved.error, "Contact message persistence");
  if (saved.data) {
    return { message: saved.data as CmsContactMessage, created: true };
  }

  const existing = await client
    .from("cms_contact_messages")
    .select(CONTACT_MESSAGE_COLUMNS)
    .eq("submission_key", input.submission_key)
    .maybeSingle();
  throwOnError(existing.error, "Contact message idempotency lookup");
  if (!existing.data) {
    throw new CmsRepositoryError(
      "Contact message persistence returned no record",
      "cms_database_error",
    );
  }
  return { message: existing.data as CmsContactMessage, created: false };
}

export async function consumeCmsContactRateLimit(
  client: SupabaseClient,
  subjectHash: string,
) {
  const result = await client.rpc("consume_feedback_rate_limit", {
    p_subject_hash: subjectHash,
    p_max_requests: 4,
    p_window_seconds: 900,
  });
  throwOnError(result.error, "Contact rate-limit check");
  if (typeof result.data !== "boolean") {
    throw new CmsRepositoryError(
      "Contact rate-limit returned an invalid response",
      "cms_database_error",
    );
  }
  return result.data;
}

export async function setCmsContactDelivery(
  client: SupabaseClient,
  id: string,
  status: "accepted" | "failed",
  errorCode: string | null = null,
) {
  const deliveredAt = status === "accepted" ? new Date().toISOString() : null;
  const result = await client
    .from("cms_contact_messages")
    .update({
      delivery_status: status,
      delivery_error_code: errorCode,
      delivered_at: deliveredAt,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  throwOnError(result.error, "Contact email status update");
  return result.data !== null;
}

export async function listCmsContactMessages(
  client: SupabaseClient,
  options: {
    status?: ContactInboxStatus;
    search?: string;
    page?: number;
    pageSize?: number;
    order?: "newest" | "oldest";
  } = {},
) {
  const pageSize = Number.isInteger(options.pageSize)
    ? Math.max(1, Math.min(options.pageSize!, 50))
    : 25;
  const page = Number.isInteger(options.page)
    ? Math.max(1, Math.min(options.page!, 10000))
    : 1;
  const search = (options.search ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} @.+-]/gu, "")
    .trim()
    .slice(0, 100);
  let query = client
    .from("cms_contact_messages")
    .select(CONTACT_MESSAGE_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: options.order === "oldest" })
    .order("id", { ascending: options.order === "oldest" })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (options.status) query = query.eq("inbox_status", options.status);
  if (search) {
    const pattern = `%${search}%`;
    query = query.or(
      `sender_name.ilike.${pattern},sender_email.ilike.${pattern},message.ilike.${pattern}`,
    );
  }
  const result = await query;
  throwOnError(result.error, "Contact inbox list");
  return {
    messages: (result.data ?? []) as CmsContactMessage[],
    total: result.count ?? 0,
    page,
    pageSize,
  };
}

export async function getCmsContactMessage(
  client: SupabaseClient,
  id: string,
) {
  const result = await client
    .from("cms_contact_messages")
    .select(CONTACT_MESSAGE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  throwOnError(result.error, "Contact message read");
  return (result.data as CmsContactMessage | null) ?? null;
}

export async function updateCmsContactMessageStatus(
  client: SupabaseClient,
  id: string,
  status: ContactInboxStatus,
) {
  const result = await client
    .from("cms_contact_messages")
    .update({ inbox_status: status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .neq("inbox_status", status)
    .select("id,inbox_status")
    .maybeSingle();
  throwOnError(result.error, "Contact message status update");
  if (result.data) return result.data;
  const existing = await client
    .from("cms_contact_messages")
    .select("id,inbox_status")
    .eq("id", id)
    .maybeSingle();
  throwOnError(existing.error, "Contact message status check");
  return existing.data;
}

export async function deleteCmsContactMessage(
  client: SupabaseClient,
  id: string,
) {
  const result = await client
    .from("cms_contact_messages")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  throwOnError(result.error, "Contact message deletion");
  return result.data !== null;
}
