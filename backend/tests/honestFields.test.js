import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PH_AUTHOR_ENTRIES, isPhilippineAuthor, normalizeAuthorName } from "../data/phAuthors.js";
import { buildBackfillPlan, runBackfill } from "../scripts/backfillPhAuthors.js";
import { extractGenre, normalizeGenreSubject } from "../pipeline/openLibrary/lookup.js";
import { resolveOpenLibraryMetadata } from "../pipeline/openLibrary.js";
import { normalizeBookForReadModel } from "../pipeline/ingestRun.js";
import { deriveIsTrending } from "../core/trendingFlag.js";
import { earliestCapturesBySource, mergeEarliestCaptures } from "../core/firstSeen.js";
import { getFirstSeenBySource } from "../repository/trendingRepository.js";
import { deriveVibe } from "../core/vibe.js";
import { buildTrendingResponse } from "../../api/trending.js";
import { buildBuySearchUrls } from "../core/buySearchUrls.js";

// Phase 7 honest-fields contract tests (109-117). One seam per field:
// present when a real source produced it, null/false when it did not.

test("109 migration: additive is_ph_author/genre columns with safe defaults, documented reverse, no destructive up", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/202608270002_phase7_honest_fields.sql", import.meta.url),
    "utf8",
  );
  const upLines = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  assert.match(upLines, /add column if not exists is_ph_author boolean not null default false/);
  assert.match(upLines, /add column if not exists genre text/);
  // No duplicate index: 202608270001 already indexes (canonical_key, source, captured_at).
  assert.doesNotMatch(upLines, /create index/i);
  assert.doesNotMatch(upLines, /drop\s+(column|table)/i);
  // Reverse is documented in the header.
  assert.match(sql, /alter table books drop column if exists is_ph_author/);
  assert.match(sql, /alter table books drop column if exists genre/);
});

