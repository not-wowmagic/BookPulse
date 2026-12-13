<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import type { TrendingBookPayload } from "$lib/book-detail-types";

  let { book }: { book: TrendingBookPayload } = $props();

  const score = $derived(Number(book.trendScore) || 0);
  const mentionsCompact = $derived(
    book.mentions24h >= 1000 ? `${(book.mentions24h / 1000).toFixed(1)}K` : String(book.mentions24h || 0),
  );

  // Signed deltas: positive reads "+N", negative keeps its minus, a real
  // zero reads "0", and only null renders the fixed "—" slot so missing
  // values never shift the grid.
  function signed(value: number | null): string {
    if (value === null || value === undefined) return "—";
    return value > 0 ? `+${value}` : String(value);
  }
  function deltaTone(value: number | null): string {
    if (value === null || value === undefined || value === 0) return "text-white/50";
    return value > 0 ? "text-up" : "text-down";
  }
</script>

<section class="bg-black section-bp !pt-0" aria-label="Trend score details">
  <div class="container-bp">
    <Reveal y={24} duration={600} rootMargin="0px 0px -10% 0px">
      <dl
        class="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 bg-surface border border-white/[0.07] rounded-container px-6 py-8 md:px-10"
      >
        <div>
          <dd class="flex items-baseline whitespace-nowrap">
            <span class="font-data text-4xl md:text-5xl font-bold text-signal tabular-nums">
              {score}
            </span>
            <span class="font-data text-xs text-white/50 ml-1">/100</span>
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Trend score
          </dt>
        </div>

        <div>
          <dd class="font-data text-2xl md:text-3xl font-bold text-white tabular-nums">
            {book.previousTrendScore ?? "—"}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Previous score
          </dt>
        </div>

        <div>
          <dd
            class={`flex items-center gap-1.5 font-data text-2xl md:text-3xl font-bold tabular-nums ${deltaTone(book.scoreChange)}`}
          >
            {#if book.scoreChange !== null && book.scoreChange > 0}
              <Icon name="trending-up" size={18} />
            {:else if book.scoreChange !== null && book.scoreChange < 0}
              <Icon name="trending-down" size={18} />
            {/if}
            {signed(book.scoreChange)}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Score change
          </dt>
        </div>

        <div>
          <dd class="font-data text-2xl md:text-3xl font-bold text-white tabular-nums">
            #{book.rank}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">Rank</dt>
        </div>

        <div>
          <dd class="font-data text-2xl md:text-3xl font-bold text-white tabular-nums">
            {book.previousRank ?? "—"}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Previous rank
          </dt>
        </div>

        <div>
          <dd
            class={`flex items-center gap-1.5 font-data text-2xl md:text-3xl font-bold tabular-nums ${deltaTone(book.rankChange)}`}
          >
            {#if book.rankChange !== null && book.rankChange > 0}
              <Icon name="arrow-up" size={16} />
            {:else if book.rankChange !== null && book.rankChange < 0}
              <Icon name="arrow-down" size={16} />
            {/if}
            {signed(book.rankChange)}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Rank change
          </dt>
        </div>

        <div>
          <dd class="font-data text-2xl md:text-3xl font-bold text-white tabular-nums">
            {mentionsCompact}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">
            Mentions (24h)
          </dt>
        </div>

        <div>
          <dd class="font-data text-2xl md:text-3xl font-bold text-white tabular-nums">
            {book.sourceCount}
          </dd>
          <dt class="font-data text-micro text-white/50 mt-2 uppercase tracking-wider">Sources</dt>
        </div>
      </dl>
    </Reveal>
  </div>
</section>
