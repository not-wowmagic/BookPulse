import { useEffect, useRef, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BarChart3 } from "lucide-react";
import { GENRE_MAP } from "../data/books";

gsap.registerPlugin(ScrollTrigger);

/**
 * GenreHeatMap — Horizontal bar chart showing genre dominance.
 */
export default function GenreHeatMap({ fullFeed }) {
  const sectionRef = useRef(null);
  const barsRef = useRef(null);

  const genreData = useMemo(() => {
    if (!fullFeed || fullFeed.length === 0) return [];

    const genreCounts = {};
    for (const book of fullFeed) {
      const genre = GENRE_MAP[book.title] || book.genre || "Other";
      genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    }

    const total = fullFeed.length;
    const entries = Object.entries(genreCounts)
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    return entries;
  }, [fullFeed]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const bars = barsRef.current?.querySelectorAll(".genre-bar-fill");
      if (bars) {
        gsap.fromTo(Array.from(bars),
          { scaleX: 0 },
          {
            scaleX: 1, duration: 0.8, ease: "power3.out", stagger: 0.06,
            scrollTrigger: { trigger: barsRef.current, start: "top 85%", toggleActions: "play none none none" }
          }
        );
      }
    }, sectionRef);
    return () => ctx.revert();
  }, [genreData]);

  if (genreData.length === 0) return null;

  const maxPct = Math.max(...genreData.map(g => g.percentage));

  return (
    <section
      ref={sectionRef}
      id="genre-heat-map"
      className="bg-black"
      style={{ paddingTop: "4rem", paddingBottom: "4rem" }}
      aria-label="Genre distribution"
    >
      <div className="container-bp">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-signal/10 border border-signal/20 rounded-xl flex items-center justify-center">
            <BarChart3 size={18} className="text-signal" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-white tracking-tight">Genre Heat Map</h2>
            <p className="font-data text-[10px] text-white/30 tracking-wider uppercase mt-1">What the Philippines is reading right now</p>
          </div>
        </div>

        <div ref={barsRef} className="flex flex-col gap-3">
          {genreData.map((item) => (
            <div key={item.genre} className="genre-bar-row group">
              <div className="genre-bar-label font-data">
                <span className="text-white/70 text-xs group-hover:text-white transition-colors">{item.genre}</span>
                <span className="text-white/30 text-[10px] tabular-nums">{item.percentage}%</span>
              </div>
              <div className="genre-bar-track">
                <div
                  className="genre-bar-fill"
                  style={{ width: `${(item.percentage / maxPct) * 100}%` }}
                />
              </div>
              <span className="font-data text-[10px] text-white/20 tabular-nums w-8 text-right">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
