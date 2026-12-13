import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import TrendingBoard from "./TrendingBoard.svelte";
import { normalizeTrendingResponse } from "$lib/trending-api";
import { loadDemoFixture } from "$lib/testing/fixture";

const normalized = normalizeTrendingResponse(loadDemoFixture());

type BoardProps = {
  booktokph: typeof normalized.booktokph;
  phbookclub: typeof normalized.phbookclub;
  goodreads: typeof normalized.goodreads;
  status: string;
  mode: string;
  error: string | null;
  activeVibeFilter: string;
  setActiveVibeFilter: (filter: string) => void;
};

function renderBoard(overrides: Partial<BoardProps> = {}) {
  return render(TrendingBoard, {
    props: {
      booktokph: normalized.booktokph,
      phbookclub: normalized.phbookclub,
      goodreads: normalized.goodreads,
      status: normalized.status,
      mode: normalized.mode,
      error: null,
      activeVibeFilter: "all",
      setActiveVibeFilter: () => {},
      ...overrides,
    },
  });
}

describe("TrendingBoard", () => {
  it("renders three platform boards with their own stat labels", () => {
    renderBoard();
    expect(screen.getByRole("table", { name: "BookTokPH trending books" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "r/phbookclub trending books" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "Goodreads trending books" })).toBeTruthy();
    expect(screen.getByText("Mentions")).toBeTruthy();
    expect(screen.getByText("Discussions")).toBeTruthy();
    expect(screen.getAllByText("Reviews").length).toBeGreaterThan(0);
  });

  it("renders one row per book per board (12 rows), CROSSOVER on every board the book sits on", () => {
    renderBoard();
    expect(screen.getAllByRole("rowgroup")).toHaveLength(3);
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(12);
    // Fourth Wing is on BookTokPH and Goodreads, so both rows carry the badge.
    expect(rows.filter((row) => /CROSSOVER/.test(row.textContent ?? ""))).toHaveLength(2);
  });

  it("shows the demo banner and status copy exactly as legacy", () => {
    renderBoard({ status: "stale", mode: "demo" });
    const banner = screen.getByRole("status");
    expect(banner.textContent).toContain("DEMO DATA");
    expect(banner.textContent).toContain(
      "Showing the latest known-good snapshot while fresh data is unavailable.",
    );
  });

  it("shows the error message in the banner when status is error", () => {
    renderBoard({ status: "error", mode: "production", error: "Trending API returned 500" });
    expect(screen.getByRole("status").textContent).toContain("Trending API returned 500");
  });

  it("filters every board to convergent books when the filter is active", () => {
    renderBoard({
      activeVibeFilter: "convergent",
      booktokph: normalized.booktokph.filter((b) => b.isConvergent),
      phbookclub: normalized.phbookclub.filter((b) => b.isConvergent),
      goodreads: normalized.goodreads.filter((b) => b.isConvergent),
    });
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    // Fourth Wing is the only convergent book, on BookTokPH and Goodreads.
    expect(rows).toHaveLength(2);
    expect(screen.getAllByText("No books match the current filter.")).toHaveLength(1);
  });
});
