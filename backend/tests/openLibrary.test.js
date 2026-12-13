import test from "node:test";
import assert from "node:assert/strict";
import { resolveOpenLibraryMetadata } from "../pipeline/openLibrary.js";

// Characterization (055): pins resolveOpenLibraryMetadata behavior on the
// unmodified module — cache states, fallback ordering, failure shapes —
// through the public seam with fake cache/fetch/supabase (no network).
const ENV = {
  OPEN_LIBRARY_BASE_URL: "https://openlibrary.test",
  OPEN_LIBRARY_TIMEOUT_MS: 1000,
  OPENLIBRARY_MIN_CALL_INTERVAL_MS: 1,
  AUTHOR_SIMILARITY_THRESHOLD: 85,
  SWR_FRESH_SECONDS: 3600,
  SWR_STALE_SECONDS: 86400,
  METADATA_FAILURE_THRESHOLD: 3,
  PHT_TIMEZONE: "Asia/Manila",
  GOOGLE_BOOKS_BASE_URL: "https://googleapis.test/books/v1",
  FIRECRAWL_SEARCH_ENDPOINT: "https://firecrawl.test/search",
  FIRECRAWL_SCRAPE_ENDPOINT: "https://firecrawl.test/scrape",
  SOURCE_TIMEOUT_MS: 1000,
  SOURCE_RETRY_ATTEMPTS: 0,
};
const KEY = "fourth-wing::rebecca-yarros";
const DOC = { key: "/works/OL123W", title: "Fourth Wing", author_name: ["Rebecca Yarros"], cover_i: 12345, first_publish_year: 2023, isbn: ["9781649374042"], subject: ["Fantasy fiction", "Dragons"] };
const CACHED = { coverUrl: "https://covers.openlibrary.org/b/id/1-L.jpg?default=false", foundAuthor: "Rebecca Yarros", publishedYear: 2023, verifiedTitle: "Fourth Wing", verificationSource: "openlibrary-search", authorSimilarity: 100, attemptCount: 1, requiresManualOverride: false };

function makeCache(seed = {}) {
  const map = new Map(Object.entries(seed));
  return { map, async getJson(k) { return map.get(k) ?? null; }, async setJson(k, v) { map.set(k, v); } };
}
function envelope(data, freshOffsetMs, staleOffsetMs) {
  const now = Date.now();
  return { data, fetchedAtMs: now, freshUntilMs: now + freshOffsetMs, staleUntilMs: now + staleOffsetMs };
}
const jsonResponse = (body, status = 200) => ({ ok: status < 300, status, headers: { get: (n) => (n.toLowerCase() === "content-type" ? "application/json" : null) }, json: async () => body, text: async () => JSON.stringify(body) });
const rawResponse = (status) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => ({}), text: async () => "" });

function scriptedFetch({ docs = [], work = null, editions = null, coverHead = 200, coverGet = 200, throwOnSearch = false } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    const method = options.method || "GET";
    calls.push({ url: String(url), method });
    const u = String(url);
    if (u.includes("covers.openlibrary.org")) return rawResponse(method === "HEAD" ? coverHead : coverGet);
    if (u.includes("/search.json")) { if (throwOnSearch) throw new Error("network down"); return jsonResponse({ docs }); }
    if (u.includes("/editions.json")) return jsonResponse(editions || { entries: [] });
    if (u.includes("/works/")) return jsonResponse(work || {});
    throw new Error(`unexpected url ${u}`);
  };
  return { fetchImpl, calls };
}
const resolve = (over) => resolveOpenLibraryMetadata({ title: "Fourth Wing", author: "Rebecca Yarros", canonicalKey: KEY, env: ENV, supabase: null, logger: () => {}, ...over });

test("fresh cache returns cached data with no fetch", async () => {
  const { fetchImpl, calls } = scriptedFetch();
  const cache = makeCache({ [`openlibrary:${KEY}`]: envelope(CACHED, 60_000, 120_000) });
  const out = await resolve({ cache, fetchImpl });
  assert.equal(out.cacheStatus, "fresh");
  assert.equal(out.coverUrl, CACHED.coverUrl);
  assert.equal(calls.length, 0);
});

