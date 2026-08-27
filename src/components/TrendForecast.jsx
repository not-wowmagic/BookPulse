import { useEffect, useRef, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Rocket, TrendingUp, Clock } from "lucide-react";
import BookCover from "./BookCover";
import SparkLine from "./SparkLine";

gsap.registerPlugin(ScrollTrigger);

/**
 * TrendForecast — "What's About to Pop"
 * Shows books with high velocity but relatively lower current score.
 */
export default function TrendForecast({ fullFeed }) {
  const sectionRef = useRef(null);
  const cardsRef = useRef(null);

  const risers = useMemo(() => {
    if (!fullFeed) return [];
    // "Rising" = positive delta7d AND not already in the top 3 by score
    const sorted = [...fullFeed].sort((a, b) => (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0));
    const top3Ids = new Set(sorted.slice(0, 3).map(b => b.id));

    return fullFeed
      .filter(b => b.delta7d > 0 && !top3Ids.has(b.id))
      .sort((a, b) => b.delta7d - a.delta7d)
      .slice(0, 4);
  }, [fullFeed]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = cardsRef.current?.children;
      if (cards) {
        gsap.fromTo(Array.from(cards),
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.1,
            scrollTrigger: { trigger: cardsRef.current, start: "top 85%", toggleActions: "play none none none" }
          }
        );
      }
    }, sectionRef);
    return () => ctx.revert();
  }, [risers]);

  if (risers.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="trend-forecast"
      className="bg-black"
      style={{ paddingTop: "6rem", paddingBottom: "6rem" }}
      aria-label="Trend forecast — books about to break out"
    >
      <div className="container-bp">
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <p className="font-data text-xs text-signal uppercase mb-4" style={{ letterSpacing: "0.2em" }} aria-hidden="true">
            // Early Signals
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tighter leading-none text-white">
            What&apos;s about to
          </h2>
          <span className="block font-drama text-3xl md:text-4xl lg:text-5xl text-signal leading-none mt-2">
            pop.
          </span>
          <p className="font-data text-xs text-white/40 mt-6 max-w-lg leading-relaxed" style={{ letterSpacing: "0.05em" }}>
            Books with the highest momentum gain this week — the early signals before they hit mainstream.
          </p>
        </div>

        {/* Cards */}
        <div ref={cardsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {risers.map((book) => {
            const score = book.trendScore || book.velocityScore || 0;
            const predictedDays = Math.max(2, Math.round(14 - book.delta7d * 0.5));

            return (
              <article key={book.id} className="forecast-card group">
                <div className="flex items-start gap-3 mb-5">
                  <BookCover cover={book.coverUrl} title={book.title} author={book.author} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="font-heading font-bold text-white text-sm group-hover:text-signal transition-colors truncate leading-tight">
                      {book.title}
                    </p>
                    <p className="font-data text-[10px] text-white/30 truncate mt-1">{book.author}</p>
                  </div>
                </div>

                {/* Sparkline */}
                <div className="flex items-center justify-between mb-4">
                  <SparkLine data={book.scoreHistory} width={80} height={24} />
                  <span className="forecast-delta font-data">
                    <TrendingUp size={10} />
                    +{book.delta7d}
                  </span>
                </div>

                {/* Bottom row */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                  <div className="flex items-baseline gap-1">
                    <span className="font-data text-xl font-bold text-white tabular-nums">{score}</span>
                    <span className="font-data text-[9px] text-white/20">/100</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/30">
                    <Clock size={10} aria-hidden="true" />
                    <span className="font-data text-[9px] uppercase tracking-wider">~{predictedDays}d to peak</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
