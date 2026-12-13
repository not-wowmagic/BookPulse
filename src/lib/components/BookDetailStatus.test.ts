import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import BookDetailStatus from "./BookDetailStatus.svelte";

describe("BookDetailStatus", () => {
  it("135: warming variant names the state and shows the API message", () => {
    render(BookDetailStatus, {
      props: { variant: "warming", message: "No published snapshot is available yet" },
    });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Snapshot warming");
    expect(screen.getByText(/No published snapshot/)).toBeTruthy();
    const link = screen.getByRole("link", { name: "Back to the board" });
    expect(link.getAttribute("href")).toBe("/");
    expect(link.className).toContain("min-h-11");
  });

  it("135: error variant is distinct from warming", () => {
    render(BookDetailStatus, { props: { variant: "error", message: "boom" } });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Something went wrong");
    expect(screen.getByText("boom")).toBeTruthy();
    expect(screen.queryByText(/Snapshot warming/)).toBeNull();
  });
});
