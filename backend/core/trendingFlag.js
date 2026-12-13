// isTrending derivation (Phase 7, commit 113).
// Deterministic rule, documented here as the single source of truth:
// a book is trending when trendScore >= 80 AND scoreChange > 0.
// A null/absent scoreChange (no previous snapshot) is never trending.

export function deriveIsTrending({ trendScore, scoreChange } = {}) {
  const score = Number(trendScore);
  const change = scoreChange === null || scoreChange === undefined ? NaN : Number(scoreChange);
  return Number.isFinite(score) && Number.isFinite(change) && score >= 80 && change > 0;
}
