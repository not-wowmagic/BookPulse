<script lang="ts">
  import { browser } from "$app/environment";
  import PlatformBoard from "./PlatformBoard.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import VibeFilterBar from "./VibeFilterBar.svelte";
  import BoardFilterBar from "./BoardFilterBar.svelte";
  import { PLATFORM_ORDER, type PlatformKey } from "$lib/platform-config";
  import type { TrendingBook } from "$lib/trending-types";
  import {
    applyBoardFilters,
    DEFAULT_BOARD_FILTERS,
    derivedGenres,
    describeBoardEmptyState,
    isDefaultBoardFilters,
    sortWatchlistBooks,
    visiblePlatforms,
    watchlistPresentInFeed,
    type BoardFilters,
    type BoardSort,
  } from "$lib/board-filters";
  import { watchlist } from "$lib/watchlist.svelte";

  let {
    booktokph,
    phbookclub,
    goodreads,
    fullFeed,
    status,
    mode,
    error,
    activeVibeFilter,
    setActiveVibeFilter,
    filters = DEFAULT_BOARD_FILTERS,
    onSearchChange,
    onSortChange,
    onToggleSource,
    onGenreChange,
    onToggleWatch,
    onClearFilters,
  }: {
    booktokph: TrendingBook[];
    phbookclub: TrendingBook[];
    goodreads: TrendingBook[];
    /** Unfiltered feed (147): genre options, platform counts and the
        not-in-feed watchlist count derive from this, never from the
        watch-narrowed lists. Optional in tests; falls back to the boards. */
    fullFeed?: TrendingBook[];
    status: string;
    mode: string;
    error: string | null;
    activeVibeFilter: string;
    setActiveVibeFilter: (filter: string) => void;
    filters?: BoardFilters;
    onSearchChange?: (q: string) => void;
    onSortChange?: (sort: BoardSort) => void;
    onToggleSource?: (key: PlatformKey) => void;
    onGenreChange?: (genre: string | null) => void;
    onToggleWatch?: (watch: boolean) => void;
    onClearFilters?: () => void;
  } = $props();

  $effect(() => {
    if (!browser) return;
    watchlist.hydrate();
  });

  const boards = $derived<Record<PlatformKey, TrendingBook[]>>({
    booktokph,
    phbookclub,
    goodreads,
  });
  // Watchlist state (147): saved keys from the local store. Until hydration
  // the set is empty, so a ?watch=1 view renders its dedicated empty panel
  // only after the store has read storage (no false-empty flash).
  const savedKeys = $derived(new Set(watchlist.entries.map((entry) => entry.canonicalKey)));
  const watchHydrated = $derived(watchlist.hydrated);
  const watchCount = $derived(watchlist.count);
  // Deduped by canonicalKey: the no-fullFeed fallback concatenates the three
  // board lists, where a convergent title legitimately appears twice.
  const feedBooks = $derived.by<TrendingBook[]>(() => {
    const source =
      fullFeed && fullFeed.length > 0
        ? fullFeed
        : [...boards.booktokph, ...boards.phbookclub, ...boards.goodreads];
    const seen = new Set<string>();
    return source.filter((book) => {
      if (seen.has(book.canonicalKey)) return false;
      seen.add(book.canonicalKey);
      return true;
    });
  });
  const savedInFeedCount = $derived(watchlistPresentInFeed(feedBooks, savedKeys).length);
  const missingWatchCount = $derived(Math.max(0, watchCount - savedInFeedCount));
  // URL board filters compose on top of the vibe-filtered board lists the
  // store already narrowed: the watchlist narrows to the saved set first
  // (inside applyBoardFilters), then q/genre/src, then the chosen sort. In
  // the watch view at the default sort, the saved set orders by trend score
  // with canonicalKey tiebreaks (148); an explicit sort still wins.
  const appliedBoards = $derived.by(() => {
    const applied = applyBoardFilters(boards, filters, savedKeys);
    if (filters.watch && filters.sort === "board") {
      for (const key of visiblePlatforms(filters)) {
        applied[key] = sortWatchlistBooks(applied[key]);
      }
    }
    return applied;
  });
  const visible = $derived(visiblePlatforms(filters));
  // Genre options and platform counts derive from the FULL feed (147), so a
  // watchlist-only view never silently narrows the offered options.
  const genres = $derived(derivedGenres(feedBooks));
  // Result counts unique books (a convergent title sits on two boards but is
  // one title), so the "Showing X of Y titles" line stays literally true.
  const totalCount = $derived(new Set(feedBooks.map((b) => b.canonicalKey)).size);
  const shownCount = $derived(
    new Set(visible.flatMap((key) => appliedBoards[key]).map((b) => b.canonicalKey)).size,
  );
  // Fully filtered-out state (142): only when the feed handed us books, URL
  // filters are active, and every visible board came back empty. Loading and
  // error states keep their existing board cards instead.
  const emptyState = $derived(
    totalCount > 0 && !isDefaultBoardFilters(filters) && shownCount === 0
      ? describeBoardEmptyState(filters)
      : null,
  );
  // Dedicated watchlist empty states (147), reusing the 142 panel pattern:
  // nothing saved yet, or nothing saved is in the current feed. Saved books
  // absent from the feed stay saved and counted; no row is fabricated.
  const watchEmpty = $derived.by<{ heading: string; body: string } | null>(() => {
    if (!filters.watch || !watchHydrated || shownCount > 0 || totalCount === 0) return null;
    if (watchCount === 0) {
      return {
        heading: "Your watchlist is empty.",
        body: "Bookmark a title with its Bookmark button and your saved titles will show here.",
      };
    }
    if (savedInFeedCount === 0) {
      return {
        heading: "None of your bookmarked titles are in the current feed.",
        body: `Your watchlist still holds ${watchCount} saved ${watchCount === 1 ? "title" : "titles"}. Saved titles come back here when they reappear in the feed.`,
      };
    }
    return null;
  });
  // Built as one string (154): inline {#if} whitespace would be trimmed by
  // Svelte, gluing the parenthetical error to the sentence.
  const staleLine = $derived(
    `Showing the latest known-good snapshot while fresh data is unavailable.${error ? ` (${error})` : ""}`,
  );
  const PLATFORM_FEED_LABELS: Record<PlatformKey, string> = {
    booktokph: "tiktok",
    phbookclub: "reddit",
    goodreads: "goodreads",
  };
  const platformCounts = $derived.by<Partial<Record<PlatformKey, number>>>(() => {
    const counts = {} as Partial<Record<PlatformKey, number>>;
    for (const key of PLATFORM_ORDER) {
      const label = PLATFORM_FEED_LABELS[key];
      counts[key] = feedBooks.filter((book) =>
        book.sources.some((source) => source.toLowerCase() === label),
      ).length;
    }
    return counts;
  });
