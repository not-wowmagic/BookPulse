import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchTrending } from "../services/trendingApi";

const EMPTY_DATA = Object.freeze({ books: [], booktokph: [], phbookclub: [], goodreads: [] });

/**
 * useBookData — trending snapshot state machine.
 *
 * status: loading → (ok | stale | warming | error | demo via mode)
 * - Per-request AbortControllers (no shared-controller starvation).
 * - Polls are a client freshness-check, NOT publishing: the server publishes
 *   on a 15-minute scheduled collection. Poll is slow (5 min), pauses in
 *   hidden tabs, backs off after failures, and keeps the previous snapshot
 *   visible on refresh (board never blanks).
 * - Demo mode is data-driven (payload.mode), never a silent fallback.
 */
export function useBookData() {
  const [data, setData] = useState(EMPTY_DATA);
  const [status, setStatus] = useState("loading");
  const [mode, setMode] = useState("production");
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeVibeFilter, setActiveVibeFilter] = useState("all");
  const [refreshCount, setRefreshCount] = useState(0);
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const failuresRef = useRef(0);

  const refreshData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await fetchTrending({ signal: controller.signal });
      if (controller.signal.aborted) return;
      failuresRef.current = 0;
      setStatus(result.status);
      setMode(result.mode);
      setError(null);
      setRefreshCount((n) => n + 1);
      if (result.books.length) {
        setData(result);
        setLastUpdated(result.generatedAtUtc ? new Date(result.generatedAtUtc) : null);
      }
    } catch (requestError) {
      if (requestError.name === "AbortError") return;
      failuresRef.current += 1;
      setStatus((current) => (current === "ok" || current === "stale" ? "stale" : "error"));
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const schedule = () => {
      if (cancelled) return;
      // Backoff: 5 min base, doubling per consecutive failure (cap 30 min).
      // Paused while hidden — visibilitychange re-checks immediately on return.
      const base = 5 * 60_000;
      const delay = Math.min(base * 2 ** failuresRef.current, 30 * 60_000);
      timerRef.current = setTimeout(() => {
        if (!document.hidden) void refreshData();
        schedule();
      }, delay);
    };
    const onVisibility = () => {
      if (!document.hidden) {
        clearTimeout(timerRef.current);
        void refreshData().finally(schedule);
      }
    };
    queueMicrotask(() => {
      if (!cancelled) void refreshData().finally(schedule);
    });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
      abortRef.current?.abort();
    };
  }, [refreshData]);

  const filterBooks = useCallback((books) => {
    if (activeVibeFilter === "convergent") return books.filter((book) => book.isConvergent);
    return books;
  }, [activeVibeFilter]);

  const counts = useMemo(() => ({
    all: data.books.length,
    convergent: data.books.filter((book) => book.isConvergent).length,
  }), [data.books]);

  return {
    booktokph: useMemo(() => filterBooks(data.booktokph), [data.booktokph, filterBooks]),
    phbookclub: useMemo(() => filterBooks(data.phbookclub), [data.phbookclub, filterBooks]),
    goodreads: useMemo(() => filterBooks(data.goodreads), [data.goodreads, filterBooks]),
    fullFeed: data.books,
    lastUpdated, status, mode, error, refreshData, refreshCount,
    activeVibeFilter, setActiveVibeFilter, filterCounts: counts,
  };
}
