import { fetchJsonWithRetry, bearerHeaders } from "../../core/http.js";
import { sanitizeExternalBookRecord } from "../../security/sanitize.js";
import { DEMO_SOURCE_BOOKS } from "../../data/demoSourceBooks.js";

function parseRecordsFromPayload(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.items)) {
    return payload.items;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.results)) {
    return payload.results;
  }

  return [];
}

export async function fetchSourceRecords({
  sourceName,
  endpoint,
  apiToken,
  timeoutMs,
  retries,
  logger,
  fetchImpl = fetch,
}) {
  const payload = await fetchJsonWithRetry(endpoint, {
    method: "GET",
    timeoutMs,
    retries,
    fetchImpl,
    headers: bearerHeaders(apiToken, { Accept: "application/json" }),
  });

  const rawRecords = parseRecordsFromPayload(payload);
  const sanitized = rawRecords
    .map((entry) => sanitizeExternalBookRecord(entry, sourceName))
    .filter((entry) => entry.mentions24h > 0);

  logger(`Source ${sourceName} yielded ${sanitized.length} sanitized records`);
  return sanitized;
}

export function fetchDemoRecords(sourceName) {
  return DEMO_SOURCE_BOOKS[sourceName].map((item) => sanitizeExternalBookRecord(item, sourceName));
}

export function makeSourceAdapter({ sourceName, label, endpointKey, tokenKey }) {
  return async function fetchSource({ env, logger = () => {}, fetchImpl = fetch }) {
    if (env.BOOKPULSE_MODE === "demo" || env.ALLOW_DEMO_SOURCES) {
      return fetchDemoRecords(sourceName);
    }

    if (!env[endpointKey] || !env[tokenKey]) {
      throw new Error(`${label} source config missing in production mode`);
    }

    return fetchSourceRecords({
      sourceName,
      endpoint: env[endpointKey],
      apiToken: env[tokenKey],
      timeoutMs: env.SOURCE_TIMEOUT_MS,
      retries: env.SOURCE_RETRY_ATTEMPTS,
      logger,
      fetchImpl,
    });
  };
}
