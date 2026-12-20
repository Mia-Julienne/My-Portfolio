"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, RotateCcw, Trash2 } from "lucide-react";
import { useTranslations } from "@/components/language-provider";
import {
  AdminActionMenu,
  AdminConfirmAction,
  AdminDataTable,
  AdminDialog,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";

type FeedbackStatus = "pending" | "approved" | "rejected";
type FeedbackRecord = {
  id: string;
  name: string;
  email: string | null;
  message: string;
  rating: number | null;
  approval_status: FeedbackStatus;
  created_at: string;
};
const FEEDBACK_PAGE_SIZE = 100;

function isFeedbackRecord(value: unknown): value is FeedbackRecord {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    (typeof value.email === "string" || value.email === null) &&
    "message" in value &&
    typeof value.message === "string" &&
    "rating" in value &&
    (typeof value.rating === "number" || value.rating === null) &&
    "approval_status" in value &&
    ["pending", "approved", "rejected"].includes(String(value.approval_status)) &&
    "created_at" in value &&
    typeof value.created_at === "string"
  );
}

export function AdminFeedbackPage() {
  const router = useRouter();
  const t = useTranslations();
  const [authenticated, setAuthenticated] = useState(false);
  const [csrfToken, setCsrfToken] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [listError, setListError] = useState("");
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">(
    "pending",
  );
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [nextOffset, setNextOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<FeedbackRecord | null>(null);

  const checkSession = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/auth", {
        method: "GET",
        credentials: "same-origin",
      });
      const data = (await response.json()) as {
        authenticated?: boolean;
        csrfToken?: string;
      };
      if (!response.ok || data.authenticated !== true) {
        router.replace("/admin/login");
        return;
      }
      setAuthenticated(data.authenticated === true);
      setCsrfToken(data.csrfToken ?? "");
    } catch {
      setSessionError(t.admin.unavailable);
    }
  }, [router, t]);

  const loadFeedback = useCallback(async (
    nextStatus = status,
    offset = 0,
    append = false,
  ) => {
    if (!append) setLoading(true);
    setListError("");
    try {
      const params = new URLSearchParams({
        status: nextStatus,
        sort: "newest",
        limit: String(FEEDBACK_PAGE_SIZE),
        offset: String(offset),
      });
      const response = await fetch(
        `/api/admin/feedback?${params.toString()}`,
        { credentials: "same-origin" },
      );
      if (response.status === 401) {
        router.refresh();
        return;
      }
      const data = (await response.json()) as {
        feedback?: unknown;
        count?: unknown;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "feedback_list_failed");
      if (
        !Array.isArray(data.feedback) ||
        !data.feedback.every(isFeedbackRecord) ||
        typeof data.count !== "number"
      ) {
        throw new Error("feedback_response_invalid");
      }
      const page = data.feedback;
      setFeedback((current) => append ? [...current, ...page] : page);
      setTotal(data.count);
      setNextOffset(offset + page.length);
      return true;
    } catch {
      setListError(t.admin.loadError);
      return false;
    } finally {
      setLoading(false);
    }
  }, [status, t, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkSession();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [checkSession]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setTimeout(() => {
      void loadFeedback(status);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authenticated, status, loadFeedback]);

  useEffect(() => {
    if (!authenticated) return;
    const refreshFeedback = () => void loadFeedback(status);
    window.addEventListener("admin-notifications-updated", refreshFeedback);
    return () => window.removeEventListener("admin-notifications-updated", refreshFeedback);
  }, [authenticated, status, loadFeedback]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search).get("q");
      if (query) setSearch(query);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function moderate(
    id: string,
    action: "approve" | "reject" | "revoke",
  ) {
    setActionError("");
    setActionNotice("");
    try {
      const response = await fetch(`/api/admin/feedback/${id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "x-admin-csrf": csrfToken,
        },
        body: JSON.stringify({ action }),
      });
      if (!response.ok) throw new Error("feedback_update_failed");
      await loadFeedback(status);
      setActionNotice(
        action === "approve"
          ? "Feedback approved."
          : action === "reject"
            ? "Feedback rejected."
            : "Feedback returned to pending.",
      );
    } catch {
      setActionError(t.admin.actionError);
    }
  }

  async function deleteFeedback(id: string) {
    setActionError("");
    setActionNotice("");
    try {
      const response = await fetch(`/api/admin/feedback/${id}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "x-admin-csrf": csrfToken },
      });
      if (!response.ok) throw new Error("feedback_delete_failed");
      const result = (await response.json()) as { warning?: string };
      const refreshed = await loadFeedback(status);
      setActionNotice(
        !refreshed
          ? "Feedback was deleted, but the table could not be refreshed. Reload the page to see the latest records."
          : result.warning === "activity_log_failed"
            ? "Feedback deleted, but activity logging was unavailable."
            : "Feedback deleted.",
      );
    } catch {
      setActionError(t.admin.actionError);
    }
  }

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredFeedback = feedback.filter((item) =>
    `${item.name}\n${item.email ?? ""}\n${item.message}`
      .toLocaleLowerCase()
      .includes(normalizedSearch),
  );
  const columns: AdminTableColumn<FeedbackRecord>[] = [
    { key: "name", label: "Name", sortValue: (item) => item.name, render: (item) => <button type="button" className="admin-table__link" onClick={() => setDetail(item)}>{item.name}</button> },
    { key: "feedback", label: "Feedback", sortValue: (item) => item.message, render: (item) => <span className="admin-feedback__table-message">{item.message}</span> },
    { key: "rating", label: "Rating", sortValue: (item) => item.rating ?? 0, render: (item) => item.rating ? `${item.rating}/5` : "—" },
    { key: "date", label: "Date", sortValue: (item) => item.created_at, render: (item) => new Date(item.created_at).toLocaleString() },
    { key: "status", label: "Status", sortValue: (item) => item.approval_status, render: (item) => <span className={`admin-pill admin-pill--${item.approval_status}`}>{t.admin.status[item.approval_status]}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (item) => (
        <div className="admin-table__actions">
          <button className="admin-icon-button" type="button" aria-label={`View feedback from ${item.name}`} title="View details" onClick={() => setDetail(item)}><Eye size={15} aria-hidden="true" /></button>
          <AdminActionMenu label={`More actions for feedback from ${item.name}`}>
            {item.approval_status !== "approved" ? (
              <button type="button" onClick={() => void moderate(item.id, "approve")}>
                <Check size={14} aria-hidden="true" /> {t.admin.approve}
              </button>
            ) : null}
            {item.approval_status === "pending" ? (
              <AdminConfirmAction
                label={`Reject feedback from ${item.name}`}
                title="Reject feedback?"
                description={t.admin.confirmReject}
                confirmLabel={t.admin.reject}
                className="admin-table__menu-action"
                onConfirm={() => void moderate(item.id, "reject")}
              >{t.admin.reject}</AdminConfirmAction>
            ) : null}
            {item.approval_status === "approved" ? (
              <button type="button" onClick={() => void moderate(item.id, "revoke")}>
                <RotateCcw size={14} aria-hidden="true" /> {t.admin.revoke}
              </button>
            ) : null}
          </AdminActionMenu>
          {item.approval_status === "approved" ? (
            <AdminConfirmAction
              label={`Delete approved feedback from ${item.name}`}
              title="Delete approved feedback?"
              description={t.admin.confirmDelete}
              onConfirm={() => void deleteFeedback(item.id)}
            >
              <Trash2 size={15} aria-hidden="true" />
            </AdminConfirmAction>
          ) : null}
        </div>
      ),
    },
  ];

  if (!authenticated) {
    return (
      <section className="admin-feedback content-width">
        <p className={sessionError ? "admin-feedback__error" : "admin-feedback__empty"} role={sessionError ? "alert" : "status"}>
          {sessionError || t.admin.loading}
        </p>
      </section>
    );
  }

  return (
    <section className="admin-feedback content-width">
      <div className="admin-feedback__header">
        <div>
          <p className="eyebrow">{t.admin.eyebrow}</p>
          <h1>{t.admin.title}</h1>
        </div>
      </div>

      {listError ? <AdminStatus message={listError} error retry={{ onClick: () => void loadFeedback(status), disabled: loading }} /> : null}
      {actionError ? <AdminStatus message={actionError} error /> : null}
      {actionNotice ? <AdminStatus message={actionNotice} /> : null}
      {loading ? <AdminStatus message={t.admin.loading} /> : null}
      {!loading && !listError ? (
        <AdminDataTable
          ariaLabel="Feedback submissions"
          columns={columns}
          rows={filteredFeedback}
          resetKey={`${status}:${search}`}
          initialSort={{ key: "date", descending: true }}
          search={{
            label: t.admin.searchPlaceholder,
            placeholder: t.admin.searchPlaceholder,
            value: search,
            onChange: setSearch,
          }}
          filters={
            <>
              <label>
                <span>{t.admin.statusFilters}</span>
                <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                  {(["pending", "approved", "rejected", "all"] as const).map((value) => (
                    <option value={value} key={value}>{t.admin.status[value]}</option>
                  ))}
                </select>
              </label>
            </>
          }
          totalRows={filteredFeedback.length}
          pageSizeOptions={[10, 25, 50, 100]}
          emptyTitle={total === 0 ? t.admin.empty : t.admin.noSearchResults}
          emptyDescription={total === 0 ? "New submissions will appear here after they are saved." : "Try another search or status filter."}
        />
      ) : null}
      {!loading && !listError && nextOffset < total ? (
        <button
          className="admin-feedback__load-more"
          type="button"
          disabled={loadingMore}
          onClick={async () => {
            setLoadingMore(true);
            await loadFeedback(status, nextOffset, true);
            setLoadingMore(false);
          }}
        >
          {loadingMore ? t.admin.loading : t.admin.loadMore}
        </button>
      ) : null}
      <AdminDialog
        open={detail !== null}
        title={detail?.name ?? "Feedback details"}
        description={detail ? `Submitted ${new Date(detail.created_at).toLocaleString()}` : ""}
        onClose={() => setDetail(null)}
      >
        {detail ? (
          <div className="admin-feedback-detail">
            {detail.email ? <p><strong>Email:</strong> {detail.email}</p> : null}
            <p><strong>Status:</strong> {t.admin.status[detail.approval_status]}</p>
            {detail.rating ? <p><strong>Rating:</strong> {detail.rating}/5</p> : null}
            <blockquote>{detail.message}</blockquote>
          </div>
        ) : null}
      </AdminDialog>
    </section>
  );
}
