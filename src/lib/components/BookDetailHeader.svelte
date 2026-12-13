<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import type { IconName } from "$lib/components/icon-paths";
  import { sourceDisplayLabel, type TrendingBookPayload } from "$lib/book-detail-types";
  import BookmarkToggle from "$lib/components/BookmarkToggle.svelte";
  import { sanitize } from "$lib/sanitize";

  let { book, mode }: { book: TrendingBookPayload; mode: string } = $props();

  const SOURCE_ICONS: Record<string, IconName> = {
    tiktok: "hash",
    reddit: "message-circle",
    goodreads: "book-open",
  };

  const safeTitle = $derived(sanitize(book.title));
  const safeAuthor = $derived(sanitize(book.author));
  // Genre/vibe are real only when the payload carries them; null hides the part.
  const metaParts = $derived(
    [sanitize(book.genre), sanitize(book.vibe)].filter((part) => part.length > 0),
  );
  const buyLinks = $derived(
    [
      { label: "Shopee", url: book.buySearchUrls?.shopee },
      { label: "Lazada", url: book.buySearchUrls?.lazada },
      { label: "Fully Booked", url: book.buySearchUrls?.fullyBooked },
    ].filter((link) => typeof link.url === "string" && link.url.startsWith("https://")),
  );
</script>

<section class="bg-black section-bp" aria-label={`Book details for ${safeTitle}`}>
  <div class="container-bp">
    <Reveal y={24} duration={600} rootMargin="0px 0px -10% 0px">
      <div class="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12">
        <div class="flex-shrink-0">
          <BookCover cover={book.coverUrl} title={safeTitle} author={safeAuthor} size={180} eager />
        </div>

        <div class="flex-1 min-w-0 text-center md:text-left">
          <div class="flex items-center justify-center md:justify-start gap-2 flex-wrap mb-4">
            {#if mode === "demo"}
              <span
                class="inline-flex items-center bg-white/[0.06] text-white/70 rounded-full border border-white/[0.12] font-data text-micro px-3 py-1 uppercase tracking-widest"
              >
                Demo data
              </span>
            {/if}
            {#if book.isPHAuthor}
              <span
                class="inline-flex items-center gap-1.5 bg-white/[0.06] text-white/70 rounded-full border border-white/[0.12] font-data text-micro px-3 py-1 uppercase tracking-widest"
              >
                <span aria-hidden="true">🇵🇭</span> PH author
              </span>
            {/if}
            {#if book.isTrending}
              <span
                class="inline-flex items-center gap-1.5 bg-signal/10 text-offwhite rounded-full border border-signal/20 font-data text-micro px-3 py-1 uppercase tracking-widest"
              >
                <Icon name="zap" size={10} fill="currentColor" />
                Trending
              </span>
            {/if}
          </div>

          <h1 class="font-heading text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight mb-3">
            {safeTitle}
          </h1>
          <p class="font-drama text-xl md:text-2xl text-white/50 mb-4">by {safeAuthor}</p>

          {#if metaParts.length > 0 || book.publishedYear}
            <p class="font-data text-xs text-white/50 tracking-wide mb-6">
              {#if book.publishedYear}
                <span class="tabular-nums">{book.publishedYear}</span>
              {/if}
              {#each metaParts as part, i}
                <span>{book.publishedYear || i > 0 ? " · " : ""}{part}</span>
              {/each}
            </p>
          {/if}

          {#if (book.sources ?? []).length > 0}
            <div class="flex items-center justify-center md:justify-start gap-2 flex-wrap mb-6">
              {#each book.sources as src (src)}
                <span
                  class="inline-flex items-center gap-1.5 bg-white/[0.06] text-white/50 rounded-full border border-white/[0.08] font-data text-micro px-3 py-1"
                >
                  <Icon name={SOURCE_ICONS[src] ?? "layers"} size={10} />
                  {sourceDisplayLabel(src)}
                </span>
              {/each}
            </div>
          {/if}

          {#if buyLinks.length > 0}
            <div
              class="flex flex-wrap items-center justify-center md:justify-start gap-2"
              role="group"
              aria-label={`Search for ${safeTitle} by ${safeAuthor} on Shopee, Lazada, or Fully Booked`}
            >
              <span class="font-data text-micro text-white/50 uppercase tracking-widest">
                Search on
              </span>
              {#each buyLinks as link (link.label)}
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Search for ${safeTitle} by ${safeAuthor} on ${link.label}`}
                  class="inline-flex items-center min-h-11 px-4 rounded-full border border-white/15 font-data text-micro text-white/70 transition-colors hover:text-white hover:border-signal/60"
                >
                  {link.label}
                </a>
              {/each}
            </div>
          {/if}

          <!-- Watchlist slot (146, from the PR 9 placement note): directly
               under the buy-links group, its own 44px labelled button. -->
          <div class="mt-4 flex justify-center md:justify-start">
            <BookmarkToggle canonicalKey={book.canonicalKey} title={safeTitle} />
          </div>
        </div>
      </div>
    </Reveal>
  </div>
</section>
