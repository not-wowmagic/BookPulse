import { describe, expect, it } from "vitest";
import { normalizeTrendingResponse } from "./trending-api";
import { loadDemoFixture } from "./testing/fixture";
import type { TrendingEnvelope } from "./trending-types";

// Single source of truth: the frozen demo response captured at commit 005.
const fixture = loadDemoFixture() as TrendingEnvelope;

// Keep this list identical to TrendingBookPayload in trending-types.ts.
const PAYLOAD_BOOK_FIELDS = [
  "author",
  "buySearchUrls",
  "canonicalKey",
  "coverStatus",
  "coverUrl",
  "firstSeenBySource",
  "genre",
  "isPHAuthor",
  "isTrending",
  "lastSeenAtUtc",
  "mentions24h",
  "metadata",
  "previousRank",
  "previousTrendScore",
  "publishedYear",
  "rank",
  "rankChange",
  "scoreChange",
  "sourceCount",
  "sources",
  "title",
  "trendScore",
  "vibe",
];

// Legacy sources -> display labels, relabelled by the normalizer.
const DISPLAY_SOURCES: Record<string, string> = {
  tiktok: "TikTok",
  reddit: "Reddit",
  goodreads: "Goodreads",
};

describe("frozen trending fixture parses losslessly", () => {
  const normalized = normalizeTrendingResponse(fixture);

  it("keeps every envelope field", () => {
    expect(normalized.status).toBe(fixture.status);
    expect(normalized.mode).toBe(fixture.mode);
    expect(normalized.generatedAtUtc).toBe(fixture.generatedAtUtc);
    expect(normalized.lastUpdatedPht).toBe(fixture.lastUpdatedPht);
    expect(normalized.message).toBeNull();
  });

  it("keeps all 11 books with the exact payload field set and values", () => {
    expect(normalized.books).toHaveLength(11);
    normalized.books.forEach((book, index) => {
      const source = fixture.books[index];
      expect(Object.keys(source).sort()).toEqual(PAYLOAD_BOOK_FIELDS);
      expect(book.canonicalKey).toBe(source.canonicalKey);
      expect(book.title).toBe(source.title);
      expect(book.author).toBe(source.author);
      expect(book.coverUrl).toBe(source.coverUrl);
      expect(book.coverStatus).toBe(source.coverStatus);
      expect(book.publishedYear).toBe(source.publishedYear);
      expect(book.lastSeenAtUtc).toBe(source.lastSeenAtUtc);
      expect(book.trendScore).toBe(source.trendScore);
      expect(book.sourceCount).toBe(source.sourceCount);
      expect(book.rank).toBe(source.rank);
      expect(book.previousTrendScore).toBe(source.previousTrendScore);
      expect(book.previousRank).toBe(source.previousRank);
      expect(book.rankChange).toBe(source.rankChange);
      // Phase 7 honest fields parse losslessly too.
      expect(book.genre).toBe(source.genre);
      expect(book.isPHAuthor).toBe(source.isPHAuthor);
      expect(book.isTrending).toBe(source.isTrending);
      expect(book.firstSeenBySource).toEqual(source.firstSeenBySource);
      expect(book.vibe).toBe(source.vibe);
      expect(book.buySearchUrls).toEqual(source.buySearchUrls);
      expect(book.metadata).toEqual(source.metadata);
      expect(book.sources).toEqual(source.sources.map((entry) => DISPLAY_SOURCES[entry]));
    });
  });

  it("derives id/mentions/platformCount/isConvergent per legacy rules", () => {
    const fourthWing = normalized.books.find((book) => book.canonicalKey === "fourth wing::rebecca yarros");
    expect(fourthWing).toBeDefined();
    expect(fourthWing?.id).toBe("fourth wing::rebecca yarros");
    expect(fourthWing?.mentions).toBe(51700);
    expect(fourthWing?.platformCount).toBe(2);
    expect(fourthWing?.isConvergent).toBe(true);
    expect(fourthWing?.sources).toEqual(["TikTok", "Goodreads"]);
    expect(normalized.books.filter((book) => book.isConvergent)).toHaveLength(1);
  });

  it("splits per-platform buckets 4/4/4 (Fourth Wing is on two boards)", () => {
    expect(normalized.books).toHaveLength(11);
    expect(normalized.booktokph).toHaveLength(4);
    expect(normalized.phbookclub).toHaveLength(4);
    expect(normalized.goodreads).toHaveLength(4);
    expect(normalized.booktokph.map((book) => book.rank)).toEqual([1, 2, 3, 4]);
    expect(normalized.phbookclub.map((book) => book.rank)).toEqual([8, 9, 10, 11]);
    expect(normalized.goodreads.map((book) => book.rank)).toEqual([1, 5, 6, 7]);
  });
});

describe("normalizer degrades like legacy on odd payloads", () => {
  // Relocated from backend/tests/trendingContract.test.js at the cutover (098):
  // the same synthetic contract response is normalized here, where the module
  // actually lives now.
  it("normalizes the backend contract response (trese, 2 sources)", () => {
    const result = normalizeTrendingResponse({
      status: "stale",
      mode: "demo",
      books: [
        {
          canonicalKey: "trese",
          title: "Trese",
          mentions24h: 12,
          sourceCount: 2,
          sources: ["reddit", "tiktok"],
        } as never,
      ],
    });
    expect(result.status).toBe("stale");
    expect(result.books[0].id).toBe("trese");
    expect(result.books[0].mentions).toBe(12);
    expect(result.books[0].isConvergent).toBe(true);
    expect(result.booktokph).toHaveLength(1);
    expect(result.phbookclub).toHaveLength(1);
  });

  it("empty payload -> error/empty arrays", () => {
    const result = normalizeTrendingResponse({});
    expect(result.status).toBe("error");
    expect(result.mode).toBe("production");
    expect(result.books).toEqual([]);
    expect(result.message).toBeNull();
  });

  it("unknown source keys pass through but join no board", () => {
    const result = normalizeTrendingResponse({
      status: "ok",
      books: [
        {
          canonicalKey: "x::y",
          sources: ["tiktok", "nyt"],
          mentions24h: 0,
          sourceCount: 0,
        } as never,
      ],
    });
    expect(result.books[0].sources).toEqual(["TikTok", "nyt"]);
    expect(result.books[0].mentions).toBe(0);
    expect(result.books[0].platformCount).toBe(2);
    expect(result.booktokph).toHaveLength(1);
    expect(result.phbookclub).toHaveLength(0);
    expect(result.goodreads).toHaveLength(0);
  });
});
