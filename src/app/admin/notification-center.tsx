"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { useAdminCsrfToken } from "@/app/admin/admin-context";
import {
  AdminApiError,
  adminErrorMessage,
  adminRequest,
} from "@/app/admin/cms-client";
import {
  getNotificationRetryDelay,
  shouldAutomaticallyRetryNotificationError,
} from "@/lib/admin-notification-retry";

type Notification = {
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

type NotificationSnapshot = {
  notifications: Notification[];
  unreadCount: number;
};

type ConnectionState = "loading" | "connected" | "reconnecting" | "unavailable";

function isSnapshot(value: unknown): value is NotificationSnapshot {
  return (
    typeof value === "object" &&
    value !== null &&
    "notifications" in value &&
    Array.isArray(value.notifications) &&
    "unreadCount" in value &&
    typeof value.unreadCount === "number"
  );
}

function isNotification(value: unknown): value is Notification {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "href" in value &&
    typeof value.href === "string"
  );
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "Unknown date"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function notifyDashboardPages() {
  window.dispatchEvent(new Event("admin-notifications-updated"));
}

async function readNotificationStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (name: string, data: string) => boolean,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let eventName = "message";
  let dataLines: string[] = [];
  let keepReading = true;

  const dispatch = () => {
    if (dataLines.length && !onEvent(eventName, dataLines.join("\n"))) {
      keepReading = false;
    }
    eventName = "message";
    dataLines = [];
  };

  const processLine = (line: string) => {
    if (!line) {
      dispatch();
      return;
    }
    if (line.startsWith(":")) return;

    const separator = line.indexOf(":");
    const field = separator < 0 ? line : line.slice(0, separator);
    let value = separator < 0 ? "" : line.slice(separator + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") eventName = value;
    if (field === "data") dataLines.push(value);
  };

  try {
    while (keepReading) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0 && keepReading) {
        processLine(buffer.slice(0, newline).replace(/\r$/, ""));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer) processLine(buffer.replace(/\r$/, ""));
    if (keepReading && dataLines.length) dispatch();
  } finally {
    reader.releaseLock();
  }
}

async function getResponseErrorCode(response: Response) {
  try {
    const payload: unknown = await response.json();
    if (typeof payload === "object" && payload !== null) {
      if ("error" in payload && typeof payload.error === "string") {
        return payload.error;
      }
      if ("code" in payload && typeof payload.code === "string") {
        return payload.code;
      }
    }
  } catch {
    return "invalid_server_response";
  }
  return response.status === 401 ? "unauthorized" : "invalid_server_response";
}

