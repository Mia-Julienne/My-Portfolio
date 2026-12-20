"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Award,
  BriefcaseBusiness,
  Mail,
  MessageSquareText,
  Plus,
} from "lucide-react";
import Link from "next/link";
import {
  AdminApiError,
  adminErrorMessage,
  adminRequest,
} from "@/app/admin/cms-client";
import { AdminStatus } from "@/app/admin/cms-primitives";

type OverviewData = {
  projectsTotal: number | null;
  projectsPublished: number | null;
  projectsDraft: number | null;
  journeyEntries: number | null;
  servicesTotal: number | null;
  servicesPublished: number | null;
  skillsTotal: number | null;
  skillsPublished: number | null;
  galleryTotal: number | null;
  galleryPublished: number | null;
  pendingFeedback: number | null;
  approvedFeedback: number | null;
  unreadMessages: number | null;
  unreadNotifications: number | null;
  recentActivity: {
    id: string;
    action: string;
    entity_type: string;
    summary: string;
    created_at: string;
  }[] | null;
  sourceErrors: Record<string, string>;
};

export function AdminOverview() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const body = await adminRequest<{ overview: OverviewData }>("/api/admin/cms/overview");
      setData(body.overview);
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadOverview(), 0);
    window.addEventListener("admin-notifications-updated", loadOverview);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("admin-notifications-updated", loadOverview);
    };
  }, [loadOverview]);

  const metrics = data
    ? [
        { label: "Total projects", value: data.projectsTotal, icon: BriefcaseBusiness, href: "/admin/projects", note: `${data.projectsPublished ?? "—"} published · ${data.projectsDraft ?? "—"} drafts`, source: "projects" },
        { label: "Journey entries", value: data.journeyEntries, icon: Award, href: "/admin/about", note: "Education and experience", source: "journey" },
        { label: "Services", value: data.servicesTotal, icon: Plus, href: "/admin/services", note: `${data.servicesPublished ?? "—"} published`, source: "services" },
        { label: "Skills", value: data.skillsTotal, icon: BriefcaseBusiness, href: "/admin/skills", note: `${data.skillsPublished ?? "—"} published`, source: "skills" },
        { label: "Career gallery items", value: data.galleryTotal, icon: Award, href: "/admin/gallery", note: `${data.galleryPublished ?? "—"} published`, source: "gallery" },
        { label: "Pending feedback", value: data.pendingFeedback, icon: MessageSquareText, href: "/admin/feedback", note: `${data.approvedFeedback ?? "—"} approved`, source: "feedback" },
        { label: "Unread messages", value: data.unreadMessages, icon: Mail, href: "/admin/messages", note: "Visitor inquiries", source: "messages" },
        { label: "Unread notifications", value: data.unreadNotifications, icon: MessageSquareText, href: "/admin/activity", note: "Workspace updates", source: "notifications" },
      ]
    : [];
  const unavailableSources = Object.keys(data?.sourceErrors ?? {});
  const unavailableReasons = [
    ...new Set(Object.values(data?.sourceErrors ?? {})),
  ].map((code) => adminErrorMessage(new AdminApiError(code, 503)));

  return (
    <section>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Your workspace</p>
          <h1>Overview</h1>
          <p>A clear snapshot of the content you manage across Mia&apos;s Services.</p>
        </div>
        <Link className="admin-button admin-button--primary" href="/admin/projects?create=1">
          <Plus size={16} aria-hidden="true" /> New project
        </Link>
      </div>
      {loading ? <AdminStatus message="Loading dashboard data…" /> : null}
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void loadOverview(), disabled: loading }} /> : null}
      {!loading && data && unavailableSources.length ? (
        <AdminStatus
          message={`Some dashboard data sources are unavailable: ${unavailableSources.join(", ")}. ${unavailableReasons.join(" ")}`}
          error
          retry={{ onClick: () => void loadOverview(), disabled: loading }}
        />
      ) : null}
      {!loading && data ? (
        <>
          <div className="admin-metric-grid">
            {metrics.map(({ label, value, icon: Icon, href, note, source }) => (
              <Link className="admin-metric-card" href={href} key={label} title={data.sourceErrors[source] ? adminErrorMessage(new AdminApiError(data.sourceErrors[source], 503)) : undefined}>
                <span className="admin-metric-card__icon"><Icon size={18} aria-hidden="true" /></span>
                <span className="admin-metric-card__label">{label}</span>
                <strong>{value ?? "—"}</strong>
                <small>{data.sourceErrors[source] ? "Source unavailable" : note}</small>
              </Link>
            ))}
          </div>
          <section className="admin-panel admin-quick-actions">
            <div>
              <p className="admin-eyebrow">Quick actions</p>
              <h2>Keep your portfolio current</h2>
            </div>
            <div className="admin-quick-actions__links">
              <Link className="admin-button" href="/admin/projects?create=1">Add a project</Link>
              <Link className="admin-button" href="/admin/achievements?create=1">Add an achievement</Link>
              <Link className="admin-button" href="/admin/media">Open media library</Link>
            </div>
          </section>
          <section className="admin-panel admin-activity">
            <div className="admin-activity__heading">
              <p className="admin-eyebrow">Workspace history</p>
              <h2>Recent activity</h2>
            </div>
            {data.sourceErrors.activity ? (
              <AdminStatus
                message={`Recent activity is unavailable. ${adminErrorMessage(new AdminApiError(data.sourceErrors.activity, 503))}`}
                error
                retry={{ onClick: () => void loadOverview(), disabled: loading }}
              />
            ) : data.recentActivity?.length ? (
              <ol className="admin-activity__list">
                {data.recentActivity.map((item) => (
                  <li key={item.id}>
                    <span className="admin-activity__action">{item.action}</span>
                    <span className="admin-activity__summary">
                      {item.summary || `${item.entity_type} updated`}
                    </span>
                    <time dateTime={item.created_at}>
                      {new Date(item.created_at).toLocaleString()}
                    </time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="admin-activity__empty">No administrative changes recorded yet.</p>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
