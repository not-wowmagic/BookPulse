import { useEffect, useRef, useState, memo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Hash, MessageCircle, BookOpen, Zap, ArrowUp, ArrowDown,
  Star, TrendingUp, TrendingDown, Layers, ExternalLink,
  ChevronDown, ChevronUp,
} from "lucide-react";
import BookCover from "./BookCover";
import SnapshotFilterBar from "./SnapshotFilterBar";
import { SOURCE_DISPLAY } from "../services/sourceMeta";
import { prefersReducedMotion } from "../utils/motion";

gsap.registerPlugin(ScrollTrigger);

/* ═══════════════════════════════════════════════════════
   Platform Config
   ═══════════════════════════════════════════════════════ */

const PLATFORM_CONFIG = {
  booktokph: {
    label: "BookTokPH",
    sublabel: "Trending on TikTok Philippines",
    Icon: Hash,
    accentBg: "bg-signal",
    statLabel: "Mentions",
    statKey: "mentions",
    formatStat: (v) => (typeof v === "number" && v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v || 0)),
  },
  phbookclub: {
    label: "r/phbookclub",
    sublabel: "Trending on Reddit Philippines",
    Icon: MessageCircle,
    accentBg: "bg-[#FF4500]",
    statLabel: "Discussions",
    statKey: "mentions",
    formatStat: (v) => (typeof v === "number" && v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v || 0)),
  },
  goodreads: {
    label: "Goodreads",
    sublabel: "Trending on Goodreads Philippines",
    Icon: BookOpen,
    accentBg: "bg-[#372213]",
    statLabel: "Reviews",
    statKey: "reviews",
    formatStat: (v) => (typeof v === "number" && v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v || 0)),
  },
};

const PLATFORM_LABELS = SOURCE_DISPLAY;

/* Sanitize text to prevent XSS from any future external data source */
function sanitize(str) {
  if (typeof str !== "string") return "";
  const withoutControls = [...str]
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code > 31 && code !== 127;
    })
    .join("");
  return withoutControls.replace(/[<>]/g, "").trim();
}

/* No spread/purchase expansion: /api/trending provides neither a spread
   timeline nor any affiliate field, and BookPulse is explicitly
   no-affiliates. Missing stays missing — nothing is synthesized here. */

/* ═══════════════════════════════════════════════════════
   BookRow — Enhanced with sparkline, momentum, badges
   ═══════════════════════════════════════════════════════ */

