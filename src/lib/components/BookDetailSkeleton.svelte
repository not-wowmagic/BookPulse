<script lang="ts">
  // Client-navigation skeleton for /book/[key] (135), shown by the root layout
  // from $app/navigation while a detail navigation is in flight (this
  // SvelteKit version has no +loading file). Slots mirror the loaded layout
  // (180px cover, title lines, score card) so arrival does not shift. Pulses
  // are stilled by the global reduced-motion rules in app.css.
</script>

<main id="book-detail" tabindex="-1" aria-busy="true">
  <section class="bg-black section-bp !pt-28 md:!pt-24" aria-label="Loading book details">
    <div class="container-bp">
      <div class="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12">
        <div
          class="flex-shrink-0 w-[180px] h-[270px] rounded-icon bg-white/[0.06] animate-pulse"
          aria-hidden="true"
        ></div>
        <div class="flex-1 w-full min-w-0 max-w-xl" aria-hidden="true">
          <div class="h-6 w-40 rounded-full bg-white/[0.08] animate-pulse mb-6 mx-auto md:mx-0"></div>
          <div class="h-10 md:h-14 w-full rounded-card bg-white/[0.08] animate-pulse mb-4"></div>
          <div class="h-7 w-55 rounded-full bg-white/[0.06] animate-pulse mb-8 mx-auto md:mx-0"></div>
          <div class="h-8 w-72 max-w-full rounded-full bg-white/[0.06] animate-pulse mx-auto md:mx-0"></div>
        </div>
      </div>
      <div
        class="mt-12 h-44 rounded-container bg-surface border border-white/[0.07] animate-pulse"
        aria-hidden="true"
      ></div>
    </div>
  </section>
  <div class="sr-only" role="status">Loading book details</div>
</main>
