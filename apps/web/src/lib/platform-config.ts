// Platform display config: one typed source for labels, stat keys and formatters.
// Ported from the legacy TrendingBoard PLATFORM_CONFIG object (no behaviour change).
import type { IconName } from "$lib/components/icon-paths";
import type { TrendingBook } from "$lib/trending-types";

export type PlatformKey = "booktokph" | "phbookclub" | "goodreads";

export type PlatformConfig = {
  /** Board heading. */
  label: string;
  /** Sub-line under the heading. */
  sublabel: string;
  /** Icon glyph name in the shared inline-SVG set. */
  icon: IconName;
  /** Tailwind background for the platform chip. */
  accentBg: string;
  /** Column-header label for the stat column. */
  statLabel: string;
  /** Book field read for the stat column (falls back to mentions in the row). */
  statKey: keyof TrendingBook;
  /** Compact stat formatter: 1000+ becomes "1.0K", everything else stringified. */
  formatStat: (value: unknown) => string;
};

const formatStat = (value: unknown): string =>
  typeof value === "number" && value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value || 0);

export const PLATFORM_CONFIG: Record<PlatformKey, PlatformConfig> = {
  booktokph: {
    label: "BookTokPH",
    sublabel: "Trending on TikTok Philippines",
    icon: "hash",
    accentBg: "bg-signal",
    statLabel: "Mentions",
    statKey: "mentions",
    formatStat,
  },
  phbookclub: {
    label: "r/phbookclub",
    sublabel: "Trending on Reddit Philippines",
    icon: "message-circle",
    accentBg: "bg-platform-reddit",
    statLabel: "Discussions",
    statKey: "mentions",
    formatStat,
  },
  goodreads: {
    label: "Goodreads",
    sublabel: "Trending on Goodreads Philippines",
    icon: "book-open",
    accentBg: "bg-platform-goodreads",
    statLabel: "Reviews",
    statKey: "reviews",
    formatStat,
  },
};

/** Boards render in this fixed order (legacy: booktokph, phbookclub, goodreads). */
export const PLATFORM_ORDER: PlatformKey[] = ["booktokph", "phbookclub", "goodreads"];
