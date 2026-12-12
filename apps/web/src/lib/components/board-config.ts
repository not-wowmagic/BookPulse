// Board-local config types for 082; extraction to a standalone typed module
// happens at 083 (ledger order).
import type { IconName } from "$lib/components/icon-paths";
import type { TrendingBook } from "$lib/trending-types";

export type PlatformKey = "booktokph" | "phbookclub" | "goodreads";

export type PlatformConfig = {
  label: string;
  sublabel: string;
  icon: IconName;
  accentBg: string;
  statLabel: string;
  statKey: keyof TrendingBook;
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
