import { getEdgeEnv } from "../backend/config/env.js";
import { buildBuySearchUrls } from "../backend/core/buySearchUrls.js";
import {
  aggregateDailySeries,
  clampSeriesDays,
  seriesWindow,
} from "../backend/core/dailySeries.js";
import { deriveVibe } from "../backend/core/vibe.js";
import { getTrendingReadModel } from "../backend/edge/readModel.js";
import { getSupabaseAdminClient } from "../backend/gateways/supabase.js";
import { getDailySeriesRows } from "../backend/repository/trendingRepository.js";
import demoFixture from "../backend/tests/fixtures/trendingDemoResponse.json" with { type: "json" };

export const config = {
  runtime: "edge",
};

/**
 * GET /api/book?key=<canonicalKey>&days=<7..30> (Phase 8, 124).
 *
 * Frozen contract for PR 9-11 (additive; /api/trending is untouched):
 * - 200: { status: "ok", mode: "demo"|"production", key,
 *     book: { canonicalKey, title, author, coverUrl, coverStatus,
 *       publishedYear, genre, isPHAuthor, isTrending, firstSeenBySource,
 *       mentions24h, trendScore, sourceCount, sources, lastSeenAtUtc,
 *       metadata, rank, previousTrendScore, scoreChange, previousRank,
 *       rankChange, vibe, buySearchUrls }
 *       -- verbatim read-model fields plus the same read-edge derivations
 *       as /api/trending (vibe from genre, buySearchUrls from title+author);
 *     series: [{ date: "YYYY-MM-DD" (UTC), source, mentions24h }]
 *       -- dense, one entry per window day per source, date asc then
 *       platform source order; [] when seriesStatus is insufficient_history;
 *     seriesStatus: "ok" | "insufficient_history",
 *     seriesDays: the clamped window actually used (default 30, 7..30),
 *     sourceBreakdown: { [source]: mentions24h } copied from the book's
 *       read-model metadata.sourceBreakdown (current snapshot totals per
 *       source, NOT a sum over series days), or null when absent }
 * - 400: { status: "error", code: "invalid_request", message }
 *   (missing/blank key, malformed or over-long key, non-integer days)
 * - 404: { status: "error", code: "book_not_found", message }
 *   (key valid but absent from the served snapshot/fixture)
 * - 503: { status: "warming", code: "snapshot_warming", message }
 *   (production: no published snapshot yet, mirroring /api/trending)
 * - 500: { status: "error", code: "internal_error", message }
 *
 * Production reads the same trending:latest snapshot as /api/trending,
 * then one ranged source_mentions scan for the series (123). Demo mode
 * serves the frozen fixture books (backend/tests/fixtures/
 * trendingDemoResponse.json) with a deterministic synthetic series: per
 * source, a linear ramp anchored to end exactly at the fixture breakdown
 * value on the last window day. Demo series data is fixture dressing for
 * UI development, labeled by mode: "demo"; production series comes only
 * from captured rows. Demo detail intentionally serves the fixture even
 * when a published demo snapshot exists (deterministic without a
 * database); board demo fields come from the snapshot, per 124.
 */

const MAX_KEY_LENGTH = 256;
// Canonical keys are normalizeMatchText(title)::normalizeMatchText(author)
// (backend/core/hash.js): lowercase alphanumerics and single spaces per part.
const CANONICAL_KEY_PATTERN = /^[a-z0-9]+(?: [a-z0-9]+)*::[a-z0-9]+(?: [a-z0-9]+)*$/;

// Identical to /api/trending (126): the detail reads the same snapshot
// cadence, and derived vibe follows genre, which only changes when ingest
// republishes -- stale-while-revalidate bounds any lag. Errors, not-found
// and warming are never cached (health precedent: no-store).
const PUBLIC_CACHE = "public, s-maxage=30, stale-while-revalidate=120";

function json(body, status = 200, cacheControl = "no-store") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
      "x-bookpulse-runtime": "edge",
    },
  });
}

function errorBody(code, message) {
  return { status: "error", code, message };
}

export function parseBookQuery(searchParams) {
  const rawKey = searchParams.get("key");
  if (!rawKey || !rawKey.trim()) {
    return {
      ok: false,
      statusCode: 400,
      body: errorBody("invalid_request", "Missing required query parameter: key"),
    };
  }
  const key = rawKey.trim();
  if (key.length > MAX_KEY_LENGTH) {
    return {
      ok: false,
      statusCode: 400,
      body: errorBody("invalid_request", `Query parameter key is too long (max ${MAX_KEY_LENGTH} characters)`),
    };
  }
  if (!CANONICAL_KEY_PATTERN.test(key)) {
    return {
      ok: false,
      statusCode: 400,
      body: errorBody(
        "invalid_request",
        "Malformed key: expected a canonicalKey (normalized-title::normalized-author, lowercase)",
      ),
    };
  }
  const resolvedDays = clampSeriesDays(searchParams.get("days") ?? undefined);
  if (!resolvedDays.ok) {
    return {
      ok: false,
      statusCode: 400,
      body: errorBody("invalid_request", "Invalid days: expected an integer (clamped to 7..30)"),
    };
  }
  return { ok: true, key, days: resolvedDays.days };
}

