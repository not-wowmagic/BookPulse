import test from "node:test";
import assert from "node:assert/strict";
import { resetCachedEnvForTests } from "../config/env.js";
import bookHandler, {
  buildBookResponse,
  parseBookQuery,
  shapeBook,
  sourceBreakdownOf,
} from "../../api/book.js";

// Phase 8 (124/125): GET /api/book contract. Builder-level tests pin the
// frozen shape with injected rows; handler tests run demo mode against the
// frozen fixture (no network) plus a fetch-stubbed production warming path.

const NOW = new Date("2026-09-15T13:00:00.000Z");

function realBook(overrides = {}) {
  return {
    canonicalKey: "fourth wing::rebecca yarros",
    title: "Fourth Wing",
    author: "Rebecca Yarros",
    coverUrl: null,
    coverStatus: "missing",
    publishedYear: null,
    genre: "Fantasy fiction",
    isPHAuthor: false,
    isTrending: true,
    firstSeenBySource: { tiktok: "2026-09-10T00:00:00.000Z" },
    mentions24h: 51700,
    trendScore: 98,
    sourceCount: 2,
    sources: ["tiktok", "goodreads"],
    lastSeenAtUtc: "2026-09-15T00:00:00.000Z",
    metadata: { sourceBreakdown: { tiktok: 48200, goodreads: 3500 } },
    rank: 1,
    previousTrendScore: 80,
    scoreChange: 18,
    previousRank: 3,
    rankChange: 2,
    ...overrides,
  };
}

function setEnv(mode) {
  resetCachedEnvForTests();
  process.env.BOOKPULSE_ENV = "development";
  process.env.BOOKPULSE_MODE = mode;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test-key";
  process.env.CRON_SECRET = "route-test-cron-secret-000000000";
  process.env.PHT_TIMEZONE = "Asia/Manila";
}

function clearEnv() {
  for (const key of ["BOOKPULSE_ENV", "BOOKPULSE_MODE", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "CRON_SECRET", "PHT_TIMEZONE"]) {
    delete process.env[key];
  }
  resetCachedEnvForTests();
}

test("125 happy path (builder): shaped book reuses read-edge derivations, dense series, payload breakdown", () => {
  const book = realBook();
  const rows = [
    { id: 1, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 48200 },
    { id: 2, source: "goodreads", captured_at: "2026-09-14T10:00:00.000Z", mentions_24h: 3500 },
  ];
  const response = buildBookResponse({ book, rows, days: 7, now: NOW, mode: "production" });
  assert.equal(response.statusCode, 200);
  const body = response.body;
  assert.equal(body.status, "ok");
  assert.equal(body.mode, "production");
  assert.equal(body.key, "fourth wing::rebecca yarros");
  assert.equal(body.seriesStatus, "ok");
  assert.equal(body.seriesDays, 7);
  assert.equal(body.series.length, 14);
  assert.deepEqual(body.sourceBreakdown, { tiktok: 48200, goodreads: 3500 });
  // Read-edge derivations shared with /api/trending (no reimplementation).
  assert.equal(body.book.vibe, "Fantasy");
  assert.equal(body.book.buySearchUrls.shopee, "https://shopee.ph/search?keyword=Fourth%20Wing%20Rebecca%20Yarros");
  assert.equal(body.book.genre, "Fantasy fiction");
  assert.equal(body.book.isPHAuthor, false);
  assert.equal(body.book.isTrending, true);
  // Stored payload object is never mutated by shaping.
  assert.equal(book.vibe, undefined);
  assert.equal(book.buySearchUrls, undefined);
});

test("125 empty history (builder): insufficient_history, empty series, book still shaped honestly", () => {
  const book = realBook({ genre: null, isTrending: false, scoreChange: null });
  const response = buildBookResponse({ book, rows: [], days: 14, now: NOW, mode: "production" });
  const body = response.body;
  assert.equal(response.statusCode, 200);
  assert.equal(body.seriesStatus, "insufficient_history");
  assert.deepEqual(body.series, []);
  assert.equal(body.seriesDays, 14);
  assert.equal(body.book.vibe, null);
  assert.equal(body.book.isTrending, false);
  // sourceBreakdown is the snapshot's current totals, independent of the
  // series window; it stays present (and is not a window sum).
  assert.deepEqual(body.sourceBreakdown, { tiktok: 48200, goodreads: 3500 });
});

