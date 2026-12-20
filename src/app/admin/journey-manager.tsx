"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useAdminCsrfToken } from "@/app/admin/admin-shell";
import { adminErrorMessage, adminRequest, responseWarningMessage } from "@/app/admin/cms-client";
import {
  AdminConfirmAction,
  AdminDataTable,
  AdminDialog,
  AdminField,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";
import { CMS_LOCALES, type CmsJourneyType } from "@/lib/cms/validation";

type Group = "about" | "achievements";
type Locale = (typeof CMS_LOCALES)[number];
type JourneyStatus = "draft" | "published" | "archived";
type JourneyTranslation = {
  locale: Locale;
  title: string;
  description: string;
  date_label: string;
};
type JourneyRecord = {
  id: string;
  entry_type: CmsJourneyType;
  organization: string | null;
  start_date: string | null;
  end_date: string | null;
  external_url: string | null;
  media_asset_id: string | null;
  publication_status: JourneyStatus;
  sort_order: number;
  updated_at: string;
  translations: JourneyTranslation[];
};
type JourneyForm = Omit<JourneyRecord, "id" | "updated_at" | "translations" | "start_date" | "end_date" | "organization" | "external_url" | "media_asset_id"> & {
  organization: string;
  start_date: string;
  end_date: string;
  external_url: string;
  media_asset_id: string;
  translation: JourneyTranslation;
};
type MediaAsset = {
  id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  preview_url: string | null;
  translations: Array<{ locale: Locale; alt_text: string }>;
};
type AboutContent = {
  introduction: string;
  biography: string;
  career_objectives: string;
};

const typeOptions: Record<Group, readonly CmsJourneyType[]> = {
  about: ["education", "experience", "internship", "milestone"],
  achievements: ["achievement", "certification", "hackathon", "award"],
};
const defaultType: Record<Group, CmsJourneyType> = {
  about: "experience",
  achievements: "achievement",
};
const blankTranslation = (locale: Locale = "en"): JourneyTranslation => ({
  locale,
  title: "",
  description: "",
  date_label: "",
});
const blankEntry = (group: Group): JourneyForm => ({
  entry_type: defaultType[group],
  organization: "",
  start_date: "",
  end_date: "",
  external_url: "",
  media_asset_id: "",
  publication_status: "draft",
  sort_order: 0,
  translation: blankTranslation(),
});
const blankAbout: AboutContent = {
  introduction: "",
  biography: "",
  career_objectives: "",
};

function prettyType(type: CmsJourneyType) {
  return type.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function JourneyManager({ group }: { group: Group }) {
  const csrfToken = useAdminCsrfToken();
  const [entries, setEntries] = useState<JourneyRecord[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [about, setAbout] = useState<AboutContent>(blankAbout);
  const [aboutStatus, setAboutStatus] = useState<JourneyStatus>("draft");
  const [aboutLocale, setAboutLocale] = useState<Locale>("en");
  const [aboutEditorOpen, setAboutEditorOpen] = useState(false);
  const [initialAbout, setInitialAbout] = useState(() => JSON.stringify({ content: blankAbout, status: "draft", locale: "en" }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mediaNotice, setMediaNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JourneyForm>(() => blankEntry(group));
  const [initialForm, setInitialForm] = useState(() => JSON.stringify(blankEntry(group)));
  const [editorOpen, setEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | JourneyStatus>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const journeyRequest = adminRequest<{ entries: JourneyRecord[] }>(
      `/api/admin/cms/journey?group=${group}`,
    );
    const aboutRequest =
      group === "about"
        ? adminRequest<{ about: { publication_status: JourneyStatus; translations: Array<{ locale: Locale; content: AboutContent }> } | null }>(
            "/api/admin/cms/about",
          )
        : Promise.resolve(null);
    const mediaRequest = adminRequest<{ assets: MediaAsset[] }>("/api/admin/cms/media");
    const [journeyResult, aboutResult, mediaResult] = await Promise.allSettled([
      journeyRequest,
      aboutRequest,
      mediaRequest,
    ]);
    if (journeyResult.status === "fulfilled") {
      setEntries(journeyResult.value.entries);
    } else {
      setError(adminErrorMessage(journeyResult.reason));
    }
    if (aboutResult.status === "fulfilled" && aboutResult.value?.about) {
      const aboutRecord = aboutResult.value.about;
      setAboutStatus(aboutRecord.publication_status);
      const translation = aboutRecord.translations.find((item) => item.locale === aboutLocale);
      const content = translation?.content ?? blankAbout;
      setAbout(content);
      setInitialAbout(JSON.stringify({ content, status: aboutRecord.publication_status, locale: aboutLocale }));
    } else if (aboutResult.status === "fulfilled") {
      setAboutStatus("draft");
      setAbout(blankAbout);
      setInitialAbout(JSON.stringify({ content: blankAbout, status: "draft", locale: aboutLocale }));
    } else if (group === "about") {
      setError(adminErrorMessage(aboutResult.reason));
    }
    if (mediaResult.status === "fulfilled") {
      setMedia(mediaResult.value.assets);
      setMediaNotice("");
    } else {
      setMedia([]);
      setMediaNotice(adminErrorMessage(mediaResult.reason));
    }
    setLoading(false);
  }, [aboutLocale, group]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search).get("q");
      if (query) setSearch(query);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function startNew() {
    const fresh = blankEntry(group);
    setEditingId(null);
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
    setEditorOpen(true);
    setError("");
    setNotice("");
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditingId(null);
    const fresh = blankEntry(group);
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
  }

  function editEntry(entry: JourneyRecord) {
    const translation =
      entry.translations.find((item) => item.locale === "en") ??
      entry.translations[0] ??
      blankTranslation();
    const nextForm: JourneyForm = {
      entry_type: entry.entry_type,
      organization: entry.organization ?? "",
      start_date: entry.start_date ?? "",
      end_date: entry.end_date ?? "",
      external_url: entry.external_url ?? "",
      media_asset_id: entry.media_asset_id ?? "",
      publication_status: entry.publication_status,
      sort_order: entry.sort_order,
      translation: { ...translation },
    };
    setEditingId(entry.id);
    setForm(nextForm);
    setInitialForm(JSON.stringify(nextForm));
    setEditorOpen(true);
    setNotice("");
  }

  function changeEntryLocale(locale: Locale) {
    const record = entries.find((item) => item.id === editingId);
    const translation = record?.translations.find((item) => item.locale === locale);
    setForm((current) => ({
      ...current,
      translation: translation ? { ...translation } : blankTranslation(locale),
    }));
  }

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await adminRequest<{ warning?: string }>(
        editingId
          ? `/api/admin/cms/journey/${editingId}?group=${group}`
          : `/api/admin/cms/journey?group=${group}`,
        {
          method: editingId ? "PATCH" : "POST",
          csrfToken,
          body: {
            ...form,
            organization: form.organization || null,
            start_date: form.start_date || null,
            end_date: form.end_date || null,
            external_url: form.external_url || null,
            media_asset_id: form.media_asset_id || null,
          },
        },
      );
      setNotice(responseWarningMessage(response.warning) || "Entry saved.");
      closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function deleteEntry(entry: JourneyRecord) {
    setError("");
    setNotice("");
    try {
      const response = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/journey/${entry.id}?group=${group}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(response.warning) || "Entry deleted.");
      if (editingId === entry.id) closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  async function saveAbout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await adminRequest<{ warning?: string }>("/api/admin/cms/about", {
        method: "PUT",
        csrfToken,
        body: {
          locale: aboutLocale,
          publication_status: aboutStatus,
          content: about,
        },
      });
      setNotice(responseWarningMessage(response.warning) || "About profile saved.");
      setAboutEditorOpen(false);
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  const title = group === "about" ? "About and journey" : "Achievements";
  const description =
    group === "about"
      ? "Manage the biography and professional timeline. Public About content remains unchanged until migration and verification."
      : "Record real achievements, certifications, hackathons, and awards. No entries are fabricated.";
  const visibleEntries = entries.filter((entry) => {
    const translatedTitle = entry.translations.find((item) => item.locale === "en")?.title ?? "";
    return (statusFilter === "all" || entry.publication_status === statusFilter) &&
      `${translatedTitle} ${entry.entry_type} ${entry.organization ?? ""} ${entry.translations.map((item) => item.description).join(" ")}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase());
  });
  const columns: AdminTableColumn<JourneyRecord>[] = [
    { key: "title", label: "Entry", sortValue: (entry) => entry.translations.find((item) => item.locale === "en")?.title ?? prettyType(entry.entry_type), render: (entry) => <button type="button" className="admin-table__link" onClick={() => editEntry(entry)}>{entry.translations.find((item) => item.locale === "en")?.title ?? prettyType(entry.entry_type)}</button> },
    { key: "category", label: "Category", sortValue: (entry) => entry.entry_type, render: (entry) => prettyType(entry.entry_type) },
    { key: "organization", label: "Organization", sortValue: (entry) => entry.organization ?? "", render: (entry) => entry.organization || "—" },
    { key: "date", label: "Date", sortValue: (entry) => entry.start_date ?? "", render: (entry) => entry.translations.find((item) => item.locale === "en")?.date_label || entry.start_date || "—" },
    { key: "status", label: "Status", sortValue: (entry) => entry.publication_status, render: (entry) => <span className={`admin-pill admin-pill--${entry.publication_status}`}>{entry.publication_status}</span> },
    { key: "order", label: "Display order", sortValue: (entry) => entry.sort_order, render: (entry) => entry.sort_order },
    { key: "updated", label: "Updated", sortValue: (entry) => entry.updated_at, render: (entry) => new Date(entry.updated_at).toLocaleDateString() },
    {
      key: "actions",
      label: "Actions",
      render: (entry) => {
        const entryTitle = entry.translations.find((item) => item.locale === "en")?.title ?? prettyType(entry.entry_type);
        return (
          <div className="admin-table__actions">
            <button className="admin-icon-button" type="button" onClick={() => editEntry(entry)} aria-label={`Edit ${entryTitle}`} title="Edit"><Pencil size={15} aria-hidden="true" /></button>
            <AdminConfirmAction
              label={`Delete ${entryTitle}`}
              title="Delete entry?"
              description={`Permanently delete “${entryTitle}”. This cannot be undone.`}
              onConfirm={() => void deleteEntry(entry)}
            >
              <Trash2 size={15} aria-hidden="true" />
            </AdminConfirmAction>
          </div>
        );
      },
    },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow={group === "about" ? "Professional profile" : "Recognition"}
        title={title}
        description={description}
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}

      {group === "about" ? (
        <section className="admin-panel admin-profile-editor">
          <div className="admin-panel__heading">
            <div><p className="admin-eyebrow">Profile copy</p><h2>Biography</h2></div>
            <button className="admin-button" type="button" onClick={() => setAboutEditorOpen(true)}>Edit biography</button>
          </div>
          <p className="admin-inline-note">Stored in CMS as {aboutLocale.toUpperCase()} · {aboutStatus}. Published changes appear on the public About page.</p>
        </section>
      ) : null}
      {group === "about" ? (
        <AdminDialog
          open={aboutEditorOpen}
          title="Edit biography"
          description="Manage the introduction, biography, and career objectives by language."
          size="large"
          dirty={JSON.stringify({ content: about, status: aboutStatus, locale: aboutLocale }) !== initialAbout}
          onClose={() => setAboutEditorOpen(false)}
        >
          <div className="admin-form-grid admin-editor-meta">
            <AdminField label="Language">
              <select aria-label="About language" value={aboutLocale} onChange={(event) => {
                const next = event.target.value as Locale;
                setAboutLocale(next);
                void adminRequest<{ about: { publication_status: JourneyStatus; translations: Array<{ locale: Locale; content: AboutContent }> } | null }>("/api/admin/cms/about")
                  .then((result) => {
                    const translation = result.about?.translations.find((item) => item.locale === next);
                    const content = translation?.content ?? blankAbout;
                    const status = result.about?.publication_status ?? "draft";
                    setAbout(content);
                    setAboutStatus(status);
                    setInitialAbout(JSON.stringify({ content, status, locale: next }));
                  })
                  .catch((cause) => setError(adminErrorMessage(cause)));
              }}>
                {CMS_LOCALES.map((locale) => <option key={locale} value={locale}>{locale.toUpperCase()}</option>)}
              </select>
            </AdminField>
            <AdminField label="Publication status">
              <select value={aboutStatus} onChange={(event) => setAboutStatus(event.target.value as JourneyStatus)}>
                <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
              </select>
            </AdminField>
          </div>
          <form className="admin-form" onSubmit={(event) => void saveAbout(event)}>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Profile narrative</h3>
                <p>Keep this language-specific copy consistent with the public About page.</p>
              </div>
              <AdminField label="Professional introduction">
                <textarea rows={3} maxLength={1000} value={about.introduction} onChange={(event) => setAbout((current) => ({ ...current, introduction: event.target.value }))} />
              </AdminField>
              <AdminField label="Biography">
                <textarea rows={7} maxLength={8000} value={about.biography} onChange={(event) => setAbout((current) => ({ ...current, biography: event.target.value }))} />
              </AdminField>
            </section>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Career direction</h3>
                <p>Optional goals for this profile language.</p>
              </div>
              <AdminField label="Career objectives">
                <textarea rows={4} maxLength={5000} value={about.career_objectives} onChange={(event) => setAbout((current) => ({ ...current, career_objectives: event.target.value }))} />
              </AdminField>
            </section>
            <div className="admin-editor-actions">
              <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save profile"}
              </button>
            </div>
          </form>
        </AdminDialog>
      ) : null}

      <section className="admin-panel admin-list-panel" aria-label={`${title} entries`}>
          {loading ? <AdminStatus message="Loading entries…" /> : null}
          {!loading && !error ? (
            <AdminDataTable
              ariaLabel={title}
              columns={columns}
              rows={visibleEntries}
              resetKey={`${search}:${statusFilter}`}
              search={{
                label: "Search entries",
                placeholder: "Search entries",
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
                <button className="admin-button admin-button--primary" type="button" onClick={startNew}>
                  <Plus size={16} aria-hidden="true" /> Add entry
                </button>
              }
              emptyTitle={entries.length ? "No matching entries" : "No CMS entries yet"}
              emptyDescription={entries.length ? "Try another search." : "Add education, experience, or achievement records as appropriate."}
            />
          ) : null}
      </section>

        <AdminDialog
          open={editorOpen}
          title={editingId ? "Edit entry" : "New entry"}
          description="Manage the translated details, dates, organization, publication status, and media."
          size="large"
          dirty={JSON.stringify(form) !== initialForm}
          onClose={closeEditor}
        >
          {mediaNotice ? <p className="admin-inline-note">{mediaNotice}</p> : null}
          <form className="admin-form" onSubmit={(event) => void saveEntry(event)}>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Entry details</h3>
                <p>Set the record type, organization, dates, visibility, and display order.</p>
              </div>
              <div className="admin-form-grid">
              <AdminField label="Entry type">
                <select value={form.entry_type} onChange={(event) => setForm((current) => ({ ...current, entry_type: event.target.value as CmsJourneyType }))}>
                  {typeOptions[group].map((type) => <option key={type} value={type}>{prettyType(type)}</option>)}
                </select>
              </AdminField>
              <AdminField label="Title">
                <input required maxLength={200} value={form.translation.title} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, title: event.target.value } }))} />
              </AdminField>
              <AdminField label="Language">
                <select value={form.translation.locale} onChange={(event) => changeEntryLocale(event.target.value as Locale)}>
                  {CMS_LOCALES.map((locale) => <option value={locale} key={locale}>{locale.toUpperCase()}</option>)}
                </select>
              </AdminField>
              <AdminField label="Organization or institution">
                <input maxLength={200} value={form.organization} onChange={(event) => setForm((current) => ({ ...current, organization: event.target.value }))} />
              </AdminField>
              <AdminField label="Start date">
                <input type="date" value={form.start_date} onChange={(event) => setForm((current) => ({ ...current, start_date: event.target.value }))} />
              </AdminField>
              <AdminField label="End date">
                <input type="date" value={form.end_date} onChange={(event) => setForm((current) => ({ ...current, end_date: event.target.value }))} />
              </AdminField>
              <AdminField label="Date display label" hint="Optional format, e.g. a year or date range.">
                <input maxLength={120} value={form.translation.date_label} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, date_label: event.target.value } }))} />
              </AdminField>
              <AdminField label="Display order">
                <input type="number" min={0} max={100000} value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: Number(event.target.value) }))} />
              </AdminField>
              <AdminField label="Publication status">
                <select value={form.publication_status} onChange={(event) => setForm((current) => ({ ...current, publication_status: event.target.value as JourneyStatus }))}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </AdminField>
              <AdminField label="Certificate or image">
                <select value={form.media_asset_id} onChange={(event) => setForm((current) => ({ ...current, media_asset_id: event.target.value }))}>
                  <option value="">No image selected</option>
                  {media.map((asset) => <option value={asset.id} key={asset.id}>{asset.object_path}</option>)}
                </select>
              </AdminField>
              <AdminField label="External link">
                <input type="url" inputMode="url" placeholder="https://…" value={form.external_url} onChange={(event) => setForm((current) => ({ ...current, external_url: event.target.value }))} />
              </AdminField>
              </div>
            </section>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Language content</h3>
                <p>Choose a language and provide the text displayed on the public timeline.</p>
              </div>
              <AdminField label="Description">
                <textarea rows={6} maxLength={3000} value={form.translation.description} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, description: event.target.value } }))} />
              </AdminField>
            </section>
            <div className="admin-editor-actions">
              <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : form.publication_status === "published" ? "Save and publish" : "Save draft"}
              </button>
            </div>
          </form>
        </AdminDialog>
    </section>
  );
}
