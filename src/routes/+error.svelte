<script lang="ts">
  import { page } from "$app/state";
  import Icon from "$lib/components/Icon.svelte";

  // SvelteKit error boundary for uncaught load/render failures. Branded shell,
  // same visual language as the legacy section ErrorBoundary, no invented copy:
  // the heading and message come from the error itself.
  const isNotFound = $derived(page.status === 404);
  // The layout skip link targets #book-detail on /book/ routes and
  // #trending-board elsewhere (sol-loop S2); this main is that target here.
  const mainId = $derived(page.url.pathname.startsWith("/book/") ? "book-detail" : "trending-board");
</script>

<svelte:head>
  <title>{page.status} — BookPulse</title>
</svelte:head>

<main id={mainId} tabindex="-1" class="min-h-screen bg-black flex items-center justify-center section-bp">
  <div class="container-bp">
    <div
      class="flex flex-col items-center justify-center text-center bg-surface border border-white/[0.07] rounded-card px-8 py-16"
      role="alert"
    >
      <div class="w-16 h-16 bg-signal/10 rounded-card flex items-center justify-center mb-8">
        <Icon name="alert-triangle" size={28} class="text-signal" />
      </div>

      <h1 class="font-heading text-xl font-bold text-white mb-3 tracking-tight">
        {isNotFound ? "This page does not exist" : "Something went wrong"}
      </h1>

      <p class="font-data text-xs text-white/50 max-w-md leading-relaxed mb-8">
        {page.error?.message || "BookPulse hit an unexpected error while loading this view."}
      </p>

      <a
        href="/"
        class="inline-flex items-center gap-2 bg-signal hover:bg-signal-dark text-white font-heading font-bold text-xs tracking-widest uppercase rounded-full border-2 border-signal hover:border-signal-dark transition-all duration-300 px-8 py-3 min-h-11 no-underline"
      >
        Back to the board
      </a>
    </div>
  </div>
</main>