test("125 parse: missing/blank/malformed/over-long keys and bad days -> 400 invalid_request", () => {
  const cases = [
    ["", /Missing required query parameter: key/],
    ["key=", /Missing required query parameter: key/],
    ["key=%20%20", /Missing required query parameter: key/],
    ["key=BAD%20KEY", /Malformed key/],
    ["key=no-separator", /Malformed key/],
    ["key=%3A%3Aauthor", /Malformed key/],
    ["key=title%3A%3A", /Malformed key/],
    ["key=Fourth%20Wing%3A%3ARebecca%20Yarros", /Malformed key/],
    [`key=${"a".repeat(257)}::b`, /too long/],
    ["key=trese::budjette%20tan&days=abc", /Invalid days/],
    ["key=trese::budjette%20tan&days=14.5", /Invalid days/],
  ];
  for (const [query, pattern] of cases) {
    const parsed = parseBookQuery(new URLSearchParams(query));
    assert.equal(parsed.ok, false, query);
    assert.equal(parsed.statusCode, 400, query);
    assert.equal(parsed.body.status, "error", query);
    assert.equal(parsed.body.code, "invalid_request", query);
    assert.match(parsed.body.message, pattern, query);
  }
  assert.deepEqual(parseBookQuery(new URLSearchParams("key=%20trese::budjette%20tan%20&days=9999")), {
    ok: true, key: "trese::budjette tan", days: 30,
  });
  assert.deepEqual(parseBookQuery(new URLSearchParams("key=trese::budjette%20tan&days=3")), {
    ok: true, key: "trese::budjette tan", days: 7,
  });
});

test("125 breakdown: absent or all-invalid metadata sourceBreakdown -> null, valid entries coerced", () => {
  assert.equal(sourceBreakdownOf(realBook({ metadata: {} })), null);
  assert.equal(sourceBreakdownOf(realBook({ metadata: null })), null);
  assert.equal(sourceBreakdownOf(realBook({ metadata: { sourceBreakdown: { tiktok: "x", reddit: -1 } } })), null);
  assert.deepEqual(
    sourceBreakdownOf(realBook({ metadata: { sourceBreakdown: { tiktok: "12", bad: "x" } } })),
    { tiktok: 12 },
  );
});

test("125 shapeBook: vibe null for unmapped genre, buy URLs always derived from title+author", () => {
  const shaped = shapeBook(realBook({ genre: "Cooking" }));
  assert.equal(shaped.vibe, null);
  assert.equal(shaped.buySearchUrls.lazada, "https://www.lazada.com.ph/catalog/?q=Fourth%20Wing%20Rebecca%20Yarros");
});

test("125 handler demo mode: fixture book, deterministic ramp series anchored on breakdown, clamped days", async () => {
  setEnv("demo");
  try {
    const first = await bookHandler(new Request("http://x/api/book?key=trese::budjette%20tan&days=7"));
    assert.equal(first.status, 200);
    // 126: successful detail responses cache exactly like /api/trending.
    assert.equal(first.headers.get("cache-control"), "public, s-maxage=30, stale-while-revalidate=120");
    const body = await first.json();
    assert.equal(body.status, "ok");
    assert.equal(body.mode, "demo");
    assert.equal(body.key, "trese::budjette tan");
    assert.equal(body.book.title, "Trese");
    assert.equal(body.book.isPHAuthor, true);
    assert.equal(body.seriesStatus, "ok");
    assert.equal(body.seriesDays, 7);
    assert.equal(body.series.length, 7);
    assert.equal(body.series[0].mentions24h, 930);
    assert.equal(body.series.at(-1).mentions24h, 1550);
    assert.deepEqual(body.sourceBreakdown, { reddit: 1550 });

    const again = await bookHandler(new Request("http://x/api/book?key=trese::budjette%20tan&days=7"));
    assert.deepEqual(await again.json(), body, "demo responses are deterministic for the same window");

    const clamped = await bookHandler(new Request("http://x/api/book?key=trese::budjette%20tan&days=9999"));
    assert.equal((await clamped.json()).seriesDays, 30);
  } finally {
    clearEnv();
  }
});

