<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import type { IconName } from "$lib/components/icon-paths";
  import type { TrendingBook } from "$lib/trending-types";
  import { bookHref } from "$lib/book-detail-types";
  import BookmarkToggle from "$lib/components/BookmarkToggle.svelte";
  import { sanitize } from "$lib/sanitize";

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

  // Legacy: filter convergent, sort by platformCount then score, first six.
  const convergentBooks = $derived(
    (fullFeed ?? [])
      .filter((b) => b.isConvergent)
      .sort(
        (a, b) =>
          b.platformCount - a.platformCount ||
          (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0),
      )
      .slice(0, 6),
  );
</script>

{#if convergentBooks.length > 0}
  <section
    id="convergence-detector"
    class="bg-black section-bp"
    aria-label="Cross-platform convergence"
  >
    <div class="container-bp">
      <div class="flex items-center gap-3 mb-2">
        <div
          class="w-10 h-10 rounded-icon bg-signal/10 border border-signal/20 flex items-center justify-center shrink-0"
        >
          <Icon name="layers" size={18} class="text-signal" />
        </div>
        <div>
          <h2 class="font-heading text-2xl md:text-3xl font-bold text-white tracking-tight">
            Cross-Platform Convergence
          </h2>
          <p class="font-data text-micro text-white/50 tracking-wider uppercase mt-1">
            Books trending on 2+ platforms simultaneously
          </p>
        </div>
      </div>

      <p class="font-data text-xs text-white/50 mb-8 max-w-lg leading-relaxed tracking-[0.03em]">
        When a book appears on multiple platforms at once, it signals genuine reader excitement — not
        algorithmic amplification.
      </p>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each convergentBooks as book, i (book.id)}
          {@const safeGenre = sanitize(book.genre)}
          <Reveal y={30} duration={600} delay={i * 80} rootMargin="0px 0px -15% 0px" class="h-full">
            <!-- Card surface moved to the wrapper (146) so the bookmark toggle
                 can sit in flow below the link, never nested inside it. The
                 link still covers the whole card body (134). -->
            <div class="convergence-card relative flex h-full flex-col">
            <a
              href={bookHref(book.canonicalKey)}
              aria-label={`View details for ${book.title} by ${book.author}`}
              class="group block min-w-0 flex-1"
            >
              <div class="flex items-start gap-4 mb-4">
                <BookCover cover={book.coverUrl} title={book.title} author={book.author} size={56} />
                <div class="min-w-0 flex-1">
                  <p
                    class="font-heading font-bold text-white text-base group-hover:text-signal-bright transition-colors truncate leading-tight"
                  >
                    {book.title}
                  </p>
                  <p class="font-data text-micro text-white/50 truncate mt-1">{book.author}</p>
                  {#if safeGenre}
                    <p class="font-data text-micro text-white/50 mt-0.5">{safeGenre}</p>
                  {/if}
                </div>
              </div>

              <div class="flex items-center gap-2 mb-4 flex-wrap">
                {#each book.sources ?? [] as src (src)}
                  <span
                    class="inline-flex items-center gap-1 bg-white/[0.06] text-white/50 rounded-full border border-white/[0.08] font-data text-micro px-2.5 py-0.5"
                  >
                    <Icon name={SOURCE_ICONS[src] ?? "layers"} size={9} />
                    {SOURCE_LABELS[src] || src}
                  </span>
                {/each}
              </div>

              <div class="flex items-center justify-between">
                <div class="flex items-baseline gap-1">
                  <span class="font-data text-2xl font-bold text-signal tabular-nums">
                    {book.trendScore || book.velocityScore}
                  </span>
                  <span class="font-data text-micro text-white/50">/100</span>
                </div>
                <span class="convergence-badge font-data px-2.5 py-1">
                  <Icon name="layers" size={9} />
                  {book.platformCount} PLATFORMS
                </span>
              </div>
            </a>
            <div class="mt-3 flex justify-end">
              <BookmarkToggle canonicalKey={book.canonicalKey} title={book.title} />
            </div>
            </div>
          </Reveal>
        {/each}
      </div>
    </div>
  </section>
{/if}
