import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Navbar from "./Navbar.svelte";
import { watchlist } from "$lib/watchlist.svelte";

function seedWatchlist(keys: string[]) {
  localStorage.setItem(
    "bp-watchlist-v1",
    JSON.stringify({
      version: 1,
      entries: keys.map((canonicalKey, i) => ({
        canonicalKey,
        addedAt: `2026-12-0${i + 1}T00:00:00.000Z`,
      })),
    }),
  );
  watchlist.hydrate(true);
}

describe("Navbar watchlist count (147/149)", () => {
  it("shows a live zero count at rest and links to /?watch=1", () => {
    seedWatchlist([]);
    render(Navbar);
    const link = screen.getByRole("link", { name: "Watchlist, 0 saved" });
    expect(link.getAttribute("href")).toBe("/?watch=1");
    expect(link.textContent).toContain("0");
    expect(link.className).toContain("min-h-11");
  });

  it("count rises to N after hydration from storage (reload persistence)", () => {
    seedWatchlist(["trese::budjette tan", "babel::r f kuang"]);
    render(Navbar);
    const link = screen.getByRole("link", { name: "Watchlist, 2 saved" });
    expect(link.textContent).toContain("2");
  });

  it("count updates in place when a toggle saves or removes", async () => {
    seedWatchlist([]);
    const { fireEvent } = await import("@testing-library/svelte");
    render(Navbar);
    watchlist.toggle("trese::budjette tan");
    expect(await screen.findByRole("link", { name: "Watchlist, 1 saved" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("link", { name: "Watchlist, 1 saved" }));
    // Navigation is the anchor's own behavior; jsdom records no navigation,
    // and the store must be untouched by the click.
    expect(watchlist.count).toBe(1);
    watchlist.toggle("trese::budjette tan");
    expect(await screen.findByRole("link", { name: "Watchlist, 0 saved" })).toBeTruthy();
  });
});
