import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateDailySeries,
  clampSeriesDays,
  orderSeriesSources,
  seriesWindow,
} from "../core/dailySeries.js";
import { getDailySeriesRows } from "../repository/trendingRepository.js";

// Phase 8 (123): daily source_mentions aggregates by canonicalKey + source.
// Contract pinned here: UTC calendar-day buckets, dense zero-filled series
// (one entry per window day per source) when at least one valid capture
// falls inside the window, otherwise insufficient_history with no entries.
// Per-day value = mentions_24h of the day's last capture (max captured_at,
// then max id); trailing-24h snapshots are levels, never summed across days.

test("123 window: last N UTC calendar days including today, month boundary correct", () => {
  const now = new Date("2026-09-15T13:24:00.000Z");
  const win = seriesWindow(now, 7);
  assert.equal(win.days, 7);
  assert.deepEqual(win.dates, [
    "2026-09-09", "2026-09-10", "2026-09-11", "2026-09-12",
    "2026-09-13", "2026-09-14", "2026-09-15",
  ]);
  assert.equal(win.startIso, "2026-09-09T00:00:00.000Z");
  assert.equal(win.endExclusiveIso, "2026-09-16T00:00:00.000Z");

  const across = seriesWindow(new Date("2026-09-02T01:00:00.000Z"), 7);
  assert.equal(across.dates[0], "2026-08-27");
  assert.equal(across.dates.at(-1), "2026-09-02");
});

test("123 clamp: absent defaults 30, out-of-range clamps 7..30, non-numeric rejected", () => {
  assert.deepEqual(clampSeriesDays(undefined), { ok: true, days: 30 });
  assert.deepEqual(clampSeriesDays(null), { ok: true, days: 30 });
  assert.deepEqual(clampSeriesDays(""), { ok: true, days: 30 });
  assert.deepEqual(clampSeriesDays("3"), { ok: true, days: 7 });
  assert.deepEqual(clampSeriesDays(0), { ok: true, days: 7 });
  assert.deepEqual(clampSeriesDays("9999"), { ok: true, days: 30 });
  assert.deepEqual(clampSeriesDays("14"), { ok: true, days: 14 });
  assert.deepEqual(clampSeriesDays(14), { ok: true, days: 14 });
  assert.equal(clampSeriesDays("abc").ok, false);
  assert.equal(clampSeriesDays("14.5").ok, false);
  assert.equal(clampSeriesDays("-5").ok, false);
  assert.equal(clampSeriesDays(14.5).ok, false);
});

test("123 aggregate: dense zero-filled per-day per-source, last capture of day wins", () => {
  const win = seriesWindow(new Date("2026-09-15T13:00:00.000Z"), 7);
  const rows = [
    { id: 1, source: "tiktok", captured_at: "2026-09-14T10:00:00.000Z", mentions_24h: 100 },
    { id: 2, source: "tiktok", captured_at: "2026-09-14T22:00:00.000Z", mentions_24h: 140 },
    { id: 3, source: "reddit", captured_at: "2026-09-15T09:00:00.000Z", mentions_24h: 55 },
  ];
  const out = aggregateDailySeries(rows, win, ["tiktok", "reddit"]);
  assert.equal(out.status, "ok");
  assert.equal(out.series.length, 14);
  const at = (date, source) => out.series.find((e) => e.date === date && e.source === source);
  assert.equal(at("2026-09-14", "tiktok").mentions24h, 140);
  assert.equal(at("2026-09-14", "reddit").mentions24h, 0);
  assert.equal(at("2026-09-15", "reddit").mentions24h, 55);
  assert.equal(at("2026-09-09", "tiktok").mentions24h, 0);
  // Sorted by date asc, then platform source order (tiktok before reddit).
  assert.deepEqual(out.series[0], { date: "2026-09-09", source: "tiktok", mentions24h: 0 });
  assert.deepEqual(out.series[1], { date: "2026-09-09", source: "reddit", mentions24h: 0 });
});

test("123 aggregate: same-timestamp ties break on higher row id", () => {
  const win = seriesWindow(new Date("2026-09-15T13:00:00.000Z"), 7);
  const rows = [
    { id: 9, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 111 },
    { id: 4, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 222 },
  ];
  const out = aggregateDailySeries(rows, win, ["tiktok"]);
  assert.equal(out.series.find((e) => e.date === "2026-09-15").mentions24h, 111);
});

