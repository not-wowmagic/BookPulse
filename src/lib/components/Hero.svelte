<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import { POLL_INTERVAL_MS } from "$lib/book-data.svelte";
  import { PLATFORM_ORDER } from "$lib/platform-config";

  let { lastUpdated, mode = "production" }: { lastUpdated: Date | null; mode?: string } = $props();

  // Force PHT (Asia/Manila) regardless of the viewer's system timezone. The
  // stamp is the snapshot generation time (generatedAtUtc), date included so
  // an older snapshot never reads as today's (154).
  const formattedTime = $derived(
    lastUpdated
      ? lastUpdated.toLocaleString("en-PH", {
          timeZone: "Asia/Manila",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      : "Waiting for first snapshot",
  );
  const syncAriaLabel = $derived(
    lastUpdated
      ? `Latest snapshot at ${formattedTime} Philippine time`
      : "Waiting for the first snapshot",
  );
</script>

<section
  id="hero-section"
  class="relative min-h-screen flex items-center justify-center overflow-hidden"
  aria-label="BookPulse hero, Filipino book trends"
>
  <div class="absolute inset-0 bg-black" aria-hidden="true">
    <div class="absolute inset-0 opacity-15 hero-grid-bg"></div>
    <div class="hero-gradient absolute inset-0"></div>
  </div>

  <div class="relative z-10 flex flex-col items-center text-center container-bp">
    <div class="overflow-hidden">
      <Reveal
        as="h1"
        y={60}
        duration={800}
        delay={400}
        rootMargin="0px"
        class="font-heading font-bold text-white tracking-tighter leading-none text-[clamp(4rem,12vw,11rem)]"
      >
        Book
      </Reveal>
    </div>
    <div class="overflow-hidden mt-2">
      <Reveal
        as="span"
        y={60}
        duration={800}
        delay={650}
        rootMargin="0px"
        class="block font-heading font-bold text-signal tracking-tighter leading-none text-[clamp(4rem,12vw,11rem)]"
      >
        Pulse
      </Reveal>
    </div>

    <Reveal
      as="p"
      y={20}
      duration={600}
      delay={1150}
      rootMargin="0px"
      class="font-drama text-xl sm:text-2xl md:text-3xl lg:text-4xl text-white/50 mt-12 md:mt-16 max-w-2xl leading-relaxed"
    >
      Book trends from the Filipino reading pulse.
    </Reveal>

    <Reveal
      as="p"
      y={14}
      duration={600}
      delay={1600}
      rootMargin="0px"
      class="font-data text-xs text-white/50 mt-8 tracking-[0.25em] uppercase"
    >
      BookTokPH · r/phbookclub · Goodreads
    </Reveal>

    <Reveal as="div" y={14} scale={0.97} duration={600} delay={2000} rootMargin="0px" class="mt-12">
      <a
        href="#trending-board"
        id="hero-cta"
        class="inline-flex items-center justify-center gap-3 bg-signal hover:bg-signal-dark text-white font-heading font-bold text-sm tracking-widest uppercase rounded-full border-2 border-signal hover:border-signal-dark transition-all duration-300 no-underline shadow-glow hover:shadow-glow-hover px-10 py-4 min-h-11"
      >
        View the trending board
        <Icon name="arrow-down" size={18} />
      </a>
    </Reveal>

    <Reveal
      as="div"
      y={10}
      duration={600}
      delay={2500}
      rootMargin="0px"
      class="mt-10 flex flex-wrap items-center justify-center gap-4 text-white/50 font-data text-micro tracking-wide"
      aria-label={syncAriaLabel}
    >
      <Icon name="clock" size={12} />
      <span>Latest snapshot: {formattedTime}</span>
      <span class="text-white/10" aria-hidden="true">·</span>
      <span>Auto-refresh: {POLL_INTERVAL_MS / 1000}s</span>
      <span class="text-white/10" aria-hidden="true">·</span>
      <span>{PLATFORM_ORDER.length} platforms</span>
      {#if mode === "demo"}
        <span class="text-white/10" aria-hidden="true">·</span>
        <span>Demo data</span>
      {/if}
    </Reveal>
  </div>

  <div
    class="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black to-transparent"
    aria-hidden="true"
  ></div>
</section>
