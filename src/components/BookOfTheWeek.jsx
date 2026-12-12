import { Crown, Layers, Hash, MessageCircle, BookOpen, Newspaper } from "lucide-react";
import BookCover from "./BookCover";
import Reveal from "./Reveal";

const SOURCE_ICONS = {
  TikTok: Hash,
  Reddit: MessageCircle,
  Goodreads: BookOpen,
  NYT: Newspaper,
};

const SOURCE_LABELS = {
  TikTok: "BookTokPH",
  Reddit: "r/phbookclub",
  Goodreads: "Goodreads",
  NYT: "NYT",
};

/**
 * BookOfTheWeek — Pinned editorial hero card for the #1 book.
 * Full-bleed cover with gradient overlay, aggregate score, platform badges.
 */
export default function BookOfTheWeek({ fullFeed }) {
  const topBook = fullFeed?.[0];

  if (!topBook) return null;

  return (
    <section
      id="book-of-the-week"
      className="bg-black section-bp"
      aria-label="Book of the Week"
    >
      <div className="container-bp">
        <Reveal
          y={40}
          scale={0.98}
          duration={800}
          rootMargin="0px 0px -12% 0px"
          className="book-of-week-card"
        >
          {/* Background gradient */}
          <div className="book-of-week-card__bg" aria-hidden="true" />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 md:gap-12 p-6 md:p-12">
            {/* Cover */}
            <div className="flex-shrink-0">
              <BookCover cover={topBook.coverUrl} title={topBook.title} author={topBook.author} size={140} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
                <div className="w-8 h-8 bg-signal rounded-icon flex items-center justify-center">
                  <Crown size={16} className="text-white" aria-hidden="true" />
                </div>
                <span className="font-data text-micro text-signal uppercase tracking-[0.25em] font-bold">
                  Book of the Week
                </span>
              </div>

              <h2 className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight mb-3">
                {topBook.title}
              </h2>
              <p className="font-drama text-xl md:text-2xl text-white/50 mb-6">
                by {topBook.author}
              </p>

              {/* Stats row */}
              <div className="flex items-center justify-center md:justify-start gap-6 mb-6">
                <div>
                  <span className="font-data text-3xl font-bold text-signal tabular-nums">{topBook.trendScore || topBook.velocityScore}</span>
                  <span className="font-data text-xs text-white/50 ml-1">/100</span>
                  <p className="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Trend Score</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div>
                  <span className="font-data text-3xl font-bold text-white tabular-nums">{topBook.platformCount}</span>
                  <p className="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Platforms</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div>
                  <span className="font-data text-3xl font-bold text-white tabular-nums">
                    {topBook.mentions >= 1000 ? `${(topBook.mentions / 1000).toFixed(1)}K` : topBook.mentions}
                  </span>
                  <p className="font-data text-micro text-white/50 mt-1 uppercase tracking-wider">Mentions</p>
                </div>
              </div>

              {/* Platform badges */}
              <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
                {topBook.sources?.map((src) => {
                  const SrcIcon = SOURCE_ICONS[src] || Layers;
                  return (
                    <span key={src} className="inline-flex items-center gap-1.5 bg-white/[0.06] text-white/50 rounded-full border border-white/[0.08] font-data text-micro px-3 py-1">
                      <SrcIcon size={10} aria-hidden="true" />
                      {SOURCE_LABELS[src] || src}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
