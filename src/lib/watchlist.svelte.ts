// Versioned localStorage watchlist store (Phase 11, commit 145).
//
// Locked key and shape: localStorage "bp-watchlist-v1" holds
// `{ version: 1, entries: [{ canonicalKey, addedAt }] }` (ISO addedAt),
// canonical keys verbatim. This is browser-local state only: no server
// persistence, and `api/`/`backend/` never see it.
//
// Recovery policy (deterministic, never throws, never silently wipes valid
// data; pinned in watchlist.test.ts):
// - Absent/empty storage hydrates to an empty v1 store.
// - A valid v1 snapshot loads verbatim (order preserved); duplicate keys keep
//   the first occurrence; a row whose addedAt is missing/unparseable keeps its
//   key with the epoch timestamp; rows without a usable key are dropped.
// - Legacy shapes migrate on hydrate and are rewritten as v1: a bare JSON
//   list of keys/entry objects, or an entry list with no version field.
//   Migrated entries without a valid addedAt get the hydrate-time clock.
// - Invalid JSON, wrong top-level types, a wrong-typed entries field, and
//   unknown versions recover to an empty in-memory store. The stored bytes
//   are left untouched on load; only the first later mutation overwrites
//   them, so an uninterpretable newer-version list is not destroyed by a
//   mere page view.
// - Storage access or writes that throw (private mode, quota) are swallowed:
//   the in-memory store stays authoritative for the tab and the next
//   mutation retries the write. Blank keys are no-ops.
//
// SSR/flash: construction never touches storage. `hydrated` starts false and
// entries stay empty through prerender; components call `hydrate()` on mount
// in the browser, and mutations hydrate first so a pre-hydration toggle can
// never duplicate a saved key. The toggle slot is always rendered at its
// final size, so hydration corrects pressed state without layout shift.
//
// Cross-tab: `hydrate()` subscribes once to the window `storage` event for
// this key (and key-clear events) in the browser; another tab's writes
// re-parse through the same recovery policy and notify subscribers.
import { browser } from "$app/environment";

export const WATCHLIST_STORAGE_KEY = "bp-watchlist-v1";
export const WATCHLIST_VERSION = 1;

const EPOCH_ISO = "1970-01-01T00:00:00.000Z";

export interface WatchlistEntry {
  canonicalKey: string;
  addedAt: string;
}

export type WatchlistParseSource = "empty" | "v1" | "legacy" | "invalid";

export interface WatchlistParseResult {
  entries: WatchlistEntry[];
  /** True when a legacy shape was read and should be rewritten as v1. */
  migrated: boolean;
  source: WatchlistParseSource;
}

export interface WatchlistStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

type StorageEventLike = { key: string | null; newValue: string | null };

export interface WatchlistEventTargetLike {
  addEventListener: (type: string, listener: (event: StorageEventLike) => void) => void;
  removeEventListener?: (type: string, listener: (event: StorageEventLike) => void) => void;
}

export interface WatchlistDeps {
  /** Injected storage for tests; null means memory-only. Omit for the browser default. */
  storage?: WatchlistStorageLike | null;
  now?: () => Date;
  /** Injected event target for tests; null disables cross-tab sync. Omit for the browser default. */
  eventTarget?: WatchlistEventTargetLike | null;
}

function cleanKey(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanAddedAt(value: unknown, fallback: string): string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : fallback;
}

function entriesFromList(
  list: unknown[],
  fallbackAddedAt: string,
  allowBareStrings: boolean,
): WatchlistEntry[] {
  const seen = new Set<string>();
  const entries: WatchlistEntry[] = [];
  for (const row of list) {
    let key = "";
    let addedAt = fallbackAddedAt;
    if (typeof row === "string" && allowBareStrings) {
      key = cleanKey(row);
    } else if (row !== null && typeof row === "object") {
      const record = row as Record<string, unknown>;
      key = cleanKey(record.canonicalKey ?? record.key);
      addedAt = cleanAddedAt(record.addedAt, fallbackAddedAt);
    }
    if (!key || seen.has(key)) continue;
    seen.add(key);
    entries.push({ canonicalKey: key, addedAt });
  }
  return entries;
}

/**
 * Parse stored watchlist JSON under the recovery policy above. Pure: pass the
 * migration timestamp explicitly in tests. Never throws.
 */
