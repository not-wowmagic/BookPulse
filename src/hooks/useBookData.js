import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchTrending } from "../services/trendingApi";

const EMPTY_DATA = Object.freeze({ books: [], booktokph: [], phbookclub: [], goodreads: [] });

/**
 * useBookData — trending snapshot state machine.
 *
 * status: loading → (ok | stale | warming | error; demo arrives via mode)
 * - Per-request AbortControllers: a new request aborts the previous one, and an
 *   aborted request never schedules anything (single live polling chain).
 * - Polls are a client freshness-check, NOT publishing: the server publishes on
 *   a 15-minute scheduled collection. Poll is slow (5 min), pauses in hidden
 *   tabs, backs off after failures, and keeps the previous snapshot visible on
 *   refresh so the board never blanks.
 * - Demo mode is data-driven (payload.mode), never a silent fallback.
 */
export function useBookData() {
  const [data, setData] = useState(EMPTY_DATA);
  const [status, setStatus] = useState("loading");
  const [mode, setMode] = useState("production");
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeVibeFilter, setActiveVibeFilter] = useState("all");
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const failuresRef = useRef(0);
  // Generation guard: only the newest request may schedule the next poll, so an
  // aborted chain (hidden→visible flip during a fetch) cannot leak a timer.
  const generationRef = useRef(0);

  /** Returns true when this call completed as the live request. */
  const refreshData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const generation = ++generationRef.current;
    try {
      const result = await fetchTrending({ signal: controller.signal });
      if (controller.signal.aborted || generation !== generationRef.current) return false;
      failuresRef.current = 0;
      setStatus(result.status);
      setMode(result.mode);
      setError(null);
      if (result.books.length) {
        setData(result);
        setLastUpdated(result.generatedAtUtc ? new Date(result.generatedAtUtc) : null);
      }
      return true;
    } catch (requestError) {
      if (requestError.name === "AbortError" || generation !== generationRef.current) return false;
      failuresRef.current += 1;
      setStatus((current) => (current === "ok" || current === "stale" ? "stale" : "error"));
      setError(requestError.message);
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const schedule = () => {
      if (cancelled) return;
      clearTimeout(timerRef.current);
      // Backoff: 5 min base, doubling per consecutive failure (cap 30 min).
      // Paused while hidden — visibilitychange re-checks immediately on return.
      const base = 5 * 60_000;
      const delay = Math.min(base * 2 ** failuresRef.current, 30 * 60_000);
      timerRef.current = setTimeout(() => {
        if (document.hidden) { schedule(); return; }
        void refreshData().then((isLive) => { if (isLive) schedule(); });
      }, delay);
    };
    const onVisibility = () => {
      if (document.hidden) return;
      clearTimeout(timerRef.current);
      void refreshData().then((isLive) => { if (isLive) schedule(); });
    };
    queueMicrotask(() => {
      if (!cancelled) void refreshData().then((isLive) => { if (isLive) schedule(); });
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
    lastUpdated, status, mode, error, refreshData,
    activeVibeFilter, setActiveVibeFilter, filterCounts: counts,
  };
}
