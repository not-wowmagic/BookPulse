// Types mirror the frozen /api/trending contract (backend/tests/fixtures/trendingDemoResponse.json,
// commit 005). Do not add, rename or narrow a field: the port must parse the fixture losslessly.

export interface TrendingBookPayload {
  canonicalKey: string;
  title: string;
  author: string;
  coverUrl: string | null;
  coverStatus: string;
  publishedYear: number | null;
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
  // The frozen fixture carries none of these, so they stay optional and unused
  // in the demo path (no producer synthesizes them; see ledger 024).
  genre?: string;
  vibe?: string;
  trending?: boolean;
  isPHAuthor?: boolean;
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
