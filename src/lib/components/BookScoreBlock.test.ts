import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookScoreBlock from "./BookScoreBlock.svelte";
import type { TrendingBookPayload } from "$lib/book-detail-types";

function book(overrides: Partial<TrendingBookPayload> = {}): TrendingBookPayload {
  return {
    canonicalKey: "trese::budjette tan",
    title: "Trese",
    author: "Budjette Tan",
    coverUrl: null,
    coverStatus: "unresolved",
    publishedYear: 2018,
    genre: null,
    isPHAuthor: true,
    isTrending: false,
    firstSeenBySource: null,
    vibe: null,
    buySearchUrls: { shopee: "https://shopee.ph/search?keyword=x", lazada: "https://www.lazada.com.ph/catalog/?q=x", fullyBooked: "https://www.fullybookedonline.com/search?q=x" },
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

describe("BookScoreBlock", () => {
  it("129: shows score, previous, signed change, rank and signed rank change (positive = climbed)", () => {
    render(BookScoreBlock, { props: { book: book() } });
    const text = screen.getByRole("region", { name: "Trend score details" }).textContent ?? "";
    expect(text).toContain("25");
    expect(text).toContain("+5");
    expect(text).toContain("#8");
    expect(text).toContain("+2");
    expect(text).toContain("1.6K");
  });

  it("129: negative deltas keep their minus sign", () => {
    render(BookScoreBlock, { props: { book: book({ scoreChange: -3, rankChange: -1 }) } });
    const text = screen.getByRole("region", { name: "Trend score details" }).textContent ?? "";
    expect(text).toContain("-3");
    expect(text).toContain("-1");
  });

  it("129: null previous/change fields keep fixed dash slots (no invented values, no shift)", () => {
    render(BookScoreBlock, {
      props: {
        book: book({ previousTrendScore: null, scoreChange: null, previousRank: null, rankChange: null }),
      },
    });
    const text = screen.getByRole("region", { name: "Trend score details" }).textContent ?? "";
    // previous score, score change, previous rank, rank change
    expect(text.split("—")).toHaveLength(5);
    expect(text).toContain("25");
    expect(text).toContain("#8");
  });
});
