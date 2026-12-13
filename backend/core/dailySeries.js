// Daily per-source series shaping for the book detail endpoint (Phase 8, 123).
// Source of truth: source_mentions rows (canonical_key, source, captured_at,
// mentions_24h). Bucketing is by UTC calendar day. mentions_24h on a row is
// a trailing-24h level at capture time, so the per-day value is the level of
// the day's LAST capture (max captured_at, tie-break max id) -- levels are
// never summed across captures or days. The series is dense: one entry per
// window day per source, zero-filled, whenever at least one valid capture
// falls inside the window. With no in-window captures the status is
// insufficient_history and the series is empty, so absence of observations
// is never dressed up as observed zeros.

export const SERIES_SOURCE_ORDER = Object.freeze(["tiktok", "reddit", "goodreads"]);
export const MIN_SERIES_DAYS = 7;
export const MAX_SERIES_DAYS = 30;
export const DEFAULT_SERIES_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDateString(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Resolve the requested window length. Absent input defaults to 30 days;
 * integer input clamps to 7..30; anything else is rejected so the handler
 * can answer 400 with a stable shape.
 */
export function clampSeriesDays(value) {
  if (value === undefined || value === null || value === "") {
    return { ok: true, days: DEFAULT_SERIES_DAYS };
  }
  const isInteger =
    (typeof value === "number" && Number.isInteger(value)) ||
    (typeof value === "string" && /^\d+$/.test(value));
  if (!isInteger) return { ok: false };
  const days = Math.min(MAX_SERIES_DAYS, Math.max(MIN_SERIES_DAYS, Number(value)));
  return { ok: true, days };
}

/** The last `days` UTC calendar days including the UTC day containing `now`. */
export function seriesWindow(now, days) {
  const endDay = new Date(now);
  endDay.setUTCHours(0, 0, 0, 0);
  const startDay = new Date(endDay.getTime() - (days - 1) * DAY_MS);
  const dates = [];
  for (let t = startDay.getTime(); t <= endDay.getTime(); t += DAY_MS) {
    dates.push(utcDateString(new Date(t)));
  }
  return {
    days,
    dates,
    startIso: startDay.toISOString(),
    endExclusiveIso: new Date(endDay.getTime() + DAY_MS).toISOString(),
  };
}

/** Platform order first (tiktok, reddit, goodreads), unknown sources after, alpha. */
export function orderSeriesSources(sources) {
  const unique = [...new Set((sources || []).filter((s) => typeof s === "string" && s))];
  const known = SERIES_SOURCE_ORDER.filter((s) => unique.includes(s));
  const extra = unique.filter((s) => !SERIES_SOURCE_ORDER.includes(s)).sort();
  return [...known, ...extra];
}

function rowParts(row) {
  return {
    source: row?.source || null,
    capturedAt: row?.captured_at || row?.capturedAtUtc || row?.capturedAt || null,
    mentions24h: row?.mentions_24h ?? row?.mentions24h ?? null,
    id: Number.isFinite(Number(row?.id)) && row?.id !== undefined && row?.id !== null ? Number(row.id) : -Infinity,
  };
}

/**
 * Aggregate captured rows into the dense daily series for `win`.
 * `sources` are the book's sources from the read model; sources appearing
 * only in rows join the union. Rows with an unparseable timestamp, missing
 * source, or invalid mentions value are ignored, as are out-of-window rows.
 */
export function aggregateDailySeries(rows, win, sources = []) {
  const inWindow = new Set(win.dates);
  const best = new Map();
  const rowSources = [];
  for (const row of rows || []) {
    const { source, capturedAt, mentions24h, id } = rowParts(row);
    const time = Date.parse(capturedAt || "");
    // Null/absent mentions is not an observed zero (Number(null) === 0 would
    // otherwise flip insufficient_history to ok); only real values count.
    if (mentions24h === null || mentions24h === undefined || mentions24h === "") continue;
    const level = Number(mentions24h);
    if (!source || Number.isNaN(time) || !Number.isFinite(level) || level < 0) continue;
    const date = utcDateString(new Date(time));
    if (!inWindow.has(date)) continue;
    rowSources.push(source);
    const key = `${date}::${source}`;
    const current = best.get(key);
    if (!current || time > current.time || (time === current.time && id > current.id)) {
      best.set(key, { time, id, level });
    }
  }
  if (best.size === 0) {
    return { status: "insufficient_history", series: [] };
  }
  const ordered = orderSeriesSources([...(sources || []), ...rowSources]);
  const series = [];
  for (const date of win.dates) {
    for (const source of ordered) {
      const hit = best.get(`${date}::${source}`);
      series.push({ date, source, mentions24h: hit ? hit.level : 0 });
    }
  }
  return { status: "ok", series };
}
