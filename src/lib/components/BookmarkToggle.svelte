<script lang="ts">
  import { browser } from "$app/environment";
  import Icon from "$lib/components/Icon.svelte";
  import { watchlist, type WatchlistStore } from "$lib/watchlist.svelte";
  import { sanitize } from "$lib/sanitize";

  // Watchlist toggle (146): a real 44px button, never nested inside a press
  // link. Callers place it above the stretched-link layer (`relative z-10`
  // on rows, sibling of the card link on cards) so press-to-detail is
  // unaffected. Saved state reads as icon fill + "Saved" text + aria-pressed,
  // never color alone; the slot is always rendered at final size, so hydration
  // corrects pressed state without layout shift.
  let {
    canonicalKey,
    title,
    variant = "labeled",
    store = watchlist,
    class: className = "",
  }: {
    canonicalKey: string;
    title: string;
    variant?: "labeled" | "icon";
    store?: WatchlistStore;
    class?: string;
  } = $props();

  const safeTitle = $derived(sanitize(title));
  const saved = $derived(store.has(canonicalKey));
  const label = $derived(saved ? `Remove bookmark for ${safeTitle}` : `Bookmark ${safeTitle}`);

  $effect(() => {
    if (!browser) return;
    store.hydrate();
  });

  function handleClick(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    store.toggle(canonicalKey);
  }

  const baseClass =
    "relative z-10 inline-flex min-h-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border font-data text-micro transition-colors";
  const stateClass = $derived(
    saved
      ? "border-signal bg-signal/10 text-white hover:bg-signal/20"
      : "border-white/15 text-white/70 hover:border-signal/60 hover:text-white",
  );
  // Labelled variant reserves the wider "Bookmark" width so the "Saved"
  // state never shifts surrounding layout (sol-loop round-1 S3). Below
  // 390px the row title column is ~90px, narrower than the reserve, so the
  // reserve releases there and the label sizes to its text (Phase 12 tour).
  const sizeClass = $derived(
    variant === "icon" ? "min-w-11 px-2" : "min-w-0 min-[390px]:min-w-[6.75rem] px-3",
  );
</script>

<button
  type="button"
  aria-pressed={saved}
  aria-label={label}
  onclick={handleClick}
  class="{baseClass} {stateClass} {sizeClass} {className}"
>
  <Icon name="bookmark" size={14} fill={saved ? "currentColor" : "none"} class="shrink-0 {saved ? 'text-signal' : ''}" />
  {#if variant === "labeled"}
    <span>{saved ? "Saved" : "Bookmark"}</span>
  {:else}
    <span class="sr-only">{saved ? "Saved" : "Bookmark"}</span>
  {/if}
</button>
