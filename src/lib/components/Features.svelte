<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import VelocityMap from "./VelocityMap.svelte";
  import type { IconName } from "$lib/components/icon-paths";
  import type { TrendingBook } from "$lib/trending-types";

  let {
    booktokph,
    phbookclub,
    goodreads,
  }: { booktokph: TrendingBook[]; phbookclub: TrendingBook[]; goodreads: TrendingBook[] } = $props();

  const PLATFORM_TABS = $derived<{ key: string; label: string; icon: IconName; books: TrendingBook[] }[]>([
    { key: "booktokph", label: "BookTokPH", icon: "hash", books: booktokph },
    { key: "phbookclub", label: "r/phbookclub", icon: "message-circle", books: phbookclub },
    { key: "goodreads", label: "Goodreads", icon: "book-open", books: goodreads },
  ]);

  let activePlatform = $state(0);
  let activeBookIdx = $state(0);

  const platform = $derived(PLATFORM_TABS[activePlatform]);
  // Clamp to the current board: a filter can shrink it under the stored index.
  const book = $derived(platform.books[activeBookIdx % Math.max(platform.books.length, 1)]) as
    | TrendingBook
    | undefined;

  // Legacy rotation: every 3s advance the book, wrapping to the next platform
  // after the third book; the interval lives on the active platform.
  $effect(() => {
    // Track the platform so the interval restarts when it changes, as legacy did.
    void activePlatform;
    const interval = setInterval(() => {
      if (activeBookIdx >= 2) {
        activePlatform = (activePlatform + 1) % 3;
        activeBookIdx = 0;
      } else {
        activeBookIdx += 1;
      }
    }, 3000);
    return () => clearInterval(interval);
  });

  const DATA_SOURCES: { icon: IconName; label: string; detail: string }[] = [
    { icon: "hash", label: "BookTokPH", detail: "TikTok Philippines mentions" },
    { icon: "message-circle", label: "r/phbookclub", detail: "Reddit Philippines discussions" },
    { icon: "book-open", label: "Goodreads", detail: "Philippines shelves" },
  ];
</script>

<section id="features" class="section-bp bg-paper">
  <div class="container-bp">
    <div class="mb-10 md:mb-14">
      <p class="font-data text-xs text-signal-ink tracking-widest uppercase mb-3">// Trend Artifacts</p>
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">
        Three lenses on<span class="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-1"
          >what Filipinos read.</span
        >
      </h2>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
      <!-- Card 1: Platform Shuffler -->
      <Reveal y={50} duration={800} delay={0} rootMargin="0px 0px -25% 0px" class="h-full">
        <div class="card-brutal flex flex-col min-h-[380px] h-full">
          <div class="flex items-center gap-2 mb-6">
            <div class="w-8 h-8 bg-black rounded-icon flex items-center justify-center">
              <Icon name="trending-up" size={15} class="text-signal" />
            </div>
            <span class="font-heading font-bold text-xs tracking-wide uppercase">Platform Shuffler</span>
          </div>

          {#if book}
            {#key `${activePlatform}-${activeBookIdx}`}
              <div class="flex-1 flex flex-col justify-between shuffler-in">
                <div class="flex gap-4 items-start mb-6">
                  <BookCover cover={book.coverUrl} title={book.title} author={book.author} size={56} />
                  <div class="min-w-0 flex-1 pt-1">
                    <p class="font-drama text-lg leading-tight mb-1">{book.title}</p>
                    <p class="font-data text-micro text-midgray">{book.author}</p>
                    <p class="font-data text-micro text-midgray mt-0.5">{book.genre}</p>
                  </div>
                </div>

                <div class="flex items-center gap-2 mb-3">
                  <Icon name={platform.icon} size={13} class="text-signal" />
                  <span class="font-data text-xs font-bold">{platform.label}</span>
                </div>

                <div class="grid grid-cols-3 gap-3 mb-5">
                  <div class="bg-paper px-1.5 sm:px-3 py-2.5 rounded-icon">
                    <p class="font-data text-xl font-bold text-signal tabular-nums">#{book.rank}</p>
                    <p class="font-data text-micro text-black/70 uppercase tracking-normal mt-0.5">Rank</p>
                  </div>
                  <div class="bg-paper px-1.5 sm:px-3 py-2.5 rounded-icon">
                    <p class="font-data text-xl font-bold tabular-nums">
                      {book.mentions >= 1000 ? `${(book.mentions / 1000).toFixed(1)}K` : book.mentions}
                    </p>
                    <p class="font-data text-micro text-black/70 uppercase tracking-normal mt-0.5">Mentions 24h</p>
                  </div>
                  <div class="bg-paper px-1.5 sm:px-3 py-2.5 rounded-icon">
                    <p class="font-data text-xl font-bold tabular-nums">{book.trendScore}</p>
                    <p class="font-data text-micro text-black/70 uppercase tracking-normal mt-0.5">Score</p>
                  </div>
                </div>
              </div>
            {/key}
          {:else}
            <p class="flex-1 font-data text-xs text-black/60 leading-relaxed">
              No titles in the current snapshot, so there is nothing to shuffle yet.
            </p>
          {/if}

          <div class="flex gap-2 mt-5">
            {#each PLATFORM_TABS as tab, i (tab.key)}
              <div
                class="h-1.5 flex-1 rounded-full transition-all duration-500 {i === activePlatform
                  ? 'bg-signal'
                  : 'bg-black/10'}"
              ></div>
            {/each}
          </div>
        </div>
      </Reveal>

      <!-- Card 2: Data Sources (static facts) -->
      <Reveal y={50} duration={800} delay={80} rootMargin="0px 0px -25% 0px" class="h-full">
        <div class="card-brutal flex flex-col min-h-[380px] h-full bg-black! text-white! border-black!">
          <div class="flex items-center gap-2 mb-6">
            <div class="w-8 h-8 bg-signal rounded-icon flex items-center justify-center">
              <Icon name="message-circle" size={15} class="text-white" />
            </div>
            <span class="font-heading font-bold text-xs tracking-wide uppercase text-white">Data Sources</span>
          </div>

          <div class="flex-1 space-y-4">
            {#each DATA_SOURCES as source (source.label)}
              <div class="flex items-center gap-3">
                <Icon name={source.icon} size={15} class="text-signal flex-shrink-0" />
                <div class="min-w-0">
                  <p class="font-heading font-bold text-sm text-white leading-tight">{source.label}</p>
                  <p class="font-data text-micro text-white/50 leading-snug">{source.detail}</p>
                </div>
              </div>
            {/each}
            <p class="font-data text-xs text-white/60 leading-relaxed pt-2">
              The page checks for a new snapshot every 60 seconds. Rankings stay
              separated by platform and sort by trend score.
            </p>
          </div>

          <div class="mt-5 pt-3 border-t border-white/8 flex items-center justify-between">
            <span class="font-data text-micro text-white/50">BOOKPULSE://SOURCES</span>
            <span class="font-data text-micro text-white/50">60s check</span>
          </div>
        </div>
      </Reveal>

      <!-- Card 3: Top BookTokPH title, real snapshot numbers (154) -->
      <Reveal y={50} duration={800} delay={160} rootMargin="0px 0px -25% 0px" class="h-full">
        <VelocityMap primary={booktokph[0]} />
      </Reveal>
    </div>
  </div>
</section>
