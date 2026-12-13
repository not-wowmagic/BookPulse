<script lang="ts">
  import BookCover from "$lib/components/BookCover.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import type { TrendingBook } from "$lib/trending-types";

  let { primary }: { primary: TrendingBook | undefined } = $props();

  let svgEl: SVGSVGElement | undefined = $state();
  let pathEl: SVGPathElement | undefined = $state();

  function generateCurve(score: number): number[] {
    const points: number[] = [];
    for (let i = 0; i < 9; i += 1) {
      const progress = i / 8;
      const base = score * progress;
      const noise = Math.sin(i * 1.7) * 5;
      points.push(Math.max(0, Math.min(100, Math.round(base + noise))));
    }
    return points;
  }

  const width = 300;
  const height = 130;
  const padding = 12;
  const graphW = width - padding * 2;
  const graphH = height - padding * 2;

  const score = $derived(primary?.trendScore ?? 0);
  const data = $derived(generateCurve(score));

  const points = $derived(
    data.map((val, i) => {
      const x = padding + (i / (data.length - 1)) * graphW;
      const y = padding + graphH - (val / 100) * graphH;
      return `${x},${y}`;
    }),
  );

  const pathD = $derived(
    "M " +
      points
        .map((point, i) => {
          if (i === 0) return point;
          const [px, py] = points[i - 1].split(",").map(Number);
          const [cx, cy] = point.split(",").map(Number);
          const cpx = (px + cx) / 2;
          return `C ${cpx},${py} ${cpx},${cy} ${cx},${cy}`;
        })
        .join(" "),
  );

  const lastPoint = $derived(points[points.length - 1].split(",").map(Number));
  const areaD = $derived(
    `${pathD} L ${padding + graphW},${padding + graphH} L ${padding},${padding + graphH} Z`,
  );

  // Stroke draw on first intersection (Phase 3 port of the GSAP draw); with no
  // IO or under reduced motion the full path renders immediately.
  $effect(() => {
    const path = pathEl;
    const svg = svgEl;
    if (!path || !svg) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    path.style.transition = "none";
    path.style.strokeDashoffset = `${length}`;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      path.style.strokeDashoffset = "0";
      return;
    }
    if (!("IntersectionObserver" in window)) {
      path.style.strokeDashoffset = "0";
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          io.disconnect();
          path.style.transition = "stroke-dashoffset 2000ms cubic-bezier(.42, 0, .58, 1)";
          path.style.strokeDashoffset = "0";
        }
      },
      { rootMargin: "0px 0px -20% 0px", threshold: 0 },
    );
    io.observe(svg);
    return () => io.disconnect();
  });
</script>

<div class="card-brutal flex flex-col min-h-[380px] h-full">
  <div class="flex items-center gap-2 mb-6">
    <div class="w-8 h-8 bg-black rounded-icon flex items-center justify-center">
      <Icon name="trending-up" size={15} class="text-signal" />
    </div>
    <span class="font-heading font-bold text-xs tracking-wide uppercase">Velocity Map</span>
  </div>

  {#if primary}
    <div class="flex items-center gap-3 mb-4">
      <BookCover cover={primary.cover} title={primary.title} author={primary.author} size={40} />
      <div>
        <p class="font-drama text-base leading-tight">{primary.title}</p>
        <p class="font-data text-micro text-midgray mt-0.5">Trend velocity — last 24 hours</p>
      </div>
    </div>

    <div class="flex-1 flex items-center justify-center bg-paper rounded-card p-4">
      <svg
        bind:this={svgEl}
        viewBox={`0 0 ${width} ${height}`}
        class="w-full h-auto max-h-[150px]"
        role="img"
        aria-label={`Trend velocity rising to ${data[data.length - 1]} over 24 hours`}
      >
        {#each [0, 25, 50, 75, 100] as val (val)}
          {@const y = padding + graphH - (val / 100) * graphH}
          <g>
            <line
              x1={padding}
              y1={y}
              x2={padding + graphW}
              y2={y}
              stroke="var(--color-black)"
              stroke-opacity={0.05}
              stroke-dasharray="2,5"
            />
            <text
              x={padding - 3}
              y={y + 3}
              fill="var(--color-black)"
              fill-opacity={0.65}
              font-size="7"
              font-family="Space Mono"
              text-anchor="end">{val}</text
            >
          </g>
        {/each}
        <path d={areaD} fill="var(--color-signal)" fill-opacity={0.06} />
        <path
          bind:this={pathEl}
          d={pathD}
          fill="none"
          stroke="var(--color-signal)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx={lastPoint[0]} cy={lastPoint[1]} r="4" fill="var(--color-signal)" />
        <circle
          cx={lastPoint[0]}
          cy={lastPoint[1]}
          r="8"
          fill="var(--color-signal)"
          fill-opacity={0.15}
        />
      </svg>
    </div>

    <div class="flex items-center justify-between mt-5">
      <span class="font-data text-micro text-midgray">24h ago</span>
      <div class="flex items-baseline gap-1">
        <span class="font-data text-2xl font-bold text-signal tabular-nums">
          {data[data.length - 1]}
        </span>
        <span class="font-data text-xs text-midgray">/100</span>
      </div>
      <span class="font-data text-micro text-midgray">Now</span>
    </div>
  {/if}
</div>
