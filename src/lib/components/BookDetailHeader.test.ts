import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookDetailHeader from "./BookDetailHeader.svelte";
import type { TrendingBookPayload } from "$lib/book-detail-types";

function book(overrides: Partial<TrendingBookPayload> = {}): TrendingBookPayload {
  return {
    canonicalKey: "trese::budjette tan",
    title: "Trese",
    author: "Budjette Tan",
    coverUrl: null,
    coverStatus: "unresolved",
    publishedYear: 2018,
    genre: "Fantasy fiction",
    isPHAuthor: true,
    isTrending: true,
    firstSeenBySource: { reddit: "2026-01-01T00:00:00.000Z" },
    vibe: "Fantasy",
    buySearchUrls: {
      shopee: "https://shopee.ph/search?keyword=Trese%20Budjette%20Tan",
      lazada: "https://www.lazada.com.ph/catalog/?q=Trese%20Budjette%20Tan",
      fullyBooked: "https://www.fullybookedonline.com/search?q=Trese%20Budjette%20Tan",
    },
    mentions24h: 1550,
    trendScore: 25,
    sourceCount: 1,
    sources: ["reddit"],
    lastSeenAtUtc: "2026-12-13T00:00:00.000Z",
    metadata: { sourceBreakdown: { reddit: 1550 } },
    rank: 8,
    previousTrendScore: 20,
    scoreChange: 5,
    previousRank: 10,
    rankChange: 2,
    ...overrides,
  };
}

describe("BookDetailHeader", () => {
  it("128: renders title, author, real genre/vibe, year, PH and Trending markers", () => {
    render(BookDetailHeader, { props: { book: book(), mode: "production" } });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Trese");
    expect(screen.getByText(/by Budjette Tan/)).toBeTruthy();
    const sectionText = screen.getByRole("heading", { level: 1 }).closest("section")?.textContent ?? "";
    expect(sectionText).toContain("2018");
    expect(sectionText).toContain("Fantasy fiction");
    expect(sectionText).toContain("Fantasy");
    expect(screen.getByText(/PH author/)).toBeTruthy();
    expect(screen.getByText(/Trending/)).toBeTruthy();
    expect(screen.getByText(/r\/phbookclub/)).toBeTruthy();
  });

  it("128: hides genre/vibe/PH/Trending when payload values are null or false", () => {
    render(BookDetailHeader, {
      props: {
        book: book({ genre: null, vibe: null, isPHAuthor: false, isTrending: false }),
        mode: "production",
      },
    });
    expect(screen.queryByText(/PH author/)).toBeNull();
    expect(screen.queryByText(/Trending/)).toBeNull();
    expect(screen.queryByText(/Fantasy fiction/)).toBeNull();
  });

  it("128: retailer links come only from buySearchUrls https values, never '#'", () => {
    render(BookDetailHeader, { props: { book: book(), mode: "production" } });
    const group = screen.getByRole("group");
    const links = group.querySelectorAll("a");
    expect(links).toHaveLength(3);
    for (const link of links) {
      expect(link.getAttribute("href")?.startsWith("https://")).toBe(true);
      expect(link.getAttribute("href")).not.toBe("#");
      expect(link.className).toContain("min-h-11");
    }
    expect(group.getAttribute("aria-label")).toContain("Trese");
  });

  it("labels demo mode so synthetic detail data is never mistaken for live", () => {
    render(BookDetailHeader, { props: { book: book(), mode: "demo" } });
    expect(screen.getByText(/Demo data/)).toBeTruthy();
  });
});
