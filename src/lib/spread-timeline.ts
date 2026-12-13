// Spread timeline derivation (Phase 7, commit 120).
// From firstSeenBySource (earliest source_mentions capture per source),
// render "TikTok Day 0 · Reddit Day 3" relative to the earliest capture.
// Fewer than two usable sources renders nothing: a one-source spread
// would claim a timeline the data does not show.

const SOURCE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  tiktok: "TikTok",
  reddit: "Reddit",
  goodreads: "Goodreads",
});

const DAY_MS = 86_400_000;

export function spreadTimelineParts(firstSeenBySource: Record<string, string> | null | undefined): string[] {
  if (!firstSeenBySource) return [];
  const entries = Object.entries(firstSeenBySource)
    .map(([source, iso]) => ({ label: SOURCE_LABELS[source] ?? source, time: Date.parse(iso) }))
    .filter((entry) => Number.isFinite(entry.time))
    .sort((a, b) => a.time - b.time);
  if (entries.length < 2) return [];
  const dayZero = entries[0].time;
  return entries.map((entry) => `${entry.label} Day ${Math.floor((entry.time - dayZero) / DAY_MS)}`);
}