const BookRow = memo(function BookRow({ book, rank, config, onSelect }) {
  const [expanded, setExpanded] = useState(false);
  const safeTitle = sanitize(book.title);
  const safeAuthor = sanitize(book.author);
  const score = book.trendScore ?? null;
  const delta = book.scoreChange;
  const isRising = delta != null && delta > 0;

  return (
    <>
      {/* ── DESKTOP: CSS Grid row ── */}
      <div
        className={`hidden md:grid book-grid-v2 group border-b border-white/[0.04] last:border-none hover:bg-white/[0.02] transition-colors duration-200 cursor-pointer`}
        style={{ padding: "1.5rem 2rem" }}
        aria-label={`Rank ${rank}: ${safeTitle} by ${safeAuthor}, score ${score ?? "not available"}`}
        tabIndex={0}
        onClick={() => onSelect(book)}
        onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(book); } }}
      >
        {/* Col 1: Rank */}
        <div className="text-right flex items-center justify-end">
          <span className="font-data text-xl font-bold text-white/50 tabular-nums">
            {String(rank).padStart(2, "0")}
          </span>
        </div>

        {/* Col 2: Cover + Title + Badges */}
        <div className="flex items-center gap-4 min-w-0">
          <BookCover cover={book.coverUrl} title={safeTitle} author={safeAuthor} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-heading font-semibold text-white text-lg group-hover:text-signal transition-colors duration-200 truncate leading-tight">
                {safeTitle}
              </p>
              {book.isConvergent && (
                <span className="convergence-badge font-data" aria-label="Trending on multiple platforms">
                  <Layers size={9} />
                  CROSSOVER
                </span>
              )}
              </div>
            <p className="font-data text-[11px] text-white/35 truncate mt-1.5 tracking-wide">
              {safeAuthor}
              {book.publishedYear != null && (
                <span className="text-white/50"> · {book.publishedYear}</span>
              )}
            </p>
          </div>
        </div>

        {/* Col 3: Stat */}
        <div className="text-right flex items-center justify-end">
          <span className="font-data text-sm text-white/50 tabular-nums">
            {book.mentions != null ? config.formatStat(book.mentions) : "—"}
          </span>
        </div>

        {/* Col 4: previous published snapshot */}
        <div className="flex items-center justify-center">
          <span className="font-data text-xs text-white/60 tabular-nums">
            {book.previousTrendScore ?? "—"}
          </span>
        </div>

        {/* Col 5: Momentum Delta */}
        <div className="flex items-center justify-end gap-1">
          {delta > 0 ? (
            <span className="momentum-tag momentum-tag--up font-data">
              <TrendingUp size={10} />
              +{delta}
            </span>
          ) : delta < 0 ? (
            <span className="momentum-tag momentum-tag--down font-data">
              <TrendingDown size={10} />
              {delta}
            </span>
          ) : (
            <span className="momentum-tag momentum-tag--flat font-data">—</span>
          )}
        </div>

        {/* Col 6: Score */}
        <div className="text-right flex items-center justify-end">
          <span className={`font-data text-xl font-bold tabular-nums ${
            score >= 85 ? "text-signal" : score >= 70 ? "text-white" : "text-white/40"
          }`}>
            {score ?? "—"}
          </span>
          <span className="font-data text-[9px] text-white/55 ml-0.5">/100</span>
        </div>

        {/* Col 7: Status + Expand */}
        <div className="flex items-center justify-end gap-2">
          {isRising ? (
            <div className="inline-flex items-center gap-2 bg-signal/10 text-signal rounded-full border border-signal/20"
                 style={{ padding: "0.35rem 0.75rem" }}>
              <Zap size={10} fill="currentColor" aria-hidden="true" />
              <span className="font-data text-[9px] font-bold uppercase tracking-widest">Rising</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 bg-white/[0.04] text-white/30 rounded-full border border-white/8"
                 style={{ padding: "0.35rem 0.75rem" }}>
              <ArrowUp size={10} aria-hidden="true" />
              <span className="font-data text-[9px] uppercase tracking-widest">Steady</span>
            </div>
          )}
          <button onClick={(event) => { event.stopPropagation(); setExpanded((e) => !e); }} aria-expanded={expanded} className="text-white/60 hover:text-white transition-colors bg-transparent border-none cursor-pointer inline-flex items-center justify-center" style={{ minWidth: "44px", minHeight: "44px" }} aria-label={expanded ? "Collapse row detail" : "Expand row detail"}>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* ── DESKTOP: Expanded Details ── */}
      {expanded && (
        <div className="hidden md:flex items-center gap-8 bg-white/[0.015] border-b border-white/[0.04] font-data text-xs text-white/40"
             style={{ padding: "1rem 2rem 1rem 6rem" }}>
          No further persisted detail in this snapshot. Select the row for score history and source breakdown.
        </div>
      )}

      {/* ── MOBILE: Card layout ── */}
      <div className="flex md:hidden items-center gap-4 border-b border-white/[0.04] last:border-none"
           style={{ padding: "1.25rem 1.25rem", minHeight: "44px" }}
           tabIndex={0}
           onClick={() => onSelect(book)}
           onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(book); } }}
           aria-label={`Rank ${rank}: ${safeTitle}, score ${score ?? "not available"}`}>
        <span className="font-data text-base font-bold text-white/55 tabular-nums w-8 text-right flex-shrink-0">
          {String(rank).padStart(2, "0")}
        </span>
        <BookCover cover={book.coverUrl} title={safeTitle} author={safeAuthor} size={44} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-heading font-semibold text-white text-base truncate leading-tight">
              {safeTitle}
            </p>
            {book.isConvergent && <Layers size={10} className="text-signal flex-shrink-0" aria-label="Trending on multiple platforms" />}
          </div>
          <p className="font-data text-[10px] text-white/60 truncate mt-1">
            {safeAuthor}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <span className={`font-data text-lg font-bold tabular-nums ${
              score >= 85 ? "text-signal" : "text-white/45"
            }`}>
              {score ?? "—"}
            </span>
            {isRising && <Zap size={12} className="text-signal" fill="currentColor" aria-label="Rising since previous snapshot" />}
          </div>
          {delta != null && delta !== 0 && (
            <span className={`font-data text-[9px] ${delta > 0 ? "text-green-400" : "text-red-400"}`}>
              {delta > 0 ? `↑${delta}` : `↓${Math.abs(delta)}`}
            </span>
          )}
        </div>
      </div>
    </>
  );
});