test("stale-but-usable cache returns stale and refreshes in background", async () => {
  const { fetchImpl } = scriptedFetch({ docs: [] });
  const cache = makeCache({ [`openlibrary:${KEY}`]: envelope(CACHED, -1000, 60_000) });
  const out = await resolve({ cache, fetchImpl });
  assert.equal(out.cacheStatus, "stale");
  assert.equal(out.verificationSource, "openlibrary-search");
  for (let i = 0; i < 100 && cache.map.get(`openlibrary:${KEY}`)?.data?.verificationSource !== "unresolved"; i += 1) {
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.equal(cache.map.get(`openlibrary:${KEY}`).data.verificationSource, "unresolved");
  assert.equal(cache.map.get(`openlibrary:${KEY}`).data.coverUrl, null);
});

test("miss resolves via openlibrary-search cover_i over HEAD", async () => {
  const { fetchImpl, calls } = scriptedFetch({ docs: [DOC] });
  const cache = makeCache();
  const out = await resolve({ cache, fetchImpl });
  assert.equal(out.cacheStatus, "miss");
  assert.equal(out.verificationSource, "openlibrary-search");
  assert.equal(out.coverUrl, "https://covers.openlibrary.org/b/id/12345-L.jpg?default=false");
  assert.equal(out.verifiedTitle, "Fourth Wing");
  assert.equal(out.foundAuthor, "Rebecca Yarros");
  assert.equal(out.publishedYear, 2023);
  assert.equal(out.genre, "Fantasy fiction");
  assert.equal(out.attemptCount, 1);
  assert.equal(out.requiresManualOverride, false);
  assert.ok(calls.some((c) => c.url.includes("/search.json?q=") && c.url.includes("limit=8")));
  assert.equal(cache.map.get(`openlibrary:${KEY}`).data.coverUrl, out.coverUrl);
});

test("no search match returns unresolved with input title/author", async () => {
  const { fetchImpl } = scriptedFetch({ docs: [] });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.equal(out.cacheStatus, "miss");
  assert.equal(out.verificationSource, "unresolved");
  assert.equal(out.coverUrl, null);
  assert.equal(out.authorSimilarity, 0);
  assert.equal(out.foundAuthor, "Rebecca Yarros");
  assert.equal(out.verifiedTitle, "Fourth Wing");
});

test("work cover is the next fallback when search doc has no cover", async () => {
  const { fetchImpl } = scriptedFetch({ docs: [{ ...DOC, cover_i: null, isbn: [] }], work: { covers: [999], title: "Fourth Wing" } });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.equal(out.verificationSource, "openlibrary-work-cover");
  assert.equal(out.coverUrl, "https://covers.openlibrary.org/b/id/999-L.jpg?default=false");
});

test("isbn cover is the next fallback when work has no cover", async () => {
  const { fetchImpl } = scriptedFetch({ docs: [{ ...DOC, cover_i: null }], work: {}, editions: { entries: [] } });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.equal(out.verificationSource, "openlibrary-isbn");
  assert.equal(out.coverUrl, "https://covers.openlibrary.org/b/isbn/9781649374042-L.jpg?default=false");
});

test("HEAD 405 falls back to ranged GET for image probing", async () => {
  const { fetchImpl, calls } = scriptedFetch({ docs: [DOC], coverHead: 405, coverGet: 200 });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.equal(out.verificationSource, "openlibrary-search");
  assert.ok(calls.some((c) => c.url.includes("covers.openlibrary.org") && c.method === "GET"));
});

test("HEAD 404 is not retried with GET and exhausts to unresolved", async () => {
  const doc = { ...DOC, isbn: [] };
  const { fetchImpl, calls } = scriptedFetch({ docs: [doc], work: {}, coverHead: 404 });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.equal(out.verificationSource, "unresolved");
  assert.equal(out.coverUrl, null);
  const coverCalls = calls.filter((c) => c.url.includes("covers.openlibrary.org"));
  assert.deepEqual(coverCalls.map((c) => c.method), ["HEAD"]);
});

test("fetch failure with no cache returns the unavailable shape", async () => {
  const { fetchImpl } = scriptedFetch({ throwOnSearch: true });
  const out = await resolve({ cache: makeCache(), fetchImpl });
  assert.deepEqual(out, {
    coverUrl: null, foundAuthor: "Rebecca Yarros", publishedYear: null, genre: null, verifiedTitle: "Fourth Wing",
    verificationSource: "error", authorSimilarity: 0, attemptCount: 1, requiresManualOverride: false, cacheStatus: "unavailable",
  });
});

test("fetch failure with expired cache serves stale-fallback", async () => {
  const { fetchImpl } = scriptedFetch({ throwOnSearch: true });
  const cache = makeCache({ [`openlibrary:${KEY}`]: envelope(CACHED, -2000, -1000) });
  const out = await resolve({ cache, fetchImpl });
  assert.equal(out.cacheStatus, "stale-fallback");
  assert.equal(out.coverUrl, CACHED.coverUrl);
});

test("manual override short-circuits search, caches, and logs status manual_override", async () => {
  const inserted = [];
  const override = { canonical_key: KEY, cover_url: "https://example.com/custom.jpg", title: "Custom Title", author: "Custom Author" };
  const supabase = {
    from(table) {
      const b = {
        select: () => b, eq: () => b,
        insert: (row) => { inserted.push({ table, row }); return b; },
        maybeSingle: async () => ({ data: table === "cover_overrides" ? override : null, error: null }),
        single: async () => ({ data: { id: 1 }, error: null }),
      };
      return b;
    },
  };
  const { fetchImpl, calls } = scriptedFetch({ docs: [DOC] });
  const cache = makeCache();
  const out = await resolve({ cache, fetchImpl, supabase });
  assert.equal(out.cacheStatus, "override");
  assert.equal(out.verificationSource, "manual_override");
  assert.equal(out.coverUrl, override.cover_url);
  assert.equal(out.authorSimilarity, 100);
  assert.equal(calls.filter((c) => c.url.includes("/search.json")).length, 0);
  assert.equal(cache.map.get(`openlibrary:${KEY}`).data.coverUrl, override.cover_url);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].table, "missing_metadata_log");
  assert.equal(inserted[0].row.status, "manual_override");
});
