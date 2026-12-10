import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Hash, MessageCircle, BookOpen, TrendingUp } from "lucide-react";
import BookCover from "./BookCover";
import { prefersReducedMotion } from "../utils/motion";

gsap.registerPlugin(ScrollTrigger);

/* ════════════════════════════════════════════════════
   Card 1 — Platform Shuffler
   ════════════════════════════════════════════════════ */
function PlatformShuffler({ booktokph, phbookclub, goodreads }) {
  const platforms = [
    { key: "booktokph", label: "BookTokPH", Icon: Hash, books: booktokph },
    { key: "phbookclub", label: "r/phbookclub", Icon: MessageCircle, books: phbookclub },
    { key: "goodreads", label: "Goodreads", Icon: BookOpen, books: goodreads },
  ];

  const [activePlatform, setActivePlatform] = useState(0);
  const [activeBookIdx, setActiveBookIdx] = useState(0);
  const contentRef = useRef(null);

  // Only platforms with persisted books participate; indices clamp when
  // data shrinks between refreshes (C-06 witness).
  const available = platforms.filter((p) => p.books?.length);
  const safePlatformIdx = Math.min(activePlatform, Math.max(0, available.length - 1));
  const platform = available[safePlatformIdx] ?? platforms[1];
  const safeBookIdx = Math.min(activeBookIdx, Math.max(0, (platform.books?.length ?? 1) - 1));
  const book = platform.books?.[safeBookIdx];
  const PlatIcon = platform.Icon;

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return;
      setActiveBookIdx((b) => {
        const count = platform.books?.length ?? 0;
        if (count === 0 || b >= count - 1) {
          setActivePlatform((p) => (p + 1) % Math.max(1, available.length));
          return 0;
        }
        return b + 1;
      });
    }, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safePlatformIdx, platform.books?.length]);

  useEffect(() => {
    if (contentRef.current) {
      if (!prefersReducedMotion()) gsap.fromTo(contentRef.current, { opacity: 0.35, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" });
    }
  }, [activePlatform, activeBookIdx]);

  return (
    <div className="card-brutal flex flex-col min-h-[380px]">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center">
          <TrendingUp size={15} className="text-signal" />
        </div>
        <span className="font-heading font-bold text-xs tracking-wide uppercase">
          Platform Shuffler
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-between" ref={contentRef}>
        {/* Book Info with Cover */}
        <div className="flex gap-4 items-start mb-6">
          <BookCover cover={book.coverUrl} title={book.title} author={book.author} size={56} />
          <div className="min-w-0 flex-1 pt-1">
            <p className="font-drama text-lg leading-tight mb-1">
              {book.title}
            </p>
            <p className="font-data text-[11px] text-midgray">{book.author}</p>
            {book.publishedYear != null && (
              <p className="font-data text-[10px] text-midgray mt-0.5">First published {book.publishedYear}</p>
            )}
          </div>
        </div>

        {/* Platform label */}
        <div className="flex items-center gap-2 mb-3">
          <PlatIcon size={13} className="text-signal" />
          <span className="font-data text-xs font-bold">{platform.label}</span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-paper px-3 py-2.5 rounded-xl">
            <p className="font-data text-xl font-bold text-signal">#{safeBookIdx + 1}</p>
            <p className="font-data text-[9px] text-midgray uppercase tracking-wider mt-0.5">Rank</p>
          </div>
          <div className="bg-paper px-3 py-2.5 rounded-xl">
            <p className="font-data text-xl font-bold">{book.scoreChange != null ? `${book.scoreChange > 0 ? "+" : ""}${book.scoreChange}` : "—"}</p>
            <p className="font-data text-[9px] text-midgray uppercase tracking-wider mt-0.5">Snapshot Δ</p>
          </div>
          <div className="bg-paper px-3 py-2.5 rounded-xl">
            <p className="font-data text-xl font-bold">{book.trendScore ?? "—"}</p>
            <p className="font-data text-[9px] text-midgray uppercase tracking-wider mt-0.5">Score /100</p>
          </div>
        </div>

        {/* Platform Indicators — one dot per configured source that has books */}
        <div className="flex gap-2">
          {available.map((p, i) => (
            <div
              key={p.key}
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                i === safePlatformIdx ? "bg-signal" : "bg-black/10"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Features({ booktokph, phbookclub, goodreads, filteredBy, totalBooks }) {
  const sectionRef = useRef(null);
  const cardsRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !cardsRef.current?.children?.length) return undefined;
    const cards = Array.from(cardsRef.current.children);
    gsap.set(cards, { opacity: 0, y: 24 });
    const tween = gsap.to(cards, {
      opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12,
      scrollTrigger: { trigger: sectionRef.current, start: "top 75%", toggleActions: "play none none none" },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(cards, { clearProps: "opacity,transform" });
    };
  }, []);

  const hasAnyBooks = [booktokph, phbookclub, goodreads].some((books) => books?.length);
  if (!hasAnyBooks) {
    // A filter can empty this section while a current snapshot exists.
    const isFiltered = filteredBy && filteredBy !== "all" && (totalBooks ?? 0) > 0;
    return (
      <section id="features" className="py-16 md:py-24 bg-paper">
        <div className="container-bp">
          <div className="mb-10 md:mb-14">
            <p className="font-data text-xs text-signal tracking-widest uppercase mb-3">// Trend Artifacts</p>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">A closer look at</h2>
            <h2 className="font-drama text-3xl md:text-5xl lg:text-6xl text-signal leading-none mt-1">what Filipinos read.</h2>
          </div>
          <p className="font-data text-sm text-midgray max-w-xl leading-relaxed">
            {isFiltered
              ? "No multi-source books in this snapshot, so this highlight is empty. Clear the filter to see every ranked book."
              : "No published snapshot is available yet, so there are no persisted observations to show here. Collection runs every 15 minutes from r/phbookclub; check back after the next successful run."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} id="features" className="py-16 md:py-24 bg-paper">
      <div className="container-bp">
        <div className="mb-10 md:mb-14">
          <p className="font-data text-xs text-signal tracking-widest uppercase mb-3">// Trend Artifacts</p>
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">A closer look at</h2>
          <h2 className="font-drama text-3xl md:text-5xl lg:text-6xl text-signal leading-none mt-1">what Filipinos read.</h2>
        </div>

        <div ref={cardsRef} className="grid grid-cols-1 gap-6 md:gap-8">
          <PlatformShuffler booktokph={booktokph} phbookclub={phbookclub} goodreads={goodreads} />
        </div>
      </div>
    </section>
  );
}
