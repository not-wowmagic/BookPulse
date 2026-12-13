<script lang="ts">
  import PlatformBoard from "./PlatformBoard.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import VibeFilterBar from "./VibeFilterBar.svelte";
  import { PLATFORM_ORDER, type PlatformKey } from "$lib/platform-config";
  import type { TrendingBook } from "$lib/trending-types";

  let {
    booktokph,
    phbookclub,
    goodreads,
    status,
    mode,
    error,
    activeVibeFilter,
    setActiveVibeFilter,
  }: {
    booktokph: TrendingBook[];
    phbookclub: TrendingBook[];
    goodreads: TrendingBook[];
    status: string;
    mode: string;
    error: string | null;
    activeVibeFilter: string;
    setActiveVibeFilter: (filter: string) => void;
  } = $props();

  const boards = $derived<Record<PlatformKey, TrendingBook[]>>({
    booktokph,
    phbookclub,
    goodreads,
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

    <div class="flex flex-col gap-16 mt-10">
        {#each PLATFORM_ORDER as platformKey (platformKey)}
          <PlatformBoard {platformKey} books={boards[platformKey]} />
        {/each}
    </div>
  </div>
</section>