export function NotificationCenter() {
  const csrfToken = useAdminCsrfToken();
  const panelRef = useRef<HTMLDivElement>(null);
  const retryAttempt = useRef(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connection, setConnection] = useState<ConnectionState>("loading");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const [streamVersion, setStreamVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer: number | undefined;
    let failureHandled = false;

    const reportFailure = (
      code: string,
      state: ConnectionState = "unavailable",
    ) => {
      failureHandled = true;
      setConnection(state);
      setError(adminErrorMessage(new AdminApiError(code, 503)));
      if (shouldAutomaticallyRetryNotificationError(code)) {
        const delay = getNotificationRetryDelay(retryAttempt.current);
        retryAttempt.current += 1;
        retryTimer = window.setTimeout(
          () => setStreamVersion((current) => current + 1),
          delay,
        );
      }
    };

    const onEvent = (name: string, rawData: string) => {
      let data: unknown;
      try {
        data = JSON.parse(rawData) as unknown;
      } catch {
        reportFailure("invalid_server_response");
        controller.abort();
        return false;
      }

      if (name === "snapshot") {
        if (!isSnapshot(data)) {
          reportFailure("invalid_server_response");
          controller.abort();
          return false;
        }
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
        setHasSnapshot(true);
        setError("");
        setConnection("connected");
        retryAttempt.current = 0;
        notifyDashboardPages();
      } else if (name === "notification") {
        if (!isNotification(data)) return true;
        setNotifications((current) => [
          data,
          ...current.filter((existing) => existing.id !== data.id),
        ].slice(0, 30));
        notifyDashboardPages();
      } else if (name === "removed") {
        if (
          typeof data === "object" &&
          data !== null &&
          "id" in data &&
          typeof data.id === "string"
        ) {
          setNotifications((current) =>
            current.filter((item) => item.id !== data.id),
          );
        }
      } else if (name === "count") {
        if (
          typeof data === "object" &&
          data !== null &&
          "unreadCount" in data &&
          typeof data.unreadCount === "number"
        ) {
          setUnreadCount(data.unreadCount);
        }
      } else if (name === "status") {
        if (
          typeof data === "object" &&
          data !== null &&
          "connected" in data &&
          typeof data.connected === "boolean"
        ) {
          if (data.connected) {
            setConnection("connected");
          } else {
            reportFailure("cms_network_unavailable", "reconnecting");
            controller.abort();
            return false;
          }
        }
      } else if (name === "failure") {
        const code =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "cms_operation_failed";
        reportFailure(code);
        controller.abort();
        return false;
      }
      return true;
    };

    const connect = async () => {
      setConnection(retryAttempt.current > 0 ? "reconnecting" : "loading");
      try {
        const response = await fetch("/api/admin/notifications/stream", {
          credentials: "same-origin",
          headers: { Accept: "text/event-stream" },
          signal: controller.signal,
        });
        if (!response.ok) {
          reportFailure(await getResponseErrorCode(response));
          return;
        }
        if (
          !response.body ||
          !response.headers.get("content-type")?.includes("text/event-stream")
        ) {
          reportFailure("invalid_server_response");
          return;
        }

        await readNotificationStream(response.body, onEvent);
        if (!controller.signal.aborted && !failureHandled) {
          reportFailure("cms_network_unavailable", "reconnecting");
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        const code =
          cause instanceof AdminApiError
            ? cause.code
            : cause instanceof TypeError
              ? "cms_network_unavailable"
              : "cms_operation_failed";
        reportFailure(
          code,
          code === "cms_network_unavailable" ? "reconnecting" : "unavailable",
        );
      }
    };

    const connectTimer = window.setTimeout(() => void connect(), 0);
    return () => {
      window.clearTimeout(connectTimer);
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      controller.abort();
    };
  }, [streamVersion]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  async function mutate(url: string, method: "PATCH" | "POST" | "DELETE") {
    if (!csrfToken) {
      setError("The administrator session is still being verified.");
      return;
    }
    try {
      await adminRequest(url, { method, csrfToken });
      setStreamVersion((current) => current + 1);
    } catch (cause) {
      setError(adminErrorMessage(cause));
      if (cause instanceof AdminApiError) setConnection("unavailable");
    }
  }

  function retryNotifications() {
    retryAttempt.current = 0;
    setError("");
    setConnection("loading");
    setStreamVersion((current) => current + 1);
  }

  const connectionLabel = {
    loading: "Loading notifications",
    connected: "Live updates connected",
    reconnecting: "Reconnecting to notifications",
    unavailable: "Notifications unavailable",
  }[connection];

  return (
    <div className="admin-notifications" ref={panelRef}>
      <button
        className="admin-icon-button admin-notifications__toggle"
        type="button"
        aria-label={`${connectionLabel}${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-controls="admin-notifications-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="admin-notifications__badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <section
          className="admin-notifications__panel"
          id="admin-notifications-panel"
          aria-label="Notifications"
        >
          <header className="admin-notifications__header">
            <div>
              <p className="admin-eyebrow">Workspace updates</p>
              <h2>Notifications</h2>
            </div>
            <button
              className="admin-notifications__text-button"
              type="button"
              disabled={!csrfToken || unreadCount === 0}
              onClick={() => void mutate("/api/admin/notifications/read-all", "POST")}
            >
              <CheckCheck size={14} aria-hidden="true" />
              Mark all read
            </button>
          </header>
          <p className={`admin-notifications__connection is-${connection}`} role="status">
            <span aria-hidden="true" />
            {connectionLabel}
          </p>
          <p className="admin-notifications__transport">Updates use authenticated server polling.</p>
          {error ? (
            <div className="admin-notifications__error" role="alert">
              <span>{error}</span>
              <button type="button" disabled={connection === "loading"} onClick={retryNotifications}>Retry</button>
            </div>
          ) : null}
          <div className="admin-notifications__list">
            {notifications.length ? notifications.map((item) => (
              <article
                className={`admin-notification${item.read_at ? "" : " is-unread"}`}
                key={item.id}
              >
                <Link
                  href={item.href}
                  className="admin-notification__link"
                  onClick={() => {
                    if (!item.read_at) {
                      void mutate(`/api/admin/notifications/${item.id}`, "PATCH");
                    }
                    setOpen(false);
                  }}
                >
                  <span className="admin-notification__category">{item.event_category}</span>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                  <time dateTime={item.created_at}>{formatTime(item.created_at)}</time>
                </Link>
                <div className="admin-notification__actions">
                  {!item.read_at ? (
                    <button
                      type="button"
                      aria-label={`Mark ${item.title} as read`}
                      title="Mark as read"
                      disabled={!csrfToken}
                      onClick={() => void mutate(`/api/admin/notifications/${item.id}`, "PATCH")}
                    >
                      <Check size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    title="Delete notification"
                    disabled={!csrfToken}
                    onClick={() => void mutate(`/api/admin/notifications/${item.id}`, "DELETE")}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </article>
            )) : hasSnapshot ? (
              <p className="admin-notifications__empty">No notifications to review.</p>
            ) : null}
          </div>
          <Link className="admin-notifications__footer" href="/admin/activity">
            View notification history
          </Link>
        </section>
      ) : null}
    </div>
  );
}
