import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { CmsRepositoryError } from "@/lib/cms/repository";

export type AdminNotification = {
  id: string;
  event_category: string;
  title: string;
  description: string;
  href: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
  read_at: string | null;
};

function throwOnDatabaseError(
  error: { code?: string } | null,
  operation: string,
) {
  if (error) {
    throw new CmsRepositoryError(
      `${operation} failed`,
      error.code ?? "cms_database_error",
    );
  }
}

export async function listAdminNotifications(
  client: SupabaseClient,
  limit = 30,
) {
  const safeLimit = Number.isInteger(limit)
    ? Math.max(1, Math.min(limit, 50))
    : 30;
  const [notificationsResult, unreadResult] = await Promise.all([
    client
      .from("cms_admin_notifications")
      .select("id,event_category,title,description,href,entity_type,entity_id,created_at,read_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(safeLimit),
    client
      .from("cms_admin_notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
  ]);
  throwOnDatabaseError(notificationsResult.error, "Notification list");
  throwOnDatabaseError(unreadResult.error, "Unread notification count");
  if (notificationsResult.data === null) {
    throw new CmsRepositoryError(
      "Notification list returned no result set",
      "cms_response_invalid",
    );
  }
  if (unreadResult.count === null) {
    throw new CmsRepositoryError(
      "Unread notification count was unavailable",
      "cms_count_unavailable",
    );
  }
  return {
    notifications: notificationsResult.data as AdminNotification[],
    unreadCount: unreadResult.count,
  };
}

export async function markAdminNotificationRead(
  client: SupabaseClient,
  id: string,
) {
  const existing = await client
    .from("cms_admin_notifications")
    .select("id,read_at")
    .eq("id", id)
    .maybeSingle();
  throwOnDatabaseError(existing.error, "Notification read lookup");
  if (!existing.data) return null;
  if (existing.data.read_at) return existing.data;

  const result = await client
    .from("cms_admin_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null)
    .select("id,read_at")
    .maybeSingle();
  throwOnDatabaseError(result.error, "Notification read update");
  return result.data;
}

export async function markAllAdminNotificationsRead(client: SupabaseClient) {
  const result = await client
    .from("cms_admin_notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null)
    .select("id");
  throwOnDatabaseError(result.error, "Mark all notifications read");
  return result.data?.length ?? 0;
}

export async function deleteAdminNotification(
  client: SupabaseClient,
  id: string,
) {
  const result = await client
    .from("cms_admin_notifications")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  throwOnDatabaseError(result.error, "Notification deletion");
  return result.data !== null;
}
