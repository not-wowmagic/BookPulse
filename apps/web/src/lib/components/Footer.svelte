<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";

  function scrollToTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }
</script>

<footer id="footer" class="bg-black border-t border-white/5 section-bp" role="contentinfo">
  <div class="container-bp">
    <div class="flex flex-col md:flex-row items-start md:items-end justify-between gap-10 md:gap-12">
      <div>
        <div class="flex items-center gap-1.5 mb-4">
          <span class="font-heading text-2xl md:text-3xl font-bold text-white">Book</span>
          <span class="font-heading text-2xl md:text-3xl font-bold text-signal">Pulse</span>
        </div>
        <p class="font-data text-xs text-white/50 max-w-xs leading-loose">
          Real-time book trend aggregator.<br />
          Philippines-first.<br />
          Tracking BookTokPH · r/phbookclub · Goodreads.
        </p>
      </div>

      <div class="flex flex-col md:flex-row items-start md:items-center gap-8 md:gap-12">
        <div>
          <span class="font-data text-micro text-white/50 tracking-widest uppercase block mb-3">
            Data Sources
          </span>
          <div class="flex gap-5">
            <span class="font-data text-xs text-white/50">BookTokPH</span>
            <span class="font-data text-xs text-white/50">r/phbookclub</span>
            <span class="font-data text-xs text-white/50">Goodreads</span>
          </div>
        </div>

        <button
          type="button"
          onclick={scrollToTop}
          class="w-11 h-11 border-2 border-white/10 hover:border-signal rounded-icon flex items-center justify-center transition-all duration-300 hover:bg-signal hover:scale-105 cursor-pointer bg-transparent"
          aria-label="Scroll back to top of page"
        >
          <Icon name="arrow-up" size={16} class="text-white" />
        </button>
      </div>
    </div>

    <div
      class="mt-14 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <p class="font-data text-micro text-white/50">© 2026 BOOKPULSE. BUILT FOR FILIPINO READERS.</p>
      <p class="font-data text-micro text-white/50">NO ADS · NO AFFILIATES · NO NOISE</p>
    </div>
  </div>
</footer>
