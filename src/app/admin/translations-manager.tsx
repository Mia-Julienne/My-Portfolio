"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Save } from "lucide-react";
import { adminErrorMessage, adminRequest, responseWarningMessage } from "@/app/admin/cms-client";
import {
  AdminDataTable,
  AdminField,
  AdminPageHeading,
  AdminStatus,
  type AdminTableColumn,
} from "@/app/admin/cms-primitives";
import { useAdminCsrfToken } from "@/app/admin/admin-context";
import { CMS_LOCALES, type CmsLocale } from "@/lib/cms/validation";
import type { Messages } from "@/i18n";

type TranslationSet = Record<CmsLocale, Messages>;
type Leaf = { path: string; value: string; section: string };

const localeNames: Record<CmsLocale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  nl: "Nederlands",
  es: "Español",
};

function collectLeaves(value: unknown, path = "", section = ""): Leaf[] {
  if (typeof value === "string") {
    return [{ path, value, section: section || path.split(".")[0] || "root" }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      collectLeaves(item, `${path}[${index}]`, section || path.split(".")[0] || "root"),
    );
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, child]) =>
      collectLeaves(child, path ? `${path}.${key}` : key, section || key),
    );
  }
  return [];
}

function setStringAtPath<T>(root: T, path: string, value: string): T {
  const segments = path.replace(/\[(\d+)\]/g, ".$1").split(".");
  function update(node: unknown, index: number): unknown {
    if (index === segments.length) return value;
    const key = segments[index];
    if (Array.isArray(node)) {
      const itemIndex = Number(key);
      return node.map((item, current) =>
        current === itemIndex ? update(item, index + 1) : item,
      );
    }
    if (typeof node !== "object" || node === null) return node;
    return Object.fromEntries(
      Object.entries(node).map(([entryKey, child]) => [
        entryKey,
        entryKey === key ? update(child, index + 1) : child,
      ]),
    );
  }
  return update(root, 0) as T;
}

export function TranslationsManager() {
  const csrfToken = useAdminCsrfToken();
  const [translations, setTranslations] = useState<TranslationSet | null>(null);
  const [locale, setLocale] = useState<CmsLocale>("en");
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("all");
  const [missingOnly, setMissingOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminRequest<{ translations: TranslationSet }>("/api/admin/cms/translations");
      setTranslations(result.translations);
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

  const leaves = useMemo(() => {
    const current = translations?.[locale];
    if (!current) return [];
    const needle = search.trim().toLocaleLowerCase();
    return collectLeaves(current).filter((leaf) =>
      (section === "all" || leaf.section === section) &&
      (!missingOnly || !leaf.value.trim()) &&
      (!needle || `${leaf.path} ${leaf.value}`.toLocaleLowerCase().includes(needle)),
    );
  }, [locale, missingOnly, search, section, translations]);

  const allSections = useMemo(() => {
    const current = translations?.[locale];
    return current
      ? [...new Set(collectLeaves(current).map((leaf) => leaf.section))].sort()
      : [];
  }, [locale, translations]);

  const translationRows = leaves.map((leaf) => ({ ...leaf, id: leaf.path }));
  const columns: AdminTableColumn<(typeof translationRows)[number]>[] = [
    { key: "section", label: "Section", sortValue: (leaf) => leaf.section, render: (leaf) => leaf.section },
    { key: "path", label: "Translation key", sortValue: (leaf) => leaf.path, render: (leaf) => <code>{leaf.path}</code> },
    {
      key: "value",
      label: `${localeNames[locale]} value`,
      render: (leaf) => (
        <input
          type="text"
          maxLength={3000}
          required
          aria-label={`${leaf.path} translation`}
          value={leaf.value}
          onChange={(event) => setTranslations((current) => current
            ? { ...current, [locale]: setStringAtPath(current[locale], leaf.path, event.target.value) }
            : current)}
        />
      ),
    },
  ];

  async function save() {
    const content = translations?.[locale];
    if (!content) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await adminRequest<{ warning?: string }>("/api/admin/cms/translations", {
        method: "POST",
        csrfToken,
        body: { locale, content },
      });
      setNotice(
        responseWarningMessage(result.warning) ||
          `Saved the ${localeNames[locale]} translation as a private CMS draft. The public language provider still uses the reviewed source dictionary.`,
      );
    } catch (cause) {
      setError(adminErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <AdminPageHeading
        eyebrow="Languages"
        title="Translations"
        description="Review and edit the five existing dictionaries. Saved changes remain private CMS drafts until a verified public migration is approved."
      />
      {error ? <AdminStatus message={error} error retry={{ onClick: () => void load(), disabled: loading }} /> : null}
      {notice ? <AdminStatus message={notice} /> : null}
      {loading ? <AdminStatus message="Loading translation dictionaries…" /> : null}
      {!loading && !error && !leaves.length ? (
        <div className="admin-empty">
          <h2>{missingOnly ? "No missing values in this language" : "No translations match this search"}</h2>
          <p>Existing source strings remain unchanged until CMS translation adoption is verified.</p>
        </div>
      ) : null}
      {!loading && !error ? (
        <section className="admin-panel admin-translation-list" aria-label={`${localeNames[locale]} translation fields`}>
          <AdminDataTable
            ariaLabel={`${localeNames[locale]} translations`}
            columns={columns}
            rows={translationRows}
            resetKey={`${locale}:${section}:${search}:${missingOnly}`}
            search={{
              label: "Search translation keys and text",
              placeholder: "Search translation keys and text",
              value: search,
              onChange: (value) => setSearch(value.slice(0, 120)),
            }}
            filters={
              <>
                <AdminField label="Language">
                  <select value={locale} onChange={(event) => setLocale(event.target.value as CmsLocale)}>
                    {CMS_LOCALES.map((value) => <option value={value} key={value}>{localeNames[value]}</option>)}
                  </select>
                </AdminField>
                <AdminField label="Section">
                  <select value={section} onChange={(event) => setSection(event.target.value)}>
                    <option value="all">All sections</option>
                    {allSections.map((value) => <option value={value} key={value}>{value}</option>)}
                  </select>
                </AdminField>
                <label className="admin-table-filter__checkbox">
                  <input type="checkbox" checked={missingOnly} onChange={(event) => setMissingOnly(event.target.checked)} />
                  Missing values only
                </label>
              </>
            }
            primaryAction={
              <button className="admin-button admin-button--primary" type="button" disabled={saving || loading || !csrfToken} onClick={() => void save()}>
                <Save size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save language draft"}
              </button>
            }
            emptyTitle={missingOnly ? "No missing values in this language" : "No translations match this search"}
            emptyDescription="Existing source strings remain unchanged until CMS translation adoption is verified."
          />
        </section>
      ) : null}
    </section>
  );
}
