<script lang="ts">
  import { browser } from "$app/environment";
  import Hero from "$lib/components/Hero.svelte";
  import { createBookData } from "$lib/book-data.svelte";

  const data = createBookData();

  // Poll only in the browser: SSR/prerender never opens the 60s interval.
  $effect(() => {
    if (!browser) return;
    return data.start();
  });
</script>

<Hero lastUpdated={data.lastUpdated} />
