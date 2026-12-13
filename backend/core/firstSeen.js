// Earliest-capture shaping for firstSeenBySource (Phase 7, commit 114).
// Source of truth: source_mentions rows (canonical_key, source,
// captured_at). For each book and source we keep the earliest capture;
// rows with an unparseable timestamp or missing key/source are ignored.

function rowParts(row) {
  return {
    canonicalKey: row?.canonical_key || row?.canonicalKey || null,
    source: row?.source || null,
    capturedAt: row?.captured_at || row?.capturedAtUtc || row?.capturedAt || null,
  };
}

/** Map canonicalKey -> { source: earliest captured_at ISO }. */
export function earliestCapturesBySource(rows) {
  const byBook = new Map();
  for (const row of rows || []) {
    const { canonicalKey, source, capturedAt } = rowParts(row);
    const time = Date.parse(capturedAt || "");
    if (!canonicalKey || !source || Number.isNaN(time)) continue;
    if (!byBook.has(canonicalKey)) byBook.set(canonicalKey, {});
    const current = byBook.get(canonicalKey)[source];
    if (!current || time < Date.parse(current)) {
      byBook.get(canonicalKey)[source] = new Date(time).toISOString();
    }
  }
  return byBook;
}

/** Plain-object firstSeenBySource for one book, or null when no captures. */
export function firstSeenBySourceFor(rows, canonicalKey) {
  return earliestCapturesBySource(rows).get(canonicalKey) || null;
}

/** Earliest-wins union of two canonicalKey -> {source: iso} maps. */
export function mergeEarliestCaptures(primary, secondary) {
  const merged = new Map();
  for (const sourceMap of [primary, secondary]) {
    if (!sourceMap) continue;
    const entries = sourceMap instanceof Map ? sourceMap.entries() : Object.entries(sourceMap);
    for (const [canonicalKey, bySource] of entries) {
      if (!merged.has(canonicalKey)) merged.set(canonicalKey, {});
      for (const [source, iso] of Object.entries(bySource || {})) {
        const time = Date.parse(iso);
        if (Number.isNaN(time)) continue;
        const current = merged.get(canonicalKey)[source];
        if (!current || time < Date.parse(current)) {
          merged.get(canonicalKey)[source] = new Date(time).toISOString();
        }
      }
    }
  }
  return merged;
}
