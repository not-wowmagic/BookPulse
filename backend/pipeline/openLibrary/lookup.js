// OpenLibrary lookup seam (split from openLibrary.js at 060): rate-limited
// fetching, search/work/editions reads, cover URL builders, doc scoring.
import { fetchJsonWithRetry, sleep } from "../../core/http.js";
import {
  authorMatchScore,
  normalizeAuthorForLookup,
  normalizeTitleForLookup,
  titleMatchScore,
} from "../../core/fuzzyMatch.js";

const OPENLIBRARY_COVERS_BASE = "https://covers.openlibrary.org/b";

let metadataApiQueue = Promise.resolve();
let lastMetadataCallAtMs = 0;

function enqueueRateLimitedTask(env, task) {
  const scheduled = metadataApiQueue.then(async () => {
    const minInterval = Math.max(1, Number(env.OPENLIBRARY_MIN_CALL_INTERVAL_MS || 1000));
    const now = Date.now();
    const waitMs = Math.max(0, lastMetadataCallAtMs + minInterval - now);
    if (waitMs > 0) {
      await sleep(waitMs);
    }

    lastMetadataCallAtMs = Date.now();
    return task();
  });

  metadataApiQueue = scheduled.catch(() => undefined);
  return scheduled;
}

export async function fetchJsonRateLimited(url, options, env, fetchImpl) {
  return enqueueRateLimitedTask(env, async () =>
    fetchJsonWithRetry(url, {
      ...options,
      fetchImpl,
    })
  );
}

export async function fetchRawRateLimited(url, options, env, fetchImpl) {
  return enqueueRateLimitedTask(env, () => fetchImpl(url, options));
}

async function fetchOpenLibraryJson(path, env, fetchImpl) {
  const payload = await fetchJsonRateLimited(
    `${env.OPEN_LIBRARY_BASE_URL}${path}`,
    { timeoutMs: env.OPEN_LIBRARY_TIMEOUT_MS, retries: 0 },
    env,
    fetchImpl
  );
  return payload || null;
}

function coverUrl(kind, id) {
  return id ? `${OPENLIBRARY_COVERS_BASE}/${kind}/${id}-L.jpg?default=false` : null;
}

export function coverByIdUrl(coverId) {
  return coverUrl("id", coverId);
}

export function coverByIsbnUrl(isbn) {
  return coverUrl("isbn", isbn);
}

function normalizeIsbn(value) {
  return String(value || "")
    .toUpperCase()
    .replace(/[^0-9X]/g, "");
}

export function uniqueList(values) {
  return [...new Set(values.filter(Boolean))];
}

export function extractWorkId(value) {
  if (!value) {
    return null;
  }

  const match = String(value).match(/\/works\/(OL\d+W)/i);
  if (match?.[1]) {
    return match[1].toUpperCase();
  }

  if (/^OL\d+W$/i.test(value)) {
    return String(value).toUpperCase();
  }

  return null;
}

function scoreOpenLibraryDoc(doc, expectedTitle, expectedAuthor) {
  const candidateAuthor = doc.author_name?.[0] || "";
  const titleScore = titleMatchScore(expectedTitle, doc.title || "");
  const authorScore = authorMatchScore(expectedAuthor, candidateAuthor);
  const hasCoverBoost = doc.cover_i ? 5 : 0;

  return {
    doc,
    titleScore,
    authorScore,
    score: titleScore * 0.55 + authorScore * 0.45 + hasCoverBoost,
  };
}

export function pickBestOpenLibraryDoc(docs, expectedTitle, expectedAuthor) {
  if (!Array.isArray(docs) || docs.length === 0) {
    return null;
  }

  const scored = docs
    .map((doc) => scoreOpenLibraryDoc(doc, expectedTitle, expectedAuthor))
    .sort((left, right) => right.score - left.score);

  return scored[0] || null;
}

function validIsbns(values) {
  return uniqueList(
    values
      .map((value) => normalizeIsbn(value))
      .filter((isbn) => isbn.length === 10 || isbn.length === 13)
  );
}

function isbnArraysFrom(entity) {
  return [
    ...(Array.isArray(entity?.isbn_10) ? entity.isbn_10 : []),
    ...(Array.isArray(entity?.isbn_13) ? entity.isbn_13 : []),
  ];
}

export function extractIsbnsFromSearchDoc(doc) {
  return doc?.isbn ? validIsbns(doc.isbn) : [];
}

export function extractIsbnsFromWork(workPayload) {
  return validIsbns(isbnArraysFrom(workPayload?.identifiers));
}

export function extractIsbnsFromEditions(editionsPayload) {
  const entries = Array.isArray(editionsPayload?.entries) ? editionsPayload.entries : [];
  return validIsbns(entries.flatMap((entry) => isbnArraysFrom(entry)));
}

export async function runOpenLibrarySearchQueries({ title, author, env, fetchImpl }) {
  const normalizedTitle = normalizeTitleForLookup(title);
  const normalizedAuthor = normalizeAuthorForLookup(author);

  const queryCandidates = uniqueList([
    normalizedTitle && normalizedAuthor ? `${normalizedTitle} ${normalizedAuthor}` : null,
    normalizedTitle,
    normalizeTitleForLookup(String(title || "").replace(/\s*\([^)]*\)\s*$/u, "")),
    title,
  ]);

  const collectedDocs = [];

  for (const query of queryCandidates) {
    const payload = await fetchOpenLibraryJson(
      `/search.json?q=${encodeURIComponent(query)}&limit=8&fields=key,title,author_name,cover_i,first_publish_year,isbn`,
      env,
      fetchImpl
    );

    if (Array.isArray(payload?.docs)) {
      collectedDocs.push(...payload.docs);
    }
  }

  return {
    normalizedTitle,
    normalizedAuthor,
    docs: collectedDocs,
  };
}

export async function fetchWorkById(workId, env, fetchImpl) {
  return workId ? fetchOpenLibraryJson(`/works/${workId}.json`, env, fetchImpl) : null;
}

export async function fetchEditionsByWorkId(workId, env, fetchImpl) {
  return workId ? fetchOpenLibraryJson(`/works/${workId}/editions.json?limit=8`, env, fetchImpl) : null;
}
