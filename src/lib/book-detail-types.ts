// Frozen /api/book contract types (Phase 8, commits 123-126; api/book.js header).
// The detail book is the /api/trending item verbatim (TrendingBookPayload already
// carries the read-edge vibe + buySearchUrls derivations); series rows are dense
// daily per-source levels. Do not re-derive vibe or buy URLs client-side.
import type { TrendingBookPayload } from "./trending-types";

export type { TrendingBookPayload };

export interface SeriesPoint {
  date: string;
  source: string;
  mentions24h: number;
}

export type SeriesStatus = "ok" | "insufficient_history";

export interface BookDetailResponse {
  status: string;
  mode: string;
  key: string;
  book: TrendingBookPayload;
  series: SeriesPoint[];
  seriesStatus: SeriesStatus;
  seriesDays: number;
  sourceBreakdown: Record<string, number> | null;
}

/** Server-load result: warming and failures render in-page (135); 400/404 throw to +error. */
export type BookDetailPageData =
  | { kind: "ok"; payload: BookDetailResponse }
  | { kind: "warming"; message: string }
  | { kind: "error"; message: string };

/** Canonical keys ("title::author", lowercase with spaces) verbatim, URL-encoded once. */
export function bookHref(canonicalKey: string): string {
  return `/book/${encodeURIComponent(canonicalKey)}`;
}

/** Display labels for raw series/breakdown source keys (home board wording). */
export const SOURCE_DISPLAY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  tiktok: "BookTokPH",
  reddit: "r/phbookclub",
  goodreads: "Goodreads",
});

export function sourceDisplayLabel(source: string): string {
  return SOURCE_DISPLAY_LABELS[source] ?? source;
}
