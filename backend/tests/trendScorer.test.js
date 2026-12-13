import test from "node:test";
import assert from "node:assert/strict";
import { computeTrendScore, scoreBooks } from "../core/trendScorer.js";

test("computeTrendScore is deterministic for same input", () => {
  const input = {
    mentions24h: 1000,
    sourceCount: 3,
    confidence: 0.9,
    lastSeenAtUtc: "2026-04-05T08:00:00.000Z",
  };

  const context = {
    maxMentions: 1000,
    maxSources: 3,
    nowUtc: new Date("2026-04-05T09:00:00.000Z"),
  };

  const first = computeTrendScore(input, context);
  const second = computeTrendScore(input, context);
  assert.equal(first, second);
});

test("scoreBooks sorts by deterministic trend score descending", () => {
  const list = [
    {
      canonicalKey: "a",
      title: "Book A",
      author: "Author A",
      mentions24h: 100,
      sourceCount: 1,
      confidence: 0.7,
      lastSeenAtUtc: "2026-04-05T00:00:00.000Z",
    },
    {
      canonicalKey: "b",
      title: "Book B",
      author: "Author B",
      mentions24h: 1000,
      sourceCount: 3,
      confidence: 0.95,
      lastSeenAtUtc: "2026-04-05T08:30:00.000Z",
    },
  ];

  const result = scoreBooks(list, {
    nowUtc: new Date("2026-04-05T09:00:00.000Z"),
  });

  assert.equal(result.length, 2);
  assert.equal(result[0].canonicalKey, "b");
  assert.ok(result[0].trendScore >= result[1].trendScore);
});

// Table tests (067): expected scores derived by hand from the documented
// weights (mentions .65 / sources .20 / confidence .15, recency bands
// <=1h x1, <=6h x.95, <=24h x.85, else x.7, missing x.8). Cases use a
// saturated signal (weighted = 1) so recency literals are exact integers.
test("computeTrendScore recency bands and boundaries", () => {
  const now = new Date("2026-04-05T09:00:00.000Z");
  const cases = [
    ["2026-04-05T08:30:00.000Z", 100], // 0.5h fresh
    ["2026-04-05T08:00:00.000Z", 100], // exactly 1h (<=1 band)
    ["2026-04-05T06:00:00.000Z", 95], // 3h
    ["2026-04-05T03:00:00.000Z", 95], // exactly 6h (<=6 band)
    ["2026-04-04T21:00:00.000Z", 85], // 12h
    ["2026-04-04T09:00:00.000Z", 85], // exactly 24h (<=24 band)
    ["2026-04-04T08:00:00.000Z", 70], // 25h -> fallback band
    [null, 80], // missing lastSeen -> 0.8
    [undefined, 80],
  ];
  for (const [lastSeenAtUtc, expected] of cases) {
    const score = computeTrendScore(
      { mentions24h: 1000, sourceCount: 1, confidence: 1, lastSeenAtUtc },
      { maxMentions: 1000, maxSources: 1, nowUtc: now },
    );
    assert.equal(score, expected, `lastSeen=${lastSeenAtUtc}`);
  }
});

test("computeTrendScore source-count signal and confidence clamping", () => {
  const now = new Date("2026-04-05T09:00:00.000Z");
  const fresh = "2026-04-05T09:00:00.000Z";
  // mentions signal .5*.65=.325. confidence 0 is falsy, so the scorer's
  // `confidence || 0.85` default applies (.85 -> .1275) — pinned as-is.
  // 1 of 4 sources: .325 + .2*.25 + .1275 = .5025 -> 50. 4 of 4: .6525 -> 65.
  const oneSource = computeTrendScore(
    { mentions24h: 500, sourceCount: 1, confidence: 0, lastSeenAtUtc: fresh },
    { maxMentions: 1000, maxSources: 4, nowUtc: now },
  );
  const fourSources = computeTrendScore(
    { mentions24h: 500, sourceCount: 4, confidence: 0, lastSeenAtUtc: fresh },
    { maxMentions: 1000, maxSources: 4, nowUtc: now },
  );
  assert.equal(oneSource, 50);
  assert.equal(fourSources, 65);
  // confidence above 1 clamps to 1: zero signals + .15 -> 15.
  assert.equal(computeTrendScore(
    { mentions24h: 0, sourceCount: 0, confidence: 2, lastSeenAtUtc: fresh },
    { maxMentions: 1000, maxSources: 1, nowUtc: now },
  ), 15);
  // sources array length stands in for sourceCount when omitted.
  assert.equal(computeTrendScore(
    { mentions24h: 1000, sources: ["tiktok", "reddit"], confidence: 1, lastSeenAtUtc: fresh },
    { maxMentions: 1000, maxSources: 2, nowUtc: now },
  ), 100);
});

test("scoreBooks breaks score ties by mentions descending", () => {
  const now = new Date("2026-04-05T09:00:00.000Z");
  // P: saturated signal x .7 (25h old) = 70. Q: mentions 729/1000 ->
  // weighted .82385 x .85 (12h old) = 70.03 -> rounds to 70. Equal scores,
  // P must win the tie on mentions (1000 > 729) despite being listed second.
  const result = scoreBooks([
    { canonicalKey: "q", mentions24h: 729, sourceCount: 1, confidence: 1, lastSeenAtUtc: "2026-04-04T21:00:00.000Z" },
    { canonicalKey: "p", mentions24h: 1000, sourceCount: 1, confidence: 1, lastSeenAtUtc: "2026-04-04T08:00:00.000Z" },
  ], { nowUtc: now });
  assert.deepEqual(result.map((b) => b.trendScore), [70, 70]);
  assert.deepEqual(result.map((b) => b.canonicalKey), ["p", "q"]);
});

test("scoreBooks handles empty and non-array input", () => {
  assert.deepEqual(scoreBooks([], { nowUtc: new Date() }), []);
  assert.deepEqual(scoreBooks(null), []);
  assert.deepEqual(scoreBooks(undefined), []);
});
