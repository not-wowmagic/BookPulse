import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import VelocityMap from "./VelocityMap.svelte";
import { normalizeTrendingResponse } from "$lib/trending-api";
import type { TrendingBook } from "$lib/trending-types";

// Sol-loop S1 (160): the footer must qualify the superlative to BookTokPH.
// `rank` is the global score-sorted index, so the top BookTokPH book is
// usually not overall #1 (the demo fixture masks this: Fourth Wing is both).
function tiktokTop(rank: number): TrendingBook {
  const normalized = normalizeTrendingResponse({
    status: "ok",
    mode: "production",
    books: [
      {
        canonicalKey: "some tiktok book::some author",
        title: "Some TikTok Book",
        author: "Some Author",
        coverUrl: null,
        coverStatus: "missing",
        publishedYear: null,
        genre: null,
        vibe: null,
        isPHAuthor: false,
        isTrending: false,
        firstSeenBySource: null,
        buySearchUrls: { shopee: "https://shopee.ph/search?keyword=x", lazada: "https://www.lazada.com.ph/catalog/?q=x", fullyBooked: "https://www.fullybookedonline.com/search?q=x" },
        mentions24h: 1200,
        trendScore: 90,
        sourceCount: 1,
        sources: ["tiktok"],
        lastSeenAtUtc: "2026-12-13T00:00:00.000Z",
        metadata: { sourceBreakdown: { tiktok: 1200 } },
        rank,
        previousTrendScore: null,
        scoreChange: 5,
        previousRank: null,
        rankChange: null,
      },
    ],
  });
  return normalized.booktokph[0];
}

describe("VelocityMap", () => {
  it("160: qualifies the superlative to BookTokPH when the global rank is not 1", () => {
    render(VelocityMap, { props: { primary: tiktokTop(8) } });
    expect(
      screen.getByText("Highest BookTokPH trend score in the current snapshot. Rank #8 overall."),
    ).toBeTruthy();
  });

  it("160: empty state scopes the claim to what is presented", () => {
    render(VelocityMap, { props: { primary: undefined } });
    expect(screen.getByText("No BookTokPH titles to show right now.")).toBeTruthy();
  });
});