</script>

<section
  id="trending-board"
  tabindex="-1"
  class="bg-black section-bp"
  aria-label="Book trend rankings for the Philippines"
>
  <div class="container-bp">
    {#if mode === "demo" || status !== "ok"}
      <div
        class="mb-8 rounded-card border border-signal/30 bg-signal/10 px-5 py-4 font-data text-xs text-white/70"
        role="status"
      >
        {#if mode === "demo"}<strong class="mr-2 text-offwhite">DEMO DATA</strong>{/if}
        {#if status === "loading"}Loading the latest published snapshot…{/if}
        {#if status === "warming"}No published snapshot is available yet.{/if}
        {#if status === "stale"}{staleLine}{/if}
        {#if status === "error"}{error || "Trend data is currently unavailable."}{/if}
      </div>
    {/if}

    <div class="mb-8">
      <Reveal
        as="p"
        y={24}
        duration={600}
        delay={0}
        rootMargin="0px 0px -15% 0px"
        class="font-data text-xs text-signal uppercase mb-4 tracking-eyebrow"
        aria-hidden="true"
      >
        // Trend Rankings
      </Reveal>
      <Reveal
        as="h2"
        y={24}
        duration={600}
        delay={80}
        rootMargin="0px 0px -15% 0px"
        class="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none text-white"
      >
        Trending in the
        <span class="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-3">
          Philippines.
        </span>
      </Reveal>
      <Reveal
        as="p"
        y={24}
        duration={600}
        delay={160}
        rootMargin="0px 0px -15% 0px"
        class="font-data text-xs text-white/50 mt-6 max-w-xl leading-relaxed tracking-[0.05em]"
      >
        Separated by platform. Ranked by trend score. The page checks for a new snapshot every 60 seconds.
      </Reveal>
    </div>

    <VibeFilterBar activeFilter={activeVibeFilter} setActiveFilter={setActiveVibeFilter} />

    <BoardFilterBar {filters} {platformCounts} {genres} {shownCount} {totalCount} {watchCount} {onSearchChange} {onSortChange} {onToggleSource} {onGenreChange} {onToggleWatch} {onClearFilters} />

    {#if filters.watch && watchHydrated && missingWatchCount > 0 && shownCount > 0}
      <p role="status" class="font-data text-xs text-white/50 mt-4">
        {missingWatchCount} bookmarked {missingWatchCount === 1 ? "title is" : "titles are"} not in the current feed.
      </p>
    {/if}

    {#if watchEmpty}
      <div class="mt-10 rounded-card border border-white/[0.07] bg-surface px-5 py-10 md:px-8">
        <h3 class="font-heading text-xl font-bold text-white">{watchEmpty.heading}</h3>
        <p class="font-data text-sm text-white/60 mt-3 leading-relaxed">{watchEmpty.body}</p>
        <button
          type="button"
          onclick={() => onClearFilters?.()}
          class="mt-5 inline-flex min-h-11 items-center rounded-tag border border-signal px-4 font-data text-xs font-bold text-white transition-colors hover:bg-signal/10"
        >
          Clear all filters
        </button>
      </div>
    {:else if emptyState}
      <div class="mt-10 rounded-card border border-white/[0.07] bg-surface px-5 py-10 md:px-8">
        <h3 class="font-heading text-xl font-bold text-white">No titles match these filters.</h3>
        <p class="font-data text-sm text-white/60 mt-3 leading-relaxed">
          Active filters: {emptyState.labels.map((label) => label.label).join("; ")}.
        </p>
        <p class="font-data text-sm text-white/60 mt-2 leading-relaxed">{emptyState.suggestion}</p>
        <button
          type="button"
          onclick={() => onClearFilters?.()}
          class="mt-5 inline-flex min-h-11 items-center rounded-tag border border-signal px-4 font-data text-xs font-bold text-white transition-colors hover:bg-signal/10"
        >
          Clear all filters
        </button>
      </div>
    {:else}
      <div class="flex flex-col gap-16 mt-10">
          {#each visible as platformKey (platformKey)}
            <PlatformBoard {platformKey} books={appliedBoards[platformKey]} />
          {/each}
      </div>
    {/if}
  </div>
</section>
