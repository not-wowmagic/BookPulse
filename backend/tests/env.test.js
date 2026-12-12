import test from "node:test";
import assert from "node:assert/strict";
import { getEdgeEnv, getNodeEnv, resetCachedEnvForTests } from "../config/env.js";

const BASE_ENV = {
  BOOKPULSE_ENV: "development",
  BOOKPULSE_MODE: "demo",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-test-key",
  SUPABASE_ANON_KEY: "anon-test-key",
  CRON_SECRET: "this-is-a-very-long-test-secret-123456",
  ALLOW_DEMO_SOURCES: "true",
};

test("getNodeEnv validates and normalizes required values", () => {
  resetCachedEnvForTests();
  const env = getNodeEnv(BASE_ENV);

  assert.equal(env.BOOKPULSE_MODE, "demo");
  assert.equal(env.ALLOW_DEMO_SOURCES, true);
  assert.deepEqual(env.INGEST_REQUIRED_SOURCES_ARRAY, ["tiktok", "reddit", "goodreads"]);
});

test("getEdgeEnv caches the first parsed source until reset clears both caches", () => {
  resetCachedEnvForTests();
  const first = getEdgeEnv(BASE_ENV);
  const second = getEdgeEnv({ ...BASE_ENV, BOOKPULSE_MODE: "production" });
  assert.equal(second, first);
  assert.equal(second.BOOKPULSE_MODE, "demo");

  resetCachedEnvForTests();
  const third = getEdgeEnv({ ...BASE_ENV, BOOKPULSE_MODE: "production" });
  assert.equal(third.BOOKPULSE_MODE, "production");
  assert.notEqual(third, first);
});

test("production mode requires ADMIN_EDIT_TOKEN with its own issue path", () => {
  resetCachedEnvForTests();
  assert.throws(
    () => getNodeEnv({
      ...BASE_ENV,
      BOOKPULSE_MODE: "production",
      TIKTOK_TRENDS_ENDPOINT: "https://api.test/tiktok",
      TIKTOK_API_TOKEN: "tiktok-token",
      REDDIT_TRENDS_ENDPOINT: "https://api.test/reddit",
      REDDIT_API_TOKEN: "reddit-token",
      GOODREADS_TRENDS_ENDPOINT: "https://api.test/goodreads",
      GOODREADS_API_TOKEN: "goodreads-token",
    }),
    /ADMIN_EDIT_TOKEN: ADMIN_EDIT_TOKEN is required when BOOKPULSE_MODE=production/,
  );
});

test("getNodeEnv fails when stale window is not larger than fresh window", () => {
  resetCachedEnvForTests();

  assert.throws(
    () =>
      getNodeEnv({
        ...BASE_ENV,
        SWR_FRESH_SECONDS: "120",
        SWR_STALE_SECONDS: "120",
      }),
    /SWR_STALE_SECONDS must be greater than SWR_FRESH_SECONDS/
  );
});
