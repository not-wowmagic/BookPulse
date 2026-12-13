<script lang="ts">
  import { browser } from "$app/environment";
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import { watchlist } from "$lib/watchlist.svelte";

  let scrolled = $state(false);
  // Live saved count (147): the link is always present so the destination is
  // discoverable, and the count reads the store reactively (tab toggles and
  // cross-tab writes update it without a reload).
  const watchCount = $derived(watchlist.count);

  $effect(() => {
    if (!browser) return;
    watchlist.hydrate();
  });

  $effect(() => {
    const handleScroll = () => {
      scrolled = window.scrollY > 60;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  });
</script>

<Reveal
  as="nav"
  y={-80}
  duration={800}
  delay={300}
  rootMargin="0px"
  id="navbar-main"
  style={`top: ${scrolled ? "0.75rem" : "1.25rem"}`}
  class="fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-500 w-auto max-w-[calc(100vw-2rem)]"
>
  <div
    class="flex items-center gap-4 md:gap-6 px-5 md:px-8 py-3 md:py-3.5 border-2 border-black transition-all duration-500 {scrolled
      ? 'bg-black/95 backdrop-blur-xl shadow-brutal-hover'
      : 'bg-offwhite/95 backdrop-blur-xl shadow-brutal'} rounded-container"
  >
    <a href="/" id="navbar-logo" class="flex items-center gap-1 no-underline min-h-11">
      <span
        class="text-xl font-bold tracking-tight font-heading {scrolled ? 'text-white' : 'text-black'}"
      >
        Book
      </span>
      <span class="text-xl font-bold tracking-tight font-heading text-signal">Pulse</span>
    </a>

    <div class="w-px h-5 {scrolled ? 'bg-white/20' : 'bg-black/15'}"></div>

    <div class="flex items-center gap-2" id="navbar-sync">
      <div class="pulse-dot">
        <div class="w-2 h-2 rounded-full bg-up"></div>
      </div>
      <span
        class="text-xs font-data tracking-wide hidden sm:inline {scrolled
          ? 'text-white/70'
          : 'text-black/70'}"
      >
        LIVE SYNC
      </span>
    </div>

    <a
      href="/?watch=1"
      id="navbar-watchlist"
      aria-label={`Watchlist, ${watchCount} saved`}
      class="flex items-center gap-1.5 min-h-11 px-2 touch-manipulation font-data text-xs tracking-wide no-underline transition-colors {scrolled
        ? 'text-white/70 hover:text-white'
        : 'text-black/70 hover:text-black'}"
    >
      <Icon
        name="bookmark"
        size={14}
        fill={watchCount > 0 ? "currentColor" : "none"}
        class={watchCount > 0 ? "text-signal" : ""}
      />
      <span class="hidden min-[420px]:inline">Watchlist</span>
      <span class="tabular-nums font-bold">{watchCount}</span>
    </a>

    <div class="w-px h-5 hidden md:block {scrolled ? 'bg-white/20' : 'bg-black/15'}"></div>

    <!-- PH control: dead upstream (deleted behaviour), kept non-interactive for parity. -->
    <button
      id="navbar-country"
      class="flex items-center gap-1.5 text-xs font-data tracking-wide cursor-pointer bg-transparent border-none hidden md:flex min-h-11 px-2 {scrolled
        ? 'text-white/70'
        : 'text-black/70'}"
    >
      <Icon name="radio" size={13} />
      <span>PH</span>
      <Icon name="chevron-down" size={12} />
    </button>
  </div>
</Reveal>
