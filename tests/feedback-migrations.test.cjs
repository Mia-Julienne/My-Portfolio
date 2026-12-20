/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

const migrationsDirectory = path.resolve(__dirname, "../supabase/migrations");
const migrationFiles = fs
  .readdirSync(migrationsDirectory)
  .filter((file) => file.endsWith(".sql") && file.includes("feedback"))
  .sort();

describe("feedback database migrations", () => {
  it("orders every feedback migration in application order", () => {
    assert.deepEqual(migrationFiles, [
      "20261217000000_create_portfolio_feedback.sql",
      "20261217090000_publish_feedback_immediately.sql",
      "20261218000000_restore_pending_feedback.sql",
      "20261218010000_fix_feedback_timestamps.sql",
      "20261218020000_fix_feedback_public_view.sql",
    ]);
  });

  it("keeps the rate-limit function and submission RPC service-role only", () => {
    const original = fs.readFileSync(
      path.join(migrationsDirectory, migrationFiles[0]),
      "utf8",
    );
    const publication = fs.readFileSync(
      path.join(migrationsDirectory, migrationFiles[1]),
      "utf8",
    );

    assert.match(original, /create table if not exists public\.portfolio_feedback/);
    assert.match(
      original,
      /create or replace function public\.consume_feedback_rate_limit/,
    );
    assert.match(
      original,
      /grant execute on function public\.consume_feedback_rate_limit\(text, integer, integer\)[\s\S]*to service_role/,
    );
    assert.match(
      publication,
      /create or replace function public\.submit_portfolio_feedback\([\s\S]*p_subject_hash text/,
    );
    assert.match(
      publication,
      /grant execute on function public\.submit_portfolio_feedback\(text, text, text, smallint, text\)[\s\S]*to service_role/,
    );
  });

  it("restores pending feedback and an approved-only email-free public view", () => {
    const pending = fs.readFileSync(
      path.join(migrationsDirectory, migrationFiles[2]),
      "utf8",
    );
    const publicView = pending.match(
      /create view public\.portfolio_feedback_public[\s\S]*?;\s*revoke all/,
    );

    assert.ok(publicView);
    assert.match(publicView[0], /security_invoker = false/);
    assert.match(
      publicView[0],
      /select id, name, message, rating, created_at/,
    );
    assert.doesNotMatch(publicView[0], /\bemail\b/i);
    assert.match(pending, /add column approval_status text/);
    assert.match(pending, /set approval_status = 'approved'/);
    assert.match(pending, /where approval_status = 'approved'/);
    assert.match(pending, /approval_status[\s\S]*'pending'/);
    assert.match(pending, /perform pg_advisory_xact_lock/);
    assert.match(pending, /public\.consume_feedback_rate_limit/);
  });

  it("uses timestamptz variables in the rate-limit and submission RPCs", () => {
    const fix = fs.readFileSync(
      path.join(migrationsDirectory, migrationFiles[3]),
      "utf8",
    );

    assert.match(fix, /now_timestamp timestamptz := clock_timestamp\(\)/);
    assert.doesNotMatch(fix, /current_time timestamptz/);
    assert.match(fix, /now_timestamp - make_interval/);
    assert.match(fix, /created_at >= now_timestamp - interval '15 minutes'/);
  });

  it("uses a secure approved-only public view for publishable-key reads", () => {
    const fix = fs.readFileSync(
      path.join(migrationsDirectory, migrationFiles[4]),
      "utf8",
    );

    assert.match(fix, /drop view if exists public\.portfolio_feedback_public/);
    assert.match(fix, /security_invoker = false/);
    assert.match(fix, /where approval_status = 'approved'/);
    assert.doesNotMatch(fix, /\bemail\b/i);
  });
});
