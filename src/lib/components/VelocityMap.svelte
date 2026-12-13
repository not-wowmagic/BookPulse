<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import type { TrendingBook } from "$lib/trending-types";

  let { primary }: { primary: TrendingBook | undefined } = $props();

  // Real snapshot numbers only (154): the legacy card drew a synthesized
  // rising curve from the score and labelled it 24-hour velocity. There is
  // no per-hour series on the home payload, so the card now shows the top
  // BookTokPH book with its published score, 24h mentions, and score change.
  const mentionsCompact = $derived(
    primary && primary.mentions >= 1000
      ? `${(primary.mentions / 1000).toFixed(1)}K`
      : String(primary?.mentions ?? 0),
  );
  const changeLabel = $derived(
    primary?.scoreChange === null || primary?.scoreChange === undefined
      ? "—"
      : primary.scoreChange > 0
        ? `+${primary.scoreChange}`
        : String(primary.scoreChange),
  );
</script>

<div class="card-brutal flex flex-col min-h-[380px] h-full">
  <div class="flex items-center gap-2 mb-6">
    <div class="w-8 h-8 bg-black rounded-icon flex items-center justify-center">
      <Icon name="trending-up" size={15} class="text-signal" />
    </div>
    <span class="font-heading font-bold text-xs tracking-wide uppercase">Top on BookTokPH</span>
  </div>

  {#if primary}
    <div class="flex items-center gap-3 mb-6">
      <BookCover cover={primary.coverUrl} title={primary.title} author={primary.author} size={40} />
      <div class="min-w-0">
        <p class="font-drama text-base leading-tight truncate">{primary.title}</p>
        <p class="font-data text-micro text-midgray mt-0.5 truncate">{primary.author}</p>
      </div>
    </div>

    <div class="flex-1 flex flex-col justify-center bg-paper rounded-card p-4">
      <div class="flex items-baseline gap-1">
        <span class="font-data text-5xl font-bold text-signal tabular-nums">{primary.trendScore}</span>
        <span class="font-data text-xs text-black/60">/100</span>
      </div>
      <p class="font-data text-micro text-black/70 uppercase tracking-wider mt-1">Trend score</p>

      <div class="grid grid-cols-2 gap-3 mt-6">
        <div>
          <p class="font-data text-xl font-bold tabular-nums">{mentionsCompact}</p>
          <p class="font-data text-micro text-black/70 uppercase tracking-wider mt-0.5">Mentions (24h)</p>
        </div>
        <div>
          <p class="font-data text-xl font-bold tabular-nums">{changeLabel}</p>
          <p class="font-data text-micro text-black/70 uppercase tracking-wider mt-0.5">Score change</p>
        </div>
      </div>
    </div>

    <p class="font-data text-micro text-midgray mt-5">
      Highest trend score in the current snapshot. Rank #{primary.rank} overall.
    </p>
  {:else}
    <p class="flex-1 font-data text-xs text-black/60 leading-relaxed">
      No BookTokPH titles in the current snapshot yet.
    </p>
  {/if}
</div>
