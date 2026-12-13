<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import Reveal from "$lib/components/Reveal.svelte";
  import type { IconName } from "$lib/components/icon-paths";

  const PROTOCOL_CARDS: {
    step: string;
    title: string;
    subtitle: string;
    description: string;
    detail: string;
    icon: IconName;
    accent: string;
  }[] = [
    {
      step: "01",
      title: "Ingestion",
      subtitle: "Set it and forget it.",
      description:
        "Every 6 hours, BookPulse scans BookTokPH hashtags, r/phbookclub threads, and Goodreads shelves. Global data cross-referenced with Philippines-specific signals — trending posts, community upvotes, and local reading communities.",
      detail: "DATA IN",
      icon: "download",
      accent: "bg-signal",
    },
    {
      step: "02",
      title: "Filtering",
      subtitle: "Signal from noise.",
      description:
        "Not every mention is a trend. Our filters strip promotional spam, bot activity, and recycled content. What remains: genuine reader enthusiasm. Books are scored by velocity — how fast they're gaining real attention, not just volume.",
      detail: "PROCESS",
      icon: "filter",
      accent: "bg-black",
    },
    {
      step: "03",
      title: "Display",
      subtitle: "Clean. Ad-free. Yours.",
      description:
        "No affiliate links. No sponsored placements. No algorithmic manipulation. BookPulse renders a clean, brutally honest view of what the Filipino reading community is actually excited about — updated automatically, consumed instantly.",
      detail: "DATA OUT",
      icon: "layout-dashboard",
      accent: "bg-signal",
    },
  ];
</script>

<section id="data-protocol" class="bg-paper section-bp" aria-label="How BookPulse processes trend data">
  <div class="container-bp">
    <div class="mb-16">
      <p class="font-data text-xs text-signal-ink uppercase mb-4 tracking-eyebrow" aria-hidden="true">
        // Data Protocol
      </p>
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">
        How the machine
        <span class="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-3">
          reads for you.
        </span>
      </h2>
      <p class="font-data text-xs text-black/70 mt-8 max-w-xl leading-relaxed tracking-[0.05em]">
        Three automated steps. Zero manual intervention. BookPulse runs in the background so you never
        miss a trend.
      </p>
    </div>

    <div class="flex flex-col gap-12" role="list">
      {#each PROTOCOL_CARDS as card, i (card.step)}
        <Reveal y={20} duration={600} delay={i * 80} rootMargin="0px 0px -15% 0px" role="listitem">
          <!-- isolate keeps the negative-z watermark above the card surface after
               Reveal drops its transform (Phase 3 f178e12 end state). -->
          <article
            class="isolate relative bg-white border-2 border-black rounded-card overflow-hidden shadow-brutal hover:shadow-brutal-hover hover:-translate-y-0.5 transition-all duration-300"
          >
            <div
              class="absolute -right-4 -bottom-8 font-heading font-bold text-black leading-none pointer-events-none select-none text-[14rem] opacity-[0.02] [z-index:-1]"
              aria-hidden="true"
            >
              {card.step}
            </div>

            <div class="relative z-10 flex flex-col md:flex-row md:items-start p-6 md:p-12 gap-6 md:gap-10">
              <div class="flex md:flex-col items-center md:items-start gap-4 md:gap-4 shrink-0 min-w-24">
                <div class="{card.accent} w-14 h-14 md:w-16 md:h-16 rounded-icon flex items-center justify-center">
                  <Icon name={card.icon} size={24} class="text-white" />
                </div>
                <span class="font-data text-micro text-black/60 uppercase font-bold tracking-eyebrow">
                  {card.detail}
                </span>
              </div>

              <div class="flex-1">
                <h3 class="text-2xl md:text-3xl font-bold tracking-tight mb-3">{card.title}</h3>
                <p class="font-drama text-lg md:text-xl text-signal-ink mb-6">{card.subtitle}</p>
                <p class="text-sm md:text-base text-black/60 leading-relaxed max-w-2xl">
                  {card.description}
                </p>
              </div>
            </div>
          </article>
        </Reveal>
      {/each}
    </div>
  </div>
</section>
