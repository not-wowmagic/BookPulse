import test from "node:test";
import assert from "node:assert/strict";
import { runIngestion } from "../pipeline/ingestRun.js";

// (068) Partial-failure gating: when any required source fails, the run
// finalizes as partial_failed and the previously published read model is
// preserved (publishTrendingReadModel is never called).
function fakeSupabase(previousPayload) {
  const writes = { published: [], finalized: [] };
  const supabase = {
    from(table) {
      const q = {
        table, op: null, row: null,
        insert(row) { this.op = "insert"; this.row = row; return this; },
        update(row) { this.op = "update"; this.row = row; return this; },
        upsert(row) {
          this.op = "upsert"; this.row = row;
          if (table === "read_models") writes.published.push(row);
          return this;
        },
        select() { return this; },
        eq() { return this; },
        in() { return this; },
        order() { return this; },
        range() { return this; },
        async single() {
          if (this.table === "ingest_runs" && this.op === "update") writes.finalized.push(this.row);
          return { data: this.table === "ingest_runs" ? { id: "run-1" } : { key: "trending:latest" }, error: null };
        },
        async maybeSingle() {
          if (this.table === "read_models") {
            return { data: previousPayload ? { payload: previousPayload, updated_at: "2026-04-05T00:00:00.000Z" } : null, error: null };
          }
          return { data: null, error: null };
        },
        then(onF, onR) { return Promise.resolve({ data: [], error: null }).then(onF, onR); },
      };
      return q;
    },
  };
  return { supabase, writes };
}

const freshCache = {
  async getJson() {
    return {
      data: { coverUrl: null, verificationSource: "cached", authorSimilarity: 0, attemptCount: 1, requiresManualOverride: false },
      freshUntilMs: Date.now() + 60_000,
      staleUntilMs: Date.now() + 120_000,
    };
  },
  async setJson() {},
};

const jsonResponse = (body) => ({
  ok: true, status: 200,
  headers: { get: () => "application/json" },
  json: async () => body, text: async () => JSON.stringify(body),
});

function liveFetch(routes) {
  return async (url) => {
    for (const [needle, body] of Object.entries(routes)) {
      if (String(url).includes(needle)) return jsonResponse(body);
    }
    throw new Error(`unexpected fetch ${url}`);
  };
}

const PREVIOUS = { books: [{ canonicalKey: "alpha book::author one", trendScore: 10 }] };

function envWith(overrides) {
  return {
    BOOKPULSE_MODE: "production",
    ALLOW_DEMO_SOURCES: false,
    INGEST_REQUIRED_SOURCES_ARRAY: ["tiktok", "reddit", "goodreads"],
    SOURCE_TIMEOUT_MS: 1000,
    SOURCE_RETRY_ATTEMPTS: 0,
    TIKTOK_TRENDS_ENDPOINT: "https://tiktok.test/feed",
    TIKTOK_API_TOKEN: "tok-t",
    REDDIT_TRENDS_ENDPOINT: "https://reddit.test/feed",
    REDDIT_API_TOKEN: "tok-r",
    GOODREADS_TRENDS_ENDPOINT: "https://goodreads.test/feed",
    GOODREADS_API_TOKEN: "tok-g",
    ...overrides,
  };
}

test("one failed source: previous snapshot preserved, run partial_failed, nothing published", async () => {
  const { supabase, writes } = fakeSupabase(PREVIOUS);
  const result = await runIngestion({
    env: envWith({ REDDIT_API_TOKEN: undefined }),
    supabase,
    cache: freshCache,
    fetchImpl: liveFetch({
      "tiktok.test": { items: [{ title: "Alpha Book", author: "Author One", mentions: 10 }] },
      "goodreads.test": { items: [{ title: "Beta Book", author: "Author Two", mentions: 5 }] },
    }),
  });

  assert.equal(result.published, false);
  assert.equal(result.sourceCoverageComplete, false);
  assert.equal(result.status, "partial_failed");
  assert.deepEqual(result.successfulSources, ["tiktok", "goodreads"]);
  assert.deepEqual(Object.keys(result.failedSources), ["reddit"]);
  assert.match(result.failedSources.reddit, /Reddit source config missing/);
  assert.equal(writes.published.length, 0);
  assert.equal(writes.finalized.length, 1);
  assert.equal(writes.finalized[0].status, "partial_failed");
  assert.match(writes.finalized[0].notes, /Existing read model was preserved/);
});

test("complete coverage publishes the new snapshot", async () => {
  const { supabase, writes } = fakeSupabase(PREVIOUS);
  const result = await runIngestion({
    env: envWith(),
    supabase,
    cache: freshCache,
    fetchImpl: liveFetch({
      "tiktok.test": { items: [{ title: "Alpha Book", author: "Author One", mentions: 10 }] },
      "reddit.test": { items: [{ title: "Gamma Book", author: "Author Three", mentions: 7 }] },
      "goodreads.test": { items: [{ title: "Beta Book", author: "Author Two", mentions: 5 }] },
    }),
  });

  assert.equal(result.published, true);
  assert.equal(result.sourceCoverageComplete, true);
  assert.equal(result.status, "completed");
  assert.equal(result.totalBooks, 3);
  assert.equal(writes.published.length, 1);
  assert.equal(writes.published[0].key, "trending:latest");
  assert.equal(writes.published[0].payload.books.length, 3);
  assert.deepEqual(writes.published[0].payload.successfulSources, ["tiktok", "reddit", "goodreads"]);
  // 114: every published book carries firstSeenBySource for its source.
  for (const book of writes.published[0].payload.books) {
    assert.ok(book.firstSeenBySource, `firstSeenBySource for ${book.canonicalKey}`);
    assert.deepEqual(Object.keys(book.firstSeenBySource), book.sources);
  }
});

test("all sources failing publishes nothing and reports zero books", async () => {
  const { supabase, writes } = fakeSupabase(PREVIOUS);
  const result = await runIngestion({
    env: envWith({ TIKTOK_API_TOKEN: undefined, REDDIT_API_TOKEN: undefined, GOODREADS_API_TOKEN: undefined }),
    supabase,
    cache: freshCache,
    fetchImpl: liveFetch({}),
  });

  assert.equal(result.published, false);
  assert.equal(result.status, "partial_failed");
  assert.equal(result.totalBooks, 0);
  assert.deepEqual(result.successfulSources, []);
  assert.deepEqual(Object.keys(result.failedSources).sort(), ["goodreads", "reddit", "tiktok"]);
  assert.equal(writes.published.length, 0);
});
