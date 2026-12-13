import test from "node:test";
import assert from "node:assert/strict";
import {
  finalizeIngestRun,
  getFirstSeenBySource,
  getPublishedTrendingReadModel,
  insertSourceMentions,
  publishTrendingReadModel,
  startIngestRun,
  upsertBooks,
} from "../repository/trendingRepository.js";
import {
  applyCoverOverrideToBook,
  countMissingMetadataFailures,
  getCoverOverrideByCanonicalKey,
  insertMissingMetadataLog,
  upsertCoverOverride,
} from "../repository/metadataRepairRepository.js";
import { latestIngestRunRest, readModelByKeyRest } from "../gateways/supabase.js";

// Characterization (063): repository query shaping pinned with a recording
// fake supabase — tables, conflict targets, select lists, single/maybeSingle
// split, error message formats. Schema semantics must not change.
function fakeSupabase(result) {
  const queries = [];
  return {
    queries,
    from(table) {
      const calls = [];
      const q = {
        table, calls,
        insert(row) { calls.push(["insert", row]); return q; },
        update(row) { calls.push(["update", row]); return q; },
        upsert(row, opts) { calls.push(["upsert", row, opts]); return q; },
        select(cols, opts) { calls.push(["select", cols, opts]); return q; },
        eq(k, v) { calls.push(["eq", k, v]); return q; },
        in(k, v) { calls.push(["in", k, v]); return q; },
        order(k, opts) { calls.push(["order", k, opts]); return q; },
        range(from, to) { calls.push(["range", from, to]); return q; },
        single: async () => { calls.push(["single"]); return result; },
        maybeSingle: async () => { calls.push(["maybeSingle"]); return result; },
        then(onF, onR) { return Promise.resolve(result).then(onF, onR); },
      };
      queries.push(q);
      return q;
    },
  };
}
const ok = (data, extra = {}) => ({ data, error: null, ...extra });
const bad = (message) => ({ data: null, error: { message } });

test("startIngestRun inserts a running row and returns the single row", async () => {
  const supabase = fakeSupabase(ok({ id: "run-1", status: "running" }));
  const out = await startIngestRun(supabase, { requiredSources: ["tiktok"], notes: "n" });
  assert.equal(out.id, "run-1");
  const [q] = supabase.queries;
  assert.equal(q.table, "ingest_runs");
  assert.deepEqual(q.calls[0], ["insert", {
    status: "running", required_sources: ["tiktok"], successful_sources: [], failed_sources: {}, error_count: 0, notes: "n",
  }]);
  assert.deepEqual(q.calls[1], ["select", "id, started_at, status", undefined]);
  assert.deepEqual(q.calls[2], ["single"]);
});

test("startIngestRun formats supabase errors with operation prefix", async () => {
  await assert.rejects(startIngestRun(fakeSupabase(bad("boom")), { requiredSources: [] }), /startIngestRun failed: boom/);
});

test("upsertBooks maps camelCase to snake_case rows, conflict on canonical_key, no single", async () => {
  const supabase = fakeSupabase(ok([{ canonical_key: "a::b" }]));
  const out = await upsertBooks(supabase, [{
    canonicalKey: "a::b", title: "T", author: "A", coverUrl: "https://x/c.jpg", publishedYear: 2020, genre: "Fantasy fiction", isPHAuthor: true,
    mentions24h: 5, trendScore: 42, sourceCount: 2, metadata: { m: 1 }, updatedAtUtc: "2026-04-05T00:00:00.000Z",
  }]);
  assert.equal(out.length, 1);
  const [q] = supabase.queries;
  assert.equal(q.table, "books");
  assert.deepEqual(q.calls[0][2], { onConflict: "canonical_key", ignoreDuplicates: false });
  assert.deepEqual(q.calls[0][1], [{
    canonical_key: "a::b", title: "T", author: "A", cover_url: "https://x/c.jpg", published_year: 2020, genre: "Fantasy fiction", is_ph_author: true,
    latest_mentions_24h: 5, trend_score: 42, source_count: 2, metadata: { m: 1 }, updated_at: "2026-04-05T00:00:00.000Z",
  }]);
  assert.deepEqual(q.calls[1], ["select", "canonical_key, trend_score, updated_at", undefined]);
  assert.ok(!q.calls.some(([op]) => op === "single"));
});

