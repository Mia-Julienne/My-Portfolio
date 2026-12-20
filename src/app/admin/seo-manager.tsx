"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Save } from "lucide-react";
import { adminErrorMessage, adminRequest, responseWarningMessage } from "@/app/admin/cms-client";
import {
  AdminDataTable,
  AdminDialog,
  AdminField,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";
import { useAdminCsrfToken } from "@/app/admin/admin-context";
import type { CmsSeoPageKey } from "@/lib/cms/seo-validation";

type SeoDocument = {
  page_key: CmsSeoPageKey;
  title: string;
  description: string;
  canonical_url: string | null;
  open_graph_title: string;
  open_graph_description: string;
  open_graph_image: string | null;
  twitter_card: "summary" | "summary_large_image";
  twitter_title: string;
  twitter_description: string;
  twitter_image: string | null;
  robots_index: boolean;
  robots_follow: boolean;
  stored: boolean;
};

const pageLabels: Record<CmsSeoPageKey, string> = {
  default: "Default metadata",
  home: "Home",
  about: "About",
  projects: "Projects",
  contact: "Contact",
  feedback: "Feedback",
};

export function SeoManager() {
  const csrfToken = useAdminCsrfToken();
  const [pages, setPages] = useState<SeoDocument[]>([]);
  const [pageKey, setPageKey] = useState<CmsSeoPageKey>("default");
  const [draft, setDraft] = useState<SeoDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [initialDraft, setInitialDraft] = useState("");
  const [search, setSearch] = useState("");
  const [overrideFilter, setOverrideFilter] = useState<"all" | "stored" | "default">("all");
  const selected = useMemo(() => pages.find((item) => item.page_key === pageKey) ?? null, [pages, pageKey]);
  const current = draft?.page_key === pageKey ? draft : selected;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ pages: SeoDocument[] }>("/api/admin/cms/seo");
      setPages(result.pages);
      if (!result.pages.some((page) => page.page_key === pageKey)) {
        setPageKey(result.pages[0]?.page_key ?? "default");
      }
      setDraft(null);
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [pageKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function update(patch: Partial<SeoDocument>) {
    if (current) setDraft({ ...current, ...patch });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>("/api/admin/cms/seo", {
        method: "POST",
        csrfToken,
        body: {
          page_key: current.page_key,
          title: current.title,
          description: current.description,
          canonical_url: current.canonical_url || null,
          open_graph_title: current.open_graph_title,
          open_graph_description: current.open_graph_description,
          open_graph_image: current.open_graph_image || null,
          twitter_card: current.twitter_card,
          twitter_title: current.twitter_title,
          twitter_description: current.twitter_description,
          twitter_image: current.twitter_image || null,
          robots_index: current.robots_index,
          robots_follow: current.robots_follow,
        },
      });
      setNotice(
        responseWarningMessage(result.warning) ||
          "SEO metadata saved privately in the CMS. Public metadata still uses the existing SEO helpers.",
      );
      setEditorOpen(false);
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  const columns: AdminTableColumn<SeoDocument & { id: string }>[] = [
    { key: "page", label: "Page", sortValue: (page) => page.page_key, render: (page) => pageLabels[page.page_key] },
    { key: "title", label: "Title", sortValue: (page) => page.title, render: (page) => page.title },
    { key: "stored", label: "CMS override", sortValue: (page) => Number(page.stored), render: (page) => page.stored ? "Stored" : "Source default" },
    { key: "indexing", label: "Indexing", sortValue: (page) => Number(page.robots_index), render: (page) => page.robots_index ? "Index" : "No index" },
    { key: "actions", label: "Actions", render: (page) => <button className="admin-icon-button" type="button" aria-label={`Edit ${pageLabels[page.page_key]} SEO`} title="Edit" onClick={() => { setPageKey(page.page_key); setDraft(null); setInitialDraft(JSON.stringify(page)); setEditorOpen(true); }}><Pencil size={15} aria-hidden="true" /></button> },
  ];
  const visiblePages = pages
    .filter((page) =>
      (overrideFilter === "all" || (overrideFilter === "stored" ? page.stored : !page.stored)) &&
      `${pageLabels[page.page_key]} ${page.title} ${page.description}`
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
    )
    .map((page) => ({ ...page, id: page.page_key }));

  return (
    <section>
      <AdminPageHeading
        eyebrow="Search appearance"
        title="SEO"
        description="Review default and page-specific metadata. Blank canonical URLs preserve the existing environment-based site origin; saved settings remain private and do not replace public defaults yet."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      {loading ? <AdminStatus message="Loading SEO settings…" /> : null}
      {!loading && !error ? (
      <section className="admin-panel admin-seo-panel">
        <AdminDataTable
          ariaLabel="SEO metadata pages"
          columns={columns}
          rows={visiblePages}
          resetKey={`${search}:${overrideFilter}`}
          search={{
            label: "Search SEO pages",
            placeholder: "Search page title or metadata",
            value: search,
            onChange: setSearch,
          }}
          filters={
            <label>
              <span>CMS override</span>
              <select value={overrideFilter} onChange={(event) => setOverrideFilter(event.target.value as typeof overrideFilter)}>
                <option value="all">All pages</option>
                <option value="stored">Stored overrides</option>
                <option value="default">Source defaults</option>
              </select>
            </label>
          }
          emptyTitle="No SEO pages available"
          emptyDescription="Check that the CMS schema and SEO source defaults are available."
        />
      </section>
      ) : null}
      {current ? (
        <AdminDialog
          open={editorOpen}
          title={`Edit ${pageLabels[pageKey]} SEO`}
          description="Manage search and social metadata. Saving remains a private CMS override."
          size="large"
          dirty={JSON.stringify(current) !== initialDraft}
          onClose={() => setEditorOpen(false)}
        >
        {current ? (
          <form className="admin-form" onSubmit={(event) => void save(event)}>
            <div className="admin-form-grid">
              <AdminField label="Page title" hint={`${current.title.length}/160 characters`}>
                <input required maxLength={160} value={current.title} onChange={(event) => update({ title: event.target.value })} />
              </AdminField>
              <AdminField label="Open Graph title" hint={`${current.open_graph_title.length}/160 characters`}>
                <input required maxLength={160} value={current.open_graph_title} onChange={(event) => update({ open_graph_title: event.target.value })} />
              </AdminField>
            </div>
            <AdminField label="Meta description" hint={`${current.description.length}/320 characters`}>
              <textarea required maxLength={320} rows={3} value={current.description} onChange={(event) => update({ description: event.target.value })} />
            </AdminField>
            <AdminField label="Open Graph description" hint={`${current.open_graph_description.length}/320 characters`}>
              <textarea required maxLength={320} rows={3} value={current.open_graph_description} onChange={(event) => update({ open_graph_description: event.target.value })} />
            </AdminField>
            <div className="admin-form-grid">
              <AdminField label="Canonical URL" hint="Leave empty to retain the configured origin and current route.">
                <input type="url" maxLength={2048} value={current.canonical_url ?? ""} onChange={(event) => update({ canonical_url: event.target.value })} />
              </AdminField>
              <AdminField label="Open Graph image URL" hint="Use a site-relative path or an HTTPS image URL.">
                <input type="text" inputMode="url" maxLength={2048} value={current.open_graph_image ?? ""} onChange={(event) => update({ open_graph_image: event.target.value })} />
              </AdminField>
            </div>
            <h2 className="admin-section-heading">X / Twitter sharing</h2>
            <div className="admin-form-grid">
              <AdminField label="Card format">
                <select value={current.twitter_card} onChange={(event) => update({ twitter_card: event.target.value as SeoDocument["twitter_card"] })}>
                  <option value="summary_large_image">Large image</option>
                  <option value="summary">Summary</option>
                </select>
              </AdminField>
              <AdminField label="Card image URL" hint="Use a site-relative path or an HTTPS image URL.">
                <input type="text" inputMode="url" maxLength={2048} value={current.twitter_image ?? ""} onChange={(event) => update({ twitter_image: event.target.value })} />
              </AdminField>
            </div>
            <AdminField label="Card title" hint={`${current.twitter_title.length}/160 characters`}>
              <input required maxLength={160} value={current.twitter_title} onChange={(event) => update({ twitter_title: event.target.value })} />
            </AdminField>
            <AdminField label="Card description" hint={`${current.twitter_description.length}/320 characters`}>
              <textarea required maxLength={320} rows={3} value={current.twitter_description} onChange={(event) => update({ twitter_description: event.target.value })} />
            </AdminField>
            <div className="admin-form-grid">
              <label className="admin-switch-label"><input type="checkbox" checked={current.robots_index} onChange={(event) => update({ robots_index: event.target.checked })} /> Allow search indexing</label>
              <label className="admin-switch-label"><input type="checkbox" checked={current.robots_follow} onChange={(event) => update({ robots_follow: event.target.checked })} /> Allow link following</label>
            </div>
            <p className="admin-seo-note">Structured data remains generated by the existing typed helpers; arbitrary JSON-LD is not accepted. {current.stored ? "A private CMS draft exists for this page." : "No CMS override is stored; the current source default is shown."}</p>
            <div className="admin-editor-actions">
              <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save SEO draft"}
              </button>
            </div>
          </form>
        ) : null}
        </AdminDialog>
      ) : null}
    </section>
  );
}
