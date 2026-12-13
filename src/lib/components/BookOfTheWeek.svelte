<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import type { IconName } from "$lib/components/icon-paths";
  import type { TrendingBook } from "$lib/trending-types";
  import { bookHref } from "$lib/book-detail-types";
  import BookmarkToggle from "$lib/components/BookmarkToggle.svelte";

  const SOURCE_ICONS: Record<string, IconName> = {
    TikTok: "hash",
    Reddit: "message-circle",
    Goodreads: "book-open",
    NYT: "newspaper",
  };

  const SOURCE_LABELS: Record<string, string> = {
    TikTok: "BookTokPH",
    Reddit: "r/phbookclub",
    Goodreads: "Goodreads",
    NYT: "NYT",
  };

  let { fullFeed }: { fullFeed: TrendingBook[] } = $props();

  const topBook = $derived(fullFeed?.[0]);
</script>

{#if topBook}
  <section id="book-of-the-week" class="bg-black section-bp" aria-label="Top trending book in the latest snapshot">
    <div class="container-bp">
      <Reveal y={40} scale={0.98} duration={800} rootMargin="0px 0px -12% 0px" class="book-of-week-card">
        <!-- Whole card is the detail link (134); hover only recolors the
             existing border, so nothing shifts. -->
        <a
          href={bookHref(topBook.canonicalKey)}
          aria-label={`View details for ${topBook.title} by ${topBook.author}`}
          class="book-of-week-card__link block"
        >
        <div class="book-of-week-card__bg" aria-hidden="true"></div>

        <div class="relative z-10 flex flex-col md:flex-row items-center gap-8 md:gap-12 p-6 md:p-12">
          <div class="flex-shrink-0">
            <BookCover cover={topBook.coverUrl} title={topBook.title} author={topBook.author} size={140} />
          </div>

          <div class="flex-1 min-w-0 text-center md:text-left">
            <div class="flex items-center justify-center md:justify-start gap-3 mb-4">
              <div class="w-8 h-8 bg-signal rounded-icon flex items-center justify-center">
                <Icon name="crown" size={16} class="text-white" />
              </div>
              <span class="font-data text-micro text-offwhite uppercase tracking-[0.25em] font-bold">
                Top of the latest snapshot
              </span>
            </div>

            <h2 class="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight mb-3">
              {topBook.title}
            </h2>
            <p class="font-drama text-xl md:text-2xl text-white/50 mb-6">by {topBook.author}</p>

            <div class="flex flex-wrap items-center justify-center md:justify-start gap-4 md:gap-6 mb-6">
              <div>
                <span class="flex items-baseline whitespace-nowrap">
                  <span class="font-data text-3xl font-bold text-signal tabular-nums">
                    {topBook.trendScore}
                  </span>
                  <span class="font-data text-xs text-white/50 ml-1">/100</span>
                </span>
                <p class="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Trend Score</p>
              </div>
              <div class="w-px h-10 bg-white/10"></div>
              <div>
                <span class="font-data text-3xl font-bold text-white tabular-nums">{topBook.platformCount}</span>
                <p class="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Platforms</p>
              </div>
              <div class="w-px h-10 bg-white/10"></div>
              <div>
                <span class="font-data text-3xl font-bold text-white tabular-nums">
                  {topBook.mentions >= 1000 ? `${(topBook.mentions / 1000).toFixed(1)}K` : topBook.mentions}
                </span>
                <p class="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Mentions (24h)</p>
              </div>
            </div>

            <div class="flex items-center justify-center md:justify-start gap-2 flex-wrap">
              {#each topBook.sources ?? [] as src (src)}
                <span
                  class="inline-flex items-center gap-1.5 bg-white/[0.06] text-white/50 rounded-full border border-white/[0.08] font-data text-micro px-3 py-1"
                >
                  <Icon name={SOURCE_ICONS[src] ?? "layers"} size={10} />
                  {SOURCE_LABELS[src] || src}
                </span>
              {/each}
            </div>
          </div>
        </div>
        </a>
        <!-- Sibling of the whole-card link, never inside it: 44px icon toggle
             in the card corner, above the link layer (z-20). -->
        <div class="absolute right-4 top-4 z-20">
          <BookmarkToggle
            canonicalKey={topBook.canonicalKey}
            title={topBook.title}
            variant="icon"
          />
        </div>
      </Reveal>
    </div>
  </section>
{/if}
