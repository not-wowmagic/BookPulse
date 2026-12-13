import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import BoardFilterBar from "./BoardFilterBar.svelte";
import { DEFAULT_BOARD_FILTERS, type BoardFilters } from "$lib/board-filters";

function renderBar(
  overrides: Partial<BoardFilters> = {},
  callbacks: {
    onSearchChange?: (q: string) => void;
    onSortChange?: (sort: string) => void;
  } = {},
) {
  const onSearchChange = vi.fn<(q: string) => void>(callbacks.onSearchChange);
  const onSortChange = vi.fn<(sort: string) => void>(callbacks.onSortChange);
  const view = render(BoardFilterBar, {
    props: {
      filters: { ...DEFAULT_BOARD_FILTERS, ...overrides },
      onSearchChange,
      onSortChange,
    },
  });
  return { ...view, onSearchChange, onSortChange };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("BoardFilterBar search (137)", () => {
  it("debounces typed search by 250ms and reports the latest value only", async () => {
    vi.useFakeTimers();
    const { onSearchChange } = renderBar();
    const input = screen.getByLabelText("Search title or author");
    await fireEvent.input(input, { target: { value: "four" } });
    await fireEvent.input(input, { target: { value: "fourth" } });
    expect(onSearchChange).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(249);
    expect(onSearchChange).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onSearchChange).toHaveBeenCalledTimes(1);
    expect(onSearchChange).toHaveBeenCalledWith("fourth");
  });

  it("shows the current URL query in the input and a clear button only when non-empty", () => {
    renderBar({ q: "trese" });
    const input = screen.getByLabelText("Search title or author") as HTMLInputElement;
    expect(input.value).toBe("trese");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeTruthy();
  });

  it("clear search reports empty immediately without waiting for the debounce", async () => {
    vi.useFakeTimers();
    const { onSearchChange } = renderBar({ q: "trese" });
    await fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onSearchChange).toHaveBeenCalledTimes(1);
    expect(onSearchChange).toHaveBeenCalledWith("");
    await vi.advanceTimersByTimeAsync(1000);
    expect(onSearchChange).toHaveBeenCalledTimes(1);
    const input = screen.getByLabelText("Search title or author") as HTMLInputElement;
    expect(input.value).toBe("");
  });

  it("138: sort select lists the five orders, reflects the URL sort, and reports changes", async () => {
    const { onSortChange } = renderBar({ sort: "mentions" });
    const select = screen.getByLabelText("Sort boards by") as HTMLSelectElement;
    expect(select.value).toBe("mentions");
    expect([...select.options].map((o) => o.value)).toEqual([
      "board",
      "score",
      "mentions",
      "momentum",
      "recent",
    ]);
    expect(select.className).toContain("min-h-11");
    await fireEvent.change(select, { target: { value: "momentum" } });
    expect(onSortChange).toHaveBeenCalledTimes(1);
    expect(onSortChange).toHaveBeenCalledWith("momentum");
  });

  it("input and clear button are at least 44px targets", () => {
    renderBar({ q: "x" });
    const input = screen.getByLabelText("Search title or author");
    expect(input.className).toContain("min-h-11");
    expect(screen.getByRole("button", { name: "Clear search" }).className).toContain("min-h-11");
  });
});
