import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookDetailChart from "./BookDetailChart.svelte";
import type { SeriesPoint } from "$lib/book-detail-types";

function points(days: number): SeriesPoint[] {
  const rows: SeriesPoint[] = [];
  for (let d = 0; d < days; d += 1) {
    const date = `2026-12-${String(d + 1).padStart(2, "0")}`;
    rows.push({ date, source: "tiktok", mentions24h: (d + 1) * 100 });
    rows.push({ date, source: "reddit", mentions24h: 50 });
  }
  return rows;
}

describe("BookDetailChart", () => {
  it("131: renders grouped bars (one rect per source-day) with legend labels, not color alone", () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    // Default window is the last 7 days: 7 dates x 2 sources.
    expect(container.querySelectorAll("svg rect")).toHaveLength(14);
    expect(screen.getByText("BookTokPH")).toBeTruthy();
    expect(screen.getByText("r/phbookclub")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Trese");
  });

  it("131: the 30-day toggle slices the fetched series without refetching", async () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    await fireEvent.click(screen.getByRole("button", { name: "30 days" }));
    expect(container.querySelectorAll("svg rect")).toHaveLength(60);
    expect(screen.getByRole("button", { name: "30 days" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("131: no 30-day toggle when only a 7-day window was fetched", () => {
    render(BookDetailChart, {
      props: { series: points(7), seriesStatus: "ok", seriesDays: 7, bookTitle: "Trese" },
    });
    expect(screen.queryByRole("button", { name: "30 days" })).toBeNull();
    expect(screen.getByRole("button", { name: "7 days" })).toBeTruthy();
  });
});
