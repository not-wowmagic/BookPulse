import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTrendingResponse } from "../../api/trending.js";
import { DEMO_SOURCE_BOOKS } from "../data/demoSourceBooks.js";
import { sanitizeExternalBookRecord } from "../security/sanitize.js";
import { scoreBooks } from "../core/trendScorer.js";
import { isPhilippineAuthor } from "../data/phAuthors.js";
import { earliestCapturesBySource } from "../core/firstSeen.js";
import { addSnapshotMovement, buildMentionRows, mergeSourceRecords, normalizeBookForReadModel } from "../pipeline/ingestRun.js";

// Frozen demo-mode /api/trending response (see docs/lean-down-ledger.md 005).
// Books are the 11 unique titles from backend/data/demoSourceBooks.js merged
// across sources, in the published read-model shape (ingestRun.js:125-145).
// Phase 7 (112) deliberately amends this fixture as a contract change:
// additive genre/isPHAuthor fields only, every 005 value unchanged. A v2
// side-fixture was rejected so there stays one frozen response.
const fixture = JSON.parse(readFileSync(new URL("./fixtures/trendingDemoResponse.json", import.meta.url), "utf8"));

const ENV = {
  BOOKPULSE_MODE: "demo",
  PHT_TIMEZONE: "Asia/Manila",
  SWR_FRESH_SECONDS: 3600,
};
const NOW = new Date("2026-08-27T02:00:00.000Z");
// Independent literals for envelope inputs (not copied from the fixture, so
// editing fixture envelope values breaks the snapshot assertion).
const GENERATED_AT_UTC = "2026-08-27T00:00:00.000Z";
const ALL_SOURCES = ["tiktok", "reddit", "goodreads"];

// Independent literal of the published per-book field set.
const PUBLISHED_BOOK_KEYS = [
  "author", "buySearchUrls", "canonicalKey", "coverStatus", "coverUrl", "firstSeenBySource", "genre", "isPHAuthor", "isTrending", "lastSeenAtUtc", "mentions24h",
  "metadata", "previousRank", "previousTrendScore", "publishedYear", "rank",
  "rankChange", "scoreChange", "sourceCount", "sources", "title", "trendScore", "vibe",
].sort();

// Builds the demo read model through the real pipeline seams (sanitize →
// merge → score → movement → published-shape normalization) with a fixed
// clock. OpenLibrary enrichment is stubbed (coverUrl/publishedYear null) —
// it is outside the contract shape under freeze. Records go through the
// same sanitizeExternalBookRecord mapping the demo adapters apply; only
// capturedAtUtc is overridden afterwards for determinism.
function buildDemoReadModel() {
  const entries = Object.entries(DEMO_SOURCE_BOOKS).map(([sourceName, books]) => ({
    sourceName,
    records: books.map((b) => ({
      ...sanitizeExternalBookRecord(b, sourceName),
      capturedAtUtc: GENERATED_AT_UTC,
    })),
  }));
  const merged = mergeSourceRecords(entries);
  const firstSeen = earliestCapturesBySource(buildMentionRows("demo-run", entries));
  // Enrichment stub mirrors ingest: no OpenLibrary subject (genre null),
  // isPHAuthor from the curated list (110) exactly as ingestRun sets it;
  // firstSeenBySource from the demo mention rows (114).
  const enriched = merged.map((b) => ({ ...b, coverUrl: null, publishedYear: null, genre: null, isPHAuthor: isPhilippineAuthor(b.author), firstSeenBySource: firstSeen.get(b.canonicalKey) || null }));
  const scored = addSnapshotMovement(
    scoreBooks(enriched, { nowUtc: new Date(GENERATED_AT_UTC) }),
    null,
  );
  return {
    payload: {
      generatedAtUtc: GENERATED_AT_UTC,
      requiredSources: ALL_SOURCES,
      successfulSources: ALL_SOURCES,
      sourceFailures: {},
      books: scored.map(normalizeBookForReadModel),
    },
  };
}

test("demo fixture: pipeline-built demo response matches the frozen snapshot", () => {
  const response = buildTrendingResponse(buildDemoReadModel(), ENV, NOW);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, fixture);
});

test("demo fixture: every book carries exactly the published field set", () => {
  assert.equal(fixture.books.length, 11);
  for (const book of fixture.books) {
    assert.deepEqual(Object.keys(book).sort(), PUBLISHED_BOOK_KEYS, `keys for ${book.canonicalKey}`);
    assert.equal(typeof book.title, "string");
    assert.equal(typeof book.mentions24h, "number");
    assert.equal(typeof book.trendScore, "number");
    assert.ok(Array.isArray(book.sources));
  }
  // Cross-source merge: Fourth Wing is in tiktok + goodreads demo fixtures.
  const fourthWing = fixture.books.find((b) => b.title === "Fourth Wing");
  assert.equal(fourthWing.mentions24h, 48200 + 3500);
  assert.deepEqual([...fourthWing.sources].sort(), ["goodreads", "tiktok"]);
  assert.equal(fourthWing.sourceCount, 2);
});

// The frontend-normalization assertions that used to live here (11 books,
// 4/4/4 per-platform buckets, Fourth Wing 51700 mentions and convergent) moved
// to src/lib/trending-api.test.ts with the cutover (098): there is no JS
// frontend module left for node --test to import, and the same fixture is
// asserted there in the test-frontend job. This test keeps a backend-side check
// that the pipeline output feeding those boards still distributes 4/4/4.
test("demo fixture: pipeline output distributes 4 books per source", () => {
  const built = buildDemoReadModel();
  const perSource = (source) =>
    built.payload.books.filter((book) => book.sources.includes(source)).length;
  assert.equal(perSource("tiktok"), 4);
  assert.equal(perSource("reddit"), 4);
  assert.equal(perSource("goodreads"), 4);
  // Fourth Wing is the only convergent title in the demo snapshot.
  assert.equal(built.payload.books.filter((book) => book.sources.length >= 2).length, 1);
});
