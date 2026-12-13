// Types mirror the frozen /api/trending contract (backend/tests/fixtures/trendingDemoResponse.json,
// commit 005, amended additively at Phase 7/112). The port must parse the fixture losslessly.

export interface TrendingBookPayload {
  canonicalKey: string;
  title: string;
  author: string;
  coverUrl: string | null;
  coverStatus: string;
  publishedYear: number | null;
  /** Phase 7: first OpenLibrary subject persisted at ingest; null when absent. */
  genre: string | null;
  /** Phase 7: persisted curated-list flag (backend/data/phAuthors.js). */
  isPHAuthor: boolean;
  /** Phase 7: derived at publish: trendScore >= 80 AND scoreChange > 0. */
  isTrending: boolean;
  /** Phase 7: earliest source_mentions capture per source; null when none. */
  firstSeenBySource: Record<string, string> | null;
  /** Phase 7: read-edge vibe derived from genre; null when unmapped. */
  vibe: string | null;
  /** Phase 7: read-edge retailer search URLs derived from title+author. */
  buySearchUrls: { shopee: string; lazada: string; fullyBooked: string };
  mentions24h: number;
  trendScore: number;
  sourceCount: number;
  sources: string[];
  lastSeenAtUtc: string;
  metadata: { sourceBreakdown: Record<string, number> };
  rank: number;
  previousTrendScore: number | null;
  scoreChange: number | null;
  previousRank: number | null;
  rankChange: number | null;
}

export interface TrendingEnvelope {
  status: string;
  mode: string;
  generatedAtUtc: string | null;
  lastUpdatedPht: string | null;
  requiredSources: string[];
  successfulSources: string[];
  sourceFailures: Record<string, string>;
  books: TrendingBookPayload[];
}

/** Normalized book: payload fields plus the UI derivations legacy adds. */
export interface TrendingBook extends TrendingBookPayload {
  id: string;
  mentions: number;
  platformCount: number;
  isConvergent: boolean;
  /** Display labels (TikTok/Reddit/Goodreads), not raw source keys. */
  sources: string[];
  // Optional display-only fields legacy reads when a producer supplies them.
  // genre/isPHAuthor are required payload fields since Phase 7 (112).
  trending?: boolean;
  velocityScore?: number;
  reviews?: number;
  // Legacy Features reads these two display fields; the fixture carries neither,
  // so the shuffler renders the poster fallback and an empty velocity cell.
  cover?: string | null;
  velocity?: number;
}

export interface NormalizedTrending {
  status: string;
  mode: string;
  generatedAtUtc: string | null;
  lastUpdatedPht: string | null;
  message: string | null;
  books: TrendingBook[];
  booktokph: TrendingBook[];
  phbookclub: TrendingBook[];
  goodreads: TrendingBook[];
}
