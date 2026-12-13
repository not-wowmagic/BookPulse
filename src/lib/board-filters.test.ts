import { describe, expect, it } from "vitest";
import {
  applyBoardFilters,
  boardMatches,
  describeActiveBoardFilters,
  describeBoardEmptyState,
  derivedGenres,
  filterBoardBooks,
  isDefaultBoardFilters,
  normalizeSearchText,
  parseBoardFilters,
  serializeBoardFilters,
  sortBoardBooks,
  sortWatchlistBooks,
  toggleBoardSource,
  visiblePlatforms,
  watchlistPresentInFeed,
  type BoardFilters,
} from "./board-filters";
import { normalizeTrendingResponse } from "./trending-api";
import { loadDemoFixture } from "./testing/fixture";
import type { TrendingBook } from "./trending-types";

const normalized = normalizeTrendingResponse(loadDemoFixture());
const boards = {
  booktokph: normalized.booktokph,
  phbookclub: normalized.phbookclub,
  goodreads: normalized.goodreads,
};

function book(partial: Partial<TrendingBook>): TrendingBook {
  const base = normalized.books[0];
  return {
    ...base,
    id: partial.id ?? partial.canonicalKey ?? "k",
    canonicalKey: partial.canonicalKey ?? "k",
    title: partial.title ?? "T",
    author: partial.author ?? "A",
    genre: partial.genre ?? null,
    trendScore: partial.trendScore ?? 50,
    mentions24h: partial.mentions24h ?? partial.mentions ?? 10,
    mentions: partial.mentions ?? partial.mentions24h ?? 10,
    scoreChange: partial.scoreChange ?? null,
    lastSeenAtUtc: partial.lastSeenAtUtc ?? "2026-08-27T00:00:00.000Z",
    sources: partial.sources ?? ["TikTok"],
    sourceCount: partial.sourceCount ?? 1,
    platformCount: partial.platformCount ?? 1,
    isConvergent: partial.isConvergent ?? false,
    ...partial,
  };
}

const EMPTY: BoardFilters = { q: "", sort: "board", sources: [], genre: null, watch: false };

describe("board-filters URL contract", () => {
  it("parses the empty/default URL to the default filters", () => {
    expect(parseBoardFilters("")).toEqual(EMPTY);
    expect(parseBoardFilters(new URLSearchParams(""))).toEqual(EMPTY);
    expect(isDefaultBoardFilters(EMPTY)).toBe(true);
    expect(serializeBoardFilters(EMPTY)).toBe("");
  });

  it("round-trips q/sort/src/genre exactly, canonicalizing src order and deduping", () => {
    const filters = parseBoardFilters(
      "?genre=Fantasy+fiction&src=goodreads,booktokph&src=goodreads&sort=mentions&q=Fourth+Wing",
    );
    expect(filters).toEqual({
      q: "Fourth Wing",
      sort: "mentions",
      sources: ["booktokph", "goodreads"],
      genre: "Fantasy fiction",
      watch: false,
    });
    const serialized = serializeBoardFilters(filters);
    expect(serialized).toContain("q=Fourth%20Wing");
    expect(serialized).toContain("sort=mentions");
    expect(serialized).toContain("src=booktokph,goodreads");
    expect(serialized).toContain("genre=Fantasy%20fiction");
    expect(parseBoardFilters(serialized)).toEqual(filters);
    expect(isDefaultBoardFilters(filters)).toBe(false);
  });

  it("accepts raw source aliases (tiktok/reddit) and repeated+comma src forms", () => {
    expect(parseBoardFilters("src=tiktok&src=reddit").sources).toEqual(["booktokph", "phbookclub"]);
    expect(parseBoardFilters("src=reddit,GOODREADS").sources).toEqual(["phbookclub", "goodreads"]);
  });

  it("ignores unknown sort/src values and blank q/genre gracefully", () => {
    expect(parseBoardFilters("sort=bogus&src=nope,alsono&q=++&genre=")).toEqual(EMPTY);
    expect(parseBoardFilters("sort=SCORE").sort).toBe("score");
    // Existing sanitize() strips angle brackets, so markup degrades to plain text.
    expect(parseBoardFilters("q=%3Cscript%3E").q).toBe("script");
  });

  it("canonicalizes a full src set to the unset (all boards) default", () => {
    const filters = parseBoardFilters("src=booktokph,phbookclub,goodreads");
    expect(filters.sources).toEqual([]);
    expect(serializeBoardFilters(filters)).toBe("");
  });

  it("preserves unrelated params once and never duplicates managed params", () => {
    const serialized = serializeBoardFilters(
      { q: "trese", sort: "recent", sources: [], genre: null },
      new URLSearchParams("utm=press&q=old&q=older&sort=score&utm=again"),
    );
    const parsed = parseBoardFilters(serialized);
    expect(parsed.q).toBe("trese");
    expect(parsed.sort).toBe("recent");
    expect(serialized.match(/q=/g)).toHaveLength(1);
    expect(serialized.match(/sort=/g)).toHaveLength(1);
    // Unrelated params survive (URLSearchParams keeps both utm entries).
    expect(new URLSearchParams(serialized).getAll("utm")).toEqual(["press", "again"]);
  });

  it("toggleBoardSource adds, removes, and wraps through the all default", () => {
    expect(toggleBoardSource([], "goodreads")).toEqual(["goodreads"]);
    expect(toggleBoardSource(["booktokph"], "goodreads")).toEqual(["booktokph", "goodreads"]);
    expect(toggleBoardSource(["booktokph", "goodreads"], "booktokph")).toEqual(["goodreads"]);
    expect(toggleBoardSource(["goodreads"], "goodreads")).toEqual([]);
    // Selecting the last missing platform returns to unset (=all).
    expect(toggleBoardSource(["phbookclub", "goodreads"], "booktokph")).toEqual([]);
  });
});

