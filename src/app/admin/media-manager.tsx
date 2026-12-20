"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload } from "lucide-react";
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
import { CMS_LOCALES, type CmsLocale } from "@/lib/cms/validation";

type MediaAsset = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  publication_status: string;
  created_at: string;
  translations: Array<{ locale: CmsLocale; alt_text: string }>;
  preview_url: string | null;
};

function bytesLabel(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaManager() {
  const csrfToken = useAdminCsrfToken();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [locale, setLocale] = useState<CmsLocale>("en");
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [bucketFilter, setBucketFilter] = useState<"all" | "portfolio-media-staging" | "portfolio-media-public">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ assets: MediaAsset[] }>("/api/admin/cms/media");
      setAssets(result.assets);
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose an image file to upload.");
      return;
    }
    const formData = new FormData();
    formData.set("upload", file);
    formData.set("locale", locale);
    formData.set("alt_text", altText);
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        "/api/admin/cms/media",
        { method: "POST", csrfToken, body: formData },
      );
      setNotice(responseWarningMessage(result.warning) || "Image uploaded to private CMS staging.");
      setFile(null);
      setAltText("");
      setUploadOpen(false);
      const input = document.getElementById("cms-media-file");
      if (input instanceof HTMLInputElement) input.value = "";
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setUploading(false);
    }
  }

  async function saveAltText(asset: MediaAsset) {
    const key = `${asset.id}:${locale}`;
    const draft = altDrafts[key] ?? asset.translations.find((item) => item.locale === locale)?.alt_text ?? "";
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/media/${asset.id}`,
        {
          method: "PATCH",
          csrfToken,
          body: { locale, alt_text: draft },
        },
      );
      setNotice(responseWarningMessage(result.warning) || "Alternative text saved.");
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  async function remove(asset: MediaAsset) {
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/media/${asset.id}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(result.warning) || "Image removed.");
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  const visibleAssets = assets.filter((asset) =>
    (bucketFilter === "all" || asset.bucket_id === bucketFilter) &&
    `${asset.object_path} ${asset.mime_type} ${asset.publication_status} ${asset.translations.map((item) => item.alt_text).join(" ")}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );

  const columns: AdminTableColumn<MediaAsset>[] = [
    { key: "preview", label: "Preview", render: (asset) => asset.preview_url ? <Image className="admin-media-table__preview" src={asset.preview_url} alt="" width={64} height={48} unoptimized /> : <ImagePlus size={20} aria-hidden="true" /> },
    { key: "asset", label: "Asset", sortValue: (asset) => asset.object_path, render: (asset) => <><strong>{asset.object_path}</strong><small>{asset.mime_type}</small></> },
    { key: "dimensions", label: "Dimensions", sortValue: (asset) => asset.width ?? 0, render: (asset) => asset.width && asset.height ? `${asset.width} × ${asset.height}` : "—" },
    { key: "size", label: "Size", sortValue: (asset) => asset.file_size_bytes, render: (asset) => bytesLabel(asset.file_size_bytes) },
    { key: "storage", label: "Storage", sortValue: (asset) => asset.bucket_id, render: (asset) => <><span>{asset.bucket_id}</span><small>{asset.publication_status}</small></> },
    { key: "uploaded", label: "Uploaded", sortValue: (asset) => asset.created_at, render: (asset) => <time dateTime={asset.created_at}>{new Date(asset.created_at).toLocaleDateString()}</time> },
    {
      key: "alt",
      label: `Alt text (${locale.toUpperCase()})`,
      render: (asset) => {
        const key = `${asset.id}:${locale}`;
        const existingAlt = asset.translations.find((item) => item.locale === locale)?.alt_text ?? "";
        return (
          <div className="admin-media-table__alt">
            <input
              aria-label={`Alternative text for ${asset.object_path} (${locale.toUpperCase()})`}
              maxLength={500}
              value={altDrafts[key] ?? existingAlt}
              onChange={(event) => setAltDrafts((current) => ({ ...current, [key]: event.target.value }))}
            />
            <button className="admin-icon-button" type="button" aria-label={`Save alternative text for ${asset.object_path}`} title="Save alternative text" onClick={() => void saveAltText(asset)} disabled={!csrfToken}><Pencil size={14} aria-hidden="true" /></button>
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      render: (asset) => asset.bucket_id === "portfolio-media-staging" ? (
        <AdminConfirmAction
          label={`Delete ${asset.object_path}`}
          title="Delete staging image?"
          description={`Delete ${asset.object_path}. This is allowed only for unused staging assets.`}
          onConfirm={() => void remove(asset)}
        ><Trash2 size={15} aria-hidden="true" /></AdminConfirmAction>
      ) : <span aria-label="Published assets are read-only">Read only</span>,
    },
  ];

  return (
    <section>
      <AdminPageHeading
        eyebrow="Asset management"
        title="Media library"
        description="Uploads are private staging assets. This library never overwrites existing portfolio files."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}

      <AdminDialog
        open={uploadOpen}
        title="Upload an image"
        description="JPEG, PNG, or WebP up to 8 MiB. SVG is disabled. Assets are first stored in private staging."
        dirty={file !== null || altText.length > 0}
        onClose={() => setUploadOpen(false)}
      >
        <p className="admin-inline-note">Supabase Storage bucket: <code>portfolio-media-staging</code>.</p>
        <form className="admin-form admin-upload-form" onSubmit={(event) => void upload(event)}>
          <AdminField label="Image file">
            <input id="cms-media-file" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </AdminField>
          <div className="admin-form-grid">
            <AdminField label="Alt text language">
              <select value={locale} onChange={(event) => setLocale(event.target.value as CmsLocale)}>
                {CMS_LOCALES.map((item) => <option value={item} key={item}>{item.toUpperCase()}</option>)}
              </select>
            </AdminField>
            <AdminField label="Alternative text">
              <input required maxLength={500} value={altText} onChange={(event) => setAltText(event.target.value)} />
            </AdminField>
          </div>
          <div className="admin-editor-actions"><button className="admin-button admin-button--primary" type="submit" disabled={uploading || !csrfToken}><Upload size={16} aria-hidden="true" /> {uploading ? "Uploading…" : "Upload to staging"}</button></div>
        </form>
      </AdminDialog>

      <section className="admin-media-library" aria-labelledby="admin-media-heading">
        <div className="admin-panel__heading">
          <div><p className="admin-eyebrow">CMS-owned assets</p><h2 id="admin-media-heading">Library <span>{assets.length}</span></h2></div>
          <label className="admin-field admin-media-locale"><span>Alt text language</span><select value={locale} onChange={(event) => setLocale(event.target.value as CmsLocale)}>{CMS_LOCALES.map((item) => <option value={item} key={item}>{item.toUpperCase()}</option>)}</select></label>
        </div>
        {loading ? <AdminStatus message="Loading media library…" /> : null}
        {!loading && !error ? (
          <AdminDataTable
            ariaLabel="Media assets"
            columns={columns}
            rows={visibleAssets}
            resetKey={`${search}:${bucketFilter}`}
            search={{
              label: "Search media assets",
              placeholder: "Search filename, type or alt text",
              value: search,
              onChange: setSearch,
            }}
            filters={
              <label>
                <span>Storage bucket</span>
                <select value={bucketFilter} onChange={(event) => setBucketFilter(event.target.value as typeof bucketFilter)}>
                  <option value="all">All media</option>
                  <option value="portfolio-media-staging">Private staging</option>
                  <option value="portfolio-media-public">Published media</option>
                </select>
              </label>
            }
            primaryAction={
              <button className="admin-button admin-button--primary" type="button" onClick={() => setUploadOpen(true)}>
                <Plus size={16} aria-hidden="true" /> Upload image
              </button>
            }
            emptyTitle={assets.length ? "No matching media assets" : "No CMS images yet"}
            emptyDescription={assets.length ? "Adjust the search or storage filter." : "Upload to private staging. Existing public assets remain untouched."}
          />
        ) : null}
      </section>
    </section>
  );
}
