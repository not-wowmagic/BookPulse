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
