import test from "node:test";
import assert from "node:assert/strict";
import { getNodeEnv, resetCachedEnvForTests } from "../config/env.js";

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
  assert.deepEqual(env.INGEST_REQUIRED_SOURCES_ARRAY, ["reddit"]);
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

const PRODUCTION_REDDIT_ENV = {
  ...BASE_ENV,
  BOOKPULSE_ENV: "production",
  BOOKPULSE_MODE: "production",
  ALLOW_DEMO_SOURCES: "false",
  REDDIT_TRENDS_ENDPOINT: "https://oauth.reddit.com/r/phbookclub/new",
  ADMIN_EDIT_TOKEN: "admin-test-token",
};

test("getNodeEnv accepts refreshable Reddit credentials in production", () => {
  resetCachedEnvForTests();
  const env = getNodeEnv({
    ...PRODUCTION_REDDIT_ENV,
    REDDIT_CLIENT_ID: "client-id",
    REDDIT_CLIENT_SECRET: "client-secret",
  });

  assert.equal(env.REDDIT_CLIENT_ID, "client-id");
  assert.equal(env.REDDIT_API_TOKEN, undefined);
});

test("getNodeEnv rejects partial or missing Reddit authorization in production", () => {
  resetCachedEnvForTests();
  assert.throws(
    () => getNodeEnv({ ...PRODUCTION_REDDIT_ENV, REDDIT_CLIENT_ID: "client-id" }),
    /REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET: must be configured together/
  );

  resetCachedEnvForTests();
  assert.throws(
    () => getNodeEnv({ ...PRODUCTION_REDDIT_ENV, REDDIT_CLIENT_SECRET: "client-secret" }),
    /REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET: must be configured together/
  );

  resetCachedEnvForTests();
  assert.throws(
    () => getNodeEnv(PRODUCTION_REDDIT_ENV),
    /required when BOOKPULSE_MODE=production/
  );
});
