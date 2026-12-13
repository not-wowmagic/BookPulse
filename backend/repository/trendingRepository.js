import { earliestCapturesBySource } from "../core/firstSeen.js";
import { requireData, upsertAndSelect } from "./shared.js";

export async function startIngestRun(supabase, payload) {
  const response = await supabase
    .from("ingest_runs")
    .insert({
      status: "running",
      required_sources: payload.requiredSources,
      successful_sources: [],
      failed_sources: {},
      error_count: 0,
      notes: payload.notes || null,
    })
    .select("id, started_at, status")
    .single();

  return requireData("startIngestRun", response);
}

export async function finalizeIngestRun(supabase, runId, payload) {
  const response = await supabase
    .from("ingest_runs")
    .update({
      status: payload.status,
      completed_at: payload.completedAtUtc,
      successful_sources: payload.successfulSources,
      failed_sources: payload.failedSources,
      error_count: payload.errorCount,
      notes: payload.notes || null,
    })
    .eq("id", runId)
    .select("id, status, completed_at")
    .single();

  return requireData("finalizeIngestRun", response);
}

export async function upsertBooks(supabase, books) {
  if (!books.length) {
    return [];
  }

  const rows = books.map((book) => ({
    canonical_key: book.canonicalKey,
    title: book.title,
    author: book.author,
    cover_url: book.coverUrl,
    published_year: book.publishedYear,
    genre: book.genre ?? null,
    is_ph_author: Boolean(book.isPHAuthor),
    latest_mentions_24h: book.mentions24h,
    trend_score: book.trendScore,
    source_count: book.sourceCount,
    metadata: book.metadata || {},
    updated_at: book.updatedAtUtc,
  }));

  return upsertAndSelect(supabase, {
    operation: "upsertBooks",
    table: "books",
    row: rows,
    onConflict: "canonical_key",
    columns: "canonical_key, trend_score, updated_at",
  });
}

export async function insertSourceMentions(supabase, rows) {
  if (!rows.length) {
    return [];
  }

  return upsertAndSelect(supabase, {
    operation: "insertSourceMentions",
    table: "source_mentions",
    row: rows,
    onConflict: "canonical_key,source,captured_at",
    columns: "id",
  });
}

/**
 * Earliest capture per (book, source) from source_mentions history
 * (Phase 7, 114). Returns a canonicalKey -> {source: iso} map.
 * Paginates with a stable (captured_at, id) order: PostgREST caps a
 * single response, and an unpaged read would silently drop every
 * capture past the cap, fabricating "first seen" from the current run.
 */
const FIRST_SEEN_PAGE_SIZE = 1000;

export async function getFirstSeenBySource(supabase, canonicalKeys) {
  if (!canonicalKeys?.length) return new Map();
  const rows = [];
  for (let from = 0; ; from += FIRST_SEEN_PAGE_SIZE) {
    const response = await supabase
      .from("source_mentions")
      .select("canonical_key, source, captured_at")
      .in("canonical_key", canonicalKeys)
      .order("captured_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + FIRST_SEEN_PAGE_SIZE - 1);
    const page = requireData("getFirstSeenBySource", response) || [];
    rows.push(...page);
    if (page.length < FIRST_SEEN_PAGE_SIZE) break;
  }
  return earliestCapturesBySource(rows);
}

/**
 * Captures for one book inside a time window (Phase 8, 123), oldest first
 * with a stable (captured_at, id) order, paginated like
 * getFirstSeenBySource so a response cap cannot truncate the window. One
 * book per call: the detail endpoint asks for a single canonicalKey, so
 * this stays one ranged scan (index (canonical_key, captured_at desc) from
 * 202608270001, or the (canonical_key, source, captured_at) unique index),
 * never an N+1 over books.
 */
const DAILY_SERIES_PAGE_SIZE = 1000;

export async function getDailySeriesRows(supabase, canonicalKey, { fromIso, toIsoExclusive } = {}) {
  if (!canonicalKey) return [];
  const rows = [];
  for (let from = 0; ; from += DAILY_SERIES_PAGE_SIZE) {
    const response = await supabase
      .from("source_mentions")
      .select("source, captured_at, mentions_24h, id")
      .eq("canonical_key", canonicalKey)
      .gte("captured_at", fromIso)
      .lt("captured_at", toIsoExclusive)
      .order("captured_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + DAILY_SERIES_PAGE_SIZE - 1);
    const page = requireData("getDailySeriesRows", response) || [];
    rows.push(...page);
    if (page.length < DAILY_SERIES_PAGE_SIZE) break;
  }
  return rows;
}

export async function getPublishedTrendingReadModel(supabase) {
  const response = await supabase
    .from("read_models")
    .select("payload, updated_at")
    .eq("key", "trending:latest")
    .maybeSingle();

  return requireData("getPublishedTrendingReadModel", response);
}

export async function publishTrendingReadModel(supabase, payload) {
  return upsertAndSelect(supabase, {
    operation: "publishTrendingReadModel",
    table: "read_models",
    row: {
      key: "trending:latest",
      payload,
      updated_at: payload.generatedAtUtc,
    },
    onConflict: "key",
    columns: "key, updated_at",
    single: true,
  });
}
