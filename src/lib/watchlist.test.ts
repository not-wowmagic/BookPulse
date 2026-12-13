import { describe, expect, it, vi } from "vitest";
import {
  WATCHLIST_STORAGE_KEY,
  createWatchlistStore,
  parseWatchlistSnapshot,
  type WatchlistEventTargetLike,
  type WatchlistStorageLike,
} from "./watchlist.svelte";

const FIXED_NOW = () => new Date("2026-12-13T00:00:00.000Z");
const MIGRATION_AT = "2026-01-01T00:00:00.000Z";

function memoryStorage(initial: Record<string, string> = {}): WatchlistStorageLike & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe("watchlist storage key (145)", () => {
  it("is the locked spec key bp-watchlist-v1", () => {
    expect(WATCHLIST_STORAGE_KEY).toBe("bp-watchlist-v1");
  });
});

describe("parseWatchlistSnapshot recovery policy", () => {
  it("absent storage recovers to an empty v1 snapshot", () => {
    expect(parseWatchlistSnapshot(null)).toEqual({ entries: [], migrated: false, source: "empty" });
    expect(parseWatchlistSnapshot("")).toEqual({ entries: [], migrated: false, source: "empty" });
    expect(parseWatchlistSnapshot(undefined)).toEqual({ entries: [], migrated: false, source: "empty" });
  });

  it("parses a valid v1 snapshot verbatim, preserving order and addedAt", () => {
    const raw = JSON.stringify({
      version: 1,
      entries: [
        { canonicalKey: "trese::budjette tan", addedAt: "2026-12-01T00:00:00.000Z" },
        { canonicalKey: "babel::r f kuang", addedAt: "2026-12-02T00:00:00.000Z" },
      ],
    });
    expect(parseWatchlistSnapshot(raw)).toEqual({
      entries: [
        { canonicalKey: "trese::budjette tan", addedAt: "2026-12-01T00:00:00.000Z" },
        { canonicalKey: "babel::r f kuang", addedAt: "2026-12-02T00:00:00.000Z" },
      ],
      migrated: false,
      source: "v1",
    });
  });

  it("invalid JSON recovers to empty and never throws", () => {
    expect(() => parseWatchlistSnapshot("{not json")).not.toThrow();
    expect(parseWatchlistSnapshot("{not json")).toEqual({ entries: [], migrated: false, source: "invalid" });
    expect(parseWatchlistSnapshot("null")).toEqual({ entries: [], migrated: false, source: "invalid" });
    expect(parseWatchlistSnapshot("42")).toEqual({ entries: [], migrated: false, source: "invalid" });
    expect(parseWatchlistSnapshot('"just a string"')).toEqual({
      entries: [],
      migrated: false,
      source: "invalid",
    });
  });

  it("unknown versions recover to empty instead of trusting the shape", () => {
    const raw = JSON.stringify({ version: 2, entries: [{ canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" }] });
    expect(parseWatchlistSnapshot(raw)).toEqual({ entries: [], migrated: false, source: "invalid" });
    const named = JSON.stringify({ version: "v1", entries: [] });
    expect(parseWatchlistSnapshot(named).source).toBe("invalid");
  });

  it("wrong-typed entries recover to empty; bad rows drop, invalid addedAt becomes the epoch", () => {
    expect(parseWatchlistSnapshot(JSON.stringify({ version: 1, entries: "nope" }))).toEqual({
      entries: [],
      migrated: false,
      source: "invalid",
    });
    const mixed = JSON.stringify({
      version: 1,
      entries: [
        { canonicalKey: "good::key", addedAt: "not-a-date" },
        { canonicalKey: "", addedAt: "2026-12-01T00:00:00.000Z" },
        { addedAt: "2026-12-01T00:00:00.000Z" },
        "bare-string-row",
        7,
        null,
        { canonicalKey: "second::key" },
      ],
    });
    expect(parseWatchlistSnapshot(mixed)).toEqual({
      entries: [
        { canonicalKey: "good::key", addedAt: "1970-01-01T00:00:00.000Z" },
        { canonicalKey: "second::key", addedAt: "1970-01-01T00:00:00.000Z" },
      ],
      migrated: false,
      source: "v1",
    });
  });

  it("dedupes canonical keys keeping the first occurrence", () => {
    const raw = JSON.stringify({
      version: 1,
      entries: [
        { canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" },
        { canonicalKey: "a::b", addedAt: "2026-12-05T00:00:00.000Z" },
        { canonicalKey: "c::d", addedAt: "2026-12-03T00:00:00.000Z" },
      ],
    });
    expect(parseWatchlistSnapshot(raw).entries).toEqual([
      { canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" },
      { canonicalKey: "c::d", addedAt: "2026-12-03T00:00:00.000Z" },
    ]);
  });

  it("migrates a legacy bare list of keys deterministically to v1 entries", () => {
    const raw = JSON.stringify(["trese::budjette tan", "babel::r f kuang", "trese::budjette tan", "", 9]);
    expect(parseWatchlistSnapshot(raw, MIGRATION_AT)).toEqual({
      entries: [
        { canonicalKey: "trese::budjette tan", addedAt: MIGRATION_AT },
        { canonicalKey: "babel::r f kuang", addedAt: MIGRATION_AT },
      ],
      migrated: true,
      source: "legacy",
    });
  });

  it("migrates legacy entry objects and version-less entry lists, keeping valid addedAt", () => {
    const bareObjects = JSON.stringify([
      { canonicalKey: "a::b", addedAt: "2026-11-01T00:00:00.000Z" },
      { key: "c::d" },
    ]);
    expect(parseWatchlistSnapshot(bareObjects, MIGRATION_AT)).toEqual({
      entries: [
        { canonicalKey: "a::b", addedAt: "2026-11-01T00:00:00.000Z" },
        { canonicalKey: "c::d", addedAt: MIGRATION_AT },
      ],
      migrated: true,
      source: "legacy",
    });
    const versionless = JSON.stringify({ entries: [{ canonicalKey: "e::f", addedAt: "2026-11-02T00:00:00.000Z" }] });
    expect(parseWatchlistSnapshot(versionless, MIGRATION_AT)).toEqual({
      entries: [{ canonicalKey: "e::f", addedAt: "2026-11-02T00:00:00.000Z" }],
      migrated: true,
      source: "legacy",
    });
  });
});

describe("createWatchlistStore", () => {
  it("starts unhydrated and empty without touching storage (SSR-safe)", () => {
    const storage = memoryStorage({
      "bp-watchlist-v1": JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" }],
      }),
    });
    const getItem = vi.spyOn(storage, "getItem");
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(store.hydrated).toBe(false);
    expect(store.count).toBe(0);
    expect(store.has("a::b")).toBe(false);
    expect(getItem).not.toHaveBeenCalled();
  });

  it("hydrates from storage once and reports entries/count", () => {
    const storage = memoryStorage({
      "bp-watchlist-v1": JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" }],
      }),
    });
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    store.hydrate();
    expect(store.hydrated).toBe(true);
    expect(store.has("a::b")).toBe(true);
    expect(store.count).toBe(1);
    expect(store.list()).toEqual([{ canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" }]);
  });

  it("add persists a versioned v1 snapshot with addedAt from the clock; re-adding is idempotent", () => {
    const storage = memoryStorage();
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(store.add("a::b")).toBe(true);
    expect(store.add("a::b")).toBe(false);
    expect(store.count).toBe(1);
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({
      version: 1,
      entries: [{ canonicalKey: "a::b", addedAt: "2026-12-13T00:00:00.000Z" }],
    });
  });

  it("toggle adds then removes; remove and blank keys are safe no-ops", () => {
    const storage = memoryStorage();
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(store.toggle("a::b")).toBe(true);
    expect(store.has("a::b")).toBe(true);
    expect(store.toggle("a::b")).toBe(false);
    expect(store.has("a::b")).toBe(false);
    expect(store.remove("a::b")).toBe(false);
    expect(store.add("")).toBe(false);
    expect(store.add("   ")).toBe(false);
    expect(store.toggle("")).toBe(false);
    expect(store.count).toBe(0);
  });

  it("toggle before hydration reads storage first, so a saved book is removed not duplicated", () => {
    const storage = memoryStorage({
      "bp-watchlist-v1": JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "a::b", addedAt: "2026-12-01T00:00:00.000Z" }],
      }),
    });
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(store.toggle("a::b")).toBe(false);
    expect(store.count).toBe(0);
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({ version: 1, entries: [] });
  });

  it("legacy storage migrates on hydrate and is rewritten as a v1 snapshot", () => {
    const storage = memoryStorage({ "bp-watchlist-v1": JSON.stringify(["a::b", "c::d"]) });
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    store.hydrate();
    expect(store.list()).toEqual([
      { canonicalKey: "a::b", addedAt: "2026-12-13T00:00:00.000Z" },
      { canonicalKey: "c::d", addedAt: "2026-12-13T00:00:00.000Z" },
    ]);
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({
      version: 1,
      entries: [
        { canonicalKey: "a::b", addedAt: "2026-12-13T00:00:00.000Z" },
        { canonicalKey: "c::d", addedAt: "2026-12-13T00:00:00.000Z" },
      ],
    });
  });

  it("corrupt storage hydrates to empty and is left untouched until a mutation", () => {
    const storage = memoryStorage({ "bp-watchlist-v1": "{broken" });
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    store.hydrate();
    expect(store.count).toBe(0);
    expect(storage.data.get("bp-watchlist-v1")).toBe("{broken");
    store.add("a::b");
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({
      version: 1,
      entries: [{ canonicalKey: "a::b", addedAt: "2026-12-13T00:00:00.000Z" }],
    });
  });

  it("a throwing setItem (quota) keeps in-memory state and never throws", () => {
    const storage: WatchlistStorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(() => store.add("a::b")).not.toThrow();
    expect(store.has("a::b")).toBe(true);
    expect(store.count).toBe(1);
    expect(() => store.toggle("a::b")).not.toThrow();
    expect(store.count).toBe(0);
  });

  it("a throwing getItem hydrates to empty instead of throwing", () => {
    const storage: WatchlistStorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {},
    };
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    expect(() => store.hydrate()).not.toThrow();
    expect(store.hydrated).toBe(true);
    expect(store.count).toBe(0);
  });

  it("subscribe notifies on mutation and cross-tab storage events, and unsubscribes", () => {
    const storage = memoryStorage();
    const listeners = new Map<string, (event: { key: string | null; newValue: string | null }) => void>();
    const eventTarget: WatchlistEventTargetLike = {
      addEventListener: (type, fn) => listeners.set(type, fn),
      removeEventListener: (type) => listeners.delete(type),
    };
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget });
    const seen: string[][] = [];
    const unsubscribe = store.subscribe((entries) => seen.push(entries.map((e) => e.canonicalKey)));
    store.hydrate();
    store.add("a::b");
    const onStorage = listeners.get("storage");
    expect(onStorage).toBeTypeOf("function");
    onStorage?.({
      key: "bp-watchlist-v1",
      newValue: JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "other::tab", addedAt: "2026-12-13T01:00:00.000Z" }],
      }),
    });
    expect(store.list().map((e) => e.canonicalKey)).toEqual(["other::tab"]);
    // Unrelated-key events are ignored.
    onStorage?.({ key: "unrelated", newValue: "[]" });
    expect(store.list().map((e) => e.canonicalKey)).toEqual(["other::tab"]);
    unsubscribe();
    store.add("c::d");
    expect(seen).toEqual([["a::b"], ["other::tab"]]);
  });

  it("clear empties and persists the empty v1 snapshot", () => {
    const storage = memoryStorage();
    const store = createWatchlistStore({ storage, now: FIXED_NOW, eventTarget: null });
    store.add("a::b");
    store.clear();
    expect(store.count).toBe(0);
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({ version: 1, entries: [] });
  });
});
