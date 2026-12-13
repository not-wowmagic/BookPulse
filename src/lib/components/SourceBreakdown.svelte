<script lang="ts">
  import Reveal from "$lib/components/Reveal.svelte";
  import { sortedBreakdownEntries } from "$lib/book-detail-types";

  // Snapshot totals from the frozen sourceBreakdown field (never a window sum,
  // never summed across series days). Null/empty hides the whole section.
  let { breakdown }: { breakdown: Record<string, number> | null } = $props();

  const BAR_CLASSES: Record<string, string> = {
    tiktok: "bg-signal",
    reddit: "bg-platform-reddit",
    goodreads: "bg-offwhite",
  };
  const entries = $derived(sortedBreakdownEntries(breakdown));
  const max = $derived(entries.reduce((acc, entry) => Math.max(acc, entry.value), 0));
</script>

{#if entries.length > 0}
  <section class="bg-black section-bp !pt-0" aria-label="Mentions by source">
    <div class="container-bp">
      <Reveal y={24} duration={600} rootMargin="0px 0px -10% 0px">
        <h2 class="font-heading text-2xl md:text-3xl font-bold text-white tracking-tight mb-2">
          Mentions by source
        </h2>
        <p class="font-data text-xs text-white/50 mb-8">
          Current snapshot totals per source, from the last 24 hours.
        </p>

        <ul class="flex flex-col gap-5">
          {#each entries as entry (entry.source)}
            <li class="grid grid-cols-[7rem_1fr_auto] md:grid-cols-[10rem_1fr_7rem] items-center gap-3 md:gap-4">
              <span class="font-data text-xs text-white/70 truncate">{entry.label}</span>
              <span
                class="block h-3 rounded-full bg-white/[0.06] overflow-hidden"
                role="img"
                aria-label={`${entry.label}: ${entry.value.toLocaleString("en-US")} mentions`}
              >
                <span
                  class={`block h-full rounded-full ${BAR_CLASSES[entry.source] ?? "bg-white/40"}`}
                  style={`width: ${max > 0 ? Math.round((entry.value / max) * 100) : 0}%`}
                ></span>
              </span>
              <span class="font-data text-sm text-white tabular-nums text-right">
                {entry.value.toLocaleString("en-US")}
              </span>
            </li>
          {/each}
        </ul>
      </Reveal>
    </div>
  </section>
{/if}