/** Read-edge shaping identical to /api/trending: spread copy, vibe + buy URLs derived, payload never mutated. */
export function shapeBook(book) {
  return {
    ...book,
    vibe: deriveVibe(book.genre),
    buySearchUrls: buildBuySearchUrls(book),
  };
}

/** Current per-source totals from the read model, validated; null when the snapshot carries none. */
export function sourceBreakdownOf(book) {
  const raw = book?.metadata?.sourceBreakdown;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const entries = Object.entries(raw).filter(
    ([source, value]) => source && Number.isFinite(Number(value)) && Number(value) >= 0,
  );
  if (!entries.length) return null;
  return Object.fromEntries(entries.map(([source, value]) => [source, Number(value)]));
}

export function findBookInPayload(payload, key) {
  const books = payload?.books;
  if (!Array.isArray(books) || !books.length) return null;
  return books.find((book) => book.canonicalKey === key) || null;
}

/** Deterministic demo-only series rows: linear ramp 0.6 -> 1.0 of each breakdown value, last day exact. */
export function buildDemoSeriesRows(book, win) {
  const breakdown = sourceBreakdownOf(book) || {};
  const rows = [];
  let id = 0;
  for (const [source, total] of Object.entries(breakdown)) {
    win.dates.forEach((date, index) => {
      const factor = win.dates.length > 1 ? 0.6 + 0.4 * (index / (win.dates.length - 1)) : 1;
      id += 1;
      rows.push({
        id,
        source,
        captured_at: `${date}T12:00:00.000Z`,
        mentions_24h: Math.round(total * factor),
      });
    });
  }
  return rows;
}

export function buildBookResponse({ book, rows, days, now = new Date(), mode }) {
  const win = seriesWindow(now, days);
  const aggregated = aggregateDailySeries(rows, win, book.sources || []);
  return {
    statusCode: 200,
    body: {
      status: "ok",
      mode,
      key: book.canonicalKey,
      book: shapeBook(book),
      series: aggregated.series,
      seriesStatus: aggregated.status,
      seriesDays: days,
      sourceBreakdown: sourceBreakdownOf(book),
    },
  };
}

function bookNotFound(key) {
  return {
    statusCode: 404,
    body: errorBody("book_not_found", `No book found for key "${key}"`),
  };
}

export default async function bookHandler(request, now = new Date()) {
  try {
    const env = getEdgeEnv();
    const url = request instanceof URL ? request : new URL(request.url);
    const parsed = parseBookQuery(url.searchParams);
    if (!parsed.ok) {
      return json(parsed.body, parsed.statusCode);
    }

    // One `now` for both the series query window and aggregation, so a
    // request straddling UTC midnight cannot shift days between them.
    const win = seriesWindow(now, parsed.days);

    if (env.BOOKPULSE_MODE === "demo") {
      const book = findBookInPayload(demoFixture, parsed.key);
      if (!book) {
        const missing = bookNotFound(parsed.key);
        return json(missing.body, missing.statusCode);
      }
      const response = buildBookResponse({
        book,
        rows: buildDemoSeriesRows(book, win),
        days: parsed.days,
        now,
        mode: "demo",
      });
      return json(response.body, response.statusCode, PUBLIC_CACHE);
    }

    const readModel = await getTrendingReadModel({ env });
    if (!readModel?.payload?.books?.length) {
      return json(
        { status: "warming", code: "snapshot_warming", message: "No published snapshot is available yet" },
        503,
      );
    }
    const book = findBookInPayload(readModel.payload, parsed.key);
    if (!book) {
      const missing = bookNotFound(parsed.key);
      return json(missing.body, missing.statusCode);
    }

    const supabase = getSupabaseAdminClient(env);
    const rows = await getDailySeriesRows(supabase, parsed.key, {
      fromIso: win.startIso,
      toIsoExclusive: win.endExclusiveIso,
    });
    const response = buildBookResponse({
      book,
      rows,
      days: parsed.days,
      now,
      mode: env.BOOKPULSE_MODE,
    });
    return json(response.body, response.statusCode, PUBLIC_CACHE);
  } catch (error) {
    return json(errorBody("internal_error", error.message), 500);
  }
}
