// Chart data shaping for the detail series (131). Pure and total: the chart
// only ever plots dates present in the payload. When the payload status is
// not "ok", or fewer observed days exist than the requested window, the
// result is insufficient and the UI shows the honest empty state (133)
// instead of fabricating or padding points.
import {
  compareSources,
  sourceDisplayLabel,
  type SeriesPoint,
} from "./book-detail-types";

export interface ShapedSeries {
  /** Window dates shown, ascending (the last `windowDays` observed dates). */
  dates: string[];
  sources: { source: string; label: string }[];
  /** values[dateIndex][sourceIndex]: daily trailing-24h level, never summed. */
  values: number[][];
  maxValue: number;
  insufficient: boolean;
  /** Unique observed dates in the full series. */
  totalDays: number;
}

export function shapeDailySeries(
  series: SeriesPoint[],
  seriesStatus: string,
  windowDays: number,
): ShapedSeries {
  const valid = (series ?? []).filter(
    (point) =>
      typeof point?.date === "string" &&
      point.date.length > 0 &&
      typeof point?.source === "string" &&
      point.source.length > 0 &&
      Number.isFinite(Number(point.mentions24h)) &&
      Number(point.mentions24h) >= 0,
  );
  const allDates = [...new Set(valid.map((point) => point.date))].sort();
  const totalDays = allDates.length;
  const insufficient =
    seriesStatus !== "ok" || totalDays === 0 || totalDays < windowDays;

  if (insufficient) {
    return { dates: [], sources: [], values: [], maxValue: 0, insufficient: true, totalDays };
  }

  const dates = allDates.slice(-windowDays);
  const shown = new Set(dates);
  const sourceKeys = [
    ...new Set(valid.filter((point) => shown.has(point.date)).map((point) => point.source)),
  ].sort(compareSources);
  const byKey = new Map(valid.map((point) => [`${point.date}::${point.source}`, Number(point.mentions24h)]));
  const values = dates.map((date) =>
    sourceKeys.map((source) => byKey.get(`${date}::${source}`) ?? 0),
  );
  const maxValue = values.reduce(
    (acc, row) => row.reduce((rowMax, value) => Math.max(rowMax, value), acc),
    0,
  );
  return {
    dates,
    sources: sourceKeys.map((source) => ({ source, label: sourceDisplayLabel(source) })),
    values,
    maxValue,
    insufficient: false,
    totalDays,
  };
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2026-12-03" -> "Dec 3" from the parts alone (no timezone drift). */
export function formatChartDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return date;
  return `${month} ${Number(match[3])}`;
}

/** Compact axis number: 1000+ becomes "1.0K" (home stat format). */
export function formatAxisValue(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(Math.round(value));
}