test("110 curated PH list: every entry carries source + citation; matching is normalized and defaults false", () => {
  assert.ok(PH_AUTHOR_ENTRIES.length >= 6);
  for (const entry of PH_AUTHOR_ENTRIES) {
    assert.equal(typeof entry.name, "string");
    assert.ok(entry.source.length > 10, `source for ${entry.name}`);
    assert.match(entry.citation, /^https:\/\//, `citation for ${entry.name}`);
  }
  assert.equal(isPhilippineAuthor("Budjette Tan"), true);
  assert.equal(isPhilippineAuthor("patricia evangelista"), true);
  assert.equal(isPhilippineAuthor("F. Sionil Jose"), true);
  assert.equal(normalizeAuthorName("  F. Sionil José "), "f sionil jose");
  // Not curated: must default false, never inferred from a name shape.
  assert.equal(isPhilippineAuthor("Rebecca Yarros"), false);
  assert.equal(isPhilippineAuthor("Carl Cervantes"), false);
  assert.equal(isPhilippineAuthor(""), false);
  assert.equal(isPhilippineAuthor(null), false);
});

test("110 backfill: plan flags only curated names; dry-run/no-creds contacts no database", async () => {
  assert.deepEqual(
    buildBackfillPlan(["Budjette Tan", "budjette tan", "Rebecca Yarros", "Trese Author", "Patricia Evangelista"]),
    ["Budjette Tan", "Patricia Evangelista"],
  );
  const result = await runBackfill({
    env: {},
    createClientImpl: async () => {
      throw new Error("must not be called without credentials");
    },
  });
  assert.equal(result.dryRun, true);
  assert.equal(result.updated, 0);
  assert.ok(result.planned.includes("Budjette Tan"));
});

test("111 genre extraction: first subject normalized, work-subject fallback, null when absent", () => {
  assert.equal(normalizeGenreSubject("  Fantasy   fiction "), "Fantasy fiction");
  assert.equal(normalizeGenreSubject(""), null);
  assert.equal(normalizeGenreSubject(null), null);
  assert.equal(extractGenre({ subject: ["", "Romance fiction"] }), "Romance fiction");
  assert.equal(extractGenre({ subject: ["Fantasy fiction"] }, { subjects: [{ name: "Other" }] }), "Fantasy fiction");
  assert.equal(extractGenre({}, { subjects: [{ name: "Historical fiction" }] }), "Historical fiction");
  assert.equal(extractGenre({}), null);
  assert.equal(extractGenre({ subject: [] }, { subjects: [] }), null);
  assert.equal(extractGenre(null), null);
});

const OL_ENV = {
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

test("111 resolve: search asks for subject; doc without subject resolves genre null", async () => {
  const calls = [];
  const jsonResponse = (body) => ({
    ok: true, status: 200,
    headers: { get: () => "application/json" },
    json: async () => body, text: async () => JSON.stringify(body),
  });
  const fetchImpl = async (url, options = {}) => {
    calls.push(String(url));
    const u = String(url);
    if (u.includes("covers.openlibrary.org")) return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({}), text: async () => "" };
    if (u.includes("/search.json")) {
      return jsonResponse({ docs: [{ key: "/works/OL1W", title: "No Subject Book", author_name: ["A U Thor"], cover_i: 7, first_publish_year: 2020, isbn: [] }] });
    }
    if (u.includes("/works/")) return jsonResponse({});
    throw new Error(`unexpected url ${u} ${options.method}`);
  };
  const cache = { async getJson() { return null; }, async setJson() {} };
  const out = await resolveOpenLibraryMetadata({
    title: "No Subject Book", author: "A U Thor", canonicalKey: "k::a", env: OL_ENV, cache, supabase: null, logger: () => {}, fetchImpl,
  });
  assert.equal(out.genre, null);
  assert.ok(calls.some((u) => u.includes("fields=") && u.includes("subject")), "search fields include subject");
});

test("112 read model: genre/isPHAuthor published from persisted fields, absent defaults null/false", () => {
  const base = { canonicalKey: "k", title: "T", author: "A", coverUrl: null, publishedYear: null, mentions24h: 1, trendScore: 10, sourceCount: 1, sources: ["reddit"], lastSeenAtUtc: "2026-01-01T00:00:00.000Z", metadata: {}, rank: 1, previousTrendScore: null, scoreChange: null, previousRank: null, rankChange: null };
  const absent = normalizeBookForReadModel({ ...base });
  assert.equal(absent.genre, null);
  assert.equal(absent.isPHAuthor, false);
  const present = normalizeBookForReadModel({ ...base, genre: "Fantasy fiction", isPHAuthor: true });
  assert.equal(present.genre, "Fantasy fiction");
  assert.equal(present.isPHAuthor, true);
});

test("112 fixture: curated demo authors flagged, others false, genre null throughout demo stub", () => {
  const fixture = JSON.parse(readFileSync(new URL("./fixtures/trendingDemoResponse.json", import.meta.url), "utf8"));
  const byTitle = Object.fromEntries(fixture.books.map((b) => [b.title, b]));
  assert.equal(byTitle["Trese"].isPHAuthor, true);
  assert.equal(byTitle["Some People Need Killing"].isPHAuthor, true);
  assert.equal(byTitle["Fourth Wing"].isPHAuthor, false);
  assert.ok(fixture.books.every((b) => b.genre === null));
});

test("113 isTrending: score>=80 AND change>0, boundaries pinned, null change never trending", () => {
  assert.equal(deriveIsTrending({ trendScore: 80, scoreChange: 1 }), true);
  assert.equal(deriveIsTrending({ trendScore: 100, scoreChange: 50 }), true);
  assert.equal(deriveIsTrending({ trendScore: 80, scoreChange: 0 }), false);
  assert.equal(deriveIsTrending({ trendScore: 79, scoreChange: 10 }), false);
  assert.equal(deriveIsTrending({ trendScore: 95, scoreChange: -1 }), false);
  assert.equal(deriveIsTrending({ trendScore: 95, scoreChange: null }), false);
  assert.equal(deriveIsTrending({ trendScore: 95 }), false);
  assert.equal(deriveIsTrending({}), false);
  assert.equal(deriveIsTrending(), false);
  const base = { canonicalKey: "k", title: "T", author: "A", coverUrl: null, publishedYear: null, mentions24h: 1, trendScore: 80, sourceCount: 1, sources: [], lastSeenAtUtc: "2026-01-01T00:00:00.000Z", metadata: {}, rank: 1, previousTrendScore: 79, scoreChange: 1, previousRank: null, rankChange: null };
  assert.equal(normalizeBookForReadModel(base).isTrending, true);
  assert.equal(normalizeBookForReadModel({ ...base, scoreChange: 0 }).isTrending, false);
});

test("114 firstSeenBySource: 0 sources null, 1 source earliest, 2+ sources earliest per source", () => {
  assert.equal(earliestCapturesBySource([]).get("a::b") || null, null);
  assert.equal(earliestCapturesBySource(null).get("a::b") || null, null);
  const rows = [
    { canonical_key: "a::b", source: "reddit", captured_at: "2026-01-05T00:00:00.000Z" },
    { canonical_key: "a::b", source: "reddit", captured_at: "2026-01-01T00:00:00.000Z" },
    { canonical_key: "a::b", source: "tiktok", captured_at: "2026-01-03T00:00:00.000Z" },
    { canonical_key: "a::b", source: "tiktok", captured_at: "not-a-date" },
    { canonical_key: "c::d", source: "goodreads", captured_at: "2026-02-01T00:00:00.000Z" },
  ];
  const shaped = earliestCapturesBySource(rows);
  assert.deepEqual(shaped.get("a::b"), { reddit: "2026-01-01T00:00:00.000Z", tiktok: "2026-01-03T00:00:00.000Z" });
  assert.deepEqual(shaped.get("c::d"), { goodreads: "2026-02-01T00:00:00.000Z" });
  assert.equal(shaped.get("missing::key") || null, null);
  // Historical + current merge keeps the earliest of each source.
  const merged = mergeEarliestCaptures(
    earliestCapturesBySource(rows),
    earliestCapturesBySource([{ canonical_key: "a::b", source: "reddit", captured_at: "2025-12-31T00:00:00.000Z" }]),
  );
  assert.equal(merged.get("a::b").reddit, "2025-12-31T00:00:00.000Z");
  assert.equal(merged.get("a::b").tiktok, "2026-01-03T00:00:00.000Z");
  // Read model publishes null when a book has no captures.
  const base = { canonicalKey: "k", title: "T", author: "A", coverUrl: null, publishedYear: null, mentions24h: 1, trendScore: 10, sourceCount: 1, sources: [], lastSeenAtUtc: "2026-01-01T00:00:00.000Z", metadata: {}, rank: 1, previousTrendScore: null, scoreChange: null, previousRank: null, rankChange: null };
  assert.equal(normalizeBookForReadModel(base).firstSeenBySource, null);
});

test("115 vibe: explicit map, case-insensitive, unknown/absent -> null; read edge applies it without mutating payload", () => {
  assert.equal(deriveVibe("Fantasy fiction"), "Fantasy");
  assert.equal(deriveVibe("science fiction"), "Sci-fi");
  assert.equal(deriveVibe("  Historical   Fiction "), "Historical");
  assert.equal(deriveVibe("Cooking"), null);
  assert.equal(deriveVibe(""), null);
  assert.equal(deriveVibe(null), null);
  const env = { BOOKPULSE_MODE: "demo", PHT_TIMEZONE: "Asia/Manila", SWR_FRESH_SECONDS: 3600 };
  const book = { canonicalKey: "k", title: "T", author: "A", genre: "Romance fiction", trendScore: 5, sources: ["reddit"] };
  const readModel = { payload: { generatedAtUtc: "2026-08-27T00:00:00.000Z", requiredSources: [], successfulSources: [], sourceFailures: {}, books: [book, { ...book, canonicalKey: "k2", genre: "Cooking" }, { ...book, canonicalKey: "k3", genre: null }] } };
  const response = buildTrendingResponse(readModel, env, new Date("2026-08-27T01:00:00.000Z"));
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.books[0].vibe, "Romance");
  assert.equal(response.body.books[1].vibe, null);
  assert.equal(response.body.books[2].vibe, null);
  assert.equal(book.vibe, undefined, "stored payload book not mutated");
});

