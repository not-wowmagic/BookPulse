<script lang="ts">
  import { browser } from "$app/environment";
  import Hero from "$lib/components/Hero.svelte";
  import TrendingBoard from "$lib/components/TrendingBoard.svelte";
  import { createBookData } from "$lib/book-data.svelte";

  const data = createBookData();

  // Poll only in the browser: SSR/prerender never opens the 60s interval.
  $effect(() => {
    if (!browser) return;
    return data.start();
  });
</script>

<main>
  <Hero lastUpdated={data.lastUpdated} />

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
</main>
