<script lang="ts">
  import { browser } from "$app/environment";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Hero from "$lib/components/Hero.svelte";
  import BookOfTheWeek from "$lib/components/BookOfTheWeek.svelte";
  import ConvergenceDetector from "$lib/components/ConvergenceDetector.svelte";
  import TrendingBoard from "$lib/components/TrendingBoard.svelte";
  import Features from "$lib/components/Features.svelte";
  import DataProtocol from "$lib/components/DataProtocol.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import SectionBoundary from "$lib/components/SectionBoundary.svelte";
  import SectionSkeleton from "$lib/components/SectionSkeleton.svelte";
  import { createBookData } from "$lib/book-data.svelte";
  import {
    DEFAULT_BOARD_FILTERS,
    parseBoardFilters,
    serializeBoardFilters,
    toggleBoardSource,
    type BoardFilters,
  } from "$lib/board-filters";

  const data = createBookData();

  // Home board filters are URL state (?q=&sort=&src=&genre=&watch=): shareable,
  // reload-safe, and untouched by the 60s poll, which only replaces book data.
  // Debounced search replaces the current history entry; discrete toggles
  // push a new one. Unrelated params ride along via serialize's base.
  // SSR-safe initial state is the default filter: SvelteKit forbids reading
  // url.searchParams while prerendering home, so the URL is synced in only
  // from a browser effect (which also tracks back/forward navigation).
  let boardFilters = $state<BoardFilters>({ ...DEFAULT_BOARD_FILTERS, sources: [] });
  $effect(() => {
    if (!browser) return;
    boardFilters = parseBoardFilters(page.url.searchParams);
  });

  function updateBoardFilters(next: BoardFilters, mode: "replace" | "push") {
    const query = serializeBoardFilters(next, page.url.searchParams);
    const target = `${page.url.pathname}${query ? `?${query}` : ""}${page.url.hash}`;
    void goto(target, {
      replaceState: mode === "replace",
      keepFocus: true,
      noScroll: true,
    });
  }

  // Poll only in the browser: SSR/prerender never opens the 60s interval.
  $effect(() => {
    if (!browser) return;
    return data.start();
  });

  // The board always renders so #trending-board exists in the prerendered HTML:
  // the skip link must reach it before hydration. Its own banner covers loading.
  const firstSnapshotPending = $derived(data.status === "loading" && data.fullFeed.length === 0);
</script>

<main>
  <Hero lastUpdated={data.lastUpdated} />

  {#if firstSnapshotPending}
    <!-- Skeleton covers the first snapshot only, as the legacy Suspense fallback did. -->
    <SectionSkeleton />
  {:else}
    <SectionBoundary>
      <BookOfTheWeek fullFeed={data.fullFeed} />
    </SectionBoundary>

    <SectionBoundary>
      <ConvergenceDetector fullFeed={data.fullFeed} />
    </SectionBoundary>
  {/if}

  <SectionBoundary
    title="Trend data unavailable"
    message="BookPulse couldn't load the live rankings. The data pipeline may need a moment. Try refreshing."
  >
    <TrendingBoard
      booktokph={data.booktokph}
      phbookclub={data.phbookclub}
      goodreads={data.goodreads}
      fullFeed={data.fullFeed}
      status={data.status}
      mode={data.mode}
      error={data.error}
      activeVibeFilter={data.activeVibeFilter}
      setActiveVibeFilter={data.setActiveVibeFilter}
      filters={boardFilters}
      onSearchChange={(q) => updateBoardFilters({ ...boardFilters, q }, "replace")}
      onSortChange={(sort) => updateBoardFilters({ ...boardFilters, sort }, "push")}
      onToggleSource={(key) =>
        updateBoardFilters({ ...boardFilters, sources: toggleBoardSource(boardFilters.sources, key) }, "push")}
      onGenreChange={(genre) => updateBoardFilters({ ...boardFilters, genre }, "push")}
      onToggleWatch={(watch) => updateBoardFilters({ ...boardFilters, watch }, "push")}
      onClearFilters={() => updateBoardFilters({ ...DEFAULT_BOARD_FILTERS, sources: [] }, "push")}
    />
  </SectionBoundary>

  <SectionBoundary>
    <Features booktokph={data.booktokph} phbookclub={data.phbookclub} goodreads={data.goodreads} />
  </SectionBoundary>

  <SectionBoundary>
    <DataProtocol />
  </SectionBoundary>
</main>

<Footer />
