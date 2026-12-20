/* global __dirname, module, require */

/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const resolveFilename = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    request = path.join(root, "src", request.slice(2));
  }
  return resolveFilename.call(this, request, parent, isMain, options);
};

Module._extensions[".ts"] = (loadedModule, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });
  loadedModule._compile(result.outputText, filename);
};

const { buildStaticCmsImportRows } = require("../src/lib/cms/static-content-import.ts");

function literal(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function jsonLiteral(value) {
  return `${literal(JSON.stringify(value))}::jsonb`;
}

function insertRows(
  table,
  columns,
  rows,
  jsonColumns = [],
  textArrayColumns = [],
) {
  const values = rows.map((row) => {
    const rowValues = columns.map((column) => {
      if (jsonColumns.includes(column)) return jsonLiteral(row[column]);
      if (textArrayColumns.includes(column)) {
        const items = row[column];
        if (!Array.isArray(items)) {
          throw new TypeError(`${table}.${column} must be a string array.`);
        }
        return `ARRAY[${items.map(literal).join(", ")}]::text[]`;
      }
      return literal(row[column]);
    });
    return `  (${rowValues.join(", ")})`;
  });
  return [
    `INSERT INTO public.${table} (${columns.join(", ")})`,
    "VALUES",
    values.join(",\n"),
    "ON CONFLICT DO NOTHING;",
  ].join("\n");
}

function insertTranslations({
  table,
  parentTable,
  parentIdColumn,
  columns,
  rows,
  jsonColumns = [],
  parentGuardSql,
}) {
  const translationColumns = columns.filter(
    (column) => column !== parentIdColumn,
  );
  const sourceColumns = ["parent_id", "parent_guard", ...translationColumns];
  const values = rows.map((row) => {
    const rowValues = [
      literal(row.parent_id),
      literal(row.parent_guard),
      ...translationColumns.map((column) =>
        jsonColumns.includes(column)
          ? literal(JSON.stringify(row[column]))
          : literal(row[column]),
      ),
    ];
    return `  (${rowValues.join(", ")})`;
  });
  const selectColumns = columns.map((column) => {
    if (column === parentIdColumn) return "source.parent_id::uuid";
    return jsonColumns.includes(column)
      ? `source.${column}::jsonb`
      : `source.${column}`;
  });

  return [
    `INSERT INTO public.${table} (${columns.join(", ")})`,
    `SELECT ${selectColumns.join(", ")}`,
    `FROM (VALUES`,
    values.join(",\n"),
    `) AS source (${sourceColumns.join(", ")})`,
    `WHERE EXISTS (`,
    `  SELECT 1 FROM public.${parentTable} parent`,
    `  WHERE parent.id = source.parent_id::uuid`,
    `    AND ${parentGuardSql}`,
    `)`,
    "ON CONFLICT DO NOTHING;",
  ].join("\n");
}

function buildSql() {
  const data = buildStaticCmsImportRows();
  const statements = [
    "-- Insert-only import of currently public portfolio content.",
    "-- Existing CMS rows and translations are never updated or deleted.",
    "-- No feedback, notification, media, or storage records are modified directly.",
    "BEGIN;",
    "SET LOCAL lock_timeout = '5s';",
    "SELECT pg_advisory_xact_lock(hashtext('mias-static-cms-import-v1'));",
    insertRows(
      "cms_projects",
      [
        "id",
        "slug",
        "project_type",
        "publication_status",
        "is_featured",
        "show_on_home",
        "sort_order",
        "category",
        "completion_date",
        "live_url",
        "repository_url",
        "technologies",
      ],
      data.projects,
      [],
      ["technologies"],
    ),
    insertTranslations({
      table: "cms_project_translations",
      parentTable: "cms_projects",
      parentIdColumn: "project_id",
      columns: [
        "project_id",
        "locale",
        "name",
        "platform",
        "status_label",
        "description",
        "details",
        "challenges",
        "solutions",
        "outcomes",
      ],
      rows: data.projects.flatMap((project) =>
        project.translations.map((translation) => ({
          parent_id: project.id,
          parent_guard: project.slug,
          ...translation,
        })),
      ),
      jsonColumns: ["challenges", "solutions", "outcomes"],
      parentGuardSql: "parent.slug = source.parent_guard",
    }),
    insertRows(
      "cms_services",
      ["id", "slug", "media_asset_id", "publication_status", "sort_order"],
      data.services,
    ),
    insertTranslations({
      table: "cms_service_translations",
      parentTable: "cms_services",
      parentIdColumn: "service_id",
      columns: ["service_id", "locale", "title", "description", "offerings"],
      rows: data.services.flatMap((service) =>
        service.translations.map((translation) => ({
          parent_id: service.id,
          parent_guard: service.slug,
          ...translation,
        })),
      ),
      jsonColumns: ["offerings"],
      parentGuardSql: "parent.slug = source.parent_guard",
    }),
    insertRows(
      "cms_skills",
      [
        "id",
        "slug",
        "category",
        "icon_key",
        "proficiency_label",
        "publication_status",
        "sort_order",
      ],
      data.skills,
    ),
    insertTranslations({
      table: "cms_skill_translations",
      parentTable: "cms_skills",
      parentIdColumn: "skill_id",
      columns: ["skill_id", "locale", "name", "description"],
      rows: data.skills.flatMap((skill) =>
        skill.translations.map((translation) => ({
          parent_id: skill.id,
          parent_guard: skill.slug,
          ...translation,
        })),
      ),
      parentGuardSql: "parent.slug = source.parent_guard",
    }),
    insertRows(
      "cms_journey_entries",
      [
        "id",
        "entry_type",
        "organization",
        "start_date",
        "end_date",
        "external_url",
        "media_asset_id",
        "publication_status",
        "sort_order",
      ],
      data.journey,
    ),
    insertTranslations({
      table: "cms_journey_entry_translations",
      parentTable: "cms_journey_entries",
      parentIdColumn: "journey_entry_id",
      columns: ["journey_entry_id", "locale", "title", "description", "date_label"],
      rows: data.journey.flatMap((entry) =>
        entry.translations.map((translation) => ({
          parent_id: entry.id,
          parent_guard: entry.entry_type,
          ...translation,
        })),
      ),
      parentGuardSql: "parent.entry_type = source.parent_guard",
    }),
    insertRows(
      "cms_page_sections",
      [
        "id",
        "page_key",
        "section_key",
        "publication_status",
        "is_visible",
        "sort_order",
      ],
      [data.about],
    ),
    insertTranslations({
      table: "cms_page_section_translations",
      parentTable: "cms_page_sections",
      parentIdColumn: "page_section_id",
      columns: ["page_section_id", "locale", "content"],
      rows: data.about.translations.map((translation) => ({
        parent_id: data.about.id,
        parent_guard: "about/profile",
        ...translation,
      })),
      jsonColumns: ["content"],
      parentGuardSql:
        "parent.page_key || '/' || parent.section_key = source.parent_guard",
    }),
    "COMMIT;",
  ];

  return `${statements.join("\n\n")}\n`;
}

function generate() {
  const outputPath = path.join(
    root,
    "supabase",
    "seeds",
    "portfolio-static-content.sql",
  );
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buildSql(), "utf8");

  const { projects, services, skills, journey } = buildStaticCmsImportRows();
  console.log(
    `Generated ${path.relative(root, outputPath)}: ` +
      `${projects.length} projects, ${services.length} services, ` +
      `${skills.length} skills, ${journey.length} journey entries, ` +
      "1 About profile section.",
  );
}

if (require.main === module) generate();

module.exports = { buildSql };
