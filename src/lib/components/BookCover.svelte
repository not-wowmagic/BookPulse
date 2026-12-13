<script lang="ts">
  // BookCover: cover image with the neo-brutalist poster fallback (legacy parity).
  // Open Library answers "no cover" with a 1x1 transparent pixel, detected on load.
  let {
    cover,
    title,
    author,
    size = 48,
    eager = false,
  }: { cover?: string | null; title: string; author: string; size?: number; eager?: boolean } = $props();

  let showFallback = $state(false);
  let imgEl: HTMLImageElement | undefined = $state();

  // Reset to the fallback whenever the cover prop changes (legacy remount parity).
  $effect.pre(() => {
    showFallback = !cover;
  });

  const width = $derived(size);
  const height = $derived(Math.round(size * 1.5));
  const stamp = $derived(cover ? "STILL SEARCHING" : "MISSING DATA");
  const isSignalTheme = $derived((title || "").length % 2 === 0);

  function handleLoad() {
    const img = imgEl;
    if (img && (img.naturalWidth <= 10 || img.naturalHeight <= 10)) {
      showFallback = true;
    }
  }

  function handleError() {
    showFallback = true;
  }
</script>

{#if showFallback}
  <div
    class="neo-brutalist-poster {isSignalTheme
      ? 'neo-brutalist-poster--signal'
      : 'neo-brutalist-poster--void'} flex-shrink-0 flex items-center justify-center p-2 text-center transition-opacity"
    style={`width: ${width}px; height: ${height}px; min-width: ${width}px;`}
  >
    <div class="neo-brutalist-noise" aria-hidden="true"></div>
    <div class="neo-brutalist-stamp" aria-hidden="true">{stamp}</div>
    <span
      class="neo-brutalist-title leading-[1.02] text-balance"
      style={`font-size: ${Math.max(10, size * 0.2)}px;`}
    >
      {title}
    </span>
  </div>
{:else}
  <div
    class="flex-shrink-0 overflow-hidden rounded-icon relative"
    style={`width: ${width}px; height: ${height}px; min-width: ${width}px;`}
  >
    <img
      bind:this={imgEl}
      src={cover}
      alt={`${title} by ${author}`}
      class="w-full h-full object-cover"
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchpriority={eager ? "high" : undefined}
      referrerpolicy="no-referrer"
      onload={handleLoad}
      onerror={handleError}
    />
  </div>
{/if}
