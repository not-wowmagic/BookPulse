<script lang="ts">
  import BookRow from "./BookRow.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import { PLATFORM_CONFIG, type PlatformKey } from "$lib/platform-config";
  import type { TrendingBook } from "$lib/trending-types";

  let {
    platformKey,
    books,
  }: { platformKey: PlatformKey; books: TrendingBook[] } = $props();

  const config = $derived(PLATFORM_CONFIG[platformKey]);
  // Legacy sort: trendScore, falling back to velocityScore.
  const sortedBooks = $derived(
    [...books].sort(
      (a, b) =>
        (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0),
    ),
  );
</script>

{#if sortedBooks.length === 0}
  <Reveal
    y={20}
    duration={600}
    rootMargin="0px 0px -12% 0px"
    class="bg-surface border border-white/[0.07] rounded-card overflow-hidden px-5 py-12 md:px-8"
  >
    <div class="flex items-center gap-4 mb-4">
      <div class="{config.accentBg} w-10 h-10 rounded-icon flex items-center justify-center">
        <Icon name={config.icon} size={18} class="text-white" />
      </div>
      <h3 class="font-heading text-lg font-bold text-white">{config.label}</h3>
    </div>
    <p class="font-data text-xs text-white/50">No books match the current filter.</p>
  </Reveal>
{:else}
  <Reveal
    y={20}
    duration={600}
    rootMargin="0px 0px -12% 0px"
    class="bg-surface border border-white/[0.07] rounded-card overflow-hidden"
    role="table"
    aria-label={`${config.label} trending books`}
  >
    <div
      class="flex items-center gap-4 md:gap-6 border-b border-white/[0.07] bg-surface-2 px-5 py-6 md:px-8"
    >
      <div class="{config.accentBg} w-11 h-11 rounded-icon flex items-center justify-center flex-shrink-0">
        <Icon name={config.icon} size={20} class="text-white" />
      </div>
      <div class="flex-1 min-w-0">
        <h3 class="font-heading text-xl md:text-2xl font-bold text-white tracking-tight leading-none">
          {config.label}
        </h3>
        <p class="font-data text-micro text-white/50 tracking-wide mt-1.5">{config.sublabel}</p>
      </div>
      <span
        class="font-data text-micro text-white/50 tracking-widest uppercase hidden sm:block"
        aria-hidden="true"
      >
        {sortedBooks.length} titles
      </span>
    </div>

    <div
      class="hidden md:grid book-grid-v2 border-b border-white/[0.04] bg-surface-2 px-8 py-3"
      role="row"
    >
      <div role="columnheader" class="text-right font-data text-micro text-white/50 uppercase tracking-eyebrow">
        #
      </div>
      <div role="columnheader" class="font-data text-micro text-white/50 uppercase tracking-eyebrow">
        Title
      </div>
      <div role="columnheader" class="text-right font-data text-micro text-white/50 uppercase tracking-eyebrow">
        {config.statLabel}
      </div>
      <div role="columnheader" class="text-center font-data text-micro text-white/50 uppercase tracking-eyebrow">
        Previous
      </div>
      <div role="columnheader" class="text-right font-data text-micro text-white/50 uppercase tracking-eyebrow">
        Δ
      </div>
      <div role="columnheader" class="text-right font-data text-micro text-white/50 uppercase tracking-eyebrow">
        Score
      </div>
      <div role="columnheader" class="text-right font-data text-micro text-white/50 uppercase tracking-eyebrow">
        Status
      </div>
    </div>

    <div role="rowgroup">
      {#each sortedBooks as book, i (book.id)}
        <BookRow {book} rank={i + 1} {config} />
      {/each}
    </div>
  </Reveal>
{/if}
