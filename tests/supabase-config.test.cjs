/* global require, process */

const assert = require("node:assert/strict");
const { afterEach, beforeEach, describe, it } = require("node:test");
const {
  createSupabasePublicClient,
  createSupabaseServiceClient,
} = require("@/lib/supabase/server");

const keys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
];
let previousEnvironment;

describe("Supabase server configuration", () => {
  beforeEach(() => {
    previousEnvironment = Object.fromEntries(
      keys.map((key) => [key, process.env[key]]),
    );
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY =
      "test-publishable-key";
    process.env.SUPABASE_SECRET_KEY = "test-secret-key";
  });

  afterEach(() => {
    for (const key of keys) {
      const value = previousEnvironment[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("accepts HTTPS origins and localhost HTTP development URLs", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    assert.ok(createSupabasePublicClient());
    assert.ok(createSupabaseServiceClient());

    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    assert.ok(createSupabasePublicClient());
  });

  it("rejects remote HTTP, credentials, paths, queries, and fragments", () => {
    const invalidUrls = [
      "http://project.supabase.co",
      "https://user:password@project.supabase.co",
      "https://project.supabase.co/rest/v1",
      "https://project.supabase.co?tenant=one",
      "https://project.supabase.co#fragment",
    ];

    for (const url of invalidUrls) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = url;
      assert.equal(createSupabasePublicClient(), null);
      assert.equal(createSupabaseServiceClient(), null);
    }
  });

  it("does not fall back to legacy Supabase key names", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_ANON_KEY = "legacy-anon-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "legacy-secret-key";

    assert.equal(createSupabasePublicClient(), null);
    assert.equal(createSupabaseServiceClient(), null);

    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });
});
