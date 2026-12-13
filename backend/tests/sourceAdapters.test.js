import test from "node:test";
import assert from "node:assert/strict";
import { fetchTikTokSource } from "../pipeline/sourceAdapters/tiktok.js";
import { fetchRedditSource } from "../pipeline/sourceAdapters/reddit.js";
import { fetchGoodreadsSource } from "../pipeline/sourceAdapters/goodreads.js";

// Characterization (059): adapter demo/prod/live behavior pinned before the
// three identical adapters are trimmed to shared-plumbing calls.
const liveEnv = (extra = {}) => ({
  BOOKPULSE_MODE: "production", ALLOW_DEMO_SOURCES: false,
  SOURCE_TIMEOUT_MS: 1000, SOURCE_RETRY_ATTEMPTS: 0, ...extra,
});
const jsonResponse = (body) => ({
  ok: true, status: 200,
  headers: { get: () => "application/json" },
  json: async () => body, text: async () => JSON.stringify(body),
});

test("demo mode returns sanitized demo records per source", async () => {
  const tiktok = await fetchTikTokSource({ env: { BOOKPULSE_MODE: "demo" } });
  assert.equal(tiktok.length, 4);
  assert.deepEqual(
    { title: tiktok[0].title, source: tiktok[0].source, mentions24h: tiktok[0].mentions24h },
    { title: "Fourth Wing", source: "tiktok", mentions24h: 48200 },
  );
  const reddit = await fetchRedditSource({ env: { BOOKPULSE_MODE: "demo" } });
  assert.equal(reddit[0].title, "Trese");
  assert.equal(reddit[0].source, "reddit");
  const goodreads = await fetchGoodreadsSource({ env: { BOOKPULSE_MODE: "demo" } });
  assert.equal(goodreads.length, 4);
  assert.equal(goodreads[0].source, "goodreads");
});

test("ALLOW_DEMO_SOURCES wins over production config check", async () => {
  const out = await fetchTikTokSource({ env: { BOOKPULSE_MODE: "production", ALLOW_DEMO_SOURCES: true } });
  assert.equal(out.length, 4);
});

test("production without endpoint/token throws the per-source message", async () => {
  await assert.rejects(fetchTikTokSource({ env: liveEnv() }), /TikTok source config missing in production mode/);
  await assert.rejects(fetchRedditSource({ env: liveEnv() }), /Reddit source config missing in production mode/);
  await assert.rejects(fetchGoodreadsSource({ env: liveEnv() }), /Goodreads source config missing in production mode/);
  await assert.rejects(
    fetchTikTokSource({ env: liveEnv({ TIKTOK_TRENDS_ENDPOINT: "https://api.test/t" }) }),
    /TikTok source config missing in production mode/,
  );
});

test("live path sends bearer token, parses items, filters zero mentions", async () => {
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, options });
    return jsonResponse({ items: [
      { title: "Trese", author: "Budjette Tan", mentions: 12 },
      { title: "Zero Book", author: "Someone", mentions: 0 },
    ] });
  };
  const out = await fetchRedditSource({
    env: liveEnv({ REDDIT_TRENDS_ENDPOINT: "https://api.test/reddit", REDDIT_API_TOKEN: "tok123" }),
    fetchImpl,
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].title, "Trese");
  assert.equal(out[0].mentions24h, 12);
  assert.equal(seen[0].url, "https://api.test/reddit");
  assert.equal(seen[0].options.headers.Authorization, "Bearer tok123");
  assert.equal(seen[0].options.headers.Accept, "application/json");
});
