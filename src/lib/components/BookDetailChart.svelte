<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import { formatAxisValue, formatChartDate, shapeDailySeries } from "$lib/book-detail-chart";
  import type { SeriesPoint } from "$lib/book-detail-types";

  let {
    series,
    seriesStatus,
    seriesDays,
    bookTitle,
  }: {
    series: SeriesPoint[];
    seriesStatus: string;
    seriesDays: number;
    bookTitle: string;
  } = $props();

  const BAR_FILLS: Record<string, string> = {
    tiktok: "var(--color-signal)",
    reddit: "var(--color-platform-reddit)",
    goodreads: "var(--color-offwhite)",
  };
  const BAR_CLASSES: Record<string, string> = {
    tiktok: "bg-signal",
    reddit: "bg-platform-reddit",
    goodreads: "bg-offwhite",
  };

  // Grouped bars: each bar is one source's daily trailing-24h level. Levels
  // are never summed across days or sources, so groups (not stacks) keep
  // every value literal. The toggle slices the fetched window; no refetch.
  let windowDays = $state(7);
  const shaped = $derived(shapeDailySeries(series, seriesStatus, windowDays));

  const WIDTH = 640;
  const HEIGHT = 260;
  const PAD = { left: 88, right: 8, top: 12, bottom: 32 };
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const ticks = $derived(
    shaped.maxValue > 0
      ? [0, 0.25, 0.5, 0.75, 1].map((f) => ({
          value: shaped.maxValue * f,
          y: PAD.top + plotH - f * plotH,
        }))
      : [],
  );
  // Label every date at 7 days; thin labels out at 30 so axes stay readable.
  const labelStep = $derived(Math.max(1, Math.ceil(shaped.dates.length / 7)));

  function barX(dateIndex: number, sourceIndex: number): number {
    const groupW = plotW / Math.max(1, shaped.dates.length);
    const innerW = groupW * 0.72;
    const barW = innerW / Math.max(1, shaped.sources.length);
    return PAD.left + dateIndex * groupW + (groupW - innerW) / 2 + sourceIndex * barW;
  }
  function barW(): number {
    const groupW = plotW / Math.max(1, shaped.dates.length);
    return Math.max(1, (groupW * 0.72) / Math.max(1, shaped.sources.length));
  }
  function barHeight(value: number): number {
    return shaped.maxValue > 0 ? (value / shaped.maxValue) * plotH : 0;
  }

  // Screen-reader summary from the same shaped values the bars plot: window,
  // peak day/source, and the source list. The hidden table below is the full
  // data fallback; neither invents a value the bars do not show.
  const peak = $derived.by(() => {
    let best = { value: -1, date: "", label: "" };
    shaped.values.forEach((row, dateIndex) => {
      row.forEach((value, sourceIndex) => {
        if (value > best.value) {
          best = {
            value,
            date: shaped.dates[dateIndex],
            label: shaped.sources[sourceIndex]?.label ?? "",
          };
        }
      });
    });
    return best;
  });
  const chartSummary = $derived(
    shaped.insufficient
      ? ""
      : `Grouped daily mentions for ${bookTitle}, last ${windowDays} days ` +
          `(${formatChartDate(shaped.dates[0])} to ${formatChartDate(shaped.dates[shaped.dates.length - 1])}). ` +
          `Peak ${peak.value.toLocaleString("en-US")} mentions on ${formatChartDate(peak.date)} (${peak.label}). ` +
          `Sources: ${shaped.sources.map((src) => src.label).join(", ")}.`,
  );
</script>

