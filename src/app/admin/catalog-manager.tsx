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
import { CMS_ICON_OPTIONS, CMS_LOCALES, type CmsLocale } from "@/lib/cms/validation";
import { siteConfig } from "@/lib/site";

type CatalogKind = "services" | "skills";
type PublicationStatus = "draft" | "published" | "archived";
type MediaAsset = { id: string; object_path: string; publication_status: string };
type CatalogTranslation = {
  locale: CmsLocale;
  title?: string;
  name?: string;
  description: string;
  offerings?: string[];
};
type CatalogRecord = {
  id: string;
  slug: string;
  publication_status: PublicationStatus;
  sort_order: number;
  media_asset_id?: string | null;
  category?: string;
  icon_key?: string | null;
  proficiency_label?: string | null;
  updated_at: string;
  translations: CatalogTranslation[];
};
type CatalogForm = {
  slug: string;
  publication_status: PublicationStatus;
  sort_order: number;
  translation: CatalogTranslation;
  media_asset_id: string;
  category: string;
  icon_key: string;
  proficiency_label: string;
};

const blankForm = (kind: CatalogKind): CatalogForm => ({
  slug: "",
  publication_status: "draft",
  sort_order: 0,
  translation: kind === "services"
    ? { locale: "en", title: "", description: "", offerings: [] }
    : { locale: "en", name: "", description: "" },
  media_asset_id: "",
  category: "",
  icon_key: "",
  proficiency_label: "",
});