test("116 buySearchUrls: stable retailer order, encoded query, real search hosts, never '#'", () => {
  const urls = buildBuySearchUrls({ title: "Trese & Friends", author: "Budjette Tan" });
  assert.deepEqual(Object.keys(urls), ["shopee", "lazada", "fullyBooked"]);
  assert.equal(urls.shopee, "https://shopee.ph/search?keyword=Trese%20%26%20Friends%20Budjette%20Tan");
  assert.equal(urls.lazada, "https://www.lazada.com.ph/catalog/?q=Trese%20%26%20Friends%20Budjette%20Tan");
  assert.equal(urls.fullyBooked, "https://www.fullybookedonline.com/search?q=Trese%20%26%20Friends%20Budjette%20Tan");
  for (const url of Object.values(urls)) {
    assert.ok(url.startsWith("https://"));
    assert.notEqual(url, "#");
    assert.ok(!url.includes("#"));
  }
  // Always present when title/author exist, even with no genre (read edge).
  const env = { BOOKPULSE_MODE: "demo", PHT_TIMEZONE: "Asia/Manila", SWR_FRESH_SECONDS: 3600 };
  const readModel = { payload: { generatedAtUtc: "2026-08-27T00:00:00.000Z", requiredSources: [], successfulSources: [], sourceFailures: {}, books: [{ canonicalKey: "k", title: "Trese", author: "Budjette Tan", genre: null }] } };
  const response = buildTrendingResponse(readModel, env, new Date("2026-08-27T01:00:00.000Z"));
  assert.equal(response.body.books[0].buySearchUrls.shopee, "https://shopee.ph/search?keyword=Trese%20Budjette%20Tan");
  assert.equal(readModel.payload.books[0].buySearchUrls, undefined, "stored payload book not mutated");
});

