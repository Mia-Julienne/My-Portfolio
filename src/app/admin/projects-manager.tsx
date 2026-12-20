"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useAdminCsrfToken } from "@/app/admin/admin-shell";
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
import { CMS_LOCALES, type CmsProjectType } from "@/lib/cms/validation";

type Locale = (typeof CMS_LOCALES)[number];
type ProjectStatus = "draft" | "published" | "archived";
type ProjectMediaRole = "cover" | "screenshot";

type ProjectTranslation = {
  locale: Locale;
  name: string;
  platform: string;
  status_label: string;
  description: string;
  details: string;
  challenges: string[];
  solutions: string[];
  outcomes: string[];
};

type ProjectMedia = {
  media_asset_id: string;
  media_role: ProjectMediaRole;
  sort_order: number;
  alt_text: string;
};

type ProjectForm = {
  slug: string;
  project_type: CmsProjectType;
  publication_status: ProjectStatus;
  is_featured: boolean;
  show_on_home: boolean;
  sort_order: number;
  category: string;
  completion_date: string;
  live_url: string;
  repository_url: string;
  technologies: string[];
  media: ProjectMedia[];
  translation: ProjectTranslation;
};

type ProjectRecord = Omit<ProjectForm, "translation" | "media" | "category" | "completion_date" | "live_url" | "repository_url"> & {
  id: string;
  created_at: string;
  updated_at: string;
  category: string | null;
  completion_date: string | null;
  live_url: string | null;
  repository_url: string | null;
  translations: ProjectTranslation[];
  media: Array<{
    id: string;
    media_asset_id: string;
    media_role: ProjectMediaRole;
    sort_order: number;
    translations: Array<{ locale: Locale; alt_text: string }>;
  }>;
};

type MediaAsset = {
  id: string;
  bucket_id: string;
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  publication_status: string;
  translations: Array<{ locale: Locale; alt_text: string }>;
  preview_url: string | null;
};

const blankTranslation = (locale: Locale = "en"): ProjectTranslation => ({
  locale,
  name: "",
  platform: "",
  status_label: "",
  description: "",
  details: "",
  challenges: [],
  solutions: [],
  outcomes: [],
});

const blankProject = (): ProjectForm => ({
  slug: "",
  project_type: "website",
  publication_status: "draft",
  is_featured: false,
  show_on_home: false,
  sort_order: 0,
  category: "",
  completion_date: "",
  live_url: "",
  repository_url: "",
  technologies: [],
  media: [],
  translation: blankTranslation(),
});

