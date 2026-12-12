import { useEffect, useRef, useState } from "react";
import { Hash, MessageCircle, BookOpen, TrendingUp } from "lucide-react";
import BookCover from "./BookCover";
import Reveal from "./Reveal";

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

  const platform = platforms[activePlatform];
  const book = platform.books[activeBookIdx];
  const PlatIcon = platform.Icon;

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveBookIdx((b) => {
        if (b >= 2) {
          setActivePlatform((p) => (p + 1) % 3);
          return 0;
        }
        return b + 1;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [activePlatform]);

  return (
    <div className="card-brutal flex flex-col min-h-[380px] h-full">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-black rounded-icon flex items-center justify-center">
          <TrendingUp size={15} className="text-signal" aria-hidden="true" />
        </div>
        <span className="font-heading font-bold text-xs tracking-wide uppercase">
          Platform Shuffler
        </span>
      </div>

      <div key={`${activePlatform}-${activeBookIdx}`} className="flex-1 flex flex-col justify-between shuffler-in">
        {/* Book Info with Cover */}
        <div className="flex gap-4 items-start mb-6">
          <BookCover cover={book.cover} title={book.title} author={book.author} size={56} />
          <div className="min-w-0 flex-1 pt-1">
            <p className="font-drama text-lg leading-tight mb-1">
              {book.title}
            </p>
            <p className="font-data text-micro text-midgray">{book.author}</p>
            <p className="font-data text-micro text-midgray mt-0.5">{book.genre}</p>
          </div>
        </div>

        {/* Platform label */}
        <div className="flex items-center gap-2 mb-3">
          <PlatIcon size={13} className="text-signal" aria-hidden="true" />
          <span className="font-data text-xs font-bold">{platform.label}</span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-paper px-3 py-2.5 rounded-icon">
            <p className="font-data text-xl font-bold text-signal tabular-nums">#{activeBookIdx + 1}</p>
            <p className="font-data text-micro text-black/70 uppercase tracking-wider mt-0.5">Rank</p>
          </div>
          <div className="bg-paper px-3 py-2.5 rounded-icon">
            <p className="font-data text-xl font-bold tabular-nums">{book.velocity}</p>
            <p className="font-data text-micro text-black/70 uppercase tracking-wider mt-0.5">Velocity</p>
          </div>
          <div className="bg-paper px-3 py-2.5 rounded-icon">
            <p className="font-data text-xl font-bold tabular-nums">{book.trendScore}</p>
            <p className="font-data text-micro text-black/70 uppercase tracking-wider mt-0.5">Score</p>
          </div>
        </div>

      </div>

      {/* Platform Indicators (outside keyed subtree: cross-fade survives remounts) */}
      <div className="flex gap-2 mt-5">
        {platforms.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              i === activePlatform ? "bg-signal" : "bg-black/10"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   Card 2 — Data Sources (static facts, no live feed)
   ════════════════════════════════════════════════════ */
function DataSources() {
  const sources = [
    { Icon: Hash, label: "BookTokPH", detail: "TikTok Philippines mentions" },
    { Icon: MessageCircle, label: "r/phbookclub", detail: "Reddit Philippines discussions" },
    { Icon: BookOpen, label: "Goodreads", detail: "Philippines shelves" },
  ];

  return (
    <div className="card-brutal flex flex-col min-h-[380px] h-full bg-black! text-white! border-black!">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-signal rounded-icon flex items-center justify-center">
          <MessageCircle size={15} className="text-white" aria-hidden="true" />
        </div>
        <span className="font-heading font-bold text-xs tracking-wide uppercase text-white">
          Data Sources
        </span>
      </div>

      <div className="flex-1 space-y-4">
        {sources.map((source) => {
          const { Icon, label, detail } = source;
          return (
            <div key={label} className="flex items-center gap-3">
              <Icon size={15} className="text-signal flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-heading font-bold text-sm text-white leading-tight">{label}</p>
                <p className="font-data text-micro text-white/50 leading-snug">{detail}</p>
              </div>
            </div>
          );
        })}
        <p className="font-data text-xs text-white/60 leading-relaxed pt-2">
          The board refreshes every 60 seconds with the latest published snapshot.
          Rankings stay separated by platform and sort by trend score.
        </p>
      </div>

      <div className="mt-5 pt-3 border-t border-white/8 flex items-center justify-between">
        <span className="font-data text-micro text-white/50">BOOKPULSE://SOURCES</span>
        <span className="font-data text-micro text-white/50">60s refresh</span>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   Card 3 — Velocity Map
   ════════════════════════════════════════════════════ */
function VelocityMap({ booktokph }) {
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const primary = booktokph[0];

  const generateCurve = (score) => {
    const points = [];
    for (let i = 0; i < 9; i++) {
      const progress = i / 8;
      const base = score * progress;
      const noise = Math.sin(i * 1.7) * 5;
      points.push(Math.max(0, Math.min(100, Math.round(base + noise))));
    }
    return points;
  };

  const data = generateCurve(primary.trendScore);

  useEffect(() => {
    const path = pathRef.current;
    const svg = svgRef.current;
    if (!path || !svg) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    path.style.transition = "none";
    path.style.strokeDashoffset = `${length}`;
    if (typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      path.style.strokeDashoffset = "0";
      return;
    }
    if (!("IntersectionObserver" in window)) {
      path.style.strokeDashoffset = "0";
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        path.style.transition = "stroke-dashoffset 2000ms cubic-bezier(.42, 0, .58, 1)";
        path.style.strokeDashoffset = "0";
      }
    }, { rootMargin: "0px 0px -20% 0px", threshold: 0 });
    io.observe(svg);
    return () => io.disconnect();
  }, [primary.trendScore]);

  const width = 300, height = 130, padding = 12;
  const graphW = width - padding * 2, graphH = height - padding * 2;

  const points = data.map((val, i) => {
    const x = padding + (i / (data.length - 1)) * graphW;
    const y = padding + graphH - (val / 100) * graphH;
    return `${x},${y}`;
  });

  const pathD = "M " + points.map((p, i) => {
    if (i === 0) return p;
    const [px, py] = points[i - 1].split(",").map(Number);
    const [cx, cy] = p.split(",").map(Number);
    const cpx = (px + cx) / 2;
    return `C ${cpx},${py} ${cpx},${cy} ${cx},${cy}`;
  }).join(" ");

  const lastPoint = points[points.length - 1].split(",").map(Number);
  const areaD = pathD + ` L ${padding + graphW},${padding + graphH} L ${padding},${padding + graphH} Z`;

  return (
    <div className="card-brutal flex flex-col min-h-[380px] h-full">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-black rounded-icon flex items-center justify-center">
          <TrendingUp size={15} className="text-signal" aria-hidden="true" />
        </div>
        <span className="font-heading font-bold text-xs tracking-wide uppercase">Velocity Map</span>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <BookCover cover={primary.cover} title={primary.title} author={primary.author} size={40} />
        <div>
          <p className="font-drama text-base leading-tight">{primary.title}</p>
          <p className="font-data text-micro text-midgray mt-0.5">Trend velocity — last 24 hours</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center bg-paper rounded-card p-4">
        <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="w-full h-auto max-h-[150px]" role="img" aria-label={`Trend velocity rising to ${data[data.length - 1]} over 24 hours`}>
          {[0, 25, 50, 75, 100].map((val) => {
            const y = padding + graphH - (val / 100) * graphH;
            return (
              <g key={val}>
                <line x1={padding} y1={y} x2={padding + graphW} y2={y} stroke="var(--color-black)" strokeOpacity={0.05} strokeDasharray="2,5" />
                <text x={padding - 3} y={y + 3} fill="var(--color-black)" fillOpacity={0.65} fontSize="7" fontFamily="Space Mono" textAnchor="end">{val}</text>
              </g>
            );
          })}
          <path d={areaD} fill="var(--color-signal)" fillOpacity={0.06} />
          <path ref={pathRef} d={pathD} fill="none" stroke="var(--color-signal)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={lastPoint[0]} cy={lastPoint[1]} r="4" fill="var(--color-signal)" />
          <circle cx={lastPoint[0]} cy={lastPoint[1]} r="8" fill="var(--color-signal)" fillOpacity={0.15} />
        </svg>
      </div>

      <div className="flex items-center justify-between mt-5">
        <span className="font-data text-micro text-midgray">24h ago</span>
        <div className="flex items-baseline gap-1">
          <span className="font-data text-2xl font-bold text-signal tabular-nums">{data[data.length - 1]}</span>
          <span className="font-data text-xs text-midgray">/100</span>
        </div>
        <span className="font-data text-micro text-midgray">Now</span>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   Features Section Wrapper
   ════════════════════════════════════════════════════ */
export default function Features({ booktokph, phbookclub, goodreads }) {
  return (
    <section id="features" className="section-bp bg-paper">
      <div className="container-bp">
        <div className="mb-10 md:mb-14">
          <p className="font-data text-xs text-signal tracking-widest uppercase mb-3">// Trend Artifacts</p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-none">Three lenses on<span className="block font-drama text-4xl md:text-5xl lg:text-6xl text-signal leading-none mt-1">what Filipinos read.</span></h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          <Reveal y={50} duration={800} delay={0} rootMargin="0px 0px -25% 0px" className="h-full">
            <PlatformShuffler booktokph={booktokph} phbookclub={phbookclub} goodreads={goodreads} />
          </Reveal>
          <Reveal y={50} duration={800} delay={80} rootMargin="0px 0px -25% 0px" className="h-full">
            <DataSources />
          </Reveal>
          <Reveal y={50} duration={800} delay={160} rootMargin="0px 0px -25% 0px" className="h-full">
            <VelocityMap booktokph={booktokph} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
