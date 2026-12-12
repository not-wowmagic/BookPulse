import { Download, Filter, LayoutDashboard } from "lucide-react";
import Reveal from "./Reveal";

const PROTOCOL_CARDS = [
  {
    step: "01",
    title: "Ingestion",
    subtitle: "Set it and forget it.",
    description:
      "Every 6 hours, BookPulse scans BookTokPH hashtags, r/phbookclub threads, and Goodreads shelves. Global data cross-referenced with Philippines-specific signals — trending posts, community upvotes, and local reading communities.",
    detail: "DATA IN",
    Icon: Download,
    accent: "bg-signal",
  },
  {
    step: "02",
    title: "Filtering",
    subtitle: "Signal from noise.",
    description:
      "Not every mention is a trend. Our filters strip promotional spam, bot activity, and recycled content. What remains: genuine reader enthusiasm. Books are scored by velocity — how fast they're gaining real attention, not just volume.",
    detail: "PROCESS",
    Icon: Filter,
    accent: "bg-black",
  },
  {
    step: "03",
    title: "Display",
    subtitle: "Clean. Ad-free. Yours.",
    description:
      "No affiliate links. No sponsored placements. No algorithmic manipulation. BookPulse renders a clean, brutally honest view of what the Filipino reading community is actually excited about — updated automatically, consumed instantly.",
    detail: "DATA OUT",
    Icon: LayoutDashboard,
    accent: "bg-signal",
  },
];

export default function DataProtocol() {
  return (
    <section
      id="data-protocol"
      className="bg-paper section-bp"
      aria-label="How BookPulse processes trend data"
    >
      <div className="container-bp">

        {/* Header */}
        <div className="mb-16">
          <p className="font-data text-xs text-signal uppercase mb-4 tracking-eyebrow"
             aria-hidden="true">
            // Data Protocol
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">
            How the machine
            <span className="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-3">
              reads for you.
            </span>
          </h2>
          <p className="font-data text-xs text-black/70 mt-8 max-w-xl leading-relaxed tracking-[0.05em]">
            Three automated steps. Zero manual intervention. BookPulse runs in the background so you never miss a trend.
          </p>
        </div>

        {/* Protocol Cards */}
        <div className="flex flex-col gap-12" role="list">
          {PROTOCOL_CARDS.map((card, i) => {
            const { Icon } = card;
            return (
              <Reveal key={card.step} y={20} duration={600} delay={i * 80} rootMargin="0px 0px -15% 0px">
              <article
                   className="isolate relative bg-white border-2 border-black rounded-card overflow-hidden shadow-brutal hover:shadow-brutal-hover hover:-translate-y-0.5 transition-all duration-300"
                   role="listitem">

                {/* Background Watermark */}
                <div className="absolute -right-4 -bottom-8 font-heading font-bold text-black leading-none pointer-events-none select-none text-[14rem] opacity-[0.02] [z-index:-1]"
                     aria-hidden="true">
                  {card.step}
                </div>

                {/* Card Content */}
                <div className="relative z-10 flex flex-col md:flex-row md:items-start p-6 md:p-12 gap-6 md:gap-10">

                  {/* Icon Column */}
                  <div className="flex md:flex-col items-center md:items-start gap-4 md:gap-4 shrink-0 min-w-24">
                    <div className={`w-14 h-14 md:w-16 md:h-16 ${card.accent} rounded-icon flex items-center justify-center`}>
                      <Icon size={24} className="text-white" aria-hidden="true" />
                    </div>
                    <span className="font-data text-micro text-black/60 uppercase font-bold tracking-eyebrow">
                      {card.detail}
                    </span>
                  </div>

                  {/* Text Content */}
                  <div className="flex-1">
                    <h3 className="text-2xl md:text-3xl font-bold tracking-tight mb-3">
                      {card.title}
                    </h3>
                    <p className="font-drama text-lg md:text-xl text-signal mb-6">
                      {card.subtitle}
                    </p>
                    <p className="text-sm md:text-base text-black/60 leading-relaxed max-w-2xl">
                      {card.description}
                    </p>
                  </div>
                </div>
              </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
