<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "$lib/components/Icon.svelte";

  // Svelte equivalent of the legacy section ErrorBoundary: catches render
  // errors inside the wrapped section, shows the branded fallback, and Retry
  // resets the boundary so the section renders again.
  let {
    title = "Something went wrong",
    message = "BookPulse encountered an unexpected error. The data feed may have interrupted. Try refreshing.",
    children,
  }: { title?: string; message?: string; children: Snippet } = $props();
</script>

<svelte:boundary>
  {@render children()}

  {#snippet failed(_error, reset)}
    <div class="container-bp section-bp">
      <div
        class="flex flex-col items-center justify-center text-center bg-surface border border-white/[0.07] rounded-card px-8 py-16 min-h-[20rem]"
        role="alert"
      >
        <div class="w-16 h-16 bg-signal/10 rounded-card flex items-center justify-center mb-8">
          <Icon name="alert-triangle" size={28} class="text-signal" />
        </div>

        <h3 class="font-heading text-xl font-bold text-white mb-3 tracking-tight">{title}</h3>

        <p class="font-data text-xs text-white/50 max-w-md leading-relaxed mb-8">{message}</p>

        <button
          type="button"
          onclick={reset}
          class="inline-flex items-center gap-2 bg-signal hover:bg-signal-dark text-white font-heading font-bold text-xs tracking-widest uppercase rounded-full border-2 border-signal hover:border-signal-dark transition-all duration-300 cursor-pointer px-8 py-3 min-w-11 min-h-11"
          aria-label="Retry loading this section"
        >
          <Icon name="refresh-cw" size={14} />
          Retry
        </button>
      </div>
    </div>
  {/snippet}
</svelte:boundary>
