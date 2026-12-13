import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBookData, POLL_INTERVAL_MS } from "./book-data.svelte";
import type { NormalizedTrending, TrendingBook } from "./trending-types";

function book(partial: Partial<TrendingBook>): TrendingBook {
  return {
    id: "k",
    canonicalKey: "k",
    title: "T",
    author: "A",
    coverUrl: null,
    coverStatus: "missing",
    publishedYear: null,
    genre: null,
    isPHAuthor: false,
    isTrending: false,
    firstSeenBySource: null,
    vibe: null,
    buySearchUrls: {
      shopee: "https://shopee.ph/search?keyword=T%20A",
      lazada: "https://www.lazada.com.ph/catalog/?q=T%20A",
      fullyBooked: "https://www.fullybookedonline.com/search?q=T%20A",
    },
    mentions24h: 1,
    mentions: 1,
    trendScore: 50,
    sourceCount: 1,
    platformCount: 1,
    isConvergent: false,
    sources: ["TikTok"],
    lastSeenAtUtc: "2026-08-27T00:00:00.000Z",
    metadata: { sourceBreakdown: { tiktok: 1 } },
    rank: 1,
    previousTrendScore: null,
    scoreChange: null,
    previousRank: null,
    rankChange: null,
    ...partial,
  };
}

function feed(partial: Partial<NormalizedTrending> = {}): NormalizedTrending {
  const books = partial.books ?? [book({ id: "a" })];
  return {
    status: "ok",
    mode: "production",
    generatedAtUtc: "2026-08-27T00:00:00.000Z",
    lastUpdatedPht: "Aug 27, 2026, 8:00:00 AM GMT+8",
    message: null,
    books,
    booktokph: books,
    phbookclub: [],
    goodreads: [],
    ...partial,
  };
}

describe("book data polling store (legacy useBookData semantics)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts in loading, polls at 60s, and stops after cleanup", async () => {
    const fetchTrending = vi.fn().mockResolvedValue(feed());
    const store = createBookData({ fetchTrending });

    expect(store.status).toBe("loading");
    expect(store.mode).toBe("production");
    expect(store.lastUpdated).toBeNull();

    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchTrending).toHaveBeenCalledTimes(1);
    expect(store.status).toBe("ok");
    expect(store.lastUpdated?.toISOString()).toBe("2026-08-27T00:00:00.000Z");

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS - 1);
    expect(fetchTrending).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchTrending).toHaveBeenCalledTimes(2);

    stop();
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);
    expect(fetchTrending).toHaveBeenCalledTimes(2);
  });

  it("aborts the request signal on unmount", async () => {
    const signals: (AbortSignal | undefined)[] = [];
    const fetchTrending = vi.fn().mockImplementation(async ({ signal }: { signal?: AbortSignal }) => {
      signals.push(signal);
      return feed();
    });
    const store = createBookData({ fetchTrending });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);

    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);
    stop();
    expect(signals[0]?.aborted).toBe(true);
  });

  it("keeps the last good snapshot and flags stale when a later poll fails", async () => {
    const fetchTrending = vi
      .fn()
      .mockResolvedValueOnce(feed({ books: [book({ id: "good" })] }))
      .mockRejectedValueOnce(new Error("network down"));
    const store = createBookData({ fetchTrending });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.status).toBe("ok");
    expect(store.fullFeed.map((b) => b.id)).toEqual(["good"]);

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
    expect(store.status).toBe("stale");
    expect(store.error).toBe("network down");
    expect(store.fullFeed.map((b) => b.id)).toEqual(["good"]);
    expect(store.lastUpdated?.toISOString()).toBe("2026-08-27T00:00:00.000Z");
    stop();
  });

  it("errors when the first poll fails, and ignores AbortError", async () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    const fetchTrending = vi
      .fn()
      .mockRejectedValueOnce(abort)
      .mockRejectedValueOnce(new Error("boom"));
    const store = createBookData({ fetchTrending });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);
    // AbortError keeps the loading status untouched, as legacy does.
    expect(store.status).toBe("loading");
    expect(store.error).toBeNull();

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
    expect(store.status).toBe("error");
    expect(store.error).toBe("boom");
    stop();
  });

  it("ignores an empty-books success payload for data but adopts status/mode", async () => {
    const fetchTrending = vi
      .fn()
      .mockResolvedValueOnce(feed({ books: [book({ id: "kept" })] }))
      .mockResolvedValueOnce(
        feed({ books: [], booktokph: [], status: "warming", mode: "demo", generatedAtUtc: null }),
      );
    const store = createBookData({ fetchTrending });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);

    expect(store.status).toBe("warming");
    expect(store.mode).toBe("demo");
    expect(store.fullFeed.map((b) => b.id)).toEqual(["kept"]);
    expect(store.lastUpdated?.toISOString()).toBe("2026-08-27T00:00:00.000Z");
    stop();
  });

  it("vibe filter narrows the three boards only", async () => {
    const convergent = book({ id: "c", isConvergent: true, platformCount: 2 });
    const single = book({ id: "s", isConvergent: false });
    const fetchTrending = vi
      .fn()
      .mockResolvedValue(feed({ books: [convergent, single], booktokph: [convergent, single] }));
    const store = createBookData({ fetchTrending });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(0);

    expect(store.booktokph.map((b) => b.id)).toEqual(["c", "s"]);
    store.setActiveVibeFilter("convergent");
    expect(store.activeVibeFilter).toBe("convergent");
    expect(store.booktokph.map((b) => b.id)).toEqual(["c"]);
    expect(store.fullFeed.map((b) => b.id)).toEqual(["c", "s"]);
    stop();
  });
});
