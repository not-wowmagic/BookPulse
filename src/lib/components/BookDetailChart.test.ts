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
    // Legend text plus (132) the hidden table header both carry the labels.
    expect(screen.getAllByText("BookTokPH").length).toBeGreaterThan(0);
    expect(screen.getAllByText("r/phbookclub").length).toBeGreaterThan(0);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Trese");
    // Axis labels carry the small-screen scale/thinning hooks (app.css).
    expect(container.querySelectorAll(".chart-axis-text").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".chart-x-odd").length).toBe(3);
    expect(container.querySelectorAll(".chart-x-even").length).toBe(4);
  });

  it("131: the 30-day toggle slices the fetched series without refetching", async () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    await fireEvent.click(screen.getByRole("button", { name: "30 days" }));
    expect(container.querySelectorAll("svg rect")).toHaveLength(60);
    expect(screen.getByRole("button", { name: "30 days" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("132: aria-label summarizes window + peak from the plotted values", () => {
    render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    const label = screen.getByRole("img").getAttribute("aria-label") ?? "";
    // Last 7 days are Dec 24..30 (day index 23..29): tiktok peak 3000 on Dec 30.
    expect(label).toContain("Dec 24");
    expect(label).toContain("Dec 30");
    expect(label).toContain("3,000");
    expect(label).toContain("BookTokPH");
  });

  it("132: visually-hidden semantic table carries every plotted day/source/value", async () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")?.textContent).toContain("Trese");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(7);
    expect(table.querySelectorAll("thead th")).toHaveLength(3);
    expect(container.querySelector(".sr-only table")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "30 days" }));
    expect(screen.getByRole("table").querySelectorAll("tbody tr")).toHaveLength(30);
  });

  it("133: insufficient_history shows the honest notice, never an empty chart frame", () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(30), seriesStatus: "insufficient_history", seriesDays: 30, bookTitle: "Trese" },
    });
    expect(screen.getByText(/Fewer than 7 days of Trese/)).toBeTruthy();
    expect(container.querySelectorAll("svg rect")).toHaveLength(0);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/Last 7 days shown/)).toBeNull();
    expect(screen.queryByRole("button", { name: "30 days" })).toBeNull();
  });

  it("133: a series shorter than the requested window is insufficient too", () => {
    const { container } = render(BookDetailChart, {
      props: { series: points(5), seriesStatus: "ok", seriesDays: 30, bookTitle: "Trese" },
    });
    expect(screen.getByText(/Fewer than 7 days/)).toBeTruthy();
    expect(container.querySelectorAll("svg rect")).toHaveLength(0);
  });

  it("131: no 30-day toggle when only a 7-day window was fetched", () => {
    render(BookDetailChart, {
      props: { series: points(7), seriesStatus: "ok", seriesDays: 7, bookTitle: "Trese" },
    });
    expect(screen.queryByRole("button", { name: "30 days" })).toBeNull();
    expect(screen.getByRole("button", { name: "7 days" })).toBeTruthy();
  });
});
