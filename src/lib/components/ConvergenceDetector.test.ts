import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import ConvergenceDetector from "./ConvergenceDetector.svelte";
import { normalizeTrendingResponse } from "$lib/trending-api";
import { loadDemoFixture } from "$lib/testing/fixture";

const normalized = normalizeTrendingResponse(loadDemoFixture());

describe("ConvergenceDetector", () => {
  it("renders nothing when no book is convergent", () => {
    render(ConvergenceDetector, {
      props: { fullFeed: normalized.books.filter((book) => !book.isConvergent) },
    });
    expect(screen.queryByRole("region", { name: "Cross-platform convergence" })).toBeNull();
  });

  it("renders one card per convergent book with its platform count", () => {
    render(ConvergenceDetector, { props: { fullFeed: normalized.books } });
    expect(screen.getByRole("region", { name: "Cross-platform convergence" })).toBeTruthy();
    expect(screen.getByText("Cross-Platform Convergence")).toBeTruthy();
    expect(screen.getByText("Books on 2+ platforms in the current snapshot")).toBeTruthy();
    // Fourth Wing is the only convergent book in the frozen fixture; its title
    // shows in the card heading and again in the cover-fallback poster.
    expect(screen.getAllByText(/Fourth Wing/).length).toBeGreaterThan(0);
    expect(screen.getByText("2 PLATFORMS")).toBeTruthy();
    // Platform badges use display labels, not raw source keys.
    expect(screen.getByText("BookTokPH")).toBeTruthy();
    expect(screen.getByText("Goodreads")).toBeTruthy();
  });

  it("134: each convergence card is one real link to its book detail page", () => {
    render(ConvergenceDetector, { props: { fullFeed: normalized.books } });
    const links = screen.getAllByRole("link", { name: /View details for Fourth Wing by Rebecca Yarros/ });
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/book/fourth%20wing%3A%3Arebecca%20yarros");
    // No nested interactive traps inside the card link.
    expect(links[0].querySelectorAll("a, button")).toHaveLength(0);
  });

  it("caps the grid at six cards, sorted by platform count then score", () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      ...normalized.books[0],
      id: `book-${index}`,
      canonicalKey: `book-${index}`,
      title: `Book ${index}`,
      platformCount: index % 3 === 0 ? 3 : 2,
      isConvergent: true,
    }));
    render(ConvergenceDetector, { props: { fullFeed: many } });
    const badges = screen.getAllByText(/\d PLATFORMS/);
    expect(badges).toHaveLength(6);
    expect(badges[0].textContent).toContain("3 PLATFORMS");
  });
});
