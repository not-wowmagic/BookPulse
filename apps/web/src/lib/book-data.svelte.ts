import { fetchTrending } from "./trending-api";
import type { NormalizedTrending, TrendingBook } from "./trending-types";

const EMPTY_DATA: NormalizedTrending = Object.freeze({
  status: "error",
  mode: "production",
  generatedAtUtc: null,
  lastUpdatedPht: null,
  message: null,
  books: [],
  booktokph: [],
  phbookclub: [],
  goodreads: [],
}) as NormalizedTrending;

export const POLL_INTERVAL_MS = 60_000;

export type BookData = {
  readonly booktokph: TrendingBook[];
  readonly phbookclub: TrendingBook[];
  readonly goodreads: TrendingBook[];
  readonly fullFeed: TrendingBook[];
  readonly lastUpdated: Date | null;
  readonly status: string;
  readonly mode: string;
  readonly error: string | null;
  readonly activeVibeFilter: string;
};

export type BookDataStore = BookData & {
  readonly setActiveVibeFilter: (filter: string) => void;
  readonly refreshData: (signal?: AbortSignal) => Promise<void>;
  readonly start: () => () => void;
};

/** Injectable seams: fetch and clock, so tests drive semantics without network or real timers. */
export type BookDataDeps = {
  fetchTrending?: typeof fetchTrending;
  intervalMs?: number;
};

/**
 * Port of legacy useBookData (src/hooks/useBookData.js) to Svelte 5 runes.
 * Semantics held identical: 60s interval, one AbortController for the effect
 * lifetime aborted on unmount, latest good snapshot kept on error, status
 * stale only when a good snapshot existed (ok/stale) else error, and the
 * lastUpdated timestamp comes from generatedAtUtc only when books arrive.
 */
export function createBookData(deps: BookDataDeps = {}): BookDataStore {
  const fetchImpl = deps.fetchTrending ?? fetchTrending;
  const intervalMs = deps.intervalMs ?? POLL_INTERVAL_MS;

  let data = $state<NormalizedTrending>(EMPTY_DATA);
  let status = $state("loading");
  let mode = $state("production");
  let error = $state<string | null>(null);
  let lastUpdated = $state<Date | null>(null);
  let activeVibeFilter = $state("all");

  const filterBooks = (books: TrendingBook[]): TrendingBook[] =>
    activeVibeFilter === "convergent" ? books.filter((book) => book.isConvergent) : books;

  const refreshData = async (signal?: AbortSignal): Promise<void> => {
    try {
      const result = await fetchImpl({ signal });
      status = result.status;
      mode = result.mode;
      error = null;
      if (result.books.length) {
        data = result;
        lastUpdated = result.generatedAtUtc ? new Date(result.generatedAtUtc) : null;
      }
    } catch (requestError) {
      const err = requestError as Error;
      if (err?.name === "AbortError") return;
      status = status === "ok" || status === "stale" ? "stale" : "error";
      error = err.message;
    }
  };

  const start = (): (() => void) => {
    const controller = new AbortController();
    queueMicrotask(() => {
      void refreshData(controller.signal);
    });
    const interval = setInterval(() => {
      void refreshData(controller.signal);
    }, intervalMs);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  };

  return {
    get booktokph() {
      return filterBooks(data.booktokph);
    },
    get phbookclub() {
      return filterBooks(data.phbookclub);
    },
    get goodreads() {
      return filterBooks(data.goodreads);
    },
    get fullFeed() {
      return data.books;
    },
    get lastUpdated() {
      return lastUpdated;
    },
    get status() {
      return status;
    },
    get mode() {
      return mode;
    },
    get error() {
      return error;
    },
    get activeVibeFilter() {
      return activeVibeFilter;
    },
    setActiveVibeFilter: (filter: string) => {
      activeVibeFilter = filter;
    },
    refreshData,
    start,
  };
}
