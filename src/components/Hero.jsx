import { ArrowDown, Clock } from "lucide-react";
import Reveal from "./Reveal";

export default function Hero({ lastUpdated }) {
  /* Force PHT (Asia/Manila) regardless of user's system timezone */
  const formattedTime = lastUpdated ? lastUpdated.toLocaleTimeString("en-PH", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }) : "Waiting for first snapshot";

  return (
    <section
      id="hero-section"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      aria-label="BookPulse hero — real-time Filipino book trends"
    >
      {/* Background grid + gradient */}
      <div className="absolute inset-0 bg-black" aria-hidden="true">
        <div className="absolute inset-0 opacity-15 hero-grid-bg" />
        <div className="hero-gradient absolute inset-0" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-center container-bp">
        <div className="overflow-hidden">
          <Reveal as="h1" y={60} duration={800} delay={400} rootMargin="0px"
                  className="font-heading font-bold text-white tracking-tighter leading-none text-[clamp(4rem,12vw,11rem)]">
            Book
          </Reveal>
        </div>
        <div className="overflow-hidden mt-2">
          <Reveal as="span" y={60} duration={800} delay={650} rootMargin="0px"
                  className="block font-heading font-bold text-signal tracking-tighter leading-none text-[clamp(4rem,12vw,11rem)]"
                  aria-label="Pulse">
            Pulse
          </Reveal>
        </div>

        {/* Subtitle — generous gap */}
        <Reveal as="p" y={20} duration={600} delay={1150} rootMargin="0px"
           className="font-drama text-xl sm:text-2xl md:text-3xl lg:text-4xl text-white/50 mt-12 md:mt-16 max-w-2xl leading-relaxed">
          Real-time book trends from the Filipino reading pulse.
        </Reveal>

        {/* Platform list */}
        <Reveal as="p" y={14} duration={600} delay={1600} rootMargin="0px"
           className="font-data text-xs text-white/50 mt-8 tracking-[0.25em] uppercase"
           aria-label="Data sources: BookTokPH, r/phbookclub, Goodreads">
          BookTokPH · r/phbookclub · Goodreads
        </Reveal>

        {/* CTA — mt-12, min 44px touch target */}
        <Reveal as="div" y={14} scale={0.97} duration={600} delay={2000} rootMargin="0px" className="mt-12">
          <a href="#trending-board" id="hero-cta"
             className="inline-flex items-center justify-center gap-3 bg-signal hover:bg-signal-dark text-white font-heading font-bold text-sm tracking-widest uppercase rounded-full border-2 border-signal hover:border-signal-dark transition-all duration-300 no-underline shadow-glow hover:shadow-glow-hover px-10 py-4 min-h-11">
            Explore Trending Books
            <ArrowDown size={18} className="animate-bounce" aria-hidden="true" />
          </a>
        </Reveal>

        {/* Meta — PHT-locked timestamp */}
        <Reveal as="div" y={10} duration={600} delay={2500} rootMargin="0px"
             className="mt-10 flex flex-wrap items-center justify-center gap-4 text-white/50 font-data text-micro tracking-wide"
             aria-label={`Last synced at ${formattedTime} Philippine Standard Time`}>
          <Clock size={12} aria-hidden="true" />
          <span>Last synced: {formattedTime}</span>
          <span className="text-white/10" aria-hidden="true">·</span>
          <span>Auto-refresh: 60s</span>
          <span className="text-white/10" aria-hidden="true">·</span>
          <span>3 platforms</span>
        </Reveal>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black to-transparent" aria-hidden="true" />
    </section>
  );
}
