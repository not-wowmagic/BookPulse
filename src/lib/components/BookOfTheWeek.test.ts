import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookOfTheWeek from "./BookOfTheWeek.svelte";
import { normalizeTrendingResponse } from "$lib/trending-api";
import { loadDemoFixture } from "$lib/testing/fixture";

const normalized = normalizeTrendingResponse(loadDemoFixture());

describe("BookOfTheWeek", () => {
  it("134: the whole card is one real link to the top book detail page", () => {
    render(BookOfTheWeek, { props: { fullFeed: normalized.books } });
    const top = normalized.books[0];
    const link = screen.getByRole("link", {
      name: `View details for ${top.title} by ${top.author}`,
    });
    expect(link.getAttribute("href")).toBe(`/book/${encodeURIComponent(top.canonicalKey)}`);
    expect(link.querySelectorAll("a, button")).toHaveLength(0);
  });

  it("renders nothing on an empty feed", () => {
    const { container } = render(BookOfTheWeek, { props: { fullFeed: [] } });
    expect(container.textContent).toBe("");
  });
});