function splitList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function splitLines(value: string) {
  return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProjectsManager() {
  const csrfToken = useAdminCsrfToken();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [mediaNotice, setMediaNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectForm>(blankProject);
  const [initialForm, setInitialForm] = useState(() => JSON.stringify(blankProject()));
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ projects: ProjectRecord[] }>("/api/admin/cms/projects");
      setProjects(result.projects);
      setNotice("");
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setLoading(false);
    }
    try {
      const result = await adminRequest<{ assets: MediaAsset[] }>("/api/admin/cms/media");
      setMediaAssets(result.assets);
      setMediaNotice("");
    } catch (cause) {
      setMediaAssets([]);
      setMediaNotice(adminErrorMessage(cause));
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const query = params.get("q");
      if (query) setFilter(query);
      if (params.get("create") === "1") {
        const fresh = blankProject();
        setEditingId(null);
        setForm(fresh);
        setInitialForm(JSON.stringify(fresh));
        setEditorOpen(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleProjects = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return projects.filter((project) => {
      const title = project.translations.find((item) => item.locale === "en")?.name ?? project.slug;
      return (statusFilter === "all" || project.publication_status === statusFilter) &&
        (!query || `${title} ${project.slug} ${project.category ?? ""} ${project.technologies.join(" ")}`.toLowerCase().includes(query));
    });
  }, [filter, projects, statusFilter]);

  function newProject() {
    const fresh = blankProject();
    setEditingId(null);
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
    setEditorOpen(true);
    setPreviewOpen(false);
    setNotice("");
    setError("");
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditingId(null);
    setForm(blankProject());
    setInitialForm(JSON.stringify(blankProject()));
    setPreviewOpen(false);
  }

  function editProject(project: ProjectRecord) {
    const translation =
      project.translations.find((item) => item.locale === "en") ??
      project.translations[0] ??
      blankTranslation();
    const locale = translation.locale;
    const nextForm: ProjectForm = {
      slug: project.slug,
      project_type: project.project_type,
      publication_status: project.publication_status,
      is_featured: project.is_featured,
      show_on_home: project.show_on_home,
      sort_order: project.sort_order,
      category: project.category ?? "",
      completion_date: project.completion_date ?? "",
      live_url: project.live_url ?? "",
      repository_url: project.repository_url ?? "",
      technologies: project.technologies ?? [],
      translation: { ...translation },
      media: project.media.map((item) => ({
        media_asset_id: item.media_asset_id,
        media_role: item.media_role,
        sort_order: item.sort_order,
        alt_text:
          item.translations.find((description) => description.locale === locale)?.alt_text ?? "",
      })),
    };
    setEditingId(project.id);
    setForm(nextForm);
    setInitialForm(JSON.stringify(nextForm));
    setEditorOpen(true);
    setPreviewOpen(false);
    setNotice("");
  }

  function changeLocale(locale: Locale) {
    const project = editingId ? projects.find((item) => item.id === editingId) : undefined;
    const translation = project?.translations.find((item) => item.locale === locale);
    setForm((current) => ({
      ...current,
      translation: translation
        ? { ...translation }
        : blankTranslation(locale),
      media: current.media.map((item) => {
        const relation = project?.media.find(
          (existing) => existing.media_asset_id === item.media_asset_id,
        );
        return {
          ...item,
          alt_text:
            relation?.translations.find((entry) => entry.locale === locale)?.alt_text ?? "",
        };
      }),
    }));
  }

  function toggleMedia(asset: MediaAsset, checked: boolean) {
    setForm((current) => {
      if (!checked) {
        return {
          ...current,
          media: current.media
            .filter((item) => item.media_asset_id !== asset.id)
            .map((item, index) => ({ ...item, sort_order: index })),
        };
      }
      if (current.media.length >= 30) return current;
      const hasCover = current.media.some((item) => item.media_role === "cover");
      const translatedAlt = asset.translations.find(
        (item) => item.locale === current.translation.locale,
      )?.alt_text ?? "";
      return {
        ...current,
        media: [
          ...current.media,
          {
            media_asset_id: asset.id,
            media_role: hasCover ? "screenshot" : "cover",
            sort_order: current.media.length,
            alt_text: translatedAlt,
          },
        ],
      };
    });
  }

  function updateMedia(assetId: string, patch: Partial<ProjectMedia>) {
    setForm((current) => ({
      ...current,
      media: current.media.map((item) =>
        item.media_asset_id === assetId ? { ...item, ...patch } : item,
      ),
    }));
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const url = editingId
      ? `/api/admin/cms/projects/${editingId}`
      : "/api/admin/cms/projects";
    try {
      const result = await adminRequest<{ warning?: string }>(url, {
        method: editingId ? "PATCH" : "POST",
        csrfToken,
        body: form,
      });
      setNotice(responseWarningMessage(result.warning) || "Project saved.");
      closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(project: ProjectRecord) {
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/projects/${project.id}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(result.warning) || "Project deleted.");
      if (editingId === project.id) closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  function updateTranslation<K extends keyof ProjectTranslation>(
    key: K,
    value: ProjectTranslation[K],
  ) {
    setForm((current) => ({
      ...current,
      translation: { ...current.translation, [key]: value },
    }));
  }

  const projectColumns: AdminTableColumn<ProjectRecord>[] = [
    {
      key: "project",
      label: "Project",
      sortValue: (project) => project.translations.find((item) => item.locale === "en")?.name ?? project.slug,
      render: (project) => {
        const title = project.translations.find((item) => item.locale === "en")?.name || project.slug;
        const cover = project.media.find((item) => item.media_role === "cover");
        const asset = mediaAssets.find((item) => item.id === cover?.media_asset_id);
        return (
          <div className="admin-project-table__name">
            {asset?.preview_url ? <Image src={asset.preview_url} alt="" width={42} height={32} unoptimized /> : null}
            <button type="button" className="admin-table__link" onClick={() => editProject(project)}>{title}</button>
          </div>
        );
      },
    },
    { key: "category", label: "Category", sortValue: (project) => project.category ?? "", render: (project) => project.category || "—" },
    { key: "technologies", label: "Technologies", sortValue: (project) => project.technologies.join(", "), render: (project) => project.technologies.join(", ") || "—" },
    {
      key: "liveUrl",
      label: "Live / demo",
      sortValue: (project) => project.live_url ?? "",
      render: (project) => project.live_url ? (
        <a href={project.live_url} target="_blank" rel="noopener noreferrer" aria-label={`Open live project for ${project.slug}`}>
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      ) : "Not set",
    },
    { key: "status", label: "Status", sortValue: (project) => project.publication_status, render: (project) => <span className={`admin-pill admin-pill--${project.publication_status}`}>{project.publication_status}</span> },
    { key: "featured", label: "Featured", sortValue: (project) => Number(project.is_featured), render: (project) => project.is_featured ? "Yes" : "No" },
    { key: "order", label: "Display order", sortValue: (project) => project.sort_order, render: (project) => project.sort_order },
    { key: "updated", label: "Updated", sortValue: (project) => project.updated_at, render: (project) => new Date(project.updated_at).toLocaleDateString() },
    {
      key: "actions",
      label: "Actions",
      render: (project) => {
        const title = project.translations.find((item) => item.locale === "en")?.name || project.slug;
        return (
          <div className="admin-table__actions">
            <button className="admin-icon-button" type="button" onClick={() => editProject(project)} aria-label={`Edit ${title}`} title="Edit"><Pencil size={15} aria-hidden="true" /></button>
            <AdminConfirmAction
              label={`Delete ${title}`}
              title="Delete project?"
              description={`Permanently delete “${title}” and its project image links. This cannot be undone.`}
              onConfirm={() => void deleteProject(project)}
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
        eyebrow="Portfolio content"
        title="Projects"
        description="Create and organize projects while keeping the live portfolio on its current verified content."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}

      <div className="admin-split">
        <section className="admin-panel admin-list-panel" aria-label="Project list">
          {loading ? <AdminStatus message="Loading projects…" /> : null}
          {!loading ? (
            <AdminDataTable
              ariaLabel="Projects"
              columns={projectColumns}
              rows={visibleProjects}
              resetKey={`${filter}:${statusFilter}`}
              search={{
                label: "Search projects",
                placeholder: "Search projects",
                value: filter,
                onChange: setFilter,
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
                <button className="admin-button admin-button--primary" type="button" onClick={newProject}>
                  <Plus size={16} aria-hidden="true" /> New project
                </button>
              }
              emptyTitle={projects.length ? "No matching projects" : "No CMS projects yet"}
              emptyDescription={projects.length ? "Try another search." : "Create a CMS record. Existing public project content is not changed."}
            />
          ) : null}
        </section>

        <AdminDialog
          open={editorOpen}
          title={editingId ? "Edit project" : "New project"}
          description="Manage project details, translated copy, publication status, links, technologies, and media."
          size="large"
          dirty={JSON.stringify(form) !== initialForm}
          onClose={closeEditor}
        >
          <form className="admin-form admin-project-form" onSubmit={(event) => void saveProject(event)}>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Project identity</h3>
                <p>Set the project name, stable slug, type, status, ordering, and public links.</p>
              </div>
              <div className="admin-form-grid">
              <AdminField label="Project name">
                <input required maxLength={160} value={form.translation.name} onChange={(event) => updateTranslation("name", event.target.value)} />
              </AdminField>
              <AdminField label="Slug" hint="Lowercase letters, numbers, and hyphens.">
                <input required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} />
              </AdminField>
              <AdminField label="Translation language">
                <select value={form.translation.locale} onChange={(event) => changeLocale(event.target.value as Locale)}>
                  {CMS_LOCALES.map((locale) => <option value={locale} key={locale}>{locale.toUpperCase()}</option>)}
                </select>
              </AdminField>
              <AdminField label="Project type">
                <select value={form.project_type} onChange={(event) => setForm((current) => ({ ...current, project_type: event.target.value as CmsProjectType }))}>
                  <option value="website">Website</option>
                  <option value="mobile_application">Mobile application</option>
                  <option value="software_system">Software system</option>
                  <option value="collaborative_project">Collaborative project</option>
                  <option value="personal_collection">Personal project collection</option>
                </select>
              </AdminField>
              <AdminField label="Publication status">
                <select value={form.publication_status} onChange={(event) => setForm((current) => ({ ...current, publication_status: event.target.value as ProjectStatus }))}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </AdminField>
              <AdminField label="Category">
                <input maxLength={100} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
              </AdminField>
              <AdminField label="Completion date">
                <input type="date" value={form.completion_date} onChange={(event) => setForm((current) => ({ ...current, completion_date: event.target.value }))} />
              </AdminField>
              <AdminField label="Display order" hint="Lower numbers appear first.">
                <input type="number" min={0} max={100000} value={form.sort_order} onChange={(event) => setForm((current) => ({ ...current, sort_order: Number(event.target.value) }))} />
              </AdminField>
              <AdminField label="Live project URL">
                <input type="url" inputMode="url" placeholder="https://…" value={form.live_url} onChange={(event) => setForm((current) => ({ ...current, live_url: event.target.value }))} />
              </AdminField>
              <AdminField label="Repository URL">
                <input type="url" inputMode="url" placeholder="https://…" value={form.repository_url} onChange={(event) => setForm((current) => ({ ...current, repository_url: event.target.value }))} />
              </AdminField>
              </div>
            <div className="admin-checkbox-row">
              <label><input type="checkbox" checked={form.is_featured} onChange={(event) => setForm((current) => ({ ...current, is_featured: event.target.checked }))} /> Featured</label>
              <label><input type="checkbox" checked={form.show_on_home} onChange={(event) => setForm((current) => ({ ...current, show_on_home: event.target.checked }))} /> Select for homepage</label>
            </div>
            <AdminField label="Technologies" hint="Separate technology names with commas.">
              <input value={form.technologies.join(", ")} onChange={(event) => setForm((current) => ({ ...current, technologies: splitList(event.target.value) }))} />
            </AdminField>
            </section>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Translated content</h3>
                <p>Write the selected language’s project summary and supporting details.</p>
              </div>
            <AdminField label="Platform">
              <input maxLength={120} value={form.translation.platform} onChange={(event) => updateTranslation("platform", event.target.value)} />
            </AdminField>
            <AdminField label="Project status label">
              <input maxLength={80} value={form.translation.status_label} onChange={(event) => updateTranslation("status_label", event.target.value)} />
            </AdminField>
            <AdminField label="Short description">
              <textarea rows={3} maxLength={1200} value={form.translation.description} onChange={(event) => updateTranslation("description", event.target.value)} />
            </AdminField>
            <AdminField label="Project details">
              <textarea rows={5} maxLength={5000} value={form.translation.details} onChange={(event) => updateTranslation("details", event.target.value)} />
            </AdminField>
            <div className="admin-form-grid">
              <AdminField label="Challenges" hint="One item per line.">
                <textarea rows={4} value={form.translation.challenges.join("\n")} onChange={(event) => updateTranslation("challenges", splitLines(event.target.value))} />
              </AdminField>
              <AdminField label="Solutions" hint="One item per line.">
                <textarea rows={4} value={form.translation.solutions.join("\n")} onChange={(event) => updateTranslation("solutions", splitLines(event.target.value))} />
              </AdminField>
            </div>
            <AdminField label="Outcomes" hint="Use only verified project outcomes. One per line.">
              <textarea rows={3} value={form.translation.outcomes.join("\n")} onChange={(event) => updateTranslation("outcomes", splitLines(event.target.value))} />
            </AdminField>
            </section>
            <section className="admin-editor-section">
              <div className="admin-editor-section__heading">
                <h3>Project media</h3>
                <p>Choose only assets already available in the private media library.</p>
              </div>
            <fieldset className="admin-media-select">
              <legend><ImageIcon size={16} aria-hidden="true" /> Cover and screenshots</legend>
              {mediaNotice ? <p className="admin-inline-note">{mediaNotice}</p> : null}
              {mediaAssets.length === 0 ? (
                <p className="admin-inline-note">Upload images in Media library. Existing portfolio assets are not imported here.</p>
              ) : (
                <div className="admin-media-select__list">
                  {mediaAssets.map((asset) => {
                    const selected = form.media.find((item) => item.media_asset_id === asset.id);
                    return (
                      <div className="admin-media-option" key={asset.id}>
                        <label className="admin-media-option__select">
                          <input type="checkbox" checked={Boolean(selected)} onChange={(event) => toggleMedia(asset, event.target.checked)} />
                          {asset.preview_url ? <Image src={asset.preview_url} alt="" width={54} height={42} unoptimized /> : <span className="admin-media-option__placeholder"><ImageIcon size={18} aria-hidden="true" /></span>}
                          <span><strong>{asset.object_path}</strong><small>{asset.width && asset.height ? `${asset.width} × ${asset.height} · ` : ""}{formatBytes(asset.file_size_bytes)}</small></span>
                        </label>
                        {selected ? (
                          <div className="admin-media-option__fields">
                            <select aria-label={`Role for ${asset.object_path}`} value={selected.media_role} onChange={(event) => updateMedia(asset.id, { media_role: event.target.value as ProjectMediaRole })}>
                              <option value="cover">Cover</option>
                              <option value="screenshot">Screenshot</option>
                            </select>
                            <input aria-label={`Alt text for ${asset.object_path}`} placeholder="Describe this image" maxLength={500} required value={selected.alt_text} onChange={(event) => updateMedia(asset.id, { alt_text: event.target.value })} />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </fieldset>
            </section>

            <div className="admin-editor-actions">
              <button className="admin-button" type="button" onClick={() => setPreviewOpen((value) => !value)}>
                {previewOpen ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                {previewOpen ? "Hide preview" : "Preview"}
              </button>
              <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : form.publication_status === "published" ? "Save and publish" : "Save draft"}
              </button>
            </div>
          </form>

          {previewOpen ? (
            <div className="admin-project-preview" aria-label="Project preview">
              {form.media.map((item) => {
                const asset = mediaAssets.find((entry) => entry.id === item.media_asset_id);
                return item.media_role === "cover" && asset?.preview_url
                  ? <Image src={asset.preview_url} alt={item.alt_text} width={760} height={380} unoptimized key={asset.id} />
                  : null;
              })}
              <span>{form.category || "Project category"}</span>
              <h3>{form.translation.name || "Project name"}</h3>
              <p>{form.translation.description || "A preview of the project description will appear here."}</p>
              <p className="admin-project-preview__technologies">{form.technologies.join(" · ") || "Technologies"}</p>
            </div>
          ) : null}
        </AdminDialog>
      </div>
    </section>
  );
}