test("upsertBooks and insertSourceMentions return [] on empty without querying", async () => {
  const supabase = fakeSupabase(ok([]));
  assert.deepEqual(await upsertBooks(supabase, []), []);
  assert.deepEqual(await insertSourceMentions(supabase, []), []);
  assert.equal(supabase.queries.length, 0);
});

test("insertSourceMentions keeps retry-safe observation conflict target", async () => {
  const supabase = fakeSupabase(ok([{ id: 1 }]));
  await insertSourceMentions(supabase, [{ run_id: "r1", canonical_key: "a::b", source: "reddit", mentions_24h: 3, captured_at: "2026-04-05T00:00:00.000Z" }]);
  const [q] = supabase.queries;
  assert.equal(q.table, "source_mentions");
  assert.deepEqual(q.calls[0][2], { onConflict: "canonical_key,source,captured_at", ignoreDuplicates: false });
});

test("publish/read-model keep the literal key, payload timestamp, maybeSingle read", async () => {
  const read = fakeSupabase(ok(null));
  assert.equal(await getPublishedTrendingReadModel(read), null);
  assert.deepEqual(read.queries[0].calls, [
    ["select", "payload, updated_at", undefined],
    ["eq", "key", "trending:latest"],
    ["maybeSingle"],
  ]);

  const write = fakeSupabase(ok({ key: "trending:latest" }));
  await publishTrendingReadModel(write, { generatedAtUtc: "2026-04-05T01:00:00.000Z", books: [] });
  const [q] = write.queries;
  assert.equal(q.table, "read_models");
  assert.deepEqual(q.calls[0][1], { key: "trending:latest", payload: { generatedAtUtc: "2026-04-05T01:00:00.000Z", books: [] }, updated_at: "2026-04-05T01:00:00.000Z" });
  assert.deepEqual(q.calls[0][2], { onConflict: "key", ignoreDuplicates: false });
});

test("finalizeIngestRun updates by id and returns the single row", async () => {
  const supabase = fakeSupabase(ok({ id: "run-1", status: "completed" }));
  await finalizeIngestRun(supabase, "run-1", {
    status: "completed", completedAtUtc: "2026-04-05T02:00:00.000Z", successfulSources: ["tiktok"],
    failedSources: {}, errorCount: 0, notes: null,
  });
  const [q] = supabase.queries;
  assert.deepEqual(q.calls[0], ["update", {
    status: "completed", completed_at: "2026-04-05T02:00:00.000Z", successful_sources: ["tiktok"],
    failed_sources: {}, error_count: 0, notes: null,
  }]);
  assert.deepEqual(q.calls[1], ["eq", "id", "run-1"]);
});

test("getFirstSeenBySource queries earliest captures per canonical key and source (114)", async () => {
  const supabase = fakeSupabase(ok([
    { canonical_key: "a::b", source: "reddit", captured_at: "2026-01-03T00:00:00.000Z" },
    { canonical_key: "a::b", source: "reddit", captured_at: "2026-01-01T00:00:00.000Z" },
    { canonical_key: "a::b", source: "tiktok", captured_at: "2026-01-02T00:00:00.000Z" },
  ]));
  const out = await getFirstSeenBySource(supabase, ["a::b"]);
  assert.deepEqual(out.get("a::b"), { reddit: "2026-01-01T00:00:00.000Z", tiktok: "2026-01-02T00:00:00.000Z" });
  const [q] = supabase.queries;
  assert.equal(q.table, "source_mentions");
  assert.deepEqual(q.calls[0], ["select", "canonical_key, source, captured_at", undefined]);
  assert.deepEqual(q.calls[1], ["in", "canonical_key", ["a::b"]]);
  assert.deepEqual(q.calls[2], ["order", "captured_at", { ascending: true }]);
  assert.deepEqual(q.calls[3], ["order", "id", { ascending: true }]);
  assert.deepEqual(q.calls[4], ["range", 0, 999]);
  assert.deepEqual(await getFirstSeenBySource(supabase, []), new Map());
});