// 117 contract matrix: through publish normalization + the read edge,
// each Phase 7 field is present when its source produced it and
// null/false when it did not.
test("117 contract matrix: every honest field present-when-real, null/false-when-not", () => {
  const env = { BOOKPULSE_MODE: "demo", PHT_TIMEZONE: "Asia/Manila", SWR_FRESH_SECONDS: 3600 };
  const raw = (over) => ({
    canonicalKey: "k", title: "Trese", author: "Budjette Tan", coverUrl: null, publishedYear: null,
    mentions24h: 10, trendScore: 90, sourceCount: 2, sources: ["reddit", "tiktok"],
    lastSeenAtUtc: "2026-08-27T00:00:00.000Z", metadata: {}, rank: 1,
    previousTrendScore: 80, scoreChange: 10, previousRank: 3, rankChange: 2, ...over,
  });
  const serve = (books) => buildTrendingResponse(
    { payload: { generatedAtUtc: "2026-08-27T00:00:00.000Z", requiredSources: [], successfulSources: [], sourceFailures: {}, books } },
    env,
    new Date("2026-08-27T01:00:00.000Z"),
  ).body.books;

  // Present-when-real: genre persisted, PH author curated, trending rule met,
  // two first-seen sources, vibe mapped, buy URLs derived.
  const [real] = serve([normalizeBookForReadModel(raw({
    genre: "Fantasy fiction",
    isPHAuthor: true,
    firstSeenBySource: { reddit: "2026-08-20T00:00:00.000Z", tiktok: "2026-08-25T00:00:00.000Z" },
  }))]);
  assert.equal(real.genre, "Fantasy fiction");
  assert.equal(real.vibe, "Fantasy");
  assert.equal(real.isPHAuthor, true);
  assert.equal(real.isTrending, true);
  assert.deepEqual(real.firstSeenBySource, { reddit: "2026-08-20T00:00:00.000Z", tiktok: "2026-08-25T00:00:00.000Z" });
  assert.equal(real.buySearchUrls.shopee, "https://shopee.ph/search?keyword=Trese%20Budjette%20Tan");
  assert.equal(real.buySearchUrls.lazada, "https://www.lazada.com.ph/catalog/?q=Trese%20Budjette%20Tan");
  assert.equal(real.buySearchUrls.fullyBooked, "https://www.fullybookedonline.com/search?q=Trese%20Budjette%20Tan");

  // Null-when-not: no subject, unmapped vibe, non-curated author, flat
  // score change, no captures. Buy URLs stay (title+author always exist).
  const [absent] = serve([normalizeBookForReadModel(raw({
    canonicalKey: "k2", genre: null, isPHAuthor: false, scoreChange: 0, firstSeenBySource: null,
  }))]);
  assert.equal(absent.genre, null);
  assert.equal(absent.vibe, null);
  assert.equal(absent.isPHAuthor, false);
  assert.equal(absent.isTrending, false);
  assert.equal(absent.firstSeenBySource, null);
  assert.ok(absent.buySearchUrls.shopee.startsWith("https://shopee.ph/search?keyword="));
});