function lines(value: string) {
  return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

function titleFor(record: CatalogRecord, kind: CatalogKind) {
  const translation = record.translations.find((item) => item.locale === "en") ?? record.translations[0];
  return (kind === "services" ? translation?.title : translation?.name) || record.slug;
}

export function CatalogManager({ kind }: { kind: CatalogKind }) {
  const csrfToken = useAdminCsrfToken();
  const [records, setRecords] = useState<CatalogRecord[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mediaNotice, setMediaNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CatalogForm>(() => blankForm(kind));
  const [initialForm, setInitialForm] = useState(() => JSON.stringify(blankForm(kind)));
  const [editorOpen, setEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PublicationStatus>("all");

  const baseUrl = `/api/admin/cms/${kind}`;
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const recordsPromise = adminRequest<Record<string, CatalogRecord[]>>(baseUrl);
    const mediaPromise = adminRequest<{ assets: MediaAsset[] }>("/api/admin/cms/media");
    const [recordsResult, mediaResult] = await Promise.allSettled([recordsPromise, mediaPromise]);
    if (recordsResult.status === "fulfilled") {
      setRecords(recordsResult.value[kind] ?? []);
    } else {
      setError(adminErrorMessage(recordsResult.reason));
    }
    if (mediaResult.status === "fulfilled") {
      setMedia(mediaResult.value.assets);
      setMediaNotice("");
    } else {
      setMedia([]);
      setMediaNotice(adminErrorMessage(mediaResult.reason));
    }
    setLoading(false);
  }, [baseUrl, kind]);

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

  const isService = kind === "services";
  const title = isService ? "Services" : "Skills";

  function openNew() {
    const fresh = blankForm(kind);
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
    const fresh = blankForm(kind);
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
  }

  function editRecord(record: CatalogRecord) {
    const translation =
      record.translations.find((item) => item.locale === "en") ??
      record.translations[0] ??
      blankForm(kind).translation;
    const nextForm: CatalogForm = {
      slug: record.slug,
      publication_status: record.publication_status,
      sort_order: record.sort_order,
      translation: { ...translation },
      media_asset_id: record.media_asset_id ?? "",
      category: record.category ?? "",
      icon_key: record.icon_key ?? "",
      proficiency_label: record.proficiency_label ?? "",
    };
    setEditingId(record.id);
    setForm(nextForm);
    setInitialForm(JSON.stringify(nextForm));
    setEditorOpen(true);
    setNotice("");
  }

  function changeLocale(locale: CmsLocale) {
    const record = records.find((item) => item.id === editingId);
    const translation = record?.translations.find((item) => item.locale === locale);
    setForm((current) => ({
      ...current,
      translation: translation
        ? { ...translation }
        : isService
          ? { locale, title: "", description: "", offerings: [] }
          : { locale, name: "", description: "" },
    }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = isService
      ? {
          slug: form.slug,
          media_asset_id: form.media_asset_id || null,
          publication_status: form.publication_status,
          sort_order: form.sort_order,
          translation: {
            locale: form.translation.locale,
            title: form.translation.title ?? "",
            description: form.translation.description,
            offerings: form.translation.offerings ?? [],
          },
        }
      : {
          slug: form.slug,
          category: form.category,
          icon_key: form.icon_key || null,
          proficiency_label: form.proficiency_label || null,
          publication_status: form.publication_status,
          sort_order: form.sort_order,
          translation: {
            locale: form.translation.locale,
            name: form.translation.name ?? "",
            description: form.translation.description,
          },
        };
    try {
      const result = await adminRequest<{ warning?: string }>(
        editingId ? `${baseUrl}/${editingId}` : baseUrl,
        { method: editingId ? "PATCH" : "POST", csrfToken, body },
      );
      setNotice(responseWarningMessage(result.warning) || `${title.slice(0, -1)} saved.`);
      closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function remove(record: CatalogRecord) {
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `${baseUrl}/${record.id}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(result.warning) || `${title.slice(0, -1)} deleted.`);
      if (editingId === record.id) closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  const visibleRecords = records.filter((record) => {
    const translation = record.translations.find((item) => item.locale === "en") ?? record.translations[0];
    return (statusFilter === "all" || record.publication_status === statusFilter) &&
      `${titleFor(record, kind)} ${record.slug} ${record.category ?? ""} ${translation?.description ?? ""}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase());
  });
  const columns: AdminTableColumn<CatalogRecord>[] = [
    { key: "name", label: isService ? "Service" : "Skill", sortValue: (record) => titleFor(record, kind), render: (record) => <button type="button" className="admin-table__link" onClick={() => editRecord(record)}>{titleFor(record, kind)}</button> },
    { key: "category", label: isService ? "Slug" : "Category", sortValue: (record) => isService ? record.slug : record.category ?? "", render: (record) => isService ? record.slug : record.category ?? "—" },
    { key: "status", label: "Status", sortValue: (record) => record.publication_status, render: (record) => <span className={`admin-pill admin-pill--${record.publication_status}`}>{record.publication_status}</span> },
    { key: "order", label: "Display order", sortValue: (record) => record.sort_order, render: (record) => record.sort_order },
    { key: "updated", label: "Updated", sortValue: (record) => record.updated_at, render: (record) => new Date(record.updated_at).toLocaleDateString() },
    {
      key: "actions",
      label: "Actions",
      render: (record) => (
        <div className="admin-table__actions">
          <button className="admin-icon-button" type="button" onClick={() => editRecord(record)} aria-label={`Edit ${titleFor(record, kind)}`} title="Edit"><Pencil size={15} aria-hidden="true" /></button>
          <AdminConfirmAction
            label={`Delete ${titleFor(record, kind)}`}
            title={`Delete ${isService ? "service" : "skill"}?`}
            description={`Permanently delete “${titleFor(record, kind)}”. This cannot be undone.`}
            onConfirm={() => void remove(record)}
          >
            <Trash2 size={15} aria-hidden="true" />
          </AdminConfirmAction>
        </div>
      ),
    },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow={isService ? "Offerings" : "Technologies"}
        title={title}
        description={isService
          ? "Manage the services you offer, their descriptions, illustrations, and visibility."
          : "Manage your technology names, categories, icons, and display order without inventing proficiency."}
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}

      <section className="admin-panel admin-list-panel" aria-label={`${title} list`}>
        {loading ? <AdminStatus message={`Loading ${title.toLowerCase()}…`} /> : null}
        {!loading && !error ? (
          <AdminDataTable
            ariaLabel={title}
            columns={columns}
            rows={visibleRecords}
            resetKey={`${search}:${statusFilter}`}
            search={{
              label: `Search ${title.toLowerCase()}`,
              placeholder: `Search ${title.toLowerCase()}`,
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
              <button className="admin-button admin-button--primary" type="button" onClick={openNew}>
                <Plus size={16} aria-hidden="true" /> Add {isService ? "service" : "skill"}
              </button>
            }
            emptyTitle={records.length ? `No matching ${title.toLowerCase()}` : `No CMS ${title.toLowerCase()} yet`}
            emptyDescription={records.length ? "Try another search." : "Create a CMS record. Existing public content remains unchanged."}
          />
        ) : null}
      </section>

        <AdminDialog
          open={editorOpen}
          title={editingId ? `Edit ${isService ? "service" : "skill"}` : `New ${isService ? "service" : "skill"}`}
          description="Manage the title, translation, classification, visibility, and display order."
          dirty={JSON.stringify(form) !== initialForm}
          onClose={closeEditor}
        >
          <form className="admin-form" onSubmit={(event) => void save(event)}>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>{isService ? "Service details" : "Skill classification"}</h3>
                <p>{isService ? "Set the stable identifier, language, publication state, and ordering." : "Set the skill name, category, language, visibility, and display order."}</p>
              </div>
              <div className="admin-form-grid">
              <AdminField label={isService ? "Service title" : "Skill name"}>
                <input
                  required
                  maxLength={isService ? 160 : 120}
                  value={isService ? form.translation.title ?? "" : form.translation.name ?? ""}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    translation: isService
                      ? { ...current.translation, title: event.target.value }
                      : { ...current.translation, name: event.target.value },
                  }))}
                />
              </AdminField>
              <AdminField label="Slug" hint="Lowercase letters, numbers, and hyphens.">
                <input required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} />
              </AdminField>
              <AdminField label="Language">
                <select value={form.translation.locale} onChange={(event) => changeLocale(event.target.value as CmsLocale)}>
                  {CMS_LOCALES.map((locale) => <option value={locale} key={locale}>{locale.toUpperCase()}</option>)}
                </select>
              </AdminField>
              <AdminField label="Publication status">
                <select value={form.publication_status} onChange={(event) => setForm((current) => ({ ...current, publication_status: event.target.value as PublicationStatus }))}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </AdminField>
              <AdminField label="Display order">
                <input type="number" min={0} max={100000} value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: Number(event.target.value) }))} />
              </AdminField>
              {isService ? (
                <AdminField label="Illustration">
                  <select value={form.media_asset_id} onChange={(event) => setForm((current) => ({ ...current, media_asset_id: event.target.value }))}>
                    <option value="">No illustration</option>
                    {media.map((asset) => <option value={asset.id} key={asset.id}>{asset.object_path}</option>)}
                  </select>
                </AdminField>
              ) : (
                <>
                  <AdminField label="Category">
                    <input list="cms-skill-categories" required maxLength={100} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
                    <datalist id="cms-skill-categories">
                      {siteConfig.skillCategories.map((category) => <option value={category.key} key={category.key} />)}
                    </datalist>
                  </AdminField>
                  <AdminField label="Technology icon">
                    <select value={form.icon_key} onChange={(event) => setForm((current) => ({ ...current, icon_key: event.target.value }))}>
                      <option value="">No icon</option>
                      {CMS_ICON_OPTIONS.map((key) => <option key={key} value={key}>{key}</option>)}
                    </select>
                  </AdminField>
                  <AdminField label="Proficiency label" hint="Optional. Leave blank if no level is currently supported.">
                    <input maxLength={80} value={form.proficiency_label} onChange={(event) => setForm((current) => ({ ...current, proficiency_label: event.target.value }))} />
                  </AdminField>
                </>
              )}
              </div>
            </section>
            {mediaNotice && isService ? <p className="admin-inline-note">{mediaNotice}</p> : null}
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>{isService ? "Service description" : "Skill description"}</h3>
                <p>Use the language selector above to edit the corresponding translation.</p>
              </div>
            <AdminField label="Description">
              <textarea rows={5} maxLength={1200} value={form.translation.description} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, description: event.target.value } }))} />
            </AdminField>
            {isService ? (
              <AdminField label="Service offerings" hint="One item per line.">
                <textarea rows={5} value={(form.translation.offerings ?? []).join("\n")} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, offerings: lines(event.target.value) } }))} />
              </AdminField>
            ) : null}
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
