/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  deleteCmsMediaMetadata,
  getCmsOverview,
  saveCmsProject,
} = require("@/lib/cms/repository");

function createFakeClient({
  mediaReferenced = false,
  galleryReferenceError = null,
} = {}) {
  const calls = [];
  const client = {
    from(table) {
      let operation = "read";
      let payload = null;
      let hasInFilter = false;
      const builder = {
        insert(value) {
          operation = "insert";
          payload = value;
          calls.push({ table, operation, payload });
          return this;
        },
        upsert(value) {
          operation = "upsert";
          payload = value;
          calls.push({ table, operation, payload });
          return this;
        },
        update(value) {
          operation = "update";
          payload = value;
          calls.push({ table, operation, payload });
          return this;
        },
        delete() {
          operation = "delete";
          calls.push({ table, operation });
          return this;
        },
        select() { return this; },
        eq() { return this; },
        in() {
          hasInFilter = true;
          return this;
        },
        order() { return this; },
        limit() { return Promise.resolve(result()); },
        single() { return Promise.resolve(result()); },
        maybeSingle() { return Promise.resolve(result()); },
        then(resolve, reject) {
          return Promise.resolve(result()).then(resolve, reject);
        },
      };
      function result() {
        if (table === "cms_projects" && operation === "insert") {
          return { data: { id: "00000000-0000-4000-8000-000000000010" }, error: null };
        }
        if (table === "cms_media_assets" && operation === "read") {
          if (hasInFilter) {
            return {
              data: [{
                id: "00000000-0000-4000-8000-000000000001",
                bucket_id: "portfolio-media-staging",
                publication_status: "draft",
              }],
              error: null,
            };
          }
          return {
            data: {
              id: "00000000-0000-4000-8000-000000000001",
              bucket_id: "portfolio-media-staging",
              object_path: "example.webp",
            },
            error: null,
          };
        }
        if (table === "cms_project_media" && operation === "upsert") {
          const row = Array.isArray(payload) ? payload[0] : payload;
          return {
            data: [{
              id: "00000000-0000-4000-8000-000000000020",
              media_asset_id: row.media_asset_id,
            }],
            error: null,
          };
        }
        if (table === "cms_project_media" && operation === "read") {
          return {
            data: mediaReferenced
              ? [{ id: "00000000-0000-4000-8000-000000000030", media_asset_id: "00000000-0000-4000-8000-000000000001" }]
              : [],
            error: null,
          };
        }
        if (
          table === "cms_career_gallery_items" &&
          operation === "read" &&
          galleryReferenceError
        ) {
          return { data: null, error: { code: galleryReferenceError } };
        }
        return { data: null, error: null };
      }
      return builder;
    },
  };
  return { client, calls };
}

function validProject(media = []) {
  return {
    slug: "cms-project",
    project_type: "website",
    publication_status: "draft",
    is_featured: false,
    show_on_home: false,
    sort_order: 1,
    category: "Web",
    completion_date: null,
    live_url: null,
    repository_url: null,
    technologies: ["React"],
    media,
    translation: {
      locale: "en",
      name: "CMS project",
      platform: "Web",
      status_label: "In progress",
      description: "A verified CMS record.",
      details: "",
      challenges: [],
      solutions: [],
      outcomes: [],
    },
  };
}