test("123 aggregate: no in-window captures -> insufficient_history, empty series (no fabricated zeros)", () => {
  const win = seriesWindow(new Date("2026-09-15T13:00:00.000Z"), 7);
  assert.deepEqual(aggregateDailySeries([], win, ["tiktok"]), { status: "insufficient_history", series: [] });
  const outside = [
    { id: 1, source: "tiktok", captured_at: "2026-08-01T10:00:00.000Z", mentions_24h: 100 },
    { id: 2, source: "tiktok", captured_at: "not-a-date", mentions_24h: 100 },
    { id: 3, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: -1 },
    { id: 4, source: "", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 5 },
    // Sol-loop S2: null mentions is not an observed zero (Number(null) === 0).
    { id: 5, source: "tiktok", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: null },
  ];
  assert.deepEqual(aggregateDailySeries(outside, win, ["tiktok"]), { status: "insufficient_history", series: [] });
});

test("123 sources: platform order first, unknown sources after, book sources union row sources", () => {
  assert.deepEqual(orderSeriesSources(["goodreads", "mastodon", "tiktok", "aardvark"]), ["tiktok", "goodreads", "aardvark", "mastodon"]);
  const win = seriesWindow(new Date("2026-09-15T13:00:00.000Z"), 7);
  const rows = [{ id: 1, source: "goodreads", captured_at: "2026-09-15T10:00:00.000Z", mentions_24h: 7 }];
  const out = aggregateDailySeries(rows, win, ["reddit"]);
  const sources = [...new Set(out.series.map((e) => e.source))];
  assert.deepEqual(sources, ["reddit", "goodreads"]);
});

function fakeRangeSupabase(allRows) {
  const queries = [];
  return {
    queries,
    from(table) {
      const calls = [];
      let range = null;
      const q = {
        table, calls,
        select(cols) { calls.push(["select", cols]); return q; },
        eq(k, v) { calls.push(["eq", k, v]); return q; },
        gte(k, v) { calls.push(["gte", k, v]); return q; },
        lt(k, v) { calls.push(["lt", k, v]); return q; },
        order(k, opts) { calls.push(["order", k, opts]); return q; },
        range(from, to) { range = [from, to]; calls.push(["range", from, to]); return q; },
        then(onF, onR) {
          const sorted = [...allRows].sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at) || a.id - b.id);
          const data = range ? sorted.slice(range[0], range[1] + 1) : sorted;
          return Promise.resolve({ data, error: null }).then(onF, onR);
        },
      };
      queries.push(q);
      return q;
    },
  };
}

test("123 repository: one ranged paginated query per book, index-ordered, empty key skips DB", async () => {
  const rows = Array.from({ length: 1505 }, (_, i) => ({
    id: i + 1, source: "tiktok",
    captured_at: new Date(Date.parse("2026-09-01T00:00:00.000Z") + i * 60_000).toISOString(),
    mentions_24h: i,
  }));
  const supabase = fakeRangeSupabase(rows);
  const out = await getDailySeriesRows(supabase, "fourth wing::rebecca yarros", {
    fromIso: "2026-09-09T00:00:00.000Z",
    toIsoExclusive: "2026-09-16T00:00:00.000Z",
  });
  assert.equal(out.length, 1505);
  const [q] = supabase.queries;
  assert.equal(q.table, "source_mentions");
  assert.deepEqual(q.calls.slice(0, 5), [
    ["select", "source, captured_at, mentions_24h, id"],
    ["eq", "canonical_key", "fourth wing::rebecca yarros"],
    ["gte", "captured_at", "2026-09-09T00:00:00.000Z"],
    ["lt", "captured_at", "2026-09-16T00:00:00.000Z"],
    ["order", "captured_at", { ascending: true }],
  ]);
  assert.deepEqual(q.calls[5], ["order", "id", { ascending: true }]);
  assert.deepEqual(
    supabase.queries.flatMap((query) => query.calls.filter(([op]) => op === "range")),
    [["range", 0, 999], ["range", 1000, 1999]],
  );
  const fresh = fakeRangeSupabase([]);
  assert.deepEqual(await getDailySeriesRows(fresh, "", { fromIso: "x", toIsoExclusive: "y" }), []);
  assert.equal(fresh.queries.length, 0);
});
