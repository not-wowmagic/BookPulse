<script lang="ts">
  import Reveal from "$lib/components/Reveal.svelte";

  let {
    activeFilter,
    setActiveFilter,
  }: { activeFilter: string; setActiveFilter: (filter: string) => void } = $props();

  const FILTER_OPTIONS = [
    { key: "all", label: "All books" },
    { key: "convergent", label: "Multi-source" },
  ];
</script>

<Reveal
  y={12}
  duration={600}
  rootMargin="0px"
  class="relative mb-2"
  role="toolbar"
  aria-label="Filter trend books"
>
  <div class="vibe-filter-scroll">
    {#each FILTER_OPTIONS as opt (opt.key)}
      {@const isActive = activeFilter === opt.key}
      <button
        type="button"
        onclick={() => setActiveFilter(isActive ? "all" : opt.key)}
        class="vibe-pill {isActive ? 'vibe-pill--active' : ''}"
        aria-pressed={isActive}
        aria-label={`Filter by ${opt.label}`}
      >
        {opt.label}
      </button>
    {/each}
  </div>
</Reveal>