test("error fallback differs by repo: trending defaults, metadata interpolates undefined", async () => {
  await assert.rejects(
    startIngestRun(fakeSupabase(bad(undefined)), { requiredSources: [] }),
    /startIngestRun failed: Unknown Supabase error/,
  );
  await assert.rejects(
    getCoverOverrideByCanonicalKey(fakeSupabase(bad(undefined)), "k"),
    /getCoverOverrideByCanonicalKey failed: undefined/,
  );
});

test("cover override read returns null when absent, throws formatted error otherwise", async () => {
  assert.equal(await getCoverOverrideByCanonicalKey(fakeSupabase(ok(null)), "k"), null);
  await assert.rejects(
    getCoverOverrideByCanonicalKey(fakeSupabase(bad("nope")), "k"),
    /getCoverOverrideByCanonicalKey failed: nope/,
  );
});

test("countMissingMetadataFailures counts only failed rows for the key", async () => {
  const supabase = fakeSupabase(ok(null, { count: 7 }));
  assert.equal(await countMissingMetadataFailures(supabase, "a::b"), 7);
  const [q] = supabase.queries;
  assert.equal(q.table, "missing_metadata_log");
  assert.deepEqual(q.calls, [
    ["select", "id", { count: "exact", head: true }],
    ["eq", "canonical_key", "a::b"],
    ["eq", "status", "failed"],
  ]);
});

test("insertMissingMetadataLog derives UTC/PHT timestamps and snake_cases the row", async () => {
  const supabase = fakeSupabase(ok({ id: 9, status: "failed" }));
  await insertMissingMetadataLog(supabase, {
    canonicalKey: "a::b", title: "T", author: "A", status: "failed", attemptCount: 2,
    authorSimilarity: 40, verificationSource: "unresolved", coverUrl: null, details: { reason: "x" },
    requiresManualOverride: false, resolved: false, phtTimeZone: "Asia/Manila",
  });
  const [q] = supabase.queries;
  const row = q.calls[0][1];
  assert.equal(q.table, "missing_metadata_log");
  assert.equal(row.canonical_key, "a::b");
  assert.equal(row.attempt_count, 2);
  assert.match(row.verified_at_utc, /^\d{4}-\d{2}-\d{2}T/);
  assert.ok(row.verified_at_pht.length > 5);
  assert.equal(row.requires_manual_override, false);
});

test("upsertCoverOverride and applyCoverOverrideToBook keep their shapes and null semantics", async () => {
  const supabase = fakeSupabase(ok({ canonical_key: "a::b" }));
  await upsertCoverOverride(supabase, {
    canonicalKey: "a::b", title: "T", author: "A", coverUrl: "https://x/c.jpg", notes: "n",
    createdBy: "admin", updatedAtUtc: "2026-04-05T00:00:00.000Z",
  });
  const [q] = supabase.queries;
  assert.equal(q.table, "cover_overrides");
  assert.deepEqual(q.calls[0][2], { onConflict: "canonical_key", ignoreDuplicates: false });
  assert.equal(q.calls[0][1].created_by, "admin");

  assert.equal(await applyCoverOverrideToBook(fakeSupabase(ok(null)), {
    canonicalKey: "a::b", coverUrl: "https://x/c.jpg", metadata: {}, updatedAtUtc: "2026-04-05T00:00:00.000Z",
  }), null);
});

test("REST gateway reads keep URL, headers, first-row and error slicing", async () => {
  const env = { SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc", SUPABASE_ANON_KEY: "anon" };
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, options });
    return { ok: true, status: 200, json: async () => [{ id: 1 }], text: async () => "" };
  };
  assert.deepEqual(await readModelByKeyRest({ env, key: "trending:latest", fetchImpl }), { id: 1 });
  assert.match(seen[0].url, /read_models\?key=eq\.trending%3Alatest&select=payload,updated_at&limit=1/);
  assert.equal(seen[0].options.headers.Authorization, "Bearer svc");

  const failing = async () => ({ ok: false, status: 500, json: async () => ({}), text: async () => "db down" });
  await assert.rejects(readModelByKeyRest({ env, key: "trending:latest", fetchImpl: failing }), /Failed to read read_models\(trending:latest\): 500 db down/);
  await assert.rejects(latestIngestRunRest({ env, fetchImpl: failing }), /Failed to read ingest_runs: 500 db down/);
});
