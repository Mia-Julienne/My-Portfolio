"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import {
  AdminConfirmAction,
  AdminDataTable,
  AdminDialog,
  AdminField,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";
import { adminErrorMessage, adminRequest, responseWarningMessage } from "@/app/admin/cms-client";
import { useAdminCsrfToken } from "@/app/admin/admin-context";
import {
  CMS_LOCALES,
  parseCmsCareerVideoUrl,
  type CmsLocale,
  type CmsPublicationStatus,
} from "@/lib/cms/validation";

type Translation = {
  locale: CmsLocale;
  title: string;
  caption: string;
  description: string;
  alt_text: string;
};

type MediaAsset = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  preview_url: string | null;
};

type GalleryItem = {
  id: string;
  item_type: "image" | "video";
  category: string;
  event_date: string | null;
  location: string | null;
  media_asset_id: string | null;
  video_provider: "youtube" | "vimeo" | null;
  video_id: string | null;
  is_featured: boolean;
  sort_order: number;
  publication_status: CmsPublicationStatus;
  updated_at: string;
  translations: Translation[];
  media: (MediaAsset & { preview_url: string | null }) | null;
};

type GalleryForm = Omit<GalleryItem, "id" | "translations" | "media" | "updated_at"> & {
  video_url: string;
  translation: Translation;
};

const blankTranslation = (locale: CmsLocale = "en"): Translation => ({
  locale,
  title: "",
  caption: "",
  description: "",
  alt_text: "",
});

const blankForm = (): GalleryForm => ({
  item_type: "image",
  category: "",
  event_date: "",
  location: "",
  media_asset_id: "",
  video_provider: null,
  video_id: null,
  video_url: "",
  is_featured: false,
  sort_order: 0,
  publication_status: "draft",
  translation: blankTranslation(),
});

function embedUrl(provider: "youtube" | "vimeo", id: string) {
  return provider === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${id}`
    : `https://player.vimeo.com/video/${id}`;
}

function titleFor(item: GalleryItem, locale: CmsLocale) {
  return (
    item.translations.find((translation) => translation.locale === locale)?.title ??
    item.translations.find((translation) => translation.locale === "en")?.title ??
    item.translations[0]?.title ??
    item.category
  );
}

