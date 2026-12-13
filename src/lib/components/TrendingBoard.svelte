<script lang="ts">
  import PlatformBoard from "./PlatformBoard.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import VibeFilterBar from "./VibeFilterBar.svelte";
  import BoardFilterBar from "./BoardFilterBar.svelte";
  import type { PlatformKey } from "$lib/platform-config";
  import type { TrendingBook } from "$lib/trending-types";
  import {
    applyBoardFilters,
    DEFAULT_BOARD_FILTERS,
    derivedGenres,
    describeBoardEmptyState,
    isDefaultBoardFilters,
    visiblePlatforms,
    type BoardFilters,
    type BoardSort,
  } from "$lib/board-filters";

  let {
    booktokph,
    phbookclub,
    goodreads,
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
    onClearFilters,
  }: {
    booktokph: TrendingBook[];
    phbookclub: TrendingBook[];
    goodreads: TrendingBook[];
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
    onClearFilters?: () => void;
  } = $props();

  const boards = $derived<Record<PlatformKey, TrendingBook[]>>({
    booktokph,
    phbookclub,
    goodreads,
  });
  // URL board filters compose on top of the vibe-filtered board lists the
  // store already narrowed: q/genre/src plus the chosen sort order.
  const appliedBoards = $derived(applyBoardFilters(boards, filters));
  const visible = $derived(visiblePlatforms(filters));
  // Chip counts read the lists as handed to this section (post vibe-filter,
  // pre URL filters) so they describe what each board currently holds.
  // Genre options come from the books this section received (the feed after
  // the store's vibe narrowing); the frozen demo fixture carries none.
  const genres = $derived(
    derivedGenres([...boards.booktokph, ...boards.phbookclub, ...boards.goodreads]),
  );
  // Result counts unique books (a convergent title sits on two boards but is
  // one title), so the "Showing X of Y titles" line stays literally true.
  const totalCount = $derived(
    new Set([...boards.booktokph, ...boards.phbookclub, ...boards.goodreads].map((b) => b.canonicalKey)).size,
  );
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
  const platformCounts = $derived<Partial<Record<PlatformKey, number>>>({
    booktokph: boards.booktokph.length,
    phbookclub: boards.phbookclub.length,
    goodreads: boards.goodreads.length,
  });
</script>

<section
  id="trending-board"
  tabindex="-1"
  class="bg-black section-bp"
  aria-label="Live book trend rankings for the Philippines"
>
  <div class="container-bp">
    {#if mode === "demo" || status !== "ok"}
      <div
        class="mb-8 rounded-card border border-signal/30 bg-signal/10 px-5 py-4 font-data text-xs text-white/70"
        role="status"
      >
        {#if mode === "demo"}<strong class="mr-2 text-signal">DEMO DATA</strong>{/if}
        {#if status === "loading"}Loading the latest published snapshot…{/if}
        {#if status === "warming"}The pipeline has not published its first snapshot yet.{/if}
        {#if status === "stale"}Showing the latest known-good snapshot while fresh data is unavailable.{/if}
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
        // Live Rankings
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
        Separated by platform. Ranked by trend velocity. Auto-updated every 60 seconds.
      </Reveal>
    </div>

    <VibeFilterBar activeFilter={activeVibeFilter} setActiveFilter={setActiveVibeFilter} />

    <BoardFilterBar {filters} {platformCounts} {genres} {shownCount} {totalCount} {onSearchChange} {onSortChange} {onToggleSource} {onGenreChange} {onClearFilters} />

    {#if emptyState}
      <div class="mt-10 rounded-card border border-white/[0.07] bg-surface px-5 py-10 md:px-8">
        <h3 class="font-heading text-xl font-bold text-white">No titles match these filters.</h3>
        <p class="font-data text-sm text-white/60 mt-3 leading-relaxed">
          Active filters: {emptyState.labels.map((label) => label.label).join("; ")}.
        </p>
        <p class="font-data text-sm text-white/60 mt-2 leading-relaxed">{emptyState.suggestion}</p>
        <button
          type="button"
          onclick={() => onClearFilters?.()}
          class="mt-5 inline-flex min-h-11 items-center rounded-tag border border-signal/50 px-4 font-data text-xs font-bold text-signal transition-colors hover:border-signal hover:bg-signal/10"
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
