import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookmarkToggle from "./BookmarkToggle.svelte";
import {
  createWatchlistStore,
  type WatchlistStorageLike,
} from "$lib/watchlist.svelte";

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

function seededStore(storage: WatchlistStorageLike) {
  return createWatchlistStore({
    storage,
    now: () => new Date("2026-12-13T00:00:00.000Z"),
    eventTarget: null,
  });
}

describe("BookmarkToggle (146)", () => {
  it("renders an unsaved 44px toggle with the Bookmark label and presses to Saved on click", async () => {
    const storage = memoryStorage();
    const store = seededStore(storage);
    render(BookmarkToggle, { props: { canonicalKey: "trese::budjette tan", title: "Trese", store } });
    const button = screen.getByRole("button", { name: "Bookmark Trese" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.textContent).toContain("Bookmark");
    expect(button.className).toContain("min-h-11");
    // Labelled slot reserves the "Bookmark" width so "Saved" cannot shift layout.
    expect(button.className).toContain("min-w-[6.75rem]");
    await fireEvent.click(button);
    const pressed = screen.getByRole("button", { name: "Remove bookmark for Trese" });
    expect(pressed.getAttribute("aria-pressed")).toBe("true");
    expect(pressed.textContent).toContain("Saved");
    expect(JSON.parse(storage.data.get("bp-watchlist-v1") ?? "")).toEqual({
      version: 1,
      entries: [{ canonicalKey: "trese::budjette tan", addedAt: "2026-12-13T00:00:00.000Z" }],
    });
    await fireEvent.click(pressed);
    expect(screen.getByRole("button", { name: "Bookmark Trese" }).getAttribute("aria-pressed")).toBe("false");
    expect(store.count).toBe(0);
  });

  it("hydrates a seeded saved state on mount (pressed, filled, Remove label)", () => {
    const storage = memoryStorage({
      "bp-watchlist-v1": JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "trese::budjette tan", addedAt: "2026-12-01T00:00:00.000Z" }],
      }),
    });
    const store = seededStore(storage);
    render(BookmarkToggle, { props: { canonicalKey: "trese::budjette tan", title: "Trese", store } });
    const button = screen.getByRole("button", { name: "Remove bookmark for Trese" });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.textContent).toContain("Saved");
  });

  it("icon variant keeps a 44px square target, an accessible name, and visually hidden text", () => {
    const store = seededStore(memoryStorage());
    render(BookmarkToggle, {
      props: { canonicalKey: "babel::r f kuang", title: "Babel", variant: "icon", store },
    });
    const button = screen.getByRole("button", { name: "Bookmark Babel" });
    expect(button.className).toContain("min-h-11");
    expect(button.className).toContain("min-w-11");
    expect(button.querySelector(".sr-only")?.textContent).toBe("Bookmark");
  });

  it("149 SSR slot: an unhydrated store renders the full-size unsaved toggle with no storage read until mount hydration", () => {
    // Store-level SSR proof (no reads before hydrate) is pinned in
    // watchlist.test.ts; here the component slot: construction reads nothing,
    // the button exists at final size, and the browser effect then hydrates
    // and corrects pressed state in place (no layout shift).
    const storage = memoryStorage({
      "bp-watchlist-v1": JSON.stringify({
        version: 1,
        entries: [{ canonicalKey: "trese::budjette tan", addedAt: "2026-12-01T00:00:00.000Z" }],
      }),
    });
    const store = seededStore(storage);
    expect(store.hydrated).toBe(false);
    render(BookmarkToggle, { props: { canonicalKey: "trese::budjette tan", title: "Trese", store } });
    const button = screen.getByRole("button", { name: "Remove bookmark for Trese" });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.className).toContain("min-h-11");
    expect(store.hydrated).toBe(true);
  });

  it("clicking the toggle does not submit or navigate (preventDefault, no form/link ancestor needed)", async () => {
    const store = seededStore(memoryStorage());
    render(BookmarkToggle, { props: { canonicalKey: "a::b", title: "A Book", store } });
    const button = screen.getByRole("button", { name: "Bookmark A Book" });
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    // fireEvent path above covers the state change; the dispatched event's
    // default must be prevented so a stretched-link ancestor could not fire.
    expect(event.defaultPrevented).toBe(true);
    expect(store.has("a::b")).toBe(true);
  });
});
