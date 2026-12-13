// Pure board filter/sort contract for the home trending boards (Phase 10,
// watchlist param added Phase 11/147).
// URL state is the source of truth on home: ?q=&sort=&src=&genre=&watch= round-trips
// through parseBoardFilters/serializeBoardFilters; unknown values degrade to
// the default filter instead of erroring. The default (board order, no q,
// every platform, no genre) reproduces the pre-PR board content and order:
// PlatformBoard's legacy stable sort by (trendScore || velocityScore || 0).
import { PLATFORM_ORDER, PLATFORM_CONFIG, type PlatformKey } from "./platform-config";
import { sanitize } from "./sanitize";
import type { TrendingBook } from "./trending-types";

export type BoardSort = "board" | "score" | "mentions" | "momentum" | "recent";

export interface BoardFilters {
  /** Title/author search text as typed (matching normalizes it). */
  q: string;
  sort: BoardSort;
  /** Selected platforms in canonical order; [] means every platform. */
  sources: PlatformKey[];
  /** Exact genre label from the feed (matching is normalized), or null. */
  genre: string | null;
  /**
   * Watchlist-only view (?watch=1, Phase 11). Optional so pre-existing filter
   * literals stay valid; undefined means off. When on, only books whose
   * canonicalKey is in the saved set supplied to the filter functions match:
   * the saved set is read before any ordering, so ordering rules are unchanged.
   */
  watch?: boolean;
}

export const DEFAULT_BOARD_FILTERS: BoardFilters = Object.freeze({
  q: "",
  sort: "board",
  sources: [] as PlatformKey[],
  genre: null,
  watch: false,
});

const SORT_VALUES: readonly BoardSort[] = ["board", "score", "mentions", "momentum", "recent"];

/** Raw payload source keys accepted as aliases for the board keys. */
const SOURCE_ALIASES: Readonly<Record<string, PlatformKey>> = Object.freeze({
  booktokph: "booktokph",
  tiktok: "booktokph",
  phbookclub: "phbookclub",
  reddit: "phbookclub",
  goodreads: "goodreads",
});

const MANAGED_PARAMS = ["q", "sort", "src", "genre", "watch"] as const;

