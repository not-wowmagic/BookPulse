import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookDetailSkeleton from "./BookDetailSkeleton.svelte";

describe("BookDetailSkeleton", () => {
  it("135: announces loading and holds the detail layout slots", () => {
    const { container } = render(BookDetailSkeleton);
    expect(screen.getByRole("status").textContent).toContain("Loading book details");
    expect(container.querySelector(".w-\\[180px\\]")).toBeTruthy();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(3);
  });
});
