"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, RotateCcw, Save } from "lucide-react";
import { CMS_LOCALES, type CmsLocale, type CmsPublicationStatus } from "@/lib/cms/validation";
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

type HomepageSection = {
  id: string | null;
  section_key: string;
  publication_status: CmsPublicationStatus;
  is_visible: boolean;
  sort_order: number;
  translations: Record<CmsLocale, unknown>;
  source_translations: Record<CmsLocale, unknown>;
};
type EditorDraft = { sectionKey: string; locale: CmsLocale; text: string };

const localeNames: Record<CmsLocale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  nl: "Nederlands",
  es: "Español",
};

function humanize(value: string) {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^\w/, (letter) => letter.toUpperCase());
}

export function HomepageManager() {
  const csrfToken = useAdminCsrfToken();
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [sectionKey, setSectionKey] = useState("");
  const [locale, setLocale] = useState<CmsLocale>("en");
  const [editorDraft, setEditorDraft] = useState<EditorDraft | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CmsPublicationStatus>("all");

  const selected = useMemo(
    () => sections.find((section) => section.section_key === sectionKey) ?? null,
    [sections, sectionKey],
  );
  const draftText =
    editorDraft?.sectionKey === sectionKey && editorDraft.locale === locale
      ? editorDraft.text
      : selected
        ? JSON.stringify(selected.translations[locale], null, 2)
        : "";
  const preview = useMemo(() => {
    try {
      return JSON.parse(draftText) as unknown;
    } catch {
      return null;
    }
  }, [draftText]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ sections: HomepageSection[] }>("/api/admin/cms/homepage");
      setSections(result.sections);
      setSectionKey((current) =>
        result.sections.some((section) => section.section_key === current)
          ? current
          : result.sections[0]?.section_key ?? "",
      );
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function updateSelected(patch: Partial<HomepageSection>) {
    setSections((current) =>
      current.map((section) =>
        section.section_key === sectionKey ? { ...section, ...patch } : section,
      ),
    );
  }

  function restoreSource() {
    if (!selected) return;
    setEditorDraft({
      sectionKey,
      locale,
      text: JSON.stringify(selected.source_translations[locale], null, 2),
    });
    setNotice("The original reviewed copy is loaded into the editor. Save to replace the CMS draft.");
    setError("");
  }

  async function saveSection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    let translated: unknown;
    try {
      translated = JSON.parse(draftText) as unknown;
    } catch {
      setError("Content must be valid JSON. The existing CMS version has not changed.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const translations = { ...selected.translations, [locale]: translated };
      const result = await adminRequest<{ warning?: string }>("/api/admin/cms/homepage", {
        method: "POST",
        csrfToken,
        body: {
          section_key: selected.section_key,
          publication_status: selected.publication_status,
          is_visible: selected.is_visible,
          sort_order: selected.sort_order,
          translations,
        },
      });
      setNotice(
        responseWarningMessage(result.warning) ||
          "Homepage content saved to the CMS. The public homepage still uses the reviewed source copy.",
      );
      setEditorDraft(null);
      setEditorOpen(false);
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  function editSection(section: HomepageSection) {
    setSectionKey(section.section_key);
    setLocale("en");
    setEditorDraft(null);
    setInitialSnapshot(JSON.stringify({
      section_key: section.section_key,
      publication_status: section.publication_status,
      is_visible: section.is_visible,
      sort_order: section.sort_order,
      content: section.translations.en,
    }));
    setEditorOpen(true);
  }

  const tableRows = sections
    .filter((section) =>
      (statusFilter === "all" || section.publication_status === statusFilter) &&
      `${section.section_key} ${humanize(section.section_key)}`
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
    )
    .map((section) => ({ ...section, id: section.id ?? section.section_key }));
  const columns: AdminTableColumn<(typeof tableRows)[number]>[] = [
    { key: "section", label: "Homepage section", sortValue: (section) => section.section_key, render: (section) => humanize(section.section_key) },
    { key: "languages", label: "Languages", sortValue: (section) => Object.keys(section.translations).length, render: (section) => Object.keys(section.translations).map((value) => value.toUpperCase()).join(", ") },
    { key: "status", label: "Status", sortValue: (section) => section.publication_status, render: (section) => <span className={`admin-pill admin-pill--${section.publication_status}`}>{section.publication_status}</span> },
    { key: "visible", label: "Visibility", sortValue: (section) => Number(section.is_visible), render: (section) => section.is_visible ? "Visible" : "Hidden" },
    { key: "order", label: "Display order", sortValue: (section) => section.sort_order, render: (section) => section.sort_order },
    { key: "actions", label: "Actions", render: (section) => <button className="admin-icon-button" type="button" aria-label={`Edit ${humanize(section.section_key)}`} title="Edit" onClick={() => editSection(section)}><Pencil size={15} aria-hidden="true" /></button> },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow="Portfolio content"
        title="Homepage content"
        description="Edit the existing homepage copy and review every language. CMS changes remain staged; public rendering continues to use the current reviewed dictionaries."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      {loading ? <AdminStatus message="Loading homepage sections…" /> : null}
      {!loading && !error ? (
        <section className="admin-panel">
          <AdminDataTable
            ariaLabel="Homepage sections"
            columns={columns}
            rows={tableRows}
            resetKey={`${search}:${statusFilter}`}
            search={{
              label: "Search homepage sections",
              placeholder: "Search sections",
              value: search,
              onChange: setSearch,
            }}
            filters={
              <label>
                <span>Publication status</span>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
            }
            primaryAction={
              <Link
                className="admin-button admin-button--primary"
                href="/admin-preview/homepage"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Eye size={16} aria-hidden="true" />
                Preview CMS copy
              </Link>
            }
            emptyTitle="No homepage sections are available"
            emptyDescription="Check that the CMS migration and source dictionaries are available."
          />
        </section>
      ) : null}
      {selected ? (
        <AdminDialog
          open={editorOpen}
          title={`Edit ${humanize(sectionKey)}`}
          description="Review the existing translated homepage copy and publication settings."
          size="large"
          dirty={JSON.stringify({
            section_key: selected.section_key,
            publication_status: selected.publication_status,
            is_visible: selected.is_visible,
            sort_order: selected.sort_order,
            content: preview,
          }) !== initialSnapshot}
          onClose={() => setEditorOpen(false)}
        >
        <form className="admin-home-editor" onSubmit={(event) => void saveSection(event)}>
          <div className="admin-home-editor__toolbar">
            <AdminField label="Language">
              <select value={locale} onChange={(event) => setLocale(event.target.value as CmsLocale)}>
                {CMS_LOCALES.map((value) => (
                  <option value={value} key={value}>{localeNames[value]}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="CMS publication status">
              <select
                value={selected.publication_status}
                onChange={(event) => updateSelected({ publication_status: event.target.value as CmsPublicationStatus })}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </AdminField>
            <AdminField label="Display order">
              <input
                type="number"
                min={0}
                max={100000}
                step={1}
                value={selected.sort_order}
                onChange={(event) => updateSelected({ sort_order: Number(event.target.value) })}
              />
            </AdminField>
          </div>
          <label className="admin-switch-label">
            <input
              type="checkbox"
              checked={selected.is_visible}
              onChange={(event) => updateSelected({ is_visible: event.target.checked })}
            />
            Section visible when CMS content is adopted
          </label>
          <div className="admin-home-editor__grid">
            <AdminField
              label={`${humanize(sectionKey)} copy (${localeNames[locale]})`}
              hint="Structured JSON is checked against the existing source shape before it can be saved."
            >
              <textarea
                className="admin-home-editor__textarea"
                rows={20}
                spellCheck={false}
                value={draftText}
                onChange={(event) => setEditorDraft({
                  sectionKey,
                  locale,
                  text: event.target.value,
                })}
              />
            </AdminField>
            <section className="admin-home-preview" aria-label="Content preview">
              <div className="admin-panel__heading">
                <h2>Section preview</h2>
                <button className="admin-button" type="button" onClick={restoreSource}>
                  <RotateCcw size={15} aria-hidden="true" /> Restore reviewed copy
                </button>
              </div>
              <pre>{preview === null ? "Fix JSON syntax to preview this section." : JSON.stringify(preview, null, 2)}</pre>
            </section>
          </div>
          <div className="admin-editor-actions">
            <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
              <Save size={16} aria-hidden="true" />
              {saving ? "Saving…" : selected.publication_status === "published" ? "Save published CMS content" : "Save CMS draft"}
            </button>
          </div>
        </form>
        </AdminDialog>
      ) : null}
    </section>
  );
}