/** Search normalization: strip angle brackets/controls, drop diacritics, fold case, collapse spaces. */
export function normalizeSearchText(value: unknown): string {
  const text = sanitize(typeof value === "string" ? value : "");
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function collapseSpaces(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function canonicalSources(keys: Iterable<string>): PlatformKey[] {
  const found = new Set<PlatformKey>();
  for (const raw of keys) {
    const key = SOURCE_ALIASES[raw.trim().toLowerCase()];
    if (key) found.add(key);
  }
  // Every platform selected is the same state as unset (all boards).
  if (PLATFORM_ORDER.every((key) => found.has(key))) return [];
  return PLATFORM_ORDER.filter((key) => found.has(key));
}

export function parseBoardFilters(input: URLSearchParams | string): BoardFilters {
  const params =
    typeof input === "string"
      ? new URLSearchParams(input.startsWith("?") ? input.slice(1) : input)
      : input;

  const q = collapseSpaces(sanitize(params.get("q") ?? ""));
  const sortRaw = (params.get("sort") ?? "").trim().toLowerCase();
  const sort: BoardSort = (SORT_VALUES as readonly string[]).includes(sortRaw)
    ? (sortRaw as BoardSort)
    : "board";
  const srcValues = params.getAll("src").flatMap((value) => value.split(","));
  const genreText = collapseSpaces(sanitize(params.get("genre") ?? ""));
  const watchRaw = (params.get("watch") ?? "").trim().toLowerCase();

  return {
    q,
    sort,
    sources: canonicalSources(srcValues),
    genre: genreText.length > 0 ? genreText : null,
    watch: watchRaw === "1" || watchRaw === "true",
  };
}

/**
 * Canonical serialization (no leading "?"). Managed params are rewritten from
 * `filters`; unrelated params from `base` are preserved once, in order.
 * Defaults are omitted, so the default filter serializes to "" (plus any
 * unrelated base params).
 */
export function serializeBoardFilters(
  filters: BoardFilters,
  base?: URLSearchParams | string,
): string {
  const params =
    typeof base === "string"
      ? new URLSearchParams(base.startsWith("?") ? base.slice(1) : base)
      : new URLSearchParams(base?.toString() ?? "");
  for (const key of MANAGED_PARAMS) params.delete(key);

  const pairs: [string, string][] = [];
  const q = collapseSpaces(sanitize(filters.q ?? ""));
  if (q.length > 0) pairs.push(["q", q]);
  if (
    filters.sort &&
    filters.sort !== "board" &&
    (SORT_VALUES as readonly string[]).includes(filters.sort)
  )
    pairs.push(["sort", filters.sort]);
  const sources = canonicalSources(filters.sources ?? []);
  if (sources.length > 0) pairs.push(["src", sources.join(",")]);
  const genre = filters.genre ? collapseSpaces(sanitize(filters.genre)) : "";
  if (genre.length > 0) pairs.push(["genre", genre]);
  if (filters.watch) pairs.push(["watch", "1"]);

  const parts: string[] = [];
  for (const [key, value] of params) parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  for (const [key, value] of pairs) {
    // Keep the src list readable (literal commas); parse accepts %2C too.
    const encoded = key === "src" ? value.split(",").map(encodeURIComponent).join(",") : encodeURIComponent(value);
    parts.push(`${encodeURIComponent(key)}=${encoded}`);
  }
  return parts.join("&");
}

export function isDefaultBoardFilters(filters: BoardFilters): boolean {
  return (
    collapseSpaces(sanitize(filters.q ?? "")) === "" &&
    (filters.sort === undefined || filters.sort === "board") &&
    canonicalSources(filters.sources ?? []).length === 0 &&
    !filters.genre &&
    !filters.watch
  );
}

/** Toggle one platform chip; selecting every platform folds back to unset/all. */
export function toggleBoardSource(sources: PlatformKey[], key: PlatformKey): PlatformKey[] {
  const next = new Set(canonicalToggleInput(sources));
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return canonicalSources(next);
}

function canonicalToggleInput(sources: PlatformKey[]): PlatformKey[] {
  // [] means "all" in filter state, but as a chip set it is the empty set:
  // toggling a chip from unset selects only that platform.
  return PLATFORM_ORDER.filter((key) => sources.includes(key));
}

export function visiblePlatforms(filters: BoardFilters): PlatformKey[] {
  const sources = canonicalSources(filters.sources ?? []);
  return sources.length > 0 ? sources : [...PLATFORM_ORDER];
}

export function bookMatchesSearch(book: TrendingBook, q: string): boolean {
  const query = normalizeSearchText(q);
  if (!query) return true;
  const haystack = normalizeSearchText(`${book.title ?? ""} ${book.author ?? ""}`);
  return query.split(" ").every((token) => haystack.includes(token));
}

export function bookMatchesGenre(book: TrendingBook, genre: string | null): boolean {
  if (!genre) return true;
  return normalizeSearchText(book.genre) === normalizeSearchText(genre);
}

/** q + genre (+ watchlist, when active) match for one book. */
export function boardMatches(
  book: TrendingBook,
  filters: BoardFilters,
  savedKeys?: ReadonlySet<string> | Iterable<string>,
): boolean {
  if (filters.watch) {
    const saved = savedKeys instanceof Set ? savedKeys : new Set(savedKeys ?? []);
    if (!saved.has(book.canonicalKey)) return false;
  }
  return bookMatchesSearch(book, filters.q) && bookMatchesGenre(book, filters.genre);
}

export function filterBoardBooks(
  books: TrendingBook[],
  filters: BoardFilters,
  savedKeys?: ReadonlySet<string> | Iterable<string>,
): TrendingBook[] {
  const saved = filters.watch ? (savedKeys instanceof Set ? savedKeys : new Set(savedKeys ?? [])) : undefined;
  return books.filter((book) => boardMatches(book, filters, saved));
}

/**
 * Saved titles that are present in `books`, in feed order, deduped by key.
 * Books absent from the feed never appear here: the watchlist keeps them
 * saved and counted, but no row (and no fabricated score) is invented (147).
 */
export function watchlistPresentInFeed<T extends { canonicalKey: string }>(
  books: T[],
  savedKeys: Iterable<string>,
): T[] {
  const saved = new Set(savedKeys);
  const seen = new Set<string>();
  return books.filter((book) => {
    if (!saved.has(book.canonicalKey) || seen.has(book.canonicalKey)) return false;
    seen.add(book.canonicalKey);
    return true;
  });
}

/** Legacy board score: PlatformBoard's (trendScore || velocityScore || 0). */
function legacyScore(book: TrendingBook): number {
  return Number(book.trendScore || book.velocityScore || 0) || 0;
}

function mentionsValue(book: TrendingBook): number {
  return Number(book.mentions24h || book.mentions || 0) || 0;
}

function momentumValue(book: TrendingBook): number {
  const value = Number(book.scoreChange);
  return book.scoreChange === null || book.scoreChange === undefined || !Number.isFinite(value)
    ? Number.NEGATIVE_INFINITY
    : value;
}

function recentValue(book: TrendingBook): number {
  const value = Date.parse(book.lastSeenAtUtc ?? "");
  return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
}

/**
 * Sort a board's books. "board" and "score" keep the legacy score ordering;
 * every sort is descending with the legacy score as tiebreak (mentions also
 * ends in score, so equal-value rows read strongest-first), and remaining
 * ties keep feed order (Array sort is stable), which is deterministic for a
 * given snapshot. The input array is never mutated.
 */
export function sortBoardBooks(books: TrendingBook[], sort: BoardSort): TrendingBook[] {
  const copy = [...books];
  switch (sort) {
    case "mentions":
      copy.sort((a, b) => mentionsValue(b) - mentionsValue(a) || legacyScore(b) - legacyScore(a));
      break;
    case "momentum":
      copy.sort((a, b) => momentumValue(b) - momentumValue(a) || legacyScore(b) - legacyScore(a));
      break;
    case "recent":
      copy.sort((a, b) => recentValue(b) - recentValue(a) || legacyScore(b) - legacyScore(a));
      break;
    case "score":
    case "board":
    default:
      copy.sort((a, b) => legacyScore(b) - legacyScore(a));
      break;
  }
  return copy;
}

/**
 * Watchlist ordering (148): within the saved set, books order by trend score
 * (legacy score, as `sortBoardBooks` "board") descending, ties broken by
 * canonicalKey ascending so the order is fully deterministic for a given
 * saved set and feed, independent of feed iteration order. Saved books
 * absent from the feed are not in these lists at all (see
 * watchlistPresentInFeed); their saved order in storage is insertion order.
 * An explicitly chosen sort (score/mentions/momentum/recent) still wins in
 * the watch view; this rule is the watch view's default order. Input is
 * never mutated.
 */
export function sortWatchlistBooks(books: TrendingBook[]): TrendingBook[] {
  return [...books].sort(
    (a, b) =>
      legacyScore(b) - legacyScore(a) ||
      (a.canonicalKey < b.canonicalKey ? -1 : a.canonicalKey > b.canonicalKey ? 1 : 0),
  );
}

/**
 * Apply composed q/genre/src/sort filters to the three board lists. When
 * `filters.watch` is on, the saved set narrows each board first (inside
 * filterBoardBooks) and the chosen sort then orders what remains.
 */
export function applyBoardFilters(
  boards: Record<PlatformKey, TrendingBook[]>,
  filters: BoardFilters,
  savedKeys?: ReadonlySet<string> | Iterable<string>,
): Record<PlatformKey, TrendingBook[]> {
  const visible = new Set(visiblePlatforms(filters));
  const saved = filters.watch ? (savedKeys instanceof Set ? savedKeys : new Set(savedKeys ?? [])) : undefined;
  const applied = {} as Record<PlatformKey, TrendingBook[]>;
  for (const key of PLATFORM_ORDER) {
    applied[key] = visible.has(key)
      ? sortBoardBooks(filterBoardBooks(boards[key] ?? [], filters, saved), filters.sort)
      : [];
  }
  return applied;
}

/** Distinct real genres present in the feed, alphabetical (never hardcoded). */
export function derivedGenres(books: TrendingBook[]): string[] {
  const byNormalized = new Map<string, string>();
  for (const book of books) {
    const genre = collapseSpaces(sanitize(book.genre ?? ""));
    if (!genre) continue;
    const key = normalizeSearchText(genre);
    if (!byNormalized.has(key)) byNormalized.set(key, genre);
  }
  return [...byNormalized.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, genre]) => genre);
}

