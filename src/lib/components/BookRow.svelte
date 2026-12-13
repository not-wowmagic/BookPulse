<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import type { TrendingBook } from "$lib/trending-types";
  import { sanitize } from "$lib/sanitize";
  import { spreadTimelineParts } from "$lib/spread-timeline";
  import { bookHref } from "$lib/book-detail-types";
  import BookmarkToggle from "$lib/components/BookmarkToggle.svelte";
  import type { PlatformConfig } from "$lib/platform-config";

  let { book, rank, config }: { book: TrendingBook; rank: number; config: PlatformConfig } = $props();

  const safeTitle = $derived(sanitize(book.title));
  const safeAuthor = $derived(sanitize(book.author));
  const safeGenre = $derived(sanitize(book.genre));
  const safeVibe = $derived(sanitize(book.vibe));
  // 119: genre/vibe suffixes render only when a real value exists.
  const metaParts = $derived([safeGenre, safeVibe].filter((part) => part.length > 0));
  // 120: spread timeline only when firstSeenBySource covers 2+ sources.
  const spreadParts = $derived(spreadTimelineParts(book.firstSeenBySource));
  // 121: buy links only from buySearchUrls, https destinations only.
  const buyLinks = $derived(
    [
      { label: "Shopee", url: book.buySearchUrls?.shopee },
      { label: "Lazada", url: book.buySearchUrls?.lazada },
      { label: "Fully Booked", url: book.buySearchUrls?.fullyBooked },
    ].filter((link) => typeof link.url === "string" && link.url.startsWith("https://")),
  );
  const score = $derived(Number(book.trendScore) || 0);
  const delta = $derived(book.scoreChange);
  const scoreColor = $derived(
    score >= 85 ? "text-signal-bright" : score >= 70 ? "text-white/50 md:text-white" : "text-white/50 md:text-white/40",
  );
</script>

<div
  class="book-row-single book-grid-v2 group relative border-b border-white/[0.04] last:border-none hover:bg-white/[0.02] transition-colors duration-200 px-5 py-5 md:px-8 md:py-6"
  role="row"
  aria-label={`Rank ${rank}: ${safeTitle} by ${safeAuthor}, score ${score}`}
