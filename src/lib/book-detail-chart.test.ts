import { describe, expect, it } from "vitest";
import { formatChartDate, shapeDailySeries } from "./book-detail-chart";
import type { SeriesPoint } from "./book-detail-types";

function points(days: number, sources: string[], value: (day: number, source: string) => number): SeriesPoint[] {
  const rows: SeriesPoint[] = [];
  for (let d = 0; d < days; d += 1) {
    for (const source of sources) {
      rows.push({ date: `2026-12-${String(d + 1).padStart(2, "0")}`, source, mentions24h: value(d, source) });
    }
  }
  return rows;
}

describe("shapeDailySeries", () => {
  it("131: shapes a dense window into date x source matrix, source order tracked-first", () => {
    const shaped = shapeDailySeries(
      points(7, ["reddit", "tiktok"], (d, s) => (s === "tiktok" ? (d + 1) * 10 : 5)),
      "ok",
      7,
    );
    expect(shaped.insufficient).toBe(false);
    expect(shaped.dates).toHaveLength(7);
    expect(shaped.sources.map((s) => s.source)).toEqual(["tiktok", "reddit"]);
    expect(shaped.values[0]).toEqual([10, 5]);
    expect(shaped.values[6]).toEqual([70, 5]);
    expect(shaped.maxValue).toBe(70);
  });

  it("131: window slices the LAST N days of a 30-day series (real points only)", () => {
    const shaped = shapeDailySeries(points(30, ["tiktok"], (d) => d + 1), "ok", 7);
    expect(shaped.dates).toHaveLength(7);
    expect(shaped.dates[0]).toBe("2026-12-24");
    expect(shaped.values[0]).toEqual([24]);
    expect(shaped.values[6]).toEqual([30]);
    expect(shaped.totalDays).toBe(30);
  });

  it("131/133: insufficient_history status is insufficient even with rows present", () => {
    const shaped = shapeDailySeries(points(7, ["tiktok"], () => 3), "insufficient_history", 7);
    expect(shaped.insufficient).toBe(true);
  });

  it("131/133: fewer observed days than the window is insufficient, never padded", () => {
    const shaped = shapeDailySeries(points(5, ["tiktok"], () => 3), "ok", 7);
    expect(shaped.insufficient).toBe(true);
    expect(shaped.totalDays).toBe(5);
  });

  it("131: empty series is insufficient", () => {
    expect(shapeDailySeries([], "ok", 7).insufficient).toBe(true);
  });

  it("131: invalid rows are dropped, missing source-day cells read as zero within observed dates", () => {
    const rows = points(7, ["tiktok"], () => 10);
    rows.push({ date: "2026-12-01", source: "tiktok", mentions24h: -5 });
    rows.push({ date: "2026-12-02", source: "reddit", mentions24h: Number.NaN });
    const shaped = shapeDailySeries(rows, "ok", 7);
    expect(shaped.insufficient).toBe(false);
    expect(shaped.sources.map((s) => s.source)).toEqual(["tiktok"]);
    expect(shaped.maxValue).toBe(10);
  });
});

describe("formatChartDate", () => {
  it("formats YYYY-MM-DD as a short axis label without timezone drift", () => {
    expect(formatChartDate("2026-12-03")).toBe("Dec 3");
    expect(formatChartDate("2026-01-31")).toBe("Jan 31");
    expect(formatChartDate("not-a-date")).toBe("not-a-date");
  });
});
