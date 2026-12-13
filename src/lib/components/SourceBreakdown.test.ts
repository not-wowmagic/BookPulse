import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import SourceBreakdown from "./SourceBreakdown.svelte";
import { sortedBreakdownEntries } from "$lib/book-detail-types";

describe("sortedBreakdownEntries", () => {
  it("130: sorts largest first, platform order breaks ties, invalid dropped", () => {
    const entries = sortedBreakdownEntries({ goodreads: 10, tiktok: 30, reddit: 10, bad: -1 });
    expect(entries.map((e) => e.source)).toEqual(["tiktok", "reddit", "goodreads"]);
    expect(entries[0].label).toBe("BookTokPH");
  });

  it("130: null/undefined/empty yields no rows", () => {
    expect(sortedBreakdownEntries(null)).toEqual([]);
    expect(sortedBreakdownEntries(undefined)).toEqual([]);
    expect(sortedBreakdownEntries({})).toEqual([]);
  });
});

describe("SourceBreakdown", () => {
  it("130: renders proportional bars with accessible labels from the real field", () => {
    render(SourceBreakdown, { props: { breakdown: { tiktok: 48200, goodreads: 3500 } } });
    expect(screen.getByRole("heading", { name: "Mentions by source" })).toBeTruthy();
    const bar = screen.getByRole("img", { name: "BookTokPH: 48,200 mentions" });
    expect(bar.querySelector("span")?.getAttribute("style")).toContain("width: 100%");
    const small = screen.getByRole("img", { name: "Goodreads: 3,500 mentions" });
    expect(small.querySelector("span")?.getAttribute("style")).toContain("width: 7%");
    expect(screen.getByText("48,200")).toBeTruthy();
  });

  it("130: hides the whole section when sourceBreakdown is null", () => {
    const { container } = render(SourceBreakdown, { props: { breakdown: null } });
    expect(container.textContent).toBe("");
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