>
  <div class="br-rank flex items-center justify-end" role="cell">
    <span class="font-data text-base md:text-xl font-bold text-white/50 md:text-white/40 tabular-nums">
      {String(rank).padStart(2, "0")}
    </span>
  </div>

  <div class="br-title flex items-center gap-3 md:gap-4 min-w-0" role="cell">
    <BookCover cover={book.coverUrl} title={safeTitle} author={safeAuthor} size={48} />
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5 md:gap-2">
        <p
          class="font-heading font-semibold text-white text-base md:text-lg group-hover:text-signal-bright transition-colors duration-200 truncate leading-tight"
        >
          <!-- Stretched-link press semantics (134): the ::after covers the whole
               row, so the row itself is the link target for touch, keyboard
               (Enter), and new-tab. Retailer links below sit above it (z-10). -->
          <a
            href={bookHref(book.canonicalKey)}
            aria-label={`View details for ${safeTitle} by ${safeAuthor}`}
            class="book-row-press after:absolute after:inset-0 after:content-['']"
          >
            {safeTitle}
          </a>
        </p>
        {#if book.isConvergent}
          <span
            class="convergence-badge font-data shrink-0"
            aria-label="Trending on multiple platforms"
          >
            <Icon name="layers" size={9} />
            <span class="hidden lg:inline">CROSSOVER</span>
          </span>
        {/if}
        {#if book.isPHAuthor}
          <span class="text-micro shrink-0 font-data">
            <span aria-hidden="true">🇵🇭</span><span class="sr-only">Filipino author</span>
          </span>
        {/if}
      </div>
      <p class="font-data text-micro text-white/50 truncate mt-1 md:mt-1.5 tracking-wide">
        {safeAuthor}
        {#if metaParts.length > 0}
          <span class="hidden md:inline text-white/50"> · {metaParts.join(" · ")}</span>
        {/if}
      </p>
      {#if spreadParts.length >= 2}
        <p class="font-data text-micro text-white/50 truncate mt-1 tracking-wide">
          Spread: {spreadParts.join(" · ")}
        </p>
      {/if}
      <div class="relative z-10 mt-2 flex flex-wrap items-center gap-2">
        {#if buyLinks.length > 0}
          <div
            class="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={`Search for ${safeTitle} by ${safeAuthor} on Shopee, Lazada, or Fully Booked`}
          >
            <span class="font-data text-micro text-white/50 uppercase tracking-widest">Search on</span>
            {#each buyLinks as link (link.label)}
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Search for ${safeTitle} by ${safeAuthor} on ${link.label}`}
                class="inline-flex items-center min-h-11 px-3 rounded-full border border-white/15 font-data text-micro text-white/70 transition-colors hover:text-white hover:border-signal/60"
              >
                {link.label}
              </a>
            {/each}
          </div>
        {/if}
        <!-- Bookmark sits above the stretched press link (relative z-10, like
             the retailer group above) and is always visible, never hover-only. -->
        <BookmarkToggle canonicalKey={book.canonicalKey} title={safeTitle} />
      </div>
    </div>
  </div>

  <div class="hidden md:flex text-right items-center justify-end" role="cell">
    <span class="font-data text-sm text-white/50 tabular-nums">
      {config.formatStat(book[config.statKey] || book.mentions || 0)}
    </span>
  </div>

  <div class="board-prev hidden md:flex items-center justify-center" role="cell">
    <span class="font-data text-xs text-white/50 tabular-nums">
      {book.previousTrendScore ?? "—"}
    </span>
  </div>

  <div class="br-delta flex items-center justify-end gap-1" role="cell">
    {#if delta !== null && delta > 0}
      <span class="momentum-tag momentum-tag--up font-data max-md:hidden">
        <Icon name="trending-up" size={10} />
        +{delta}
      </span>
      <span class="font-data text-micro tabular-nums text-up md:hidden">↑{delta}</span>
    {:else if delta !== null && delta < 0}
      <span class="momentum-tag momentum-tag--down font-data max-md:hidden">
        <Icon name="trending-down" size={10} />
        {delta}
      </span>
      <span class="font-data text-micro tabular-nums text-down md:hidden">↓{Math.abs(delta)}</span>
    {:else}
      <span class="momentum-tag momentum-tag--flat font-data max-md:hidden">—</span>
    {/if}
  </div>

  <div class="br-score flex items-center justify-end gap-1.5" role="cell">
    <span class="flex items-baseline">
      <span class="font-data text-lg md:text-xl font-bold tabular-nums {scoreColor}">{score}</span>
      <span class="font-data text-micro text-white/50 ml-0.5 hidden md:inline">/100</span>
    </span>
    {#if book.isTrending}
      <Icon name="zap" size={12} class="text-signal md:hidden" fill="currentColor" />
    {/if}
  </div>

  <div class="hidden md:flex items-center justify-end gap-2" role="cell">
    {#if book.isTrending}
      <div
        class="inline-flex items-center gap-2 bg-signal/10 text-offwhite rounded-full border border-signal/20 px-3 py-1.5"
      >
        <Icon name="zap" size={10} fill="currentColor" />
        <span class="font-data text-micro font-bold uppercase tracking-widest">Trending</span>
      </div>
    {:else}
      <div
        class="inline-flex items-center gap-2 bg-white/[0.04] text-white/60 rounded-full border border-white/8 px-3 py-1.5"
      >
        <Icon name="arrow-up" size={10} />
        <span class="font-data text-micro uppercase tracking-widest">Steady</span>
      </div>
    {/if}
  </div>
</div>
