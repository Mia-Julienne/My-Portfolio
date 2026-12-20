"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Eye,
  Mail,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useAdminCsrfToken } from "@/app/admin/admin-context";
import { adminErrorMessage, adminRequest } from "@/app/admin/cms-client";
import {
  AdminActionMenu,
  AdminConfirmAction,
  AdminDataTable,
  AdminDialog,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";

type InboxStatus = "unread" | "read" | "replied" | "archived" | "spam";
type ContactMessage = {
  id: string;
  sender_name: string;
  sender_email: string;
  inquiry_type: string;
  message: string;
  inbox_status: InboxStatus;
  delivery_status: "pending" | "accepted" | "failed";
  delivery_error_code: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
};
type ContactList = {
  messages: ContactMessage[];
  total: number;
  page: number;
  pageSize: number;
};

const statuses: Array<"all" | InboxStatus> = [
  "all",
  "unread",
  "read",
  "replied",
  "archived",
  "spam",
];
const labels: Record<string, string> = {
  "project-collaboration": "Project collaboration",
  "website-application-development": "Website or application development",
  "ui-ux-design": "UI/UX design",
  "internship-employment": "Internship or employment",
  "general-inquiry": "General inquiry",
  other: "Other",
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "Unknown date"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function safeSearchUrl(status: string, search: string, page: number, pageSize: number, order: string) {
  const params = new URLSearchParams({ status, q: search, page: String(page), page_size: String(pageSize), order });
  return `/api/admin/contact-messages?${params.toString()}`;
}

export function ContactMessagesManager() {
  const csrfToken = useAdminCsrfToken();
  const [data, setData] = useState<ContactList | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | InboxStatus>("unread");
  const [order, setOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search).get("q");
      if (query) setSearchInput(query);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<ContactList>(
        safeSearchUrl(status, search, page, pageSize, order),
      );
      setData(result);
      setPage((current) => Math.min(current, Math.max(1, Math.ceil(result.total / result.pageSize))));
      setSelectedId((current) =>
        current && result.messages.some((item) => item.id === current)
          ? current
          : result.messages[0]?.id ?? null,
      );
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [order, page, pageSize, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    window.addEventListener("admin-notifications-updated", load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("admin-notifications-updated", load);
    };
  }, [load]);

  const selected = useMemo(
    () => data?.messages.find((item) => item.id === selectedId) ?? null,
    [data?.messages, selectedId],
  );
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  async function changeStatus(message: ContactMessage, nextStatus: InboxStatus) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/api/admin/contact-messages/${message.id}`, {
        method: "PATCH",
        csrfToken,
        body: { status: nextStatus },
      });
      setNotice(`Message marked ${nextStatus}.`);
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function removeMessage(message: ContactMessage) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/api/admin/contact-messages/${message.id}`, {
        method: "DELETE",
        csrfToken,
      });
      setNotice("Message deleted.");
      setDetailOpen(false);
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const previousStatus: InboxStatus =
    selected?.inbox_status === "archived" || selected?.inbox_status === "spam"
      ? "unread"
      : "archived";
  const replyHref = selected
    ? `mailto:${encodeURIComponent(selected.sender_email)}?subject=${encodeURIComponent(`Re: ${labels[selected.inquiry_type] ?? "Portfolio inquiry"}`)}`
    : undefined;
  const columns: AdminTableColumn<ContactMessage>[] = [
    { key: "sender", label: "Sender", render: (message) => <button type="button" className="admin-table__link" onClick={() => { setSelectedId(message.id); setDetailOpen(true); }}>{message.sender_name}<small>{message.sender_email}</small></button> },
    { key: "inquiry", label: "Inquiry", render: (message) => labels[message.inquiry_type] ?? "Portfolio inquiry" },
    { key: "message", label: "Message", render: (message) => <span className="admin-feedback__table-message">{message.message}</span> },
    { key: "status", label: "Status", render: (message) => <span className={`admin-pill admin-pill--${message.inbox_status}`}>{message.inbox_status}</span> },
    { key: "received", label: "Received", sortValue: (message) => message.created_at, render: (message) => <time dateTime={message.created_at}>{formatDate(message.created_at)}</time> },
    {
      key: "actions",
      label: "Actions",
      render: (message) => (
        <div className="admin-table__actions">
          <button className="admin-icon-button" type="button" aria-label={`View message from ${message.sender_name}`} title="View details" onClick={() => { setSelectedId(message.id); setDetailOpen(true); }}><Eye size={15} aria-hidden="true" /></button>
          <AdminActionMenu label={`More actions for message from ${message.sender_name}`}>
            {message.inbox_status === "unread" ? (
              <button type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(message, "read")}>
                <Mail size={14} aria-hidden="true" /> Mark as read
              </button>
            ) : null}
            {message.inbox_status === "unread" || message.inbox_status === "read" ? (
              <button type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(message, "replied")}>
                <Mail size={14} aria-hidden="true" /> Mark as replied
              </button>
            ) : null}
            {message.inbox_status !== "archived" ? (
              <button type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(message, "archived")}>
                <Archive size={14} aria-hidden="true" /> Archive
              </button>
            ) : (
              <button type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(message, "unread")}>
                <RotateCcw size={14} aria-hidden="true" /> Restore to unread
              </button>
            )}
            {message.inbox_status !== "spam" ? (
              <button type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(message, "spam")}>
                <ShieldAlert size={14} aria-hidden="true" /> Mark as spam
              </button>
            ) : null}
          </AdminActionMenu>
          <AdminConfirmAction
            label={`Delete message from ${message.sender_name}`}
            title="Delete contact message?"
            description={`Permanently delete the message from ${message.sender_name}. This cannot be undone.`}
            onConfirm={() => void removeMessage(message)}
          ><Trash2 size={15} aria-hidden="true" /></AdminConfirmAction>
        </div>
      ),
    },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow="Visitor inquiries"
        title="Contact messages"
        description="Review private inquiries, track delivery status, and reply using your configured mail application."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      <section className="admin-panel admin-message-list" aria-label="Contact message list">
          {loading ? <AdminStatus message="Loading messages…" /> : null}
          {!loading && !error ? (
            <AdminDataTable
              ariaLabel="Contact messages"
              columns={columns}
              rows={data?.messages ?? []}
              resetKey={`${status}:${search}:${order}:${page}:${pageSize}`}
              search={{
                label: "Search contact messages",
                placeholder: "Search name, email or message",
                value: searchInput,
                maxLength: 100,
                onChange: (value) => {
                  setSearchInput(value);
                  setPage(1);
                },
              }}
              filters={
                <>
                  <label>
                    <span>Message status</span>
                    <select value={status} onChange={(event) => {
                      setStatus(event.target.value as "all" | InboxStatus);
                      setPage(1);
                    }}>
                      {statuses.map((value) => <option value={value} key={value}>{value === "all" ? "All statuses" : value}</option>)}
                    </select>
                  </label>
                </>
              }
              serverPagination={{
                page,
                pageCount,
                pageSize: data?.pageSize ?? pageSize,
                totalRows: data?.total ?? 0,
                onPageChange: setPage,
                onPageSizeChange: (size) => {
                  setPageSize(size);
                  setPage(1);
                },
                sortKey: "received",
                descending: order === "oldest",
                onSortChange: (key) => {
                  if (key === "received") {
                    setOrder((current) => current === "newest" ? "oldest" : "newest");
                    setPage(1);
                  }
                },
              }}
              emptyTitle="No messages found"
              emptyDescription="New contact form submissions will appear here after they are saved."
            />
          ) : null}
      </section>

        <AdminDialog
          open={detailOpen && selected !== null}
          title={selected?.sender_name ?? "Contact message"}
          description={selected ? `${labels[selected.inquiry_type] ?? "Portfolio inquiry"} · Received ${formatDate(selected.created_at)}` : ""}
          size="large"
          onClose={() => setDetailOpen(false)}
        >
          {selected ? (
            <>
              <header className="admin-message-detail__header">
                <div>
                  <p className="admin-eyebrow">{labels[selected.inquiry_type] ?? "Portfolio inquiry"}</p>
                  <h2>{selected.sender_name}</h2>
                  <a href={`mailto:${selected.sender_email}`}>{selected.sender_email}</a>
                </div>
                <span className={`admin-pill admin-pill--${selected.inbox_status}`}>
                  {selected.inbox_status}
                </span>
              </header>
              <div className="admin-message-detail__meta">
                <span>Received <time dateTime={selected.created_at}>{formatDate(selected.created_at)}</time></span>
                <span>Email status: {selected.delivery_status}</span>
                {selected.delivery_error_code ? <span>Delivery code: {selected.delivery_error_code}</span> : null}
              </div>
              <p className="admin-message-detail__body">{selected.message}</p>
              <div className="admin-message-detail__actions">
                {replyHref ? (
                  <a className="admin-button admin-button--primary" href={replyHref}>
                    <Mail size={15} aria-hidden="true" /> Reply by email
                  </a>
                ) : null}
                {selected.inbox_status === "unread" ? (
                  <button className="admin-button" type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(selected, "read")}>
                    Mark as read
                  </button>
                ) : null}
                {selected.inbox_status === "read" || selected.inbox_status === "unread" ? (
                  <button className="admin-button" type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(selected, "replied")}>
                    Mark replied
                  </button>
                ) : null}
                <button className="admin-button" type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(selected, previousStatus)}>
                  {previousStatus === "unread" ? <RotateCcw size={15} aria-hidden="true" /> : <Archive size={15} aria-hidden="true" />}
                  {previousStatus === "unread" ? "Restore to unread" : "Archive"}
                </button>
                {selected.inbox_status !== "spam" ? (
                  <button className="admin-button" type="button" disabled={busy || !csrfToken} onClick={() => void changeStatus(selected, "spam")}>
                    <ShieldAlert size={15} aria-hidden="true" /> Mark spam
                  </button>
                ) : null}
                <button className="admin-icon-button admin-icon-button--danger" type="button" disabled={busy || !csrfToken} aria-label="Delete message permanently" onClick={() => void removeMessage(selected)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="admin-empty">
              <h2>Select a message</h2>
              <p>Message details will be shown here.</p>
            </div>
          )}
        </AdminDialog>
    </section>
  );
}
