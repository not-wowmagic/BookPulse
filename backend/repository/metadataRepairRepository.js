import { toPhtDisplay, utcNowIso } from "../core/time.js";
import { requireData, upsertAndSelect } from "./shared.js";

export async function getCoverOverrideByCanonicalKey(supabase, canonicalKey) {
  const response = await supabase
    .from("cover_overrides")
    .select("canonical_key,cover_url,title,author,notes,created_by,created_at")
    .eq("canonical_key", canonicalKey)
    .maybeSingle();

  return requireData("getCoverOverrideByCanonicalKey", response, null) || null;
}

export async function upsertCoverOverride(supabase, payload) {
  return upsertAndSelect(supabase, {
    operation: "upsertCoverOverride",
    table: "cover_overrides",
    row: {
      canonical_key: payload.canonicalKey,
      title: payload.title,
      author: payload.author,
      cover_url: payload.coverUrl,
      notes: payload.notes || null,
      created_by: payload.createdBy || "admin",
      updated_at: payload.updatedAtUtc || utcNowIso(),
    },
    onConflict: "canonical_key",
    columns: "canonical_key,cover_url,updated_at",
    single: true,
    fallbackMessage: null,
  });
}

export async function countMissingMetadataFailures(supabase, canonicalKey) {
  const response = await supabase
    .from("missing_metadata_log")
    .select("id", { count: "exact", head: true })
    .eq("canonical_key", canonicalKey)
    .eq("status", "failed");

  requireData("countMissingMetadataFailures", response, null);
  return Number(response.count || 0);
}

export async function insertMissingMetadataLog(supabase, payload) {
  const verifiedAtUtc = payload.verifiedAtUtc || utcNowIso();
  const verifiedAtPht = payload.verifiedAtPht || toPhtDisplay(verifiedAtUtc, payload.phtTimeZone || "Asia/Manila");

  const response = await supabase
    .from("missing_metadata_log")
    .insert({
      canonical_key: payload.canonicalKey,
      title: payload.title,
      author: payload.author,
      status: payload.status,
      attempt_count: payload.attemptCount,
      author_similarity: payload.authorSimilarity,
      verification_source: payload.verificationSource,
      cover_url: payload.coverUrl || null,
      details: payload.details || {},
      verified_at_utc: verifiedAtUtc,
      verified_at_pht: verifiedAtPht,
      requires_manual_override: Boolean(payload.requiresManualOverride),
      resolved: Boolean(payload.resolved),
    })
    .select("id,status,verified_at_utc")
    .single();

  return requireData("insertMissingMetadataLog", response, null);
}

export async function applyCoverOverrideToBook(supabase, payload) {
  const response = await supabase
    .from("books")
    .update({
      cover_url: payload.coverUrl,
      metadata: {
        ...payload.metadata,
        coverOverrideApplied: true,
      },
      updated_at: payload.updatedAtUtc || utcNowIso(),
    })
    .eq("canonical_key", payload.canonicalKey)
    .select("canonical_key,cover_url,updated_at")
    .maybeSingle();

  return requireData("applyCoverOverrideToBook", response, null) || null;
}