test("125 handler demo mode: unknown key -> 404 book_not_found stable shape; malformed -> 400", async () => {
  setEnv("demo");
  try {
    const missing = await bookHandler(new Request("http://x/api/book?key=nope::nobody"));
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get("cache-control"), "no-store");
    const body = await missing.json();
    assert.deepEqual(Object.keys(body).sort(), ["code", "message", "status"]);
    assert.equal(body.status, "error");
    assert.equal(body.code, "book_not_found");
    assert.match(body.message, /nope::nobody/);

    const malformed = await bookHandler(new Request("http://x/api/book"));
    assert.equal(malformed.status, 400);
    assert.equal(malformed.headers.get("cache-control"), "no-store");
    assert.equal((await malformed.json()).code, "invalid_request");
  } finally {
    clearEnv();
  }
});

test("sol-loop S1: handler uses one pinned now for query window and aggregation (no midnight straddle)", async () => {
  setEnv("demo");
  try {
    const pinned = new Date("2026-09-15T23:59:59.000Z");
    const response = await bookHandler(new Request("http://x/api/book?key=trese::budjette%20tan&days=7"), pinned);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.series[0].date, "2026-09-09");
    assert.equal(body.series.at(-1).date, "2026-09-15");
  } finally {
    clearEnv();
  }
});

test("sol-loop S4: production happy path end-to-end (snapshot REST + PostgREST series via fetch stub)", async () => {
  setEnv("production");
  const book = realBook();
  const payload = {
    generatedAtUtc: "2026-09-15T00:00:00.000Z",
    requiredSources: ["tiktok", "reddit", "goodreads"],
    successfulSources: ["tiktok", "goodreads"],
    sourceFailures: {},
    books: [book],
  };
  const captureRows = [
    { id: 1, source: "tiktok", captured_at: "2026-09-14T10:00:00.000Z", mentions_24h: 100 },
    { id: 2, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 140 },
  ];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    const respond = (data) => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => data,
      text: async () => JSON.stringify(data),
    });
    if (href.includes("/rest/v1/read_models")) {
      return respond([{ payload, updated_at: payload.generatedAtUtc }]);
    }
    if (href.includes("/rest/v1/source_mentions")) {
      const rangeHeader = new Headers(options.headers || {}).get("range") || "";
      const [start, end] = rangeHeader.split("-").map((part) => Number(part));
      const sorted = [...captureRows].sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at) || a.id - b.id);
      const page = rangeHeader && Number.isFinite(start) && Number.isFinite(end)
        ? sorted.slice(start, end + 1)
        : sorted;
      return respond(page);
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const pinned = new Date("2026-09-15T13:00:00.000Z");
    const response = await bookHandler(
      new Request("http://x/api/book?key=fourth%20wing::rebecca%20yarros&days=7"),
      pinned,
    );
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.mode, "production");
    assert.equal(body.book.title, "Fourth Wing");
    assert.equal(body.book.vibe, "Fantasy");
    assert.equal(body.seriesStatus, "ok");
    assert.equal(body.series.length, 14);
    const at = (date, source) => body.series.find((e) => e.date === date && e.source === source);
    assert.equal(at("2026-09-15", "tiktok").mentions24h, 140);
    assert.equal(at("2026-09-14", "tiktok").mentions24h, 100);
    assert.equal(at("2026-09-15", "goodreads").mentions24h, 0);
    assert.deepEqual(body.sourceBreakdown, { tiktok: 48200, goodreads: 3500 });
  } finally {
    globalThis.fetch = originalFetch;
    clearEnv();
  }
});

test("125 handler production warming: empty snapshot via stubbed REST -> 503 snapshot_warming", async () => {
  setEnv("production");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => [],
    text: async () => "",
  });
  try {
    const response = await bookHandler(new Request("http://x/api/book?key=trese::budjette%20tan"));
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.status, "warming");
    assert.equal(body.code, "snapshot_warming");
  } finally {
    globalThis.fetch = originalFetch;
    clearEnv();
  }
});