// Sol-loop S1: a result set larger than one capped page must still yield
// every source's earliest capture, not just the oldest 1000 rows.
test("sol-loop S1: getFirstSeenBySource paginates past a 1000-row response cap", async () => {
  const base = Date.parse("2026-01-01T00:00:00.000Z");
  const rows = [];
  for (let i = 0; i < 1500; i += 1) {
    rows.push({ id: i + 1, canonical_key: "a::b", source: "reddit", captured_at: new Date(base + i * 60_000).toISOString() });
  }
  for (let i = 0; i < 5; i += 1) {
    rows.push({ id: 1501 + i, canonical_key: "a::b", source: "tiktok", captured_at: new Date(base + (2000 + i) * 60_000).toISOString() });
  }
  const ranges = [];
  const supabase = {
    from() {
      let range = null;
      const q = {
        select: () => q,
        in: () => q,
        order: () => q,
        range(from, to) { range = [from, to]; ranges.push(range); return q; },
        then(onF, onR) {
          const sorted = [...rows].sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at) || a.id - b.id);
          const data = range ? sorted.slice(range[0], range[1] + 1) : sorted;
          return Promise.resolve({ data, error: null }).then(onF, onR);
        },
      };
      return q;
    },
  };
  const out = await getFirstSeenBySource(supabase, ["a::b"]);
  assert.equal(out.get("a::b").reddit, new Date(base).toISOString());
  assert.equal(out.get("a::b").tiktok, new Date(base + 2000 * 60_000).toISOString());
  assert.deepEqual(ranges, [[0, 999], [1000, 1999]]);
});

// Sol-loop S2: backfill flags DB author spellings via the normalized
// predicate, updating by the DB-exact strings.
test("sol-loop S2: backfill fetches DB authors and flags normalized matches by exact spelling", async () => {
  // >1000 authors with the curated spellings past page one: exercises the
  // paginated fetch (S6/S8) instead of a single short page.
  const fillers = Array.from({ length: 1002 }, (_, i) => `Filler Author ${i}`);
  const authors = [...fillers, "F. Sionil Jose", "Rebecca Yarros", "f. sionil josé", "Budjette Tan"];
  const state = { inList: null, ranges: [] };
  const client = {
    from() {
      let op = null;
      let range = null;
      const q = {
        select() { if (!op) op = "select"; return q; },
        update() { op = "update"; return q; },
        order() { return q; },
        range(from, to) { range = [from, to]; state.ranges.push(range); return q; },
        in(_col, vals) { state.inList = vals; return q; },
        then(onF, onR) {
          const all = op === "update" ? (state.inList || []).map((a) => ({ author: a })) : authors.map((a) => ({ author: a }));
          const data = range ? all.slice(range[0], range[1] + 1) : all;
          return Promise.resolve({ data, error: null }).then(onF, onR);
        },
      };
      return q;
    },
  };
  const result = await runBackfill({
    env: { SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc" },
    createClientImpl: async () => client,
    logger: () => {},
  });
  assert.equal(result.dryRun, false);
  assert.deepEqual(state.inList, ["Budjette Tan", "F. Sionil Jose", "f. sionil josé"]);
  assert.equal(result.updated, 3);
  assert.deepEqual(state.ranges, [[0, 999], [1000, 1999]]);
});