/* ═══════════════════════════════════════════════════════
   PlatformBoard — one per data source
   ═══════════════════════════════════════════════════════ */

function PlatformBoard({ platformKey, books, onSelect }) {
  const boardRef = useRef(null);
  const config = PLATFORM_CONFIG[platformKey];
  const { Icon } = config;
  const sortedBooks = [...books].sort((a, b) => (b.trendScore ?? -1) - (a.trendScore ?? -1));

  useEffect(() => {
    const el = boardRef.current;
    if (prefersReducedMotion() || !el) return undefined;
    gsap.set(el, { opacity: 0, y: 16 });
    const tween = gsap.to(el, {
      opacity: 1, y: 0, duration: 0.55, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none none" },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(el, { clearProps: "opacity,transform" });
    };
  }, []);

  if (sortedBooks.length === 0) {
    return (
      <div ref={boardRef} className="bg-[#131313] border border-white/[0.07] rounded-2xl overflow-hidden" style={{ padding: "3rem 2rem" }}>
        <div className="flex items-center gap-4 mb-4">
          <div className={`w-10 h-10 ${config.accentBg} rounded-xl flex items-center justify-center`}>
            <Icon size={18} className="text-white" />
          </div>
          <h3 className="font-heading text-lg font-bold text-white">{config.label}</h3>
        </div>
        {platformKey === "phbookclub" ? (
          <p className="font-data text-xs text-white/30">
            No books from r/phbookclub in the latest published snapshot yet. Collection runs every 15 minutes; a snapshot appears after the first successful run.
          </p>
        ) : platformKey === "booktokph" ? (
          <p className="font-data text-xs text-white/30">
            BookTokPH is not configured in production, so no TikTok observations are published. BookPulse does not scrape TikTok. See Methodology for source availability.
          </p>
        ) : (
          <p className="font-data text-xs text-white/30">
            Goodreads is unavailable in production (no supported API route), so no Goodreads observations are published. See Methodology for source availability.
          </p>
        )}
      </div>
    );
  }

  return (
    <div ref={boardRef} className="bg-[#131313] border border-white/[0.07] rounded-2xl overflow-hidden"
         aria-label={`${config.label} trending books`}>

      {/* Platform Header */}
      <div className="flex items-center gap-6 border-b border-white/[0.07] bg-[#171717]"
           style={{ padding: "1.5rem 2rem" }}>
        <div className={`w-11 h-11 ${config.accentBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
          <Icon size={20} className="text-white" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-heading text-xl md:text-2xl font-bold text-white tracking-tight leading-none">
            {config.label}
          </h3>
          <p className="font-data text-[11px] text-white/65 tracking-wide mt-1.5">
            {config.sublabel}
          </p>
        </div>
        <span className="font-data text-[9px] text-white/55 tracking-widest uppercase hidden sm:block" aria-hidden="true">
          {sortedBooks.length} titles
        </span>
      </div>

      {/* Column Headers */}
      <div
        className="hidden md:grid book-grid-v2 border-b border-white/[0.04] bg-[#151515]"
        style={{ padding: "0.75rem 2rem" }}
      >
        <div className="text-right font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>#</div>
        <div className="font-data text-[10px] text-white/60 uppercase pl-1" style={{ letterSpacing: "0.2em" }}>Title</div>
        <div className="text-right font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>{config.statLabel}</div>
        <div className="text-center font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>Previous</div>
        <div className="text-right font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>Δ</div>
        <div className="text-right font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>Score</div>
        <div className="text-right font-data text-[10px] text-white/60 uppercase" style={{ letterSpacing: "0.2em" }}>Status</div>
      </div>

      {/* Book Rows */}
      <div>
        {sortedBooks.map((book, i) => (
          <BookRow key={book.id} book={book} rank={i + 1} config={config} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   Main TrendingBoard Export
   ═══════════════════════════════════════════════════════ */

export default function TrendingBoard({
  booktokph, phbookclub, goodreads,
  status, mode, error,
  activeVibeFilter, setActiveVibeFilter, filterCounts,
  onSelectBook, onRetry,
}) {
  const sectionRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !headerRef.current?.children?.length) return undefined;
    const items = Array.from(headerRef.current.children);
    gsap.set(items, { opacity: 0, y: 18 });
    const tween = gsap.to(items, {
      opacity: 1, y: 0, duration: 0.6, ease: "power2.out", stagger: 0.08,
      scrollTrigger: { trigger: headerRef.current, start: "top 85%", toggleActions: "play none none none" },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(items, { clearProps: "opacity,transform" });
    };
  }, []);

  return (
    <section ref={sectionRef} id="trending-board" style={{ paddingTop: "6rem", paddingBottom: "6rem" }} className="bg-black"
             aria-label="Latest published book trend ranking for the Philippines">
      <div className="container-bp">

        {(mode === "demo" || status !== "ok") && (
          <div className="mb-8 rounded-2xl border border-signal/30 bg-signal/10 px-5 py-4 font-data text-xs text-white/75" role="status">
            {mode === "demo" && <strong className="mr-2 text-signal">DEMO DATA</strong>}
            {status === "loading" && "Loading the latest published snapshot…"}
            {status === "warming" && "The pipeline has not published its first snapshot yet. Collection runs every 15 minutes; this page checks for a new snapshot every 5 minutes."}
            {status === "stale" && "Showing the latest known-good snapshot while fresh data is unavailable."}
            {status === "error" && (
              <span className="inline-flex flex-wrap items-center gap-3">
                <span>Trend data is temporarily unavailable. The latest published ranking could not be loaded.</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={() => onRetry()}
                    className="inline-flex items-center justify-center rounded-full border-2 border-signal bg-transparent px-4 font-heading text-[11px] font-bold uppercase tracking-widest text-signal hover:bg-signal hover:text-white transition-colors"
                    style={{ minHeight: "44px" }}
                  >
                    Retry
                  </button>
                )}
              </span>
            )}
            {status !== "error" && error && <span className="sr-only">{error}</span>}
          </div>
        )}

        {/* Section Header */}
        <div ref={headerRef} style={{ marginBottom: "2rem" }}>
          <p className="font-data text-xs text-signal uppercase mb-4" style={{ letterSpacing: "0.2em" }}
             aria-hidden="true">
            // Latest Published Snapshot
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none text-white">
            Trending in the
          </h2>
          <span className="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-3">
            Philippines.
          </span>
          <p className="font-data text-xs text-white/40 mt-6 max-w-xl leading-relaxed" style={{ letterSpacing: "0.05em" }}>
            Separated by platform where configured. Collected every 15 minutes; the latest published snapshot is shown here.
          </p>
        </div>

        {/* Snapshot Filter Bar */}
        <SnapshotFilterBar activeFilter={activeVibeFilter} setActiveFilter={setActiveVibeFilter} counts={filterCounts} />

        {/* Platform Boards */}
        <div className="flex flex-col" style={{ gap: "4rem", marginTop: "2.5rem" }}>
          <PlatformBoard platformKey="booktokph" books={booktokph} onSelect={onSelectBook} />
          <PlatformBoard platformKey="phbookclub" books={phbookclub} onSelect={onSelectBook} />
          <PlatformBoard platformKey="goodreads" books={goodreads} onSelect={onSelectBook} />
        </div>

      </div>
    </section>
  );
}