export interface ActiveFilterLabel {
  key: "q" | "sort" | "sources" | "genre" | "watch";
  label: string;
}

const SORT_LABELS: Record<BoardSort, string> = {
  board: "Board order",
  score: "Highest score",
  mentions: "Most mentions",
  momentum: "Biggest momentum",
  recent: "Recently seen",
};

export function sortLabel(sort: BoardSort): string {
  return SORT_LABELS[sort] ?? SORT_LABELS.board;
}

export interface BoardEmptyState {
  labels: ActiveFilterLabel[];
  /** One concrete next step: removing this filter can only widen the result set. */
  suggestion: string;
}

/**
 * Empty-state copy inputs for a fully filtered-out board section. Sort is
 * named when active but never suggested for removal (sorting cannot empty a
 * board); the suggestion targets the first result-changing filter present.
 */
export function describeBoardEmptyState(filters: BoardFilters): BoardEmptyState | null {
  const labels = describeActiveBoardFilters(filters);
  if (labels.length === 0) return null;
  const keys = new Set(labels.map((label) => label.key));
  const suggestion = keys.has("q")
    ? "Try removing the search."
    : keys.has("genre")
      ? "Try removing the genre."
      : keys.has("sources")
        ? "Try removing the platform filter."
        : keys.has("watch")
          ? "Try removing the watchlist filter."
          : "Try clearing the filters.";
  return { labels, suggestion };
}

/** Human names for the active (non-default) filters, in URL-param order. */
export function describeActiveBoardFilters(filters: BoardFilters): ActiveFilterLabel[] {
  const labels: ActiveFilterLabel[] = [];
  const q = collapseSpaces(sanitize(filters.q ?? ""));
  if (q) labels.push({ key: "q", label: `Search "${q}"` });
  if (filters.sort && filters.sort !== "board") {
    labels.push({ key: "sort", label: `Sort: ${sortLabel(filters.sort)}` });
  }
  const sources = canonicalSources(filters.sources ?? []);
  if (sources.length > 0) {
    labels.push({ key: "sources", label: sources.map((key) => PLATFORM_CONFIG[key].label).join(", ") });
  }
  if (filters.genre) labels.push({ key: "genre", label: `Genre: ${filters.genre}` });
  if (filters.watch) labels.push({ key: "watch", label: "Watchlist only" });
  return labels;
}
