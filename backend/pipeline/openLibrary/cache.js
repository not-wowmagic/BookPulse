// SWR cache envelope helpers for OpenLibrary metadata (split from
// openLibrary.js at 060; behavior unchanged).
export function cacheEnvelope(data, env, nowMs = Date.now()) {
  return {
    data,
    fetchedAtMs: nowMs,
    freshUntilMs: nowMs + env.SWR_FRESH_SECONDS * 1000,
    staleUntilMs: nowMs + env.SWR_STALE_SECONDS * 1000,
  };
}

export function isFresh(entry, nowMs = Date.now()) {
  return entry && entry.freshUntilMs > nowMs;
}

export function isStaleButUsable(entry, nowMs = Date.now()) {
  return entry && entry.freshUntilMs <= nowMs && entry.staleUntilMs > nowMs;
}
