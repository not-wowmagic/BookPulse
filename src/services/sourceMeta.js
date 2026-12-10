/**
 * Shared source metadata — single source of truth for platform labels.
 * Keys are contract source values from /api/trending (`sources` array).
 * No phantom sources: only reddit/tiktok/goodreads exist in the contract.
 */
export const SOURCE_LABELS = Object.freeze({
  tiktok: "BookTokPH",
  reddit: "r/phbookclub",
  goodreads: "Goodreads",
});

/** Contract key → capitalised form used by the rendered `sources` array. */
export const SOURCE_DISPLAY = Object.freeze({
  TikTok: "BookTokPH",
  Reddit: "r/phbookclub",
  Goodreads: "Goodreads",
});
