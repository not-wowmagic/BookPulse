// Verification seam (split from openLibrary.js at 060): triple-check
// resolution order — search cover, work cover, ISBN covers, then Google
// Books and Firecrawl-Goodreads fallbacks. First resolvable image wins.
import { fetchJsonWithRetry, bearerHeaders } from "../../core/http.js";
import { authorMatchScore, titleMatchScore } from "../../core/fuzzyMatch.js";
import {
  coverByIdUrl,
  coverByIsbnUrl,
  extractIsbnsFromEditions,
  extractIsbnsFromSearchDoc,
  extractGenre,
  extractIsbnsFromWork,
  extractWorkId,
  fetchEditionsByWorkId,
  fetchRawRateLimited,
  fetchWorkById,
  pickBestOpenLibraryDoc,
  runOpenLibrarySearchQueries,
  uniqueList,
} from "./lookup.js";

function normalizeGoogleCoverUrl(value) {
  if (!value) {
    return null;
  }

  return String(value)
    .replace(/^http:\/\//i, "https://")
    .replace(/&edge=curl/i, "")
    .replace(/zoom=1/i, "zoom=2");
}

function extractImageUrlFromFirecrawl(payload) {
  const directCandidates = [
    payload?.data?.metadata?.ogImage,
    payload?.data?.metadata?.["og:image"],
    payload?.data?.metadata?.twitterImage,
    payload?.data?.image,
  ];

  const matchedDirect = directCandidates.find(Boolean);
  if (matchedDirect) {
    return matchedDirect;
  }

  const markdown = payload?.data?.markdown || payload?.markdown || "";
  const match = String(markdown).match(/https?:\/\/[^\s)"']+\.(?:png|jpg|jpeg|webp)/i);
  return match?.[0] || null;
}

async function isImageResolvable(url, env, fetchImpl) {
  if (!url) {
    return false;
  }

  try {
    const headResponse = await fetchRawRateLimited(url, { method: "HEAD" }, env, fetchImpl);
    if (headResponse.ok) {
      return true;
    }

    if (![405, 501].includes(headResponse.status)) {
      return false;
    }
  } catch {
    // Retry with GET for hosts that block HEAD.
  }

  try {
    const getResponse = await fetchRawRateLimited(
      url,
      {
        method: "GET",
        headers: { Range: "bytes=0-1" },
      },
      env,
      fetchImpl
    );
    return getResponse.ok;
  } catch {
    return false;
  }
}

async function tryGoogleBooksFallback({ title, author, env, fetchImpl }) {
  if (!env.GOOGLE_BOOKS_API_KEY) {
    return null;
  }

  const query = `intitle:${title} inauthor:${author}`;
  const endpoint = `${env.GOOGLE_BOOKS_BASE_URL}/volumes?q=${encodeURIComponent(query)}&maxResults=5&printType=books&key=${encodeURIComponent(env.GOOGLE_BOOKS_API_KEY)}`;
  const payload = await fetchJsonWithRetry(endpoint, {
    timeoutMs: env.SOURCE_TIMEOUT_MS,
    retries: env.SOURCE_RETRY_ATTEMPTS,
    fetchImpl,
  });

  const items = Array.isArray(payload?.items) ? payload.items : [];
  const scored = items
    .map((item) => {
      const info = item.volumeInfo || {};
      const candidateTitle = info.title || "";
      const candidateAuthor = Array.isArray(info.authors) ? info.authors[0] : "";
      const image = normalizeGoogleCoverUrl(info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null);

      return {
        image,
        candidateTitle,
        candidateAuthor,
        titleScore: titleMatchScore(title, candidateTitle),
        authorScore: authorMatchScore(author, candidateAuthor),
      };
    })
    .filter((entry) => entry.image)
    .sort((left, right) => (right.titleScore + right.authorScore) - (left.titleScore + left.authorScore));

  const best = scored[0];
  if (!best) {
    return null;
  }

  return {
    coverUrl: best.image,
    foundAuthor: best.candidateAuthor || author,
    verifiedTitle: best.candidateTitle || title,
    authorSimilarity: best.authorScore,
    verificationSource: "googlebooks",
  };
}

function pickFirecrawlSearchUrl(payload) {
  const entries = Array.isArray(payload?.data) ? payload.data : payload?.results;
  if (!Array.isArray(entries)) {
    return null;
  }

  const match = entries.find((entry) => typeof entry?.url === "string" && entry.url.includes("goodreads.com"));
  return match?.url || null;
}

async function firecrawlPost(endpoint, body, env, fetchImpl) {
  return fetchJsonWithRetry(endpoint, {
    method: "POST",
    timeoutMs: env.SOURCE_TIMEOUT_MS,
    retries: env.SOURCE_RETRY_ATTEMPTS,
    fetchImpl,
    headers: bearerHeaders(env.FIRECRAWL_API_KEY, { "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
}

async function tryFirecrawlGoodreadsFallback({ title, author, env, fetchImpl }) {
  if (!env.FIRECRAWL_API_KEY) {
    return null;
  }

  const searchQuery = `site:goodreads.com "${title}" "${author}"`;
  const searchResponse = await firecrawlPost(env.FIRECRAWL_SEARCH_ENDPOINT, { query: searchQuery, limit: 3 }, env, fetchImpl);

  const candidateUrl = pickFirecrawlSearchUrl(searchResponse);
  if (!candidateUrl) {
    return null;
  }

  const scrapeResponse = await firecrawlPost(
    env.FIRECRAWL_SCRAPE_ENDPOINT,
    { url: candidateUrl, formats: ["markdown", "html"], onlyMainContent: true },
    env,
    fetchImpl
  );

  const imageUrl = extractImageUrlFromFirecrawl(scrapeResponse);
  if (!imageUrl) {
    return null;
  }

  return {
    coverUrl: imageUrl,
    foundAuthor: author,
    verifiedTitle: title,
    verificationSource: "firecrawl-goodreads",
    authorSimilarity: 100,
  };
}

export async function tripleCheckVerification({ title, author, env, fetchImpl }) {
  const searchResults = await runOpenLibrarySearchQueries({ title, author, env, fetchImpl });
  const best = pickBestOpenLibraryDoc(searchResults.docs, title, author);

  const fallbackBase = {
    coverUrl: null,
    foundAuthor: author || "Unknown",
    verifiedTitle: title,
    publishedYear: null,
    genre: null,
    authorSimilarity: best?.authorScore || 0,
    verificationSource: "unresolved",
  };

  if (!best) {
    return {
      ...fallbackBase,
      details: {
        reason: "no-openlibrary-match",
        normalizedTitle: searchResults.normalizedTitle,
        normalizedAuthor: searchResults.normalizedAuthor,
      },
    };
  }

  const workId = extractWorkId(best.doc.key);
  const needsSecondarySearch = best.authorScore < env.AUTHOR_SIMILARITY_THRESHOLD;

  const resolvedWith = (coverUrl, verificationSource, verifiedTitle, details = {}, workPayload = null) => ({
    coverUrl,
    foundAuthor: best.doc.author_name?.[0] || author || "Unknown",
    verifiedTitle: verifiedTitle || best.doc.title || title,
    publishedYear: best.doc.first_publish_year || null,
    genre: extractGenre(best.doc, workPayload),
    authorSimilarity: best.authorScore,
    verificationSource,
    details: { workId, needsSecondarySearch, ...details },
  });

  const primaryCoverUrl = coverByIdUrl(best.doc.cover_i);
  if (primaryCoverUrl && await isImageResolvable(primaryCoverUrl, env, fetchImpl)) {
    return resolvedWith(primaryCoverUrl, "openlibrary-search");
  }

  const workPayload = await fetchWorkById(workId, env, fetchImpl);
  const workCoverUrl = coverByIdUrl(workPayload?.covers?.[0]);
  if (workCoverUrl && await isImageResolvable(workCoverUrl, env, fetchImpl)) {
    return resolvedWith(workCoverUrl, "openlibrary-work-cover", workPayload?.title, {}, workPayload);
  }

  const editionsPayload = await fetchEditionsByWorkId(workId, env, fetchImpl);
  const isbnCandidates = uniqueList([
    ...extractIsbnsFromSearchDoc(best.doc),
    ...extractIsbnsFromWork(workPayload),
    ...extractIsbnsFromEditions(editionsPayload),
  ]);

  for (const isbn of isbnCandidates) {
    const isbnCoverUrl = coverByIsbnUrl(isbn);
    if (isbnCoverUrl && await isImageResolvable(isbnCoverUrl, env, fetchImpl)) {
      return resolvedWith(isbnCoverUrl, "openlibrary-isbn", workPayload?.title, { isbn }, workPayload);
    }
  }

  const googleFallback = await tryGoogleBooksFallback({ title, author, env, fetchImpl });
  if (googleFallback?.coverUrl && await isImageResolvable(googleFallback.coverUrl, env, fetchImpl)) {
    return {
      ...googleFallback,
      publishedYear: best.doc.first_publish_year || null,
      genre: extractGenre(best.doc, workPayload),
      details: {
        workId,
        needsSecondarySearch,
      },
    };
  }

  const firecrawlFallback = await tryFirecrawlGoodreadsFallback({ title, author, env, fetchImpl });
  if (firecrawlFallback?.coverUrl && await isImageResolvable(firecrawlFallback.coverUrl, env, fetchImpl)) {
    return {
      ...firecrawlFallback,
      publishedYear: best.doc.first_publish_year || null,
      genre: extractGenre(best.doc, workPayload),
      details: {
        workId,
        needsSecondarySearch,
      },
    };
  }

  return {
    ...fallbackBase,
    foundAuthor: best.doc.author_name?.[0] || author || "Unknown",
    verifiedTitle: best.doc.title || title,
    publishedYear: best.doc.first_publish_year || null,
    genre: extractGenre(best.doc, workPayload),
    authorSimilarity: best.authorScore,
    details: {
      workId,
      needsSecondarySearch,
      isbnCandidateCount: isbnCandidates.length,
      reason: "all-fallbacks-exhausted",
    },
  };
}
