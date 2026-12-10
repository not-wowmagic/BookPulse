import { ArrowUp } from "lucide-react";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer id="footer" className="bg-black border-t border-white/5 py-16 md:py-20" role="contentinfo">
      <div className="container-bp">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-10 md:gap-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-1.5 mb-4">
              <span className="font-heading text-2xl md:text-3xl font-bold text-white">
                Book
              </span>
              <span className="font-heading text-2xl md:text-3xl font-bold text-signal">
                Pulse
              </span>
            </div>
            <p className="font-data text-xs text-white/60 max-w-xs leading-loose">
              Book discussion trends from scheduled snapshots.
              <br />
              Philippines-first.
              <br />
              Production source: r/phbookclub. Collected every 15 minutes.
            </p>
          </div>

          {/* Links + Back to top */}
          <div className="flex flex-col md:flex-row items-start md:items-center gap-8 md:gap-12">
            <nav aria-label="Footer">
              <span className="font-data text-[10px] text-white/60 tracking-widest uppercase block mb-3">
                Sections
              </span>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <a href="#trending-board" className="font-data text-xs text-white/60 hover:text-signal transition-colors inline-flex items-center min-h-[44px]">
                  Trending
                </a>
                <a href="#source-health" className="font-data text-xs text-white/60 hover:text-signal transition-colors inline-flex items-center min-h-[44px]">
                  Source health
                </a>
                <a href="#methodology" className="font-data text-xs text-white/60 hover:text-signal transition-colors inline-flex items-center min-h-[44px]">
                  Methodology
                </a>
                <span className="font-data text-xs text-white/40 inline-flex items-center min-h-[44px]" title="TikTok is not configured in production">
                  BookTokPH (not configured)
                </span>
                <span className="font-data text-xs text-white/40 inline-flex items-center min-h-[44px]" title="Goodreads has no supported API route">
                  Goodreads (unavailable)
                </span>
              </div>
            </nav>

            {/* Back to top — 44px min touch target */}
            <button
              onClick={scrollToTop}
              className="w-11 h-11 border-2 border-white/10 hover:border-signal rounded-xl flex items-center justify-center transition-all duration-300 hover:bg-signal hover:scale-105 cursor-pointer bg-transparent"
              style={{ minWidth: "44px", minHeight: "44px" }}
              aria-label="Scroll back to top of page"
            >
              <ArrowUp size={16} className="text-white" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-data text-[10px] text-white/55">
            © 2026 BOOKPULSE. BUILT FOR FILIPINO READERS.
          </p>
          <p className="font-data text-[10px] text-white/55">
            NO ADS · NO AFFILIATES · NO NOISE
          </p>
        </div>
      </div>
    </footer>
  );
}
