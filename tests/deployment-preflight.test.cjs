/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

describe("production deployment preflight", () => {
  it("contains only SELECT-oriented read-only SQL", () => {
    const scriptPath = path.join(
      __dirname,
      "..",
      "supabase",
      "preflight-production.sql",
    );
    const script = fs.readFileSync(scriptPath, "utf8");
    const executableLines = script
      .split(/\r?\n/)
      .filter((line) => {
        const trimmed = line.trim();
        return trimmed && !trimmed.startsWith("--");
      });
    const prohibited = /^(?:do\b|create\b|alter\b|drop\b|truncate\b|insert\b|update\b|delete\b|grant\b|revoke\b|call\b|vacuum\b|reindex\b|analyze\b|notify\b|set\b|reset\b)/i;

    for (const line of executableLines) {
      assert.doesNotMatch(line, prohibited, `Mutating or administrative SQL found: ${line}`);
    }

    assert.match(
      script,
      /to_regnamespace\('supabase_migrations'\)\s+is\s+not\s+null/i,
    );
    assert.match(
      script,
      /to_regclass\('supabase_migrations\.schema_migrations'\)\s+is\s+not\s+null/i,
    );
  });

  it("covers migration tracking, feedback, CMS, Storage and RLS", () => {
    const script = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "supabase",
        "preflight-production.sql",
      ),
      "utf8",
    );
    const required = [
      "Migration-tracking infrastructure",
      "portfolio_feedback",
      "cms_projects",
      "cms_career_gallery_items",
      "cms_admin_notifications",
      "Foreign keys",
      "RLS status",
      "Table privileges",
      "Function privileges",
      "notification triggers",
      "Storage buckets",
      "Storage object policies",
      "Migration-stage conflict summary",
    ];
    for (const marker of required) {
      assert.match(script, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
    }
  });
});
