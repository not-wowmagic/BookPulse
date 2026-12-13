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
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
  });
});
