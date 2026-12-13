<script lang="ts">
  import { browser } from "$app/environment";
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

  const data = createBookData();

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
      status={data.status}
      mode={data.mode}
      error={data.error}
      activeVibeFilter={data.activeVibeFilter}
      setActiveVibeFilter={data.setActiveVibeFilter}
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
