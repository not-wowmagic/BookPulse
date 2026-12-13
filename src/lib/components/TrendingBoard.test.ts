import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import TrendingBoard from "./TrendingBoard.svelte";
import { normalizeTrendingResponse } from "$lib/trending-api";
import { loadDemoFixture } from "$lib/testing/fixture";
import { DEFAULT_BOARD_FILTERS, type BoardFilters } from "$lib/board-filters";
import { watchlist } from "$lib/watchlist.svelte";

const normalized = normalizeTrendingResponse(loadDemoFixture());

type BoardProps = {
  booktokph: typeof normalized.booktokph;
  phbookclub: typeof normalized.phbookclub;
  goodreads: typeof normalized.goodreads;
  fullFeed?: typeof normalized.books;
  status: string;
  mode: string;
  error: string | null;
  activeVibeFilter: string;
  setActiveVibeFilter: (filter: string) => void;
  filters?: BoardFilters;
  onClearFilters?: () => void;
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
      filters: DEFAULT_BOARD_FILTERS,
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

  it("154: stale banner appends the poll error so an offline reader sees the cause", () => {
    renderBoard({ status: "stale", mode: "production", error: "Failed to fetch" });
    expect(screen.getByRole("status").textContent).toContain(
      "Showing the latest known-good snapshot while fresh data is unavailable. (Failed to fetch)",
    );
  });

  it("154: warming banner matches the API wording, with no first-snapshot claim", () => {
    renderBoard({ status: "warming", mode: "production" });
    const text = screen.getByRole("status").textContent ?? "";
    expect(text).toContain("No published snapshot is available yet.");
    expect(text).not.toContain("first snapshot");
  });

  it("118: PH badge only on curated-author rows; Trending pill only when isTrending (fixture: none)", () => {
    renderBoard();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    // Trese + Some People Need Killing are curated PH authors in the fixture.
    const phRows = rows.filter((row) => row.textContent?.includes("Filipino author"));
    expect(phRows).toHaveLength(2);
    expect(phRows.every((row) => /Trese|Some People Need Killing/.test(row.getAttribute("aria-label") ?? ""))).toBe(true);
    // Every fixture book is isTrending:false (scoreChange null), so all pills read Steady.
    expect(rows.filter((row) => /Steady/.test(row.textContent ?? ""))).toHaveLength(12);
    expect(rows.filter((row) => /\bTrending\b/.test(row.textContent ?? ""))).toHaveLength(0);
  });

  it("118: synthetic isTrending + isPHAuthor book shows badges; absent fields hide them", () => {
    const synthetic = normalizeTrendingResponse({
      status: "ok",
      mode: "production",
      books: [
        {
          canonicalKey: "trese::budjette tan", title: "Trese", author: "Budjette Tan", coverUrl: null,
          coverStatus: "missing", publishedYear: null, genre: null, vibe: null, isPHAuthor: true,
          isTrending: true, firstSeenBySource: null, buySearchUrls: { shopee: "https://shopee.ph/search?keyword=Trese%20Budjette%20Tan", lazada: "https://www.lazada.com.ph/catalog/?q=Trese%20Budjette%20Tan", fullyBooked: "https://www.fullybookedonline.com/search?q=Trese%20Budjette%20Tan" },
          mentions24h: 10, trendScore: 90, sourceCount: 1, sources: ["reddit"], lastSeenAtUtc: "2026-08-27T00:00:00.000Z",
          metadata: { sourceBreakdown: { reddit: 10 } }, rank: 1, previousTrendScore: 80, scoreChange: 10, previousRank: null, rankChange: null,
        },
        {
          canonicalKey: "quiet::someone", title: "Quiet Book", author: "Someone Else", coverUrl: null,
          coverStatus: "missing", publishedYear: null, genre: null, vibe: null, isPHAuthor: false,
          isTrending: false, firstSeenBySource: null, buySearchUrls: { shopee: "https://shopee.ph/search?keyword=Quiet%20Book%20Someone%20Else", lazada: "https://www.lazada.com.ph/catalog/?q=Quiet%20Book%20Someone%20Else", fullyBooked: "https://www.fullybookedonline.com/search?q=Quiet%20Book%20Someone%20Else" },
          mentions24h: 5, trendScore: 40, sourceCount: 1, sources: ["reddit"], lastSeenAtUtc: "2026-08-27T00:00:00.000Z",
          metadata: { sourceBreakdown: { reddit: 5 } }, rank: 2, previousTrendScore: 40, scoreChange: 0, previousRank: null, rankChange: null,
        },
      ],
    } as never);
    renderBoard({ booktokph: [], phbookclub: synthetic.phbookclub, goodreads: [] });
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(2);
    const [trendingRow, steadyRow] = rows;
    expect(trendingRow.textContent).toContain("Filipino author");
    expect(trendingRow.textContent).toContain("Trending");
    expect(trendingRow.textContent).not.toContain("Steady");
    expect(steadyRow.textContent).not.toContain("Filipino author");
    expect(steadyRow.textContent).toContain("Steady");
    expect(steadyRow.textContent).not.toContain("Trending");
  });

  it("119: no dangling genre/vibe separators on fixture rows; present values render with separators", () => {
    renderBoard();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    // Fixture genre/vibe are all null: author lines must not end in a bare separator.
    for (const row of rows) {
      expect(row.textContent).not.toMatch(/[A-Za-z] ·\s*(CROSSOVER|TRENDING|STEADY|—|\d)/);
      const label = row.getAttribute("aria-label") ?? "";
      const author = / by (.+), score/.exec(label)?.[1] ?? "";
      expect(row.textContent).not.toContain(`${author} ·`);
    }
    const synthetic = normalizeTrendingResponse({
      status: "ok",
      mode: "production",
      books: [{
        canonicalKey: "trese::budjette tan", title: "Trese", author: "Budjette Tan", coverUrl: null,
        coverStatus: "missing", publishedYear: null, genre: "Fantasy fiction", vibe: "Fantasy", isPHAuthor: false,
        isTrending: false, firstSeenBySource: null, buySearchUrls: { shopee: "https://shopee.ph/search?keyword=Trese%20Budjette%20Tan", lazada: "https://www.lazada.com.ph/catalog/?q=Trese%20Budjette%20Tan", fullyBooked: "https://www.fullybookedonline.com/search?q=Trese%20Budjette%20Tan" },
        mentions24h: 10, trendScore: 25, sourceCount: 1, sources: ["reddit"], lastSeenAtUtc: "2026-08-27T00:00:00.000Z",
        metadata: { sourceBreakdown: { reddit: 10 } }, rank: 1, previousTrendScore: null, scoreChange: null, previousRank: null, rankChange: null,
      }],
    } as never);
    renderBoard({ booktokph: [], phbookclub: synthetic.phbookclub, goodreads: [] });
    const row = screen
      .getAllByRole("row")
      .filter((r) => (r.getAttribute("aria-label") ?? "").includes("Trese"))
      .at(-1);
    expect(row?.textContent).toContain("Budjette Tan · Fantasy fiction · Fantasy");
  });

  it("120: Spread timeline only on multi-source rows (Fourth Wing, Day 0 both), hidden on single-source rows", () => {
    renderBoard();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    const spreadRows = rows.filter((row) => row.textContent?.includes("Spread:"));
    // Fourth Wing sits on BookTokPH + Goodreads with two first-seen sources.
    expect(spreadRows).toHaveLength(2);
    for (const row of spreadRows) {
      expect(row.textContent).toContain("TikTok Day 0");
      expect(row.textContent).toContain("Goodreads Day 0");
    }
    const trese = rows.find((row) => (row.getAttribute("aria-label") ?? "").includes("Trese"));
    expect(trese?.textContent).not.toContain("Spread:");
  });

  it("121: buy links per row come only from buySearchUrls (https search, _blank, noopener, 44px targets, no '#')", () => {
    renderBoard();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(12);
    for (const row of rows) {
      // 134 adds one press link per row; the buy assertion covers the three
      // external retailer links (target=_blank).
      const links = [...row.querySelectorAll("a")].filter((a) => a.getAttribute("target") === "_blank");
      expect(links).toHaveLength(3);
      for (const link of links) {
        const href = link.getAttribute("href") ?? "";
        expect(href.startsWith("https://"), href).toBe(true);
        expect(href).not.toBe("#");
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel") ?? "").toContain("noopener");
        expect(link.className).toContain("min-h-11");
      }
      expect(links.map((l) => l.textContent?.trim())).toEqual(["Shopee", "Lazada", "Fully Booked"]);
    }
    const treseRow = rows.find((row) => (row.getAttribute("aria-label") ?? "").includes("Trese"));
    const hrefs = [...(treseRow?.querySelectorAll("a") ?? [])].map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("https://shopee.ph/search?keyword=Trese%20Budjette%20Tan");
    expect(hrefs).toContain("https://www.lazada.com.ph/catalog/?q=Trese%20Budjette%20Tan");
    expect(hrefs).toContain("https://www.fullybookedonline.com/search?q=Trese%20Budjette%20Tan");
  });

  it("134: every row carries one stretched press link to /book/<canonicalKey>, buy links stay outside it", () => {
    renderBoard();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(12);
    for (const row of rows) {
      const label = row.getAttribute("aria-label") ?? "";
      const press = [...row.querySelectorAll("a")].filter((a) =>
        (a.getAttribute("href") ?? "").startsWith("/book/"),
      );
      expect(press).toHaveLength(1);
      const href = press[0].getAttribute("href") ?? "";
      expect(decodeURIComponent(href.slice("/book/".length))).toMatch(/::/);
      expect(press[0].getAttribute("aria-label")).toMatch(/^View details for .+ by .+$/);
      expect(label).toContain(" by ");
      // No nested-interactive trap: retailer links are not inside the press link.
      expect(press[0].querySelectorAll("a")).toHaveLength(0);
      expect(press[0].className).toContain("book-row-press");
    }
    const fw = screen.getAllByRole("link", { name: "View details for Fourth Wing by Rebecca Yarros" });
    expect(fw).toHaveLength(2);
    expect(fw[0].getAttribute("href")).toBe("/book/fourth%20wing%3A%3Arebecca%20yarros");
  });

  it("141: URL filters compose (q + src + sort) and hide unselected boards", () => {
    renderBoard({
      filters: { q: "yarros", sort: "mentions", sources: ["goodreads"], genre: null },
    });
    expect(screen.queryByRole("table", { name: "BookTokPH trending books" })).toBeNull();
    expect(screen.queryByRole("table", { name: "r/phbookclub trending books" })).toBeNull();
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(1);
    expect(rows[0].getAttribute("aria-label")).toContain("Fourth Wing");
    // Only Goodreads is visible, so its Yarros titles stay score-visible: the
    // count line reports the unique books left.
    expect(screen.getByText("Showing 1 of 11 titles.")).toBeTruthy();
  });

  it("141: search alone narrows every visible board (Yarros = 3 rows over 2 boards)", () => {
    renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, q: "yarros" } });
    const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(3);
    expect(screen.getByText("Showing 2 of 11 titles.")).toBeTruthy();
  });

  it("141/142: an active genre with no matching fixture genre shows the named empty state", () => {
    renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, genre: "Fantasy" } });
    const rows = screen.queryAllByRole("row").filter((row) => row.getAttribute("aria-label"));
    expect(rows).toHaveLength(0);
    expect(screen.queryAllByText("No books match the current filter.")).toHaveLength(0);
    expect(screen.getByText("No titles match these filters.")).toBeTruthy();
    expect(screen.getByText(/Active filters: Genre: Fantasy\./)).toBeTruthy();
    expect(screen.getByText("Try removing the genre.")).toBeTruthy();
    expect(screen.getByText("Showing 0 of 11 titles.")).toBeTruthy();
  });

  it("142: empty state names every active filter, suggests removing search first, and clears", async () => {
    let cleared = 0;
    renderBoard({
      filters: { q: "zzzz", sort: "mentions", sources: ["booktokph"], genre: "Fantasy" },
      onClearFilters: () => {
        cleared += 1;
      },
    });
    const active = screen.getByText(/Active filters:/);
    expect(active.textContent).toContain('Search "zzzz"');
    expect(active.textContent).toContain("Sort: Most mentions");
    expect(active.textContent).toContain("BookTokPH");
    expect(active.textContent).toContain("Genre: Fantasy");
    expect(screen.getByText("Try removing the search.")).toBeTruthy();
    // The panel's clear-all is the second such button (the bar's is the first).
    const buttons = screen.getAllByRole("button", { name: "Clear all filters" });
    expect(buttons).toHaveLength(2);
    await fireEvent.click(buttons[1]);
    expect(cleared).toBe(1);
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

  it("fix (sol-loop S1): without fullFeed, platform counts match board lengths (convergent titles not double-counted)", () => {
    renderBoard();
    const tiktok = screen.getByRole("button", { name: "Show only BookTokPH" });
    expect(tiktok.textContent).toContain(`(${normalized.booktokph.length})`);
    const goodreads = screen.getByRole("button", { name: "Show only Goodreads" });
    expect(goodreads.textContent).toContain(`(${normalized.goodreads.length})`);
  });

  // 149: watchlist seeding goes through the real localStorage key, then a
  // forced rehydrate, exactly as a reload would read it.
  function seedWatchlist(keys: string[]) {
    localStorage.setItem(
      "bp-watchlist-v1",
      JSON.stringify({
        version: 1,
        entries: keys.map((canonicalKey, i) => ({
          canonicalKey,
          addedAt: `2026-12-0${i + 1}T00:00:00.000Z`,
        })),
      }),
    );
    watchlist.hydrate(true);
  }

  function clearWatchlist() {
    localStorage.removeItem("bp-watchlist-v1");
    watchlist.hydrate(true);
  }

  it("149: ?watch=1 shows only saved rows, ordered by trend score within the set", () => {
    // Saved in reverse score order on purpose: Babel (24) before Trese (25)
    // in storage, but the watch view must order by trend score.
    seedWatchlist(["babel::r f kuang", "trese::budjette tan"]);
    try {
      renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, watch: true } });
      const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
      // Trese and Babel sit only on r/phbookclub: one row each there, and the
      // other visible boards render their per-board empty cards.
      expect(rows).toHaveLength(2);
      expect(rows[0].getAttribute("aria-label")).toContain("Trese");
      expect(rows[1].getAttribute("aria-label")).toContain("Babel");
      expect(screen.getByText("Showing 2 of 11 titles.")).toBeTruthy();
      // Both saved rows carry a pressed bookmark toggle.
      const toggles = screen.getAllByRole("button", { name: /bookmark for/i });
      expect(toggles).toHaveLength(2);
      expect(toggles.every((t) => t.getAttribute("aria-pressed") === "true")).toBe(true);
    } finally {
      clearWatchlist();
    }
  });

  it("149: removing a bookmark inside the watch view removes its row live", async () => {
    seedWatchlist(["trese::budjette tan"]);
    try {
      renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, watch: true } });
      await fireEvent.click(screen.getByRole("button", { name: "Remove bookmark for Trese" }));
      expect(watchlist.has("trese::budjette tan")).toBe(false);
      expect(screen.getByText("Your watchlist is empty.")).toBeTruthy();
    } finally {
      clearWatchlist();
    }
  });

  it("149: saved books absent from the feed stay counted, named, and row-less", () => {
    seedWatchlist(["trese::budjette tan", "ghost::nobody"]);
    try {
      renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, watch: true } });
      const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
      expect(rows).toHaveLength(1);
      expect(rows[0].getAttribute("aria-label")).toContain("Trese");
      expect(screen.getByText("1 bookmarked title is not in the current feed.")).toBeTruthy();
      // The watch pill keeps the full saved count (2), including the absent one.
      expect(screen.getByRole("button", { name: /Show all titles, 2 saved/ })).toBeTruthy();
    } finally {
      clearWatchlist();
    }
  });

  it("149: watch view with nothing saved shows the dedicated empty panel, and clear-all works", async () => {
    clearWatchlist();
    let cleared = 0;
    renderBoard({
      filters: { ...DEFAULT_BOARD_FILTERS, watch: true },
      onClearFilters: () => {
        cleared += 1;
      },
    });
    expect(screen.getByText("Your watchlist is empty.")).toBeTruthy();
    expect(screen.getByText(/Bookmark a title with its Bookmark button/)).toBeTruthy();
    const buttons = screen.getAllByRole("button", { name: "Clear all filters" });
    await fireEvent.click(buttons.at(-1) as HTMLElement);
    expect(cleared).toBe(1);
  });

  it("149: watch view with saved titles but none in the feed says so honestly", () => {
    seedWatchlist(["ghost::nobody", "phantom::someone"]);
    try {
      renderBoard({ filters: { ...DEFAULT_BOARD_FILTERS, watch: true } });
      expect(screen.getByText("None of your bookmarked titles are in the current feed.")).toBeTruthy();
      expect(screen.getByText(/Your watchlist still holds 2 saved titles\./)).toBeTruthy();
      const rows = screen.queryAllByRole("row").filter((row) => row.getAttribute("aria-label"));
      expect(rows).toHaveLength(0);
    } finally {
      clearWatchlist();
    }
  });

  it("149: genre options and platform counts derive from the full feed, not the watch-narrowed lists", () => {
    seedWatchlist(["fourth wing::rebecca yarros"]);
    try {
      const genreFeed = normalized.books.map((book) => ({
        ...book,
        genre: book.canonicalKey === "fourth wing::rebecca yarros" ? "Fantasy fiction" : "Thriller fiction",
      }));
      renderBoard({
        // Boards handed in are the already watch-narrowed lists a caller
        // could pass; derivations must still read the full feed.
        booktokph: normalized.booktokph.filter((b) => b.canonicalKey === "fourth wing::rebecca yarros"),
        phbookclub: [],
        goodreads: [],
        fullFeed: genreFeed,
        filters: { ...DEFAULT_BOARD_FILTERS, watch: true },
      });
      const genreSelect = screen.getByLabelText("Genre") as HTMLSelectElement;
      expect([...genreSelect.options].map((o) => o.textContent)).toEqual([
        "All genres",
        "Fantasy fiction",
        "Thriller fiction",
      ]);
      const tiktokChip = screen.getByRole("button", { name: "Show only BookTokPH" });
      expect(tiktokChip.textContent).toContain(`(${normalized.booktokph.length})`);
      const rows = screen.getAllByRole("row").filter((row) => row.getAttribute("aria-label"));
      // fullFeed boards were narrowed before render, so only the fed row shows.
      expect(rows).toHaveLength(1);
    } finally {
      clearWatchlist();
    }
  });
});
