import type {
  NormalizedTrending,
  TrendingBook,
  TrendingBookPayload,
  TrendingEnvelope,
} from "./trending-types";

const SOURCE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  tiktok: "TikTok",
  reddit: "Reddit",
  goodreads: "Goodreads",
});

/** Legacy behaviour: unknown payload shapes degrade to an empty feed, never throw. */
type LoosePayload = Partial<TrendingEnvelope> & {
  books?: unknown;
  message?: unknown;
};

export function normalizeTrendingResponse(payload: LoosePayload | null | undefined): NormalizedTrending {
  const rawBooks: TrendingBookPayload[] = Array.isArray(payload?.books)
    ? (payload.books as TrendingBookPayload[])
    : [];

  const books: TrendingBook[] = rawBooks.map((book) => ({
    ...book,
    id: book.canonicalKey,
    mentions: Number(book.mentions24h || 0),
    platformCount: Number(book.sourceCount || book.sources?.length || 0),
    isConvergent: Number(book.sourceCount || book.sources?.length || 0) >= 2,
    sources: (book.sources || []).map((source: string) => SOURCE_LABELS[source] || source),
  }));

  const hasSource = (book: TrendingBook, source: string): boolean =>
    book.sources.some((entry) => entry.toLowerCase() === SOURCE_LABELS[source].toLowerCase());

  return {
    status: payload?.status || "error",
    mode: payload?.mode || "production",
    generatedAtUtc: payload?.generatedAtUtc || null,
    lastUpdatedPht: payload?.lastUpdatedPht || null,
    // Parity: legacy passes any truthy message through (typed string here).
    message: (payload?.message as string | null | undefined) || null,
    books,
    booktokph: books.filter((book) => hasSource(book, "tiktok")),
    phbookclub: books.filter((book) => hasSource(book, "reddit")),
    goodreads: books.filter((book) => hasSource(book, "goodreads")),
  };
}

export async function fetchTrending({ signal }: { signal?: AbortSignal } = {}): Promise<NormalizedTrending> {
  const response = await fetch("/api/trending", { headers: { Accept: "application/json" }, signal });
  const payload = (await response.json().catch(() => ({}))) as LoosePayload;
  if (!response.ok && response.status !== 503) {
    const message = payload.message as string | undefined;
    throw new Error(message || `Trending API returned ${response.status}`);
  }
  return normalizeTrendingResponse(payload);
}
