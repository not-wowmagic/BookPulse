// OpenLibrary metadata resolution — public seam (split at 060 into
// openLibrary/cache.js, lookup.js, verify.js; behavior unchanged).
// Cache states: override > fresh > stale (background refresh) > miss,
// with stale-fallback/unavailable on failure.
import {
  countMissingMetadataFailures,
  getCoverOverrideByCanonicalKey,
  insertMissingMetadataLog,
} from "../repository/metadataRepairRepository.js";
import { cacheEnvelope, isFresh, isStaleButUsable } from "./openLibrary/cache.js";
import { tripleCheckVerification } from "./openLibrary/verify.js";

async function writeVerificationLog({
  supabase,
  env,
  canonicalKey,
  title,
  author,
  metadata,
  details,
}) {
  if (!supabase) {
    return {
      attemptCount: metadata.coverUrl ? 1 : 1,
      requiresManualOverride: false,
    };
  }

  const failureCount = metadata.coverUrl
    ? 0
    : await countMissingMetadataFailures(supabase, canonicalKey);
  const attemptCount = metadata.coverUrl ? 1 : failureCount + 1;
  const requiresManualOverride = !metadata.coverUrl && attemptCount >= env.METADATA_FAILURE_THRESHOLD;

  await insertMissingMetadataLog(supabase, {
    canonicalKey,
    title,
    author,
    status: metadata.verificationSource === "manual_override"
      ? "manual_override"
      : metadata.coverUrl
        ? "success"
        : "failed",
    attemptCount,
    authorSimilarity: metadata.authorSimilarity || null,
    verificationSource: metadata.verificationSource,
    coverUrl: metadata.coverUrl,
    requiresManualOverride,
    resolved: Boolean(metadata.coverUrl),
    phtTimeZone: env.PHT_TIMEZONE,
    details,
  });

  return {
    attemptCount,
    requiresManualOverride,
  };
}

async function refreshEntry({ title, author, canonicalKey, env, cache, supabase, fetchImpl, logger }) {
  const metadata = await tripleCheckVerification({
    title,
    author,
    env,
    fetchImpl,
  });

  const logging = await writeVerificationLog({
    supabase,
    env,
    canonicalKey,
    title,
    author,
    metadata,
    details: metadata.details || {},
  });

  const finalMetadata = {
    coverUrl: metadata.coverUrl,
    foundAuthor: metadata.foundAuthor,
    publishedYear: metadata.publishedYear,
    genre: metadata.genre ?? null,
    verifiedTitle: metadata.verifiedTitle,
    verificationSource: metadata.verificationSource,
    authorSimilarity: metadata.authorSimilarity,
    attemptCount: logging.attemptCount,
    requiresManualOverride: logging.requiresManualOverride,
  };

  const envelope = cacheEnvelope(finalMetadata, env);
  await cache.setJson(`openlibrary:${canonicalKey}`, envelope, env.SWR_STALE_SECONDS);
  logger(`Metadata verification refreshed for ${canonicalKey} via ${metadata.verificationSource}`);
  return finalMetadata;
}

export async function resolveOpenLibraryMetadata({
  title,
  author,
  canonicalKey,
  env,
  cache,
  supabase,
  logger = () => {},
  fetchImpl = fetch,
}) {
  const key = `openlibrary:${canonicalKey}`;

  try {
    if (supabase) {
      const override = await getCoverOverrideByCanonicalKey(supabase, canonicalKey);
      if (override?.cover_url) {
        const metadata = {
          coverUrl: override.cover_url,
          foundAuthor: override.author || author || "Unknown",
          publishedYear: null,
          genre: null,
          verifiedTitle: override.title || title,
          verificationSource: "manual_override",
          authorSimilarity: 100,
          attemptCount: 1,
          requiresManualOverride: false,
        };

        const envelope = cacheEnvelope(metadata, env);
        await cache.setJson(key, envelope, env.SWR_STALE_SECONDS);

        await writeVerificationLog({
          supabase,
          env,
          canonicalKey,
          title,
          author,
          metadata,
          details: {
            source: "admin-override",
          },
        });

        return {
          ...metadata,
          cacheStatus: "override",
        };
      }
    }

    const cached = await cache.getJson(key);

    if (isFresh(cached)) {
      return {
        ...cached.data,
        cacheStatus: "fresh",
      };
    }

    if (isStaleButUsable(cached)) {
      refreshEntry({ title, author, canonicalKey, env, cache, supabase, fetchImpl, logger }).catch((error) => {
        logger(`Background metadata refresh failed for ${canonicalKey}: ${error.message}`);
      });

      return {
        ...cached.data,
        cacheStatus: "stale",
      };
    }

    const metadata = await refreshEntry({
      title,
      author,
      canonicalKey,
      env,
      cache,
      supabase,
      fetchImpl,
      logger,
    });

    return {
      ...metadata,
      cacheStatus: "miss",
    };
  } catch (error) {
    const cached = await cache.getJson(key);
    if (cached?.data) {
      logger(`Metadata miss failed for ${canonicalKey}; serving stale cache`);
      return {
        ...cached.data,
        cacheStatus: "stale-fallback",
      };
    }

    logger(`Metadata verification failed without cache for ${canonicalKey}: ${error.message}`);
    return {
      coverUrl: null,
      foundAuthor: author || "Unknown",
      publishedYear: null,
      genre: null,
      verifiedTitle: title,
      verificationSource: "error",
      authorSimilarity: 0,
      attemptCount: 1,
      requiresManualOverride: false,
      cacheStatus: "unavailable",
    };
  }
}
