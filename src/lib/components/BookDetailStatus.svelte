<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";

  // Brand-styled in-page states for the detail route (135): 503 warming and
  // load failures render here instead of a blank frame or a fabricated book.
  let { variant, message }: { variant: "warming" | "error"; message: string } = $props();

  const isWarming = $derived(variant === "warming");
</script>

<section class="bg-black section-bp" aria-label={isWarming ? "Snapshot warming" : "Book unavailable"}>
  <div class="container-bp">
    <div
      class="flex flex-col items-center justify-center text-center bg-surface border border-white/[0.07] rounded-card px-6 py-12 md:px-10"
      role="status"
    >
      <div class="w-16 h-16 bg-signal/10 rounded-card flex items-center justify-center mb-8">
        <Icon name={isWarming ? "clock" : "alert-triangle"} size={28} class="text-signal" />
      </div>
      <h1 class="font-heading text-xl font-bold text-white mb-3 tracking-tight">
        {isWarming ? "Snapshot warming" : "Something went wrong"}
      </h1>
      <p class="font-data text-xs text-white/50 max-w-md leading-relaxed mb-8">{message}</p>
      <a
        href="/"
        class="inline-flex items-center justify-center bg-signal hover:bg-signal-dark text-white font-heading font-bold text-xs tracking-widest uppercase rounded-full border-2 border-signal hover:border-signal-dark transition-colors duration-300 px-8 py-3 min-h-11"
      >
        Back to the board
      </a>
    </div>
  </div>
</section>