describe("board-filters matching", () => {
  it("search is case/diacritic tolerant over title and author, token-wise", () => {
    const cafe = book({ id: "cafe", title: "Café Tales", author: "José Rizal", canonicalKey: "cafe::jose" });
    expect(boardMatches(cafe, { ...EMPTY, q: "cafe jose" })).toBe(true);
    expect(boardMatches(cafe, { ...EMPTY, q: "CAFÉ" })).toBe(true);
    expect(boardMatches(cafe, { ...EMPTY, q: "tales rizal" })).toBe(true);
    expect(boardMatches(cafe, { ...EMPTY, q: "cafe missing" })).toBe(false);
    expect(normalizeSearchText("  Café   Jésus ")).toBe("cafe jesus");
  });

  it("fixture search finds Fourth Wing by title fragment and by author", () => {
    expect(filterBoardBooks(normalized.books, { ...EMPTY, q: "fourth" }).map((b) => b.id)).toEqual([
      "fourth wing::rebecca yarros",
    ]);
    expect(filterBoardBooks(normalized.books, { ...EMPTY, q: "YARROS" }).map((b) => b.id)).toEqual([
      "fourth wing::rebecca yarros",
      "iron flame::rebecca yarros",
    ]);
  });

  it("genre matches normalized equality only, null genres never match an active genre", () => {
    const withGenre = book({ id: "g", genre: "Fantasy Fiction" });
    const without = book({ id: "n", genre: null });
    const filters = { ...EMPTY, genre: "fantasy fiction" };
    expect(boardMatches(withGenre, filters)).toBe(true);
    expect(boardMatches(without, filters)).toBe(false);
    expect(filterBoardBooks([withGenre, without], filters).map((b) => b.id)).toEqual(["g"]);
  });

  it("derivedGenres lists only real non-empty genres from the feed, alphabetically", () => {
    const feed = [
      book({ id: "1", genre: "Romance" }),
      book({ id: "2", genre: null }),
      book({ id: "3", genre: "Fantasy fiction" }),
      book({ id: "4", genre: "Romance" }),
      book({ id: "5", genre: "  " }),
    ];
    expect(derivedGenres(feed)).toEqual(["Fantasy fiction", "Romance"]);
    // The frozen demo fixture carries no genres, so no genre filter is offered.
    expect(derivedGenres(normalized.books)).toEqual([]);
  });
});

