import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTrendingResponse } from "../../src/services/trendingApi.js";
import { buildMentionRows, addSnapshotMovement, hasRequiredSourceCoverage } from "../pipeline/ingestRun.js";

/**
 * Witnessed invariants (Fix 7). Every case has empty + populated witnesses.
 * Deterministic tables only — no unseeded randomness, no new framework.
 * Covers INV-2/3/4/11 + historical bug classes: empty-data handling,
 * snapshot movement, replay idempotency, partial-publish preservation.
 */

const book = (over = {}) => ({
  canonicalKey: "trese-budjette-tan",
  title: "Trese",
  author: "Budjette Tan",
  coverUrl: null,
  publishedYear: 2021,
  mentions24h: 12,
  trendScore: 71,
  sourceCount: 1,
  sources: ["reddit"],
  lastSeenAtUtc: "2026-08-27T00:15:00.000Z",
  metadata: {},
  ...over,
});

// INV-4/11: missing stays missing; zero stays zero (empty + populated)
test("INV-4 missing mentions/score stay null, zero stays zero", () => {
  const missing = normalizeTrendingResponse({
    status: "ok", mode: "production", generatedAtUtc: null, books: [
      book({ mentions24h: undefined, trendScore: undefined, sourceCount: undefined, sources: undefined }),
    ],
  });
  assert.equal(missing.books[0].mentions, null);
  assert.equal(missing.books[0].platformCount, null);
  assert.equal(missing.books[0].isConvergent, false);
  // platformCount derives from present sources[] when sourceCount is absent
  // (derivation from present data, not coercion of missing).
  const derived = normalizeTrendingResponse({
    status: "ok", mode: "production", books: [book({ sourceCount: undefined, sources: ["reddit"] })],
  });
  assert.equal(derived.books[0].platformCount, 1);

  const zero = normalizeTrendingResponse({
    status: "ok", mode: "production", books: [
      book({ mentions24h: 0, trendScore: 0, sourceCount: 0 }),
    ],
  });
  assert.equal(zero.books[0].mentions, 0);
  assert.equal(zero.books[0].platformCount, 0);
});

// INV-11: contract field names (coverUrl, canonicalKey -> id; no phantom synthesis)
test("INV-11 normalize maps contract fields without inventing phantoms", () => {
  const n = normalizeTrendingResponse({
    status: "ok", mode: "production", books: [book({ coverUrl: "https://example/cover.jpg" })],
  });
  const b = n.books[0];
  assert.equal(b.id, "trese-budjette-tan");
  assert.equal(b.coverUrl, "https://example/cover.jpg");
  assert.equal(b.cover, undefined);
  assert.equal(b.velocity, undefined);
  assert.equal(b.velocityScore, undefined);
  assert.equal(b.scoreHistory, undefined);
  assert.equal(b.delta7d, undefined);
  assert.equal(b.isPHAuthor, undefined);
  assert.equal(b.vibe, undefined);
  assert.equal(b.genre, undefined);
  assert.equal(b.spreadTimeline, undefined);
  assert.equal(b.affiliates, undefined);
});

// INV-2/9: empty payload is an explicit terminal state, not a crash or fake book
test("INV-2/9 empty and malformed payloads normalize to empty, never synthesized", () => {
  for (const payload of [null, undefined, {}, { books: null }, { books: "nope" }, { status: "warming", books: [] }]) {
    const n = normalizeTrendingResponse(payload);
    assert.deepEqual(n.books, []);
    assert.deepEqual(n.phbookclub, []);
    assert.deepEqual(n.booktokph, []);
    assert.deepEqual(n.goodreads, []);
  }
  const warmed = normalizeTrendingResponse({ status: "warming", mode: "demo", books: [] });
  assert.equal(warmed.status, "warming");
  assert.equal(warmed.mode, "demo");
});