export function parseWatchlistSnapshot(
  raw: string | null | undefined,
  migrationAddedAt: string = EPOCH_ISO,
): WatchlistParseResult {
  if (raw === null || raw === undefined || raw === "") {
    return { entries: [], migrated: false, source: "empty" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { entries: [], migrated: false, source: "invalid" };
  }
  // Legacy bare list shape.
  if (Array.isArray(parsed)) {
    return { entries: entriesFromList(parsed, migrationAddedAt, true), migrated: true, source: "legacy" };
  }
  if (parsed === null || typeof parsed !== "object") {
    return { entries: [], migrated: false, source: "invalid" };
  }
  const record = parsed as Record<string, unknown>;
  const hasVersion = "version" in record;
  if (hasVersion && record.version !== WATCHLIST_VERSION) {
    return { entries: [], migrated: false, source: "invalid" };
  }
  if (!Array.isArray(record.entries)) {
    return { entries: [], migrated: false, source: "invalid" };
  }
  if (!hasVersion) {
    return { entries: entriesFromList(record.entries, migrationAddedAt, true), migrated: true, source: "legacy" };
  }
  // v1 rows with a bad addedAt keep their key at the epoch (not the migration
  // clock): the stored shape was ours, so recovery stays conservative. Bare
  // strings are a legacy shape only; v1 rows must be entry objects.
  return { entries: entriesFromList(record.entries, EPOCH_ISO, false), migrated: false, source: "v1" };
}

/** Default storage resolves lazily so module init and prerender never touch it. */
function defaultStorage(): WatchlistStorageLike | null {
  if (!browser) return null;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function defaultEventTarget(): WatchlistEventTargetLike | null {
  if (!browser) return null;
  try {
    return globalThis.window ?? null;
  } catch {
    return null;
  }
}

export type WatchlistStore = ReturnType<typeof createWatchlistStore>;

export function createWatchlistStore(deps: WatchlistDeps = {}) {
  const now = deps.now ?? (() => new Date());
  const hasInjectedStorage = "storage" in deps;
  const hasInjectedTarget = "eventTarget" in deps;

  let entries = $state<WatchlistEntry[]>([]);
  let hydratedState = $state(false);
  let listening = false;
  const listeners = new Set<(entries: WatchlistEntry[]) => void>();

  const resolveStorage = (): WatchlistStorageLike | null =>
    hasInjectedStorage ? (deps.storage ?? null) : defaultStorage();

  const resolveTarget = (): WatchlistEventTargetLike | null =>
    hasInjectedTarget ? (deps.eventTarget ?? null) : defaultEventTarget();

  function snapshot(): WatchlistEntry[] {
    return entries.map((entry) => ({ ...entry }));
  }

  function notify() {
    const copy = snapshot();
    for (const listener of listeners) listener(copy);
  }

  function persist() {
    const storage = resolveStorage();
    if (!storage) return;
    try {
      storage.setItem(
        WATCHLIST_STORAGE_KEY,
        JSON.stringify({ version: WATCHLIST_VERSION, entries: snapshot() }),
      );
    } catch {
      // Quota/private-mode write failure: in-memory state stays authoritative.
    }
  }

  function sameEntries(a: WatchlistEntry[], b: WatchlistEntry[]): boolean {
    return (
      a.length === b.length &&
      a.every((entry, i) => entry.canonicalKey === b[i]?.canonicalKey && entry.addedAt === b[i]?.addedAt)
    );
  }

  function applyParsed(parsed: WatchlistParseResult, writeBack: boolean) {
    const changed = !sameEntries(entries, parsed.entries);
    entries = parsed.entries;
    hydratedState = true;
    if (writeBack && parsed.migrated) persist();
    if (changed) notify();
  }

  function onStorageEvent(event: StorageEventLike) {
    if (event.key !== null && event.key !== WATCHLIST_STORAGE_KEY) return;
    const raw = event.key === null ? null : event.newValue;
    applyParsed(parseWatchlistSnapshot(raw, now().toISOString()), false);
  }

  /** Read storage once (or again with force), then stay in sync across tabs. */
  function hydrate(force = false) {
    if (hydratedState && !force) return;
    const storage = resolveStorage();
    let raw: string | null = null;
    if (storage) {
      try {
        raw = storage.getItem(WATCHLIST_STORAGE_KEY);
      } catch {
        raw = null;
      }
    }
    applyParsed(parseWatchlistSnapshot(raw, now().toISOString()), true);
    if (!listening) {
      const target = resolveTarget();
      if (target) {
        target.addEventListener("storage", onStorageEvent);
        listening = true;
      }
    }
  }

  function has(key: string): boolean {
    const cleaned = cleanKey(key);
    return cleaned.length > 0 && entries.some((entry) => entry.canonicalKey === cleaned);
  }

  function add(key: string): boolean {
    const cleaned = cleanKey(key);
    if (!cleaned) return false;
    hydrate();
    if (has(cleaned)) return false;
    entries = [...entries, { canonicalKey: cleaned, addedAt: now().toISOString() }];
    persist();
    notify();
    return true;
  }

  function remove(key: string): boolean {
    const cleaned = cleanKey(key);
    if (!cleaned) return false;
    hydrate();
    if (!has(cleaned)) return false;
    entries = entries.filter((entry) => entry.canonicalKey !== cleaned);
    persist();
    notify();
    return true;
  }

  /** Returns the saved state after the toggle (true = now bookmarked). */
  function toggle(key: string): boolean {
    const cleaned = cleanKey(key);
    if (!cleaned) return false;
    hydrate();
    if (has(cleaned)) {
      remove(cleaned);
      return false;
    }
    add(cleaned);
    return true;
  }

  function clear() {
    hydrate();
    if (entries.length === 0) {
      persist();
      return;
    }
    entries = [];
    persist();
    notify();
  }

  function subscribe(listener: (entries: WatchlistEntry[]) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    get entries(): WatchlistEntry[] {
      return snapshot();
    },
    get count(): number {
      return entries.length;
    },
    get hydrated(): boolean {
      return hydratedState;
    },
    has,
    add,
    remove,
    toggle,
    clear,
    list: snapshot,
    subscribe,
    hydrate,
  };
}

/** App-wide singleton. Construction reads nothing; components hydrate on mount. */
export const watchlist = createWatchlistStore();
