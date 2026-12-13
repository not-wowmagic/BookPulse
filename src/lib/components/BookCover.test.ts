import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookCover from "./BookCover.svelte";

describe("BookCover", () => {
  it("renders the title fallback when there is no cover", () => {
    render(BookCover, { props: { cover: null, title: "Fourth Wing", author: "Rebecca Yarros" } });
    expect(screen.getByText("Fourth Wing")).toBeTruthy();
    expect(screen.getByText("MISSING DATA")).toBeTruthy();
  });

  it("renders the cover image with dimensions and alt text when a cover exists", () => {
    render(BookCover, {
      props: { cover: "https://covers.openlibrary.org/b/id/1-M.jpg", title: "Trese", author: "Budjette Tan", size: 48 },
    });
    const img = screen.getByRole("img") as HTMLImageElement;
    expect(img.getAttribute("alt")).toBe("Trese by Budjette Tan");
    expect(img.getAttribute("width")).toBe("48");
    expect(img.getAttribute("height")).toBe("72");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(img.getAttribute("fetchpriority")).toBeNull();
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  it("loads eagerly with high priority only when asked (above-fold detail cover)", () => {
    render(BookCover, {
      props: {
        cover: "https://covers.openlibrary.org/b/id/1-M.jpg",
        title: "Trese",
        author: "Budjette Tan",
        size: 180,
        eager: true,
      },
    });
    const img = screen.getByRole("img") as HTMLImageElement;
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(img.getAttribute("fetchpriority")).toBe("high");
    expect(img.getAttribute("width")).toBe("180");
    expect(img.getAttribute("height")).toBe("270");
  });
});
