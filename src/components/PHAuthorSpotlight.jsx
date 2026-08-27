import { useEffect, useRef, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flag, BookMarked } from "lucide-react";
import BookCover from "./BookCover";
import SparkLine from "./SparkLine";

gsap.registerPlugin(ScrollTrigger);

/**
 * PHAuthorSpotlight — Dedicated Filipino Author section.
 * Filters fullFeed for isPHAuthor === true.
 */
export default function PHAuthorSpotlight({ fullFeed }) {
  const sectionRef = useRef(null);
  const cardsRef = useRef(null);

  const phBooks = useMemo(() => {
    if (!fullFeed) return [];
    return fullFeed.filter(b => b.isPHAuthor).sort((a, b) => (b.trendScore || b.velocityScore || 0) - (a.trendScore || a.velocityScore || 0));
  }, [fullFeed]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = cardsRef.current?.children;
      if (cards) {
        gsap.fromTo(Array.from(cards),
          { y: 30, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "power3.out", stagger: 0.1,
            scrollTrigger: { trigger: cardsRef.current, start: "top 85%", toggleActions: "play none none none" }
          }
        );
      }
    }, sectionRef);
    return () => ctx.revert();
  }, [phBooks]);

  if (phBooks.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="ph-author-spotlight"
      style={{ paddingTop: "6rem", paddingBottom: "6rem" }}
      className="bg-paper"
      aria-label="Filipino Author Spotlight"
    >
      <div className="container-bp">
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <p className="font-data text-xs text-signal uppercase mb-4" style={{ letterSpacing: "0.2em" }} aria-hidden="true">
            // Read Local
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tighter leading-none">
            Filipino authors,
          </h2>
          <span className="block font-drama text-3xl md:text-4xl lg:text-5xl text-signal leading-none mt-2">
            trending now.
          </span>
          <p className="font-data text-xs text-black/45 mt-6 max-w-lg leading-relaxed" style={{ letterSpacing: "0.05em" }}>
            Filipino voices making waves across BookTokPH, Reddit, and Goodreads. Support local literature.
          </p>
        </div>

        {/* Cards grid */}
        <div ref={cardsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {phBooks.map((book) => {
            const score = book.trendScore || book.velocityScore || 0;

            return (
              <article key={book.id} className="ph-spotlight-card group">
                {/* PH flag accent */}
                <div className="ph-spotlight-flag" aria-hidden="true" />

                <div className="flex items-start gap-4 mb-5">
                  <BookCover cover={book.coverUrl} title={book.title} author={book.author} size={72} />
                  <div className="min-w-0 flex-1 pt-1">
                    <p className="font-heading font-bold text-lg group-hover:text-signal transition-colors truncate leading-tight">
                      {book.title}
                    </p>
                    <p className="font-data text-[11px] text-midgray mt-1.5">{book.author}</p>
                    <p className="font-data text-[10px] text-midgray/50 mt-0.5">{book.genre}</p>
                  </div>
                </div>

                {/* Stats row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-baseline gap-1">
                    <span className="font-data text-2xl font-bold text-signal tabular-nums">{score}</span>
                    <span className="font-data text-[9px] text-midgray">/100</span>
                  </div>
                  <SparkLine data={book.scoreHistory} width={64} height={20} />
                </div>

                {/* Vibe + Read Local badge */}
                <div className="flex items-center justify-between pt-3 border-t border-black/[0.06]">
                  {book.vibe && (
                    <span className="font-data text-[9px] text-midgray/60 uppercase tracking-wider">
                      {book.vibe}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 bg-signal/10 text-signal rounded-full font-data text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 border border-signal/20">
                    <Flag size={8} aria-hidden="true" />
                    Read Local
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
