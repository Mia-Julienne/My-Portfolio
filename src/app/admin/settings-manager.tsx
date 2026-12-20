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

type Status = "draft" | "published" | "archived";
type Setting = {
  id: string;
  setting_key: string;
  value: Record<string, unknown>;
  is_public: boolean;
  publication_status: Status;
  updated_at: string;
};
type FormState = {
  setting_key: string;
  value: string;
  is_public: boolean;
  publication_status: Status;
};

const blankForm = (): FormState => ({
  setting_key: "",
  value: "{}",
  is_public: false,
  publication_status: "draft",
});

export function SettingsManager() {
  const csrfToken = useAdminCsrfToken();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [form, setForm] = useState<FormState>(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [initialForm, setInitialForm] = useState(() => JSON.stringify(blankForm()));
  const [editorOpen, setEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ settings: Setting[] }>("/api/admin/cms/settings");
      setSettings(result.settings);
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

  function openNew() {
    const fresh = blankForm();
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
    const fresh = blankForm();
    setForm(fresh);
    setInitialForm(JSON.stringify(fresh));
  }

  function edit(setting: Setting) {
    const nextForm = {
      setting_key: setting.setting_key,
      value: JSON.stringify(setting.value, null, 2),
      is_public: setting.is_public,
      publication_status: setting.publication_status,
    };
    setEditingId(setting.id);
    setForm(nextForm);
    setInitialForm(JSON.stringify(nextForm));
    setEditorOpen(true);
    setNotice("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    let value: unknown;
    try {
      value = JSON.parse(form.value) as unknown;
    } catch {
      setError("The setting value must be valid JSON.");
      return;
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      setError("The setting value must be a JSON object.");
      return;
    }

    setSaving(true);
    try {
      const result = await adminRequest<{ warning?: string }>(
        editingId ? `/api/admin/cms/settings/${editingId}` : "/api/admin/cms/settings",
        {
          method: editingId ? "PATCH" : "POST",
          csrfToken,
          body: {
            setting_key: form.setting_key,
            value,
            is_public: form.is_public,
            publication_status: form.publication_status,
          },
        },
      );
      setNotice(responseWarningMessage(result.warning) || "Site setting saved.");
      closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function remove(setting: Setting) {
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        `/api/admin/cms/settings/${setting.id}`,
        { method: "DELETE", csrfToken },
      );
      setNotice(responseWarningMessage(result.warning) || "Setting deleted.");
      if (editingId === setting.id) closeEditor();
      await load();
    } catch (cause) {
      setError(adminErrorMessage(cause));
    }
  }

  const visibleSettings = settings.filter((setting) =>
    (statusFilter === "all" || setting.publication_status === statusFilter) &&
    (visibilityFilter === "all" || (visibilityFilter === "public" ? setting.is_public : !setting.is_public)) &&
    `${setting.setting_key} ${JSON.stringify(setting.value)}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  const columns: AdminTableColumn<Setting>[] = [
    { key: "key", label: "Setting", sortValue: (setting) => setting.setting_key, render: (setting) => <button type="button" className="admin-table__link" onClick={() => edit(setting)}>{setting.setting_key}</button> },
    { key: "visibility", label: "Visibility", sortValue: (setting) => setting.is_public ? "public" : "private", render: (setting) => setting.is_public ? "Public" : "Private" },
    { key: "status", label: "Status", sortValue: (setting) => setting.publication_status, render: (setting) => <span className={`admin-pill admin-pill--${setting.publication_status}`}>{setting.publication_status}</span> },
    { key: "updated", label: "Updated", sortValue: (setting) => setting.updated_at, render: (setting) => new Date(setting.updated_at).toLocaleDateString() },
    {
      key: "actions",
      label: "Actions",
      render: (setting) => (
        <div className="admin-table__actions">
          <button className="admin-icon-button" type="button" aria-label={`Edit ${setting.setting_key}`} title="Edit" onClick={() => edit(setting)}><Pencil size={15} aria-hidden="true" /></button>
          <AdminConfirmAction
            label={`Delete ${setting.setting_key}`}
            title="Delete setting?"
            description={`Permanently delete “${setting.setting_key}”. This cannot be undone.`}
            onConfirm={() => void remove(setting)}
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
        eyebrow="Website configuration"
        title="Settings"
        description="Manage structured site values. Never store passwords, API keys, or other secrets in CMS content."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      <section className="admin-panel admin-list-panel" aria-label="Site settings list">
        {loading ? <AdminStatus message="Loading settings…" /> : null}
        {!loading && !error ? (
          <AdminDataTable
            ariaLabel="Site settings"
            columns={columns}
            rows={visibleSettings}
            resetKey={`${search}:${statusFilter}:${visibilityFilter}`}
            search={{
              label: "Search site settings",
              placeholder: "Search settings",
              value: search,
              onChange: setSearch,
            }}
            filters={
              <>
                <label>
                  <span>Publication status</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                    <option value="all">All statuses</option>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label>
                  <span>Visibility</span>
                  <select value={visibilityFilter} onChange={(event) => setVisibilityFilter(event.target.value as typeof visibilityFilter)}>
                    <option value="all">All visibility</option>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </label>
              </>
            }
            primaryAction={
              <button className="admin-button admin-button--primary" type="button" onClick={openNew}>
                <Plus size={16} aria-hidden="true" /> Add setting
              </button>
            }
            emptyTitle={settings.length ? "No matching settings" : "No CMS settings yet"}
            emptyDescription={settings.length ? "Try another search." : "Existing site configuration is not imported or changed here."}
          />
        ) : null}
      </section>

        <AdminDialog
          open={editorOpen}
          title={editingId ? "Edit setting" : "New setting"}
          description="Manage the structured value and publication visibility. Never store secrets here."
          dirty={JSON.stringify(form) !== initialForm}
          onClose={closeEditor}
        >
          <form className="admin-form" onSubmit={(event) => void save(event)}>
            <AdminField label="Setting key">
              <input required maxLength={120} pattern="[a-z0-9][a-z0-9._-]*" value={form.setting_key} onChange={(event) => setForm((current) => ({ ...current, setting_key: event.target.value }))} />
            </AdminField>
            <AdminField label="Value (JSON object)" hint="Only publish reviewed, non-sensitive site content.">
              <textarea required rows={10} spellCheck={false} value={form.value} onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))} />
            </AdminField>
            <div className="admin-form-grid">
              <AdminField label="Publication status">
                <select value={form.publication_status} onChange={(event) => setForm((current) => ({ ...current, publication_status: event.target.value as Status }))}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </AdminField>
              <label className="admin-switch-label"><input type="checkbox" checked={form.is_public} onChange={(event) => setForm((current) => ({ ...current, is_public: event.target.checked }))} /> Publicly readable setting</label>
            </div>
            <div className="admin-editor-actions">
              <button className="admin-button admin-button--primary" type="submit" disabled={saving || !csrfToken}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save setting"}
              </button>
            </div>
          </form>
        </AdminDialog>
    </section>
  );
}