<section class="bg-black section-bp !pt-0" aria-label="Daily mentions chart">
  <div class="container-bp">
    <Reveal y={24} duration={600} rootMargin="0px 0px -10% 0px">
      <div class="flex flex-wrap items-end justify-between gap-4 mb-2">
        <h2 class="font-heading text-2xl md:text-3xl font-bold text-white tracking-tight">
          Daily mentions
        </h2>
        {#if !shaped.insufficient}
          <div class="flex gap-2" role="group" aria-label="Chart window">
            {#each seriesDays >= 30 ? [7, 30] : [7] as days (days)}
              <button
                type="button"
                aria-pressed={windowDays === days}
                onclick={() => (windowDays = days)}
                class={`inline-flex items-center min-h-11 px-4 rounded-full border font-data text-micro uppercase tracking-widest transition-colors ${
                  windowDays === days
                    ? "border-signal bg-signal/10 text-offwhite"
                    : "border-white/15 text-white/70 hover:text-white hover:border-signal/60"
                }`}
              >
                {days} days
              </button>
            {/each}
          </div>
        {/if}
      </div>
      {#if !shaped.insufficient}
        <p class="font-data text-xs text-white/50 mb-8">
          Mentions in the trailing 24 hours, per day and source. Last {windowDays} days shown.
        </p>
      {/if}

      {#if shaped.insufficient}
        <div
          class="bg-surface border border-white/[0.07] rounded-container px-6 py-10 md:px-10"
          role="status"
        >
          <div class="flex items-center gap-3 mb-3">
            <div
              class="w-8 h-8 bg-white/[0.06] rounded-icon flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Icon name="clock" size={15} class="text-white/70" />
            </div>
            <h3 class="font-heading text-lg font-bold text-white">Not enough history yet</h3>
          </div>
          <p class="font-data text-xs text-white/50 leading-relaxed max-w-lg">
            Fewer than 7 days of {bookTitle} have been observed, so there is no daily chart to
            show. BookPulse only charts days it actually captured.
          </p>
        </div>
      {:else}
        <ul class="flex flex-wrap gap-4 mb-6" aria-label="Chart sources">
          {#each shaped.sources as src (src.source)}
            <li class="flex items-center gap-2 font-data text-xs text-white/70">
              <span
                class={`inline-block w-3 h-3 rounded-[2px] ${BAR_CLASSES[src.source] ?? "bg-white/40"}`}
                aria-hidden="true"
              ></span>
              {src.label}
            </li>
          {/each}
        </ul>

        <div class="bg-surface border border-white/[0.07] rounded-container px-4 py-6 md:px-8">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            class="w-full h-auto"
            role="img"
            aria-label={chartSummary}
          >
            {#each ticks as tick (tick.value)}
              <g>
                <line
                  x1={PAD.left}
                  y1={tick.y}
                  x2={PAD.left + plotW}
                  y2={tick.y}
                  stroke="var(--color-offwhite)"
                  stroke-opacity={0.12}
                  stroke-dasharray="2,5"
                />
                <text
                  class="chart-axis-text"
                  x={PAD.left - 8}
                  y={tick.y + 4}
                  fill="var(--color-offwhite)"
                  fill-opacity={0.55}
                  font-size="11"
                  font-family="Space Mono"
                  text-anchor="end"
                >
                  {formatAxisValue(tick.value)}
                </text>
              </g>
            {/each}
            {#each shaped.dates as date, dateIndex (date)}
              {#each shaped.sources as src, sourceIndex (src.source)}
                {@const value = shaped.values[dateIndex][sourceIndex]}
                {@const h = barHeight(value)}
                <rect
                  x={barX(dateIndex, sourceIndex)}
                  y={PAD.top + plotH - h}
                  width={barW()}
                  height={h}
                  rx={2}
                  fill={BAR_FILLS[src.source] ?? "var(--color-midgray)"}
                />
              {/each}
              {#if dateIndex % labelStep === 0 || dateIndex === shaped.dates.length - 1}
                <text
                  class={`chart-axis-text chart-x-${dateIndex % 2 === 0 ? "even" : "odd"}`}
                  x={PAD.left + ((dateIndex + 0.5) * plotW) / shaped.dates.length}
                  y={HEIGHT - 10}
                  fill="var(--color-offwhite)"
                  fill-opacity={0.55}
                  font-size="11"
                  font-family="Space Mono"
                  text-anchor="middle"
                >
                  {formatChartDate(date)}
                </text>
              {/if}
            {/each}
          </svg>
        </div>

        <div class="sr-only">
          <table>
            <caption>
              Daily mentions for {bookTitle} by source, last {windowDays} days
            </caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {#each shaped.sources as src (src.source)}
                  <th scope="col">{src.label}</th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each shaped.dates as date, dateIndex (date)}
                <tr>
                  <th scope="row">{date}</th>
                  {#each shaped.sources as src, sourceIndex (src.source)}
                    <td>{shaped.values[dateIndex][sourceIndex].toLocaleString("en-US")}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </Reveal>
  </div>
</section>