export function CareerGalleryManager() {
  const csrfToken = useAdminCsrfToken();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [form, setForm] = useState<GalleryForm>(blankForm);
  const [initialForm, setInitialForm] = useState(() => JSON.stringify(blankForm()));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [locale, setLocale] = useState<CmsLocale>("en");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | CmsPublicationStatus>("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mediaError, setMediaError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [galleryResult, mediaResult] = await Promise.allSettled([
      adminRequest<{ items: GalleryItem[] }>("/api/admin/cms/gallery"),
      adminRequest<{ assets: MediaAsset[] }>("/api/admin/cms/media"),
    ]);
    if (galleryResult.status === "fulfilled") {
      setItems(galleryResult.value.items);
    } else {
      setError(adminErrorMessage(galleryResult.reason));
    }
    if (mediaResult.status === "fulfilled") {
      setMedia(mediaResult.value.assets.filter((asset) =>
        ["image/jpeg", "image/png", "image/webp"].includes(asset.mime_type),
      ));
      setMediaError("");
    } else {
      setMedia([]);
      setMediaError(adminErrorMessage(mediaResult.reason));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search).get("q");
      if (query) setSearch(query);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function openNew() {
    const fresh = { ...blankForm(), translation: blankTranslation(locale) };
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
    const fresh = { ...blankForm(), translation: blankTranslation(locale) };
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
  }

  function edit(item: GalleryItem) {
    const translation =
      item.translations.find((value) => value.locale === locale) ??
      blankTranslation(locale);
    const nextForm: GalleryForm = {
      item_type: item.item_type,
      category: item.category,
      event_date: item.event_date ?? "",
      location: item.location ?? "",
      media_asset_id: item.media_asset_id ?? "",
      video_provider: item.video_provider,
      video_id: item.video_id,
      video_url: item.video_provider && item.video_id
        ? embedUrl(item.video_provider, item.video_id)
        : "",
      is_featured: item.is_featured,
      sort_order: item.sort_order,
      publication_status: item.publication_status,
      translation: { ...translation },
    };
    setEditingId(item.id);
    setForm(nextForm);
    setInitialForm(JSON.stringify(nextForm));
    setEditorOpen(true);
    setNotice("");
  }

  function changeLocale(nextLocale: CmsLocale) {
    const item = items.find((value) => value.id === editingId);
    const translation = item?.translations.find((value) => value.locale === nextLocale);
    setLocale(nextLocale);
    setForm((current) => ({
      ...current,
      translation: translation ? { ...translation } : blankTranslation(nextLocale),
    }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = {
      item_type: form.item_type,
      category: form.category,
      event_date: form.event_date || null,
      location: form.location || null,
      media_asset_id: form.media_asset_id || null,
      video_url: form.item_type === "video" ? form.video_url : null,
      is_featured: form.is_featured,
      sort_order: form.sort_order,
      publication_status: form.publication_status,
      translation: { ...form.translation, locale },
    };
    try {
      const result = await adminRequest<{ warning?: string }>(
        editingId
          ? `/api/admin/cms/gallery/${editingId}`
          : "/api/admin/cms/gallery",
        {
          method: editingId ? "PATCH" : "POST",
          csrfToken,
          body,
        },
      );
      setNotice(responseWarningMessage(result.warning) || "Gallery item saved.");
      closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: GalleryItem) {
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/gallery/${item.id}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(result.warning) || "Gallery item deleted.");
      if (editingId === item.id) closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "all" && item.item_type !== typeFilter) return false;
      if (statusFilter !== "all" && item.publication_status !== statusFilter) return false;
      const translationText = item.translations
        .map((translation) => [
          translation.title,
          translation.caption,
          translation.description,
        ].join(" "))
        .join(" ");
      return !query || [
        translationText,
        item.category,
        item.location ?? "",
      ].join(" ").toLocaleLowerCase().includes(query);
    });
  }, [items, search, statusFilter, typeFilter]);

  const selectedMedia = media.find((asset) => asset.id === form.media_asset_id);
  const parsedVideo = form.item_type === "video"
    ? parseCmsCareerVideoUrl(form.video_url)
    : null;
  const columns: AdminTableColumn<GalleryItem>[] = [
    { key: "title", label: "Gallery item", sortValue: (item) => titleFor(item, locale), render: (item) => <button type="button" className="admin-table__link" onClick={() => edit(item)}>{titleFor(item, locale)}</button> },
    { key: "type", label: "Type", sortValue: (item) => item.item_type, render: (item) => item.item_type },
    { key: "category", label: "Category", sortValue: (item) => item.category, render: (item) => item.category },
    { key: "date", label: "Date", sortValue: (item) => item.event_date ?? "", render: (item) => item.event_date ?? "—" },
    { key: "status", label: "Status", sortValue: (item) => item.publication_status, render: (item) => <span className={`admin-pill admin-pill--${item.publication_status}`}>{item.publication_status}</span> },
    { key: "featured", label: "Featured", sortValue: (item) => Number(item.is_featured), render: (item) => item.is_featured ? "Yes" : "No" },
    { key: "order", label: "Display order", sortValue: (item) => item.sort_order, render: (item) => item.sort_order },
    { key: "updated", label: "Updated", sortValue: (item) => item.updated_at, render: (item) => new Date(item.updated_at).toLocaleDateString() },
    {
      key: "actions",
      label: "Actions",
      render: (item) => (
        <div className="admin-table__actions">
          <button className="admin-icon-button" type="button" aria-label={`Edit ${titleFor(item, locale)}`} title="Edit" onClick={() => edit(item)}><Pencil size={15} aria-hidden="true" /></button>
          <AdminConfirmAction
            label={`Delete ${titleFor(item, locale)}`}
            title="Delete gallery item?"
            description={`Permanently delete “${titleFor(item, locale)}”. This cannot be undone.`}
            onConfirm={() => void remove(item)}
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
        eyebrow="About · Career archive"
        title="Career Gallery"
        description="Curate real academic and professional moments. Images use private CMS storage; videos are embedded from YouTube or Vimeo rather than uploaded."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      {mediaError ? (
        <AdminStatus message={`Media library unavailable: ${mediaError}`} error retry={{ onClick: () => void load(), disabled: loading }} />
      ) : null}

      <section className="admin-panel admin-gallery-list" aria-label="Career gallery items">
          {loading ? <AdminStatus message="Loading gallery…" /> : null}
          {!loading && !error ? (
            <AdminDataTable
              ariaLabel="Career gallery"
              columns={columns}
              rows={filteredItems}
              resetKey={`${search}:${typeFilter}:${statusFilter}`}
              search={{
                label: "Search career gallery",
                placeholder: "Search items",
                value: search,
                onChange: setSearch,
              }}
              filters={
                <>
                  <label>
                    <span>Media type</span>
                    <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}>
                      <option value="all">All types</option>
                      <option value="image">Images</option>
                      <option value="video">Videos</option>
                    </select>
                  </label>
                  <label>
                    <span>Publication</span>
                    <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                      <option value="all">All states</option>
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </label>
                </>
              }
              primaryAction={
                <button className="admin-button admin-button--primary" type="button" onClick={openNew}>
                  <Plus size={16} aria-hidden="true" /> Add gallery item
                </button>
              }
              emptyTitle={items.length ? "No matching items" : "No gallery items yet"}
              emptyDescription={items.length ? "Adjust the search and filters." : "Add authentic moments. No sample content is preloaded."}
            />
          ) : null}
      </section>

        <AdminDialog
          open={editorOpen}
          title={editingId ? "Edit gallery item" : "New gallery item"}
          description="Manage the image or video, translated text, date, category, and publication state."
          size="large"
          dirty={JSON.stringify(form) !== initialForm}
          onClose={closeEditor}
        >
          <form className="admin-form" onSubmit={(event) => void save(event)}>
            <div className="admin-form-grid">
              <AdminField label="Media type">
                <select value={form.item_type} onChange={(event) => setForm((current) => ({
                  ...current,
                  item_type: event.target.value as GalleryForm["item_type"],
                  video_url: event.target.value === "image" ? "" : current.video_url,
                }))}>
                  <option value="image">Image</option>
                  <option value="video">External video</option>
                </select>
              </AdminField>
              <AdminField label="Category" hint="Use a short key such as education, internship, or award. New categories need no code changes.">
                <input required maxLength={80} pattern="[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value.toLowerCase() }))} />
              </AdminField>
              <AdminField label="Title">
                <input required maxLength={160} value={form.translation.title} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, title: event.target.value } }))} />
              </AdminField>
              <AdminField label="Language">
                <select value={locale} onChange={(event) => changeLocale(event.target.value as CmsLocale)}>
                  {CMS_LOCALES.map((value) => <option value={value} key={value}>{value.toUpperCase()}</option>)}
                </select>
              </AdminField>
              <AdminField label="Date">
                <input type="date" value={form.event_date ?? ""} onChange={(event) => setForm((current) => ({ ...current, event_date: event.target.value }))} />
              </AdminField>
              <AdminField label="Location">
                <input maxLength={180} value={form.location ?? ""} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} />
              </AdminField>
              <AdminField label="Display order">
                <input type="number" min={0} max={100000} value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: Number(event.target.value) }))} />
              </AdminField>
              <AdminField label="Publication state">
                <select value={form.publication_status} onChange={(event) => setForm((current) => ({ ...current, publication_status: event.target.value as CmsPublicationStatus }))}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </AdminField>
            </div>

            {form.item_type === "image" ? (
              <AdminField label="Image asset" hint="Upload images in the Media Library first. The gallery never overwrites existing assets.">
                <select required value={form.media_asset_id ?? ""} onChange={(event) => setForm((current) => ({ ...current, media_asset_id: event.target.value }))}>
                  <option value="">Choose an image</option>
                  {media.map((asset) => (
                    <option value={asset.id} key={asset.id}>{asset.object_path}</option>
                  ))}
                </select>
              </AdminField>
            ) : (
              <>
                <AdminField label="YouTube or Vimeo URL" hint="Videos are embedded from supported providers; direct video file uploads are disabled.">
                  <input required type="url" inputMode="url" value={form.video_url} onChange={(event) => setForm((current) => ({ ...current, video_url: event.target.value }))} />
                </AdminField>
                <AdminField label="Video thumbnail / poster">
                  <select value={form.media_asset_id ?? ""} onChange={(event) => setForm((current) => ({ ...current, media_asset_id: event.target.value }))}>
                    <option value="">No poster</option>
                    {media.map((asset) => (
                      <option value={asset.id} key={asset.id}>{asset.object_path}</option>
                    ))}
                  </select>
                </AdminField>
              </>
            )}

            {(form.item_type === "image" || form.media_asset_id) ? (
              <AdminField label="Alternative text" hint="Describe the image for visitors who cannot see it.">
                <input required maxLength={500} value={form.translation.alt_text} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, alt_text: event.target.value } }))} />
              </AdminField>
            ) : null}
            <AdminField label="Caption">
              <input maxLength={500} value={form.translation.caption} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, caption: event.target.value } }))} />
            </AdminField>
            <AdminField label="Description">
              <textarea rows={4} maxLength={3000} value={form.translation.description} onChange={(event) => setForm((current) => ({ ...current, translation: { ...current.translation, description: event.target.value } }))} />
            </AdminField>
            <div className="admin-form-grid">
              <label className="admin-switch-label">
                <input type="checkbox" checked={form.is_featured} onChange={(event) => setForm((current) => ({ ...current, is_featured: event.target.checked }))} />
                Feature this item
              </label>
            </div>

            <div className="admin-gallery-preview" aria-label="Preview before publication">
              <p className="admin-eyebrow">Preview before publication</p>
              {form.item_type === "image" ? (
                selectedMedia?.preview_url ? (
                  <Image src={selectedMedia.preview_url} alt={form.translation.alt_text} width={760} height={500} unoptimized />
                ) : <p>Select an uploaded image to preview.</p>
              ) : (
                <>
                  {selectedMedia?.preview_url ? (
                    <Image src={selectedMedia.preview_url} alt={form.translation.alt_text} width={760} height={500} unoptimized />
                  ) : null}
                  {parsedVideo ? (
                    <iframe
                      src={embedUrl(parsedVideo.provider, parsedVideo.id)}
                      title={form.translation.title || "Video preview"}
                      loading="lazy"
                      sandbox="allow-scripts allow-same-origin allow-presentation"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="fullscreen; picture-in-picture"
                    />
                  ) : <p>Enter a supported YouTube or Vimeo link to preview.</p>}
                </>
              )}
              {form.translation.caption ? <p>{form.translation.caption}</p> : null}
            </div>

            <p className="admin-inline-note">
              <Link href="/admin/media">Open Media Library</Link> · image uploads are limited to JPEG, PNG, or WebP up to 8 MiB.
            </p>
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