function overviewClient({
  unknownFeedbackCount = false,
  rejectedTable = null,
} = {}) {
  return {
    from(table) {
      let filter = null;
      const builder = {
        select() { return this; },
        eq(column, value) {
          filter = [column, value];
          return this;
        },
        is(column, value) {
          filter = [column, value];
          return this;
        },
        order() { return this; },
        limit() { return this; },
        then(resolve, reject) {
          if (table === rejectedTable) {
            return Promise.reject(new TypeError("fetch failed")).then(resolve, reject);
          }
          let result;
          if (table.startsWith("cms_")) {
            result = { data: null, count: null, error: { code: "PGRST205" } };
          } else if (table === "portfolio_feedback" && unknownFeedbackCount) {
            result = { data: null, count: null, error: null };
          } else {
            result = {
              data: null,
              count: filter?.[1] === "pending" ? 4 : filter?.[1] === "approved" ? 1 : 0,
              error: null,
            };
          }
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return builder;
    },
  };
}

describe("CMS repositories", () => {
  it("returns available overview metrics when CMS tables are unavailable", async () => {
    const result = await getCmsOverview(overviewClient());

    assert.equal(result.projectsTotal, null);
    assert.equal(result.sourceErrors.projects, "cms_relation_unavailable");
    assert.equal(result.pendingFeedback, 4);
    assert.equal(result.approvedFeedback, 1);
    assert.equal(result.sourceErrors.feedback, undefined);
    assert.equal(result.recentActivity, null);
    assert.equal(result.sourceErrors.activity, "cms_relation_unavailable");
  });

  it("does not turn a missing count into a genuine zero", async () => {
    const result = await getCmsOverview(
      overviewClient({ unknownFeedbackCount: true }),
    );

    assert.equal(result.pendingFeedback, null);
    assert.equal(result.approvedFeedback, null);
    assert.equal(result.sourceErrors.feedback, "cms_count_unavailable");
  });

  it("isolates a rejected network query from other dashboard sources", async () => {
    const result = await getCmsOverview(
      overviewClient({ rejectedTable: "cms_projects" }),
    );

    assert.equal(result.projectsTotal, null);
    assert.equal(result.sourceErrors.projects, "cms_network_unavailable");
    assert.equal(result.pendingFeedback, 4);
    assert.equal(result.approvedFeedback, 1);
  });

  it("creates a project and keeps translations out of the parent row", async () => {
    const { client, calls } = createFakeClient();
    const id = await saveCmsProject(client, null, validProject());

    assert.equal(id, "00000000-0000-4000-8000-000000000010");
    const projectInsert = calls.find((call) => call.table === "cms_projects");
    const translationInsert = calls.find((call) => call.table === "cms_project_translations");
    assert.deepEqual(projectInsert.payload.technologies, ["React"]);
    assert.equal("translation" in projectInsert.payload, false);
    assert.equal(translationInsert.payload.project_id, id);
    assert.equal(translationInsert.payload.locale, "en");
  });

  it("persists project image relationships with role, order, and localized alt text", async () => {
    const { client, calls } = createFakeClient();
    const mediaAssetId = "00000000-0000-4000-8000-000000000001";
    await saveCmsProject(client, null, validProject([
      { media_asset_id: mediaAssetId, media_role: "cover", sort_order: 0, alt_text: "Project cover" },
    ]));

    const relation = calls.find((call) => call.table === "cms_project_media" && call.operation === "upsert");
    const description = calls.find((call) => call.table === "cms_project_media_translations" && call.operation === "upsert");
    assert.equal(relation.payload[0].media_asset_id, mediaAssetId);
    assert.equal(relation.payload[0].media_role, "cover");
    assert.equal(description.payload[0].alt_text, "Project cover");
    assert.equal(description.payload[0].locale, "en");
  });

  it("rejects publishing a project that still uses private staging media", async () => {
    const { client, calls } = createFakeClient();
    const input = validProject([
      {
        media_asset_id: "00000000-0000-4000-8000-000000000001",
        media_role: "cover",
        sort_order: 0,
        alt_text: "Project cover",
      },
    ]);
    input.publication_status = "published";

    await assert.rejects(
      saveCmsProject(client, null, input),
      (error) => error.code === "media_not_published",
    );
    assert.equal(
      calls.some((call) => call.table === "cms_project_media" && call.operation === "upsert"),
      false,
    );
    assert.equal(
      calls.some((call) => call.table === "cms_projects" && call.operation === "delete"),
      true,
    );
  });

  it("prevents deleting a media asset while a project still references it", async () => {
    const { client, calls } = createFakeClient({ mediaReferenced: true });
    await assert.rejects(
      deleteCmsMediaMetadata(client, "00000000-0000-4000-8000-000000000001"),
      (error) => error.code === "media_in_use",
    );
    assert.equal(
      calls.some((call) => call.table === "cms_media_assets" && call.operation === "delete"),
      false,
    );
  });

  it("does not skip gallery reference checks on a missing-column error", async () => {
    const { client, calls } = createFakeClient({
      galleryReferenceError: "PGRST204",
    });

    await assert.rejects(
      deleteCmsMediaMetadata(client, "00000000-0000-4000-8000-000000000001"),
      (error) => error.code === "PGRST204",
    );
    assert.equal(
      calls.some((call) => call.table === "cms_media_assets" && call.operation === "delete"),
      false,
    );
  });
});