// INV-11 platform partitioning (populated witness per source + empty witness)
test("INV-11 books partition by declared source only", () => {
  const n = normalizeTrendingResponse({
    status: "ok", mode: "production", books: [
      book({ canonicalKey: "a", sources: ["reddit"], sourceCount: 1 }),
      book({ canonicalKey: "b", sources: ["tiktok"], sourceCount: 1 }),
      book({ canonicalKey: "c", sources: ["goodreads"], sourceCount: 1 }),
      book({ canonicalKey: "d", sources: ["reddit", "tiktok"], sourceCount: 2 }),
    ],
  });
  assert.deepEqual(n.phbookclub.map((b) => b.id), ["a", "d"]);
  assert.deepEqual(n.booktokph.map((b) => b.id), ["b", "d"]);
  assert.deepEqual(n.goodreads.map((b) => b.id), ["c"]);
  assert.equal(n.books.find((b) => b.id === "d").isConvergent, true);
  assert.equal(n.books.find((b) => b.id === "a").isConvergent, false);
});

// Historical class: snapshot movement with previous / without previous
test("snapshot movement derives deltas; first publish has null movement", () => {
  const scored = [
    { canonicalKey: "a", trendScore: 80 },
    { canonicalKey: "b", trendScore: 50 },
  ];
  const prev = { books: [{ canonicalKey: "a", trendScore: 70 }, { canonicalKey: "z", trendScore: 10 }] };
  const moved = addSnapshotMovement(scored, prev);
  assert.equal(moved[0].rank, 1);
  assert.equal(moved[0].previousTrendScore, 70);
  assert.equal(moved[0].scoreChange, 10);
  assert.equal(moved[0].previousRank, 1);
  assert.equal(moved[0].rankChange, 0);
  assert.equal(moved[1].previousTrendScore, null);
  assert.equal(moved[1].scoreChange, null);
  assert.equal(moved[1].previousRank, null);
  // Empty witnesses
  assert.deepEqual(addSnapshotMovement([], prev), []);
  assert.deepEqual(addSnapshotMovement(scored, null).map((b) => b.scoreChange), [null, null]);
  assert.deepEqual(addSnapshotMovement(scored, {}).map((b) => b.scoreChange), [null, null]);
});

// Historical class: replay idempotency — same observation collapses to one row
test("replay idempotency: duplicate observations collapse deterministically", () => {
  const rec = {
    title: "Trese", author: "Budjette Tan", signalType: "discussion_count",
    value: 12, unit: "comments", capturedAtUtc: "2026-08-27T00:15:00.000Z",
    providerRecordId: "t3_example", providerRecordedAtUtc: "2026-08-26T23:58:00.000Z",
  };
  const entries = [{ sourceName: "reddit", records: [rec, { ...rec }, { ...rec, providerRecordId: "t3_other" }] }];
  const rows = buildMentionRows("run-1", entries);
  assert.equal(rows.length, 2); // duplicate collapses, distinct provider id survives
  // Cross-run determinism: replaying the same observations yields identical keys.
  const replay = buildMentionRows("run-2", entries);
  assert.deepEqual(replay.map((r) => r.observation_key), rows.map((r) => r.observation_key));
  assert.deepEqual(buildMentionRows("run-1", []), []);
  assert.deepEqual(buildMentionRows("run-1", [{ sourceName: "reddit", records: [] }]), []);
});

// INV-3 witness: asserts the predicate `runIngestion` actually uses to gate
// publication (imported, not re-implemented, so a change to the real gate fails
// this test). Both directions pinned: partial blocks, complete allows.
test("INV-3 coverage predicate blocks partial runs and allows complete ones", () => {
  assert.equal(hasRequiredSourceCoverage(["reddit"], []), false, "no successful sources must not publish");
  assert.equal(hasRequiredSourceCoverage(["reddit"], ["tiktok"]), false, "wrong source must not publish");
  assert.equal(hasRequiredSourceCoverage(["reddit"], ["reddit"]), true, "required source present must publish");
  assert.equal(hasRequiredSourceCoverage(["reddit"], ["reddit", "tiktok"]), true, "extra sources keep coverage complete");
  assert.equal(hasRequiredSourceCoverage(["reddit", "tiktok"], ["reddit"]), false, "one missing required source blocks");
  // Vacuous-true hazard pinned: an empty required-sources list passes trivially,
  // which is exactly why runIngestion also requires scored.length > 0 before it
  // replaces trending:latest.
  assert.equal(hasRequiredSourceCoverage([], []), true, "empty requirement is vacuously true — publish gate must also require books");
});