describe("board-filters sorting", () => {
  it("default board order reproduces the legacy per-board score ordering on the fixture", () => {
    // Legacy PlatformBoard: (trendScore || velocityScore || 0) desc, stable.
    const expected = [...normalized.booktokph]
      .sort((a, b) => (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0))
      .map((b) => b.id);
    expect(sortBoardBooks(normalized.booktokph, "board").map((b) => b.id)).toEqual(expected);
    // Reddit ties at 25 and 24 keep feed order under the default.
    expect(sortBoardBooks(normalized.phbookclub, "board").map((b) => b.id)).toEqual([
      "trese::budjette tan",
      "sikodiwa::carl cervantes",
      "some people need killing::patricia evangelista",
      "babel::r f kuang",
    ]);
  });

  it("explicit sorts order by their field with score as the deterministic tiebreak", () => {
    const a = book({ id: "a", trendScore: 50, mentions24h: 900, scoreChange: 2, lastSeenAtUtc: "2026-08-20T00:00:00.000Z" });
    const b = book({ id: "b", trendScore: 90, mentions24h: 100, scoreChange: null, lastSeenAtUtc: "2026-08-27T00:00:00.000Z" });
    const c = book({ id: "c", trendScore: 70, mentions24h: 900, scoreChange: 12, lastSeenAtUtc: "bad-date" });
    expect(sortBoardBooks([a, b, c], "mentions").map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(sortBoardBooks([a, b, c], "momentum").map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(sortBoardBooks([a, b, c], "recent").map((x) => x.id)).toEqual(["b", "a", "c"]);
    expect(sortBoardBooks([a, b, c], "score").map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("ties stay stable (input order) under every explicit sort", () => {
    const x = book({ id: "x", trendScore: 50, mentions24h: 10, scoreChange: 5, lastSeenAtUtc: "2026-08-27T00:00:00.000Z" });
    const y = book({ id: "y", trendScore: 50, mentions24h: 10, scoreChange: 5, lastSeenAtUtc: "2026-08-27T00:00:00.000Z" });
    for (const sort of ["score", "mentions", "momentum", "recent", "board"] as const) {
      expect(sortBoardBooks([x, y], sort).map((b) => b.id)).toEqual(["x", "y"]);
      expect(sortBoardBooks([y, x], sort).map((b) => b.id)).toEqual(["y", "x"]);
    }
  });

  it("does not mutate its input array", () => {
    const input = [book({ id: "lo", trendScore: 1 }), book({ id: "hi", trendScore: 99 })];
    const sorted = sortBoardBooks(input, "score");
    expect(sorted.map((b) => b.id)).toEqual(["hi", "lo"]);
    expect(input.map((b) => b.id)).toEqual(["lo", "hi"]);
  });

  it("148: watchlist ordering is trendScore desc with canonicalKey asc tiebreak, input unmutated", () => {
    const input = [
      book({ id: "zeta::ann", canonicalKey: "zeta::ann", trendScore: 50 }),
      book({ id: "alpha::ann", canonicalKey: "alpha::ann", trendScore: 50 }),
      book({ id: "mid::ann", canonicalKey: "mid::ann", trendScore: 90 }),
      book({ id: "low::ann", canonicalKey: "low::ann", trendScore: 10 }),
    ];
    expect(sortWatchlistBooks(input).map((b) => b.canonicalKey)).toEqual([
      "mid::ann",
      "alpha::ann",
      "zeta::ann",
      "low::ann",
    ]);
    // Reversed input order yields the identical watchlist order.
    expect(sortWatchlistBooks([...input].reverse()).map((b) => b.canonicalKey)).toEqual([
      "mid::ann",
      "alpha::ann",
      "zeta::ann",
      "low::ann",
    ]);
    expect(input.map((b) => b.canonicalKey)).toEqual(["zeta::ann", "alpha::ann", "mid::ann", "low::ann"]);
  });
});

describe("board-filters empty state (142)", () => {
  it("is null at the default and names filters with a removal suggestion otherwise", () => {
    expect(describeBoardEmptyState(EMPTY)).toBeNull();
    expect(describeBoardEmptyState({ ...EMPTY, genre: "Fantasy" })?.suggestion).toBe(
      "Try removing the genre.",
    );
    expect(describeBoardEmptyState({ ...EMPTY, sources: ["goodreads"] })?.suggestion).toBe(
      "Try removing the platform filter.",
    );
    const both = describeBoardEmptyState({ ...EMPTY, q: "zzzz", genre: "Fantasy" });
    expect(both?.suggestion).toBe("Try removing the search.");
    expect(both?.labels.map((l) => l.key)).toEqual(["q", "genre"]);
  });
});

describe("board-filters URL weird input (143)", () => {
  it("tolerates empty segments, bare keys, and duplicate params without error", () => {
    expect(parseBoardFilters("?q=&&sort&&src=,,&genre=%20&")).toEqual(EMPTY);
    expect(parseBoardFilters("q=first&q=second").q).toBe("first");
    // tiktok + reddit + goodreads is the full set, which canonicalizes to unset.
    expect(parseBoardFilters("src= tiktok , bogus ,GOODREADS&src=reddit").sources).toEqual([]);
    expect(parseBoardFilters("sort=%20RECENT%20").sort).toBe("recent");
    expect(parseBoardFilters("q=a+b%2Bc").q).toBe("a b+c");
  });

  it("round-trips a matrix of canonical filters and is serialization-idempotent", () => {
    const cases: BoardFilters[] = [
      EMPTY,
      { q: "fourth wing", sort: "board", sources: [], genre: null, watch: false },
      { q: "", sort: "score", sources: [], genre: null, watch: false },
      { q: "José", sort: "momentum", sources: ["phbookclub"], genre: "Fantasy fiction", watch: false },
      { q: "a b", sort: "recent", sources: ["booktokph", "goodreads"], genre: null, watch: false },
      { q: "", sort: "mentions", sources: [], genre: "Romance", watch: false },
    ];
    for (const filters of cases) {
      const once = serializeBoardFilters(filters);
      expect(parseBoardFilters(once)).toEqual(filters);
      expect(serializeBoardFilters(parseBoardFilters(once))).toBe(once);
    }
  });

  it("serializes an out-of-contract sort value as the default instead of echoing it", () => {
    const bogus = { ...EMPTY, sort: "bogus" as never };
    expect(serializeBoardFilters(bogus)).toBe("");
    expect(parseBoardFilters(serializeBoardFilters(bogus))).toEqual(EMPTY);
  });

  it("genre matching folds diacritics and derived genres dedupe case-insensitively", () => {
    const cafe = book({ id: "c", genre: "Café Society" });
    expect(boardMatches(cafe, { ...EMPTY, genre: "cafe society" })).toBe(true);
    const feed = [book({ id: "1", genre: "Romance" }), book({ id: "2", genre: "romance" })];
    expect(derivedGenres(feed)).toEqual(["Romance"]);
  });

  it("empty-state helper with only a sort active names it but suggests clearing", () => {
    const state = describeBoardEmptyState({ ...EMPTY, sort: "mentions" });
    expect(state?.labels).toEqual([{ key: "sort", label: "Sort: Most mentions" }]);
    expect(state?.suggestion).toBe("Try clearing the filters.");
  });
});

describe("board-filters watchlist param (147/149)", () => {
  it("parses ?watch=1 (and true) on, everything else off, and round-trips canonically", () => {
    expect(parseBoardFilters("watch=1").watch).toBe(true);
    expect(parseBoardFilters("watch=true").watch).toBe(true);
    expect(parseBoardFilters("watch= TRUE ").watch).toBe(true);
    expect(parseBoardFilters("watch=0").watch).toBe(false);
    expect(parseBoardFilters("watch=yes").watch).toBe(false);
    expect(parseBoardFilters("watch=").watch).toBe(false);
    expect(parseBoardFilters("").watch).toBe(false);
    const filters = parseBoardFilters("?watch=1&q=trese&sort=recent");
    expect(serializeBoardFilters(filters)).toContain("watch=1");
    expect(parseBoardFilters(serializeBoardFilters(filters))).toEqual(filters);
    // Off serializes away entirely (default URL stays clean).
    expect(serializeBoardFilters({ ...EMPTY, watch: false })).toBe("");
    expect(isDefaultBoardFilters({ ...EMPTY, watch: true })).toBe(false);
    expect(isDefaultBoardFilters(EMPTY)).toBe(true);
  });

  it("watch narrows to the saved set before ordering; no saved set means no matches", () => {
    const feed = [
      book({ id: "a::ann", canonicalKey: "a::ann", title: "Alpha", trendScore: 10 }),
      book({ id: "b::ann", canonicalKey: "b::ann", title: "Beta", trendScore: 90 }),
      book({ id: "c::ann", canonicalKey: "c::ann", title: "Gamma", trendScore: 50 }),
    ];
    const filters: BoardFilters = { ...EMPTY, watch: true };
    expect(filterBoardBooks(feed, filters, ["c::ann", "a::ann"]).map((b) => b.id)).toEqual(["a::ann", "c::ann"]);
    expect(filterBoardBooks(feed, filters).map((b) => b.id)).toEqual([]);
    expect(filterBoardBooks(feed, filters, new Set(["b::ann"])).map((b) => b.id)).toEqual(["b::ann"]);
    // Watch off ignores the saved set completely.
    expect(filterBoardBooks(feed, EMPTY, ["b::ann"]).map((b) => b.id)).toEqual(["a::ann", "b::ann", "c::ann"]);
  });

  it("watch composes with q/src/genre/sort: saved set first, then the rest", () => {
    const saved = book({ id: "s::ann", canonicalKey: "s::ann", title: "Alpha Tales", author: "Ann", genre: "Fantasy", trendScore: 40, mentions24h: 5 });
    const savedNoGenre = book({ id: "s2::ann", canonicalKey: "s2::ann", title: "Alpha Tales Two", author: "Ann", genre: "Romance", trendScore: 99, mentions24h: 500 });
    const unsaved = book({ id: "u::ann", canonicalKey: "u::ann", title: "Alpha Tales Three", author: "Ann", genre: "Fantasy", trendScore: 80, mentions24h: 900 });
    const perBoard = { booktokph: [saved, savedNoGenre, unsaved], phbookclub: [], goodreads: [] };
    const filters: BoardFilters = { q: "alpha", sort: "mentions", sources: ["booktokph"], genre: "Fantasy", watch: true };
    const applied = applyBoardFilters(perBoard, filters, ["s::ann", "s2::ann"]);
    expect(applied.booktokph.map((b) => b.id)).toEqual(["s::ann"]);
    expect(visiblePlatforms(filters)).toEqual(["booktokph"]);
  });

  it("watchlistPresentInFeed keeps feed order, dedupes, and never invents absent books", () => {
    const feed = [
      book({ id: "a::ann", canonicalKey: "a::ann" }),
      book({ id: "b::ann", canonicalKey: "b::ann" }),
      book({ id: "a::ann", canonicalKey: "a::ann" }),
    ];
    expect(watchlistPresentInFeed(feed, ["b::ann", "ghost::ann", "a::ann"]).map((b) => b.canonicalKey)).toEqual([
      "a::ann",
      "b::ann",
    ]);
    expect(watchlistPresentInFeed(feed, [])).toEqual([]);
    expect(watchlistPresentInFeed([], ["a::ann"])).toEqual([]);
  });

  it("empty-state copy names the watchlist filter and suggests removing it when alone", () => {
    const labels = describeActiveBoardFilters({ ...EMPTY, watch: true });
    expect(labels).toEqual([{ key: "watch", label: "Watchlist only" }]);
    expect(describeBoardEmptyState({ ...EMPTY, watch: true })?.suggestion).toBe(
      "Try removing the watchlist filter.",
    );
    // Search still outranks watchlist in the suggestion order.
    const mixed = describeBoardEmptyState({ ...EMPTY, q: "zzzz", watch: true });
    expect(mixed?.suggestion).toBe("Try removing the search.");
    expect(mixed?.labels.map((l) => l.key)).toEqual(["q", "watch"]);
  });
});

describe("board-filters composition", () => {
  it("no filters equals the pre-PR fixture boards (content and legacy order)", () => {
    const applied = applyBoardFilters(boards, EMPTY);
    for (const key of ["booktokph", "phbookclub", "goodreads"] as const) {
      const expected = [...boards[key]].sort(
        (a, b) => (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0),
      );
      expect(applied[key].map((b) => b.id)).toEqual(expected.map((b) => b.id));
    }
    expect(visiblePlatforms(EMPTY)).toEqual(["booktokph", "phbookclub", "goodreads"]);
  });

  it("src restricts boards, q/genre/sort compose within the visible boards", () => {
    const feed = [
      book({ id: "t1", title: "Alpha Tales", author: "Ann", genre: "Fantasy", mentions24h: 5, sources: ["TikTok"] }),
      book({ id: "t2", title: "Alpha Tales Two", author: "Ann", genre: "Romance", mentions24h: 50, sources: ["TikTok"] }),
      book({ id: "g1", title: "Alpha Tales", author: "Ann", genre: "Fantasy", mentions24h: 99, sources: ["Goodreads"] }),
    ];
    const perBoard = { booktokph: [feed[0], feed[1]], phbookclub: [], goodreads: [feed[2]] };
    const filters: BoardFilters = { q: "alpha", sort: "mentions", sources: ["booktokph"], genre: "Fantasy" };
    const applied = applyBoardFilters(perBoard, filters);
    expect(applied.booktokph.map((b) => b.id)).toEqual(["t1"]);
    expect(applied.goodreads).toEqual([]);
    expect(visiblePlatforms(filters)).toEqual(["booktokph"]);
  });
});
