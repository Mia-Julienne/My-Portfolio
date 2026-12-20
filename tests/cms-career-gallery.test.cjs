/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const {
  deleteCmsCareerGalleryItem,
  listCmsCareerGalleryItems,
  saveCmsCareerGalleryItem,
} = require("@/lib/cms/gallery-repository");

function createGalleryClient() {
  const calls = [];
  const published = {
    id: "00000000-0000-4000-8000-000000000001",
    item_type: "video",
    category: "conference",
    event_date: "2025-04-12",
    location: null,
    media_asset_id: null,
    video_provider: "youtube",
    video_id: "abcdefghijk",
    is_featured: true,
    sort_order: 1,
    publication_status: "published",
    created_at: "2025-04-12T10:00:00.000Z",
    updated_at: "2025-04-12T10:00:00.000Z",
  };
  const draft = { ...published, id: "00000000-0000-4000-8000-000000000002", publication_status: "draft" };
  const client = {
    from(table) {
      const call = { table, filters: [] };
      calls.push(call);
      const builder = {
        select() { return this; },
        order() { return this; },
        eq(column, value) {
          call.filters.push({ column, value });
          return this;
        },
        limit() { return this; },
        then(resolve, reject) {
          const isPublishedQuery = call.filters.some(
            (filter) => filter.column === "publication_status" && filter.value === "published",
          );
          const data = table === "cms_career_gallery_items"
            ? isPublishedQuery ? [published] : [published, draft]
            : [{
                gallery_item_id: published.id,
                locale: "en",
                title: "Conference",
                caption: "",
                description: "",
                alt_text: "",
              }];
          return Promise.resolve({ data, error: null }).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  return { client, calls, published };
}

function createMutationClient() {
  const calls = [];
  const imageId = "00000000-0000-4000-8000-000000000003";
  const itemId = "00000000-0000-4000-8000-000000000004";
  const image = {
    id: imageId,
    bucket_id: "portfolio-media-staging",
    object_path: "unique-object.webp",
    mime_type: "image/webp",
    file_size_bytes: 4096,
    width: 640,
    height: 480,
  };
  const client = {
    from(table) {
      const call = { table, filters: [] };
      calls.push(call);
      const builder = {
        insert(payload) { call.operation = "insert"; call.payload = payload; return this; },
        update(payload) { call.operation = "update"; call.payload = payload; return this; },
        upsert(payload, options) { call.operation = "upsert"; call.payload = payload; call.options = options; return this; },
        delete() { call.operation = "delete"; return this; },
        select() { return this; },
        eq(column, value) { call.filters.push({ column, value }); return this; },
        maybeSingle() {
          return Promise.resolve({
            data: table === "cms_media_assets"
              ? image
              : call.operation === "delete"
                ? { id: itemId }
                : { id: itemId },
            error: null,
          });
        },
        single() { return Promise.resolve({ data: { id: itemId }, error: null }); },
        then(resolve, reject) {
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  return { client, calls, imageId, itemId };
}

describe("career gallery repository", () => {
  it("restricts public reads to published items and joins their translations", async () => {
    const { client, calls, published } = createGalleryClient();
    const items = await listCmsCareerGalleryItems(client, true);

    assert.equal(items.length, 1);
    assert.equal(items[0].id, published.id);
    assert.equal(items[0].translations[0].title, "Conference");
    assert.ok(calls[0].filters.some(
      (filter) => filter.column === "publication_status" && filter.value === "published",
    ));
  });

  it("saves gallery metadata and its translation without changing the selected media object", async () => {
    const { client, calls, imageId, itemId } = createMutationClient();
    const id = await saveCmsCareerGalleryItem(client, null, {
      item_type: "image",
      category: "university-event",
      event_date: "2025-06-01",
      location: "Campus",
      media_asset_id: imageId,
      video_provider: null,
      video_id: null,
      is_featured: false,
      sort_order: 2,
      publication_status: "draft",
      translation: {
        locale: "en",
        title: "Campus event",
        caption: "A real moment",
        description: "",
        alt_text: "Students at a campus event",
      },
    });

    assert.equal(id, itemId);
    const itemInsert = calls.find((call) => call.table === "cms_career_gallery_items");
    const translationWrite = calls.find((call) => call.table === "cms_career_gallery_translations");
    assert.equal(itemInsert.operation, "insert");
    assert.equal(itemInsert.payload.media_asset_id, imageId);
    assert.equal(translationWrite.payload.title, "Campus event");
    assert.equal(translationWrite.options.onConflict, "gallery_item_id,locale");
    assert.equal(
      calls.some(
        (call) =>
          call.table === "cms_media_assets" &&
          ["insert", "update", "upsert", "delete"].includes(call.operation),
      ),
      false,
    );
  });

  it("rejects unsupported gallery media and deletes only the selected item", async () => {
    const { client, calls, itemId } = createMutationClient();
    const invalidMediaClient = {
      ...client,
      from(table) {
        if (table !== "cms_media_assets") return client.from(table);
        const builder = {
          select() { return this; },
          eq() { return this; },
          maybeSingle() {
            return Promise.resolve({
              data: {
                id: "00000000-0000-4000-8000-000000000005",
                bucket_id: "portfolio-media-staging",
                object_path: "unsafe.svg",
                mime_type: "image/svg+xml",
                file_size_bytes: 100,
                width: null,
                height: null,
              },
              error: null,
            });
          },
        };
        return builder;
      },
    };
    await assert.rejects(
      saveCmsCareerGalleryItem(invalidMediaClient, null, {
        item_type: "image",
        category: "event",
        event_date: null,
        location: null,
        media_asset_id: "00000000-0000-4000-8000-000000000005",
        video_provider: null,
        video_id: null,
        is_featured: false,
        sort_order: 0,
        publication_status: "draft",
        translation: {
          locale: "en",
          title: "Invalid",
          caption: "",
          description: "",
          alt_text: "An image",
        },
      }),
      (error) => error.code === "invalid_gallery_media",
    );
    assert.equal(
      calls.some((call) => call.table === "cms_career_gallery_items"),
      false,
    );

    await deleteCmsCareerGalleryItem(client, itemId);
    const deletion = calls.find((call) => call.table === "cms_career_gallery_items" && call.operation === "delete");
    assert.deepEqual(deletion.filters, [{ column: "id", value: itemId }]);
  });

  it("keeps the gallery tables private and limits CMS notifications to the service role", () => {
    const migration = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "supabase",
        "migrations",
        "20261218130000_create_career_gallery_and_cms_notifications.sql",
      ),
      "utf8",
    );
    assert.match(migration, /alter table public\.cms_career_gallery_items enable row level security/i);
    assert.match(migration, /alter table public\.cms_career_gallery_translations enable row level security/i);
    assert.match(
      migration,
      /revoke all on table[\s\S]*from public, anon, authenticated/i,
    );
    assert.match(
      migration,
      /grant all on table[\s\S]*to service_role/i,
    );
    assert.match(migration, /after insert or update or delete on public\.cms_career_gallery_items/i);
    assert.match(migration, /after insert on public\.cms_contact_messages/i);
    assert.match(migration, /on conflict \(event_key\) do nothing/i);
    assert.match(migration, /set search_path = public, pg_temp/i);
  });
});
