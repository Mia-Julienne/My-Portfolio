"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AdminDataTable,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";
import { adminErrorMessage, adminRequest } from "@/app/admin/cms-client";

type Activity = {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
};

type Notification = {
  id: string;
  event_category: string;
  title: string;
  description: string;
  href: string;
  created_at: string;
  read_at: string | null;
};

function isActivity(value: unknown): value is Activity {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "actor" in value &&
    typeof value.actor === "string" &&
    "action" in value &&
    typeof value.action === "string" &&
    "entity_type" in value &&
    typeof value.entity_type === "string" &&
    "entity_id" in value &&
    (typeof value.entity_id === "string" || value.entity_id === null) &&
    "summary" in value &&
    typeof value.summary === "string" &&
    "created_at" in value &&
    typeof value.created_at === "string"
  );
}

function isActivityResponse(value: unknown): value is { activity: Activity[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "activity" in value &&
    Array.isArray(value.activity) &&
    value.activity.every(isActivity)
  );
}

function isNotification(value: unknown): value is Notification {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "event_category" in value &&
    typeof value.event_category === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "description" in value &&
    typeof value.description === "string" &&
    "href" in value &&
    typeof value.href === "string" &&
    "created_at" in value &&
    typeof value.created_at === "string" &&
    "read_at" in value &&
    (typeof value.read_at === "string" || value.read_at === null)
  );
}

function isNotificationResponse(
  value: unknown,
): value is { notifications: Notification[]; unreadCount: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    "notifications" in value &&
    Array.isArray(value.notifications) &&
    value.notifications.every(isNotification) &&
    "unreadCount" in value &&
    typeof value.unreadCount === "number"
  );
}

export function AdminActivityManager() {
  const [activity, setActivity] = useState<Activity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const [activitySearch, setActivitySearch] = useState("");
  const [notificationSearch, setNotificationSearch] = useState("");

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    setError("");
    try {
      const body = await adminRequest<unknown>("/api/admin/activity");
      if (!isActivityResponse(body)) {
        throw new Error("invalid_activity_response");
      }
      setActivity(body.activity);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === "invalid_activity_response"
          ? "The activity service returned an invalid response."
          : adminErrorMessage(cause),
      );
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationError("");
    try {
      const body = await adminRequest<unknown>(
        "/api/admin/notifications?limit=50",
      );
      if (!isNotificationResponse(body)) {
        throw new Error("invalid_notification_response");
      }
      setNotifications(body.notifications);
    } catch (cause) {
      setNotificationError(
        cause instanceof Error && cause.message === "invalid_notification_response"
          ? "The notification service returned an invalid response."
          : adminErrorMessage(cause),
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void loadActivity();
      void loadNotifications();
    });
    return () => {
      cancelled = true;
    };
  }, [loadActivity, loadNotifications]);

  const visibleActivity = activity.filter((item) =>
    `${item.action} ${item.summary} ${item.entity_type} ${item.actor}`
      .toLocaleLowerCase()
      .includes(activitySearch.trim().toLocaleLowerCase()),
  );
  const activityColumns: AdminTableColumn<Activity>[] = [
    { key: "action", label: "Action", sortValue: (item) => item.action, render: (item) => <span className="admin-pill">{item.action}</span> },
    { key: "summary", label: "Change", sortValue: (item) => item.summary, render: (item) => <><strong>{item.summary || `${item.entity_type} updated`}</strong><small>{item.entity_type}</small></> },
    { key: "actor", label: "Actor", sortValue: (item) => item.actor, render: (item) => item.actor },
    { key: "date", label: "Date", sortValue: (item) => item.created_at, render: (item) => <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time> },
  ];
  const visibleNotifications = notifications.filter((item) =>
    `${item.event_category} ${item.title} ${item.description} ${item.read_at ? "read" : "unread"}`
      .toLocaleLowerCase()
      .includes(notificationSearch.trim().toLocaleLowerCase()),
  );
  const notificationColumns: AdminTableColumn<Notification>[] = [
    { key: "event", label: "Event", sortValue: (item) => item.event_category, render: (item) => <span className="admin-pill">{item.event_category}</span> },
    { key: "notification", label: "Notification", sortValue: (item) => item.title, render: (item) => <><Link className="admin-table__link" href={item.href}>{item.title}</Link><small>{item.description}</small></> },
    { key: "status", label: "Status", sortValue: (item) => item.read_at ? "read" : "unread", render: (item) => <span className={`admin-pill admin-pill--${item.read_at ? "read" : "unread"}`}>{item.read_at ? "Read" : "Unread"}</span> },
    { key: "date", label: "Date", sortValue: (item) => item.created_at, render: (item) => <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time> },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow="Audit trail"
        title="Activity log"
        description="Review recorded CMS changes and stored notifications."
      />
      {activityLoading ? <AdminStatus message="Loading activity…" /> : null}
      {error ? (
        <AdminStatus
          message={error}
          error
          retry={{
            onClick: () => void loadActivity(),
            disabled: activityLoading,
          }}
        />
      ) : null}
      {!activityLoading && !error ? (
        <section className="admin-panel admin-list-panel" aria-label="Administrative activity">
          <h2 className="admin-section-heading">Recent activity</h2>
          <AdminDataTable
            ariaLabel="Administrative activity"
            columns={activityColumns}
            rows={visibleActivity}
            search={{
              label: "Search activity",
              placeholder: "Search actions or changes",
              value: activitySearch,
              onChange: setActivitySearch,
            }}
            emptyTitle={activity.length ? "No activity matches" : "No administrative activity recorded"}
            emptyDescription={activity.length ? "Try another search." : "Recorded CMS changes will appear here."}
          />
        </section>
      ) : null}
      <div className="admin-page-heading admin-notification-history__heading">
        <div>
          <p className="admin-eyebrow">Inbox</p>
          <h2>Notification history</h2>
          <p>The latest stored administrator notifications.</p>
        </div>
      </div>
      {notificationsLoading ? <AdminStatus message="Loading notifications…" /> : null}
      {notificationError ? (
        <AdminStatus
          message={notificationError}
          error
          retry={{
            onClick: () => void loadNotifications(),
            disabled: notificationsLoading,
          }}
        />
      ) : null}
      {!notificationsLoading && !notificationError ? (
        <section className="admin-panel admin-list-panel" aria-label="Notification history">
          <AdminDataTable
            ariaLabel="Notification history"
            columns={notificationColumns}
            rows={visibleNotifications}
            search={{
              label: "Search notifications",
              placeholder: "Search notifications",
              value: notificationSearch,
              onChange: setNotificationSearch,
            }}
            emptyTitle={notifications.length ? "No notifications match" : "No notifications recorded"}
            emptyDescription={notifications.length ? "Try another search." : "Stored administrator notifications will appear here."}
          />
        </section>
      ) : null}
    </section>
  );
}
