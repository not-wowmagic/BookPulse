import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import BoardFilterBar from "./BoardFilterBar.svelte";
import { DEFAULT_BOARD_FILTERS, type BoardFilters } from "$lib/board-filters";

function renderBar(
  overrides: Partial<BoardFilters> = {},
  callbacks: {
    onSearchChange?: (q: string) => void;
    onSortChange?: (sort: string) => void;
    onToggleSource?: (key: string) => void;
    onGenreChange?: (genre: string | null) => void;
    onClearFilters?: () => void;
  } = {},
  genres: string[] = [],
) {
  const onSearchChange = vi.fn<(q: string) => void>(callbacks.onSearchChange);
  const onSortChange = vi.fn<(sort: string) => void>(callbacks.onSortChange);
  const onToggleSource = vi.fn<(key: string) => void>(callbacks.onToggleSource);
  const onGenreChange = vi.fn<(genre: string | null) => void>(callbacks.onGenreChange);
  const onClearFilters = vi.fn<() => void>(callbacks.onClearFilters);
  const view = render(BoardFilterBar, {
    props: {
      filters: { ...DEFAULT_BOARD_FILTERS, ...overrides },
      platformCounts: { booktokph: 4, phbookclub: 4, goodreads: 4 },
      genres,
      onSearchChange,
      onSortChange,
      onToggleSource,
      onGenreChange,
      onClearFilters,
      shownCount: 2,
      totalCount: 11,
    },
  });
  return { ...view, onSearchChange, onSortChange, onToggleSource, onGenreChange, onClearFilters };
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

  it("139: platform chips show counts, pressed state follows ?src=, and clicks toggle one platform", async () => {
    const { onToggleSource } = renderBar({ sources: ["goodreads"] });
    const tiktok = screen.getByRole("button", { name: "Show only BookTokPH" });
    const reddit = screen.getByRole("button", { name: "Show only r/phbookclub" });
    // Pressed chips name the removal action, not the selection (sol-loop S4).
    const goodreads = screen.getByRole("button", { name: "Remove Goodreads" });
    expect(tiktok.getAttribute("aria-pressed")).toBe("false");
    expect(goodreads.getAttribute("aria-pressed")).toBe("true");
    expect(tiktok.textContent).toContain("(4)");
    expect(tiktok.className).toContain("min-h-11");
    await fireEvent.click(tiktok);
    expect(onToggleSource).toHaveBeenCalledWith("booktokph");
    await fireEvent.click(goodreads);
    expect(onToggleSource).toHaveBeenCalledWith("goodreads");
    expect(reddit).toBeTruthy();
    expect(screen.getByText("Selected platforms only.")).toBeTruthy();
  });

  it("140: genre select is hidden without feed genres, lists derived genres, reports null for all", async () => {
    const hidden = renderBar();
    expect(screen.queryByLabelText("Genre")).toBeNull();
    hidden.unmount();

    const { onGenreChange } = renderBar({ genre: "Fantasy fiction" }, {}, [
      "Fantasy fiction",
      "Romance",
    ]);
    const select = screen.getByLabelText("Genre") as HTMLSelectElement;
    expect(select.value).toBe("Fantasy fiction");
    expect([...select.options].map((o) => o.value)).toEqual(["", "Fantasy fiction", "Romance"]);
    await fireEvent.change(select, { target: { value: "Romance" } });
    expect(onGenreChange).toHaveBeenCalledWith("Romance");
    await fireEvent.change(select, { target: { value: "" } });
    expect(onGenreChange).toHaveBeenCalledWith(null);
  });

  it("141: clear-all appears only with active filters, reports once, and the count line is tabular", async () => {
    const idle = renderBar();
    expect(screen.queryByRole("button", { name: "Clear all filters" })).toBeNull();
    idle.unmount();

    const clear = vi.fn();
    renderBar(
      { q: "fourth", sort: "recent", sources: ["goodreads"], genre: "Fantasy" },
      { onClearFilters: clear },
    );
    expect(screen.getByText("Showing 2 of 11 titles.").className).toContain("tabular-nums");
    const button = screen.getByRole("button", { name: "Clear all filters" });
    expect(button.className).toContain("min-h-11");
    await fireEvent.click(button);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it("143: a re-render with the same URL query (60s poll) does not reset the typed draft", async () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn<(q: string) => void>();
    const view = render(BoardFilterBar, {
      props: { filters: { ...DEFAULT_BOARD_FILTERS, q: "four" }, onSearchChange },
    });
    const input = screen.getByLabelText("Search title or author") as HTMLInputElement;
    await fireEvent.input(input, { target: { value: "fourth" } });
    // Poll refresh: parent re-renders with a fresh filters object parsed from
    // the same URL (q still "four", debounce has not fired).
    await view.rerender({ filters: { ...DEFAULT_BOARD_FILTERS, q: "four" }, onSearchChange });
    expect(input.value).toBe("fourth");
    await vi.advanceTimersByTimeAsync(250);
    expect(onSearchChange).toHaveBeenCalledWith("fourth");
    // External URL change (back button to ?q=trese) re-syncs the draft.
    await view.rerender({ filters: { ...DEFAULT_BOARD_FILTERS, q: "trese" }, onSearchChange });
    expect(input.value).toBe("trese");
  });

  it("S1: the canonical URL echo of a sent search does not eat the trailing space from the draft", async () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn<(q: string) => void>();
    const view = render(BoardFilterBar, {
      props: { filters: { ...DEFAULT_BOARD_FILTERS }, onSearchChange },
    });
    const input = screen.getByLabelText("Search title or author") as HTMLInputElement;
    await fireEvent.input(input, { target: { value: "fourth " } });
    await vi.advanceTimersByTimeAsync(250);
    expect(onSearchChange).toHaveBeenCalledWith("fourth ");
    // URL round-trip canonicalizes to "fourth"; that echo must not rewrite the draft.
    await view.rerender({ filters: { ...DEFAULT_BOARD_FILTERS, q: "fourth" }, onSearchChange });
    expect(input.value).toBe("fourth ");
    await fireEvent.input(input, { target: { value: `${input.value}wing` } });
    await vi.advanceTimersByTimeAsync(250);
    expect(onSearchChange).toHaveBeenLastCalledWith("fourth wing");
  });

  it("S2: an external clear cancels a pending debounce instead of resurrecting the search", async () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn<(q: string) => void>();
    const view = render(BoardFilterBar, {
      props: { filters: { ...DEFAULT_BOARD_FILTERS, q: "trese" }, onSearchChange },
    });
    const input = screen.getByLabelText("Search title or author") as HTMLInputElement;
    await fireEvent.input(input, { target: { value: "tresex" } });
    // Clear-all lands before the 250ms debounce fires.
    await view.rerender({ filters: { ...DEFAULT_BOARD_FILTERS }, onSearchChange });
    expect(input.value).toBe("");
    await vi.advanceTimersByTimeAsync(1000);
    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it("S3: a case-variant URL genre reuses the canonical feed label, no duplicate option", () => {
    renderBar({ genre: "fantasy fiction" }, {}, ["Fantasy fiction", "Romance"]);
    const select = screen.getByLabelText("Genre") as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(["", "Fantasy fiction", "Romance"]);
    expect(select.value).toBe("Fantasy fiction");
  });

  it("147/149: watchlist pill shows saved count, pressed state follows ?watch=, clicks report the next state", async () => {
    const onToggleWatch = vi.fn<(watch: boolean) => void>();
    const idle = render(BoardFilterBar, {
      props: {
        filters: { ...DEFAULT_BOARD_FILTERS, watch: false },
        onToggleWatch,
        watchCount: 0,
      },
    });
    const offButton = screen.getByRole("button", { name: "Show only your watchlist, 0 saved" });
    expect(offButton.getAttribute("aria-pressed")).toBe("false");
    expect(offButton.textContent).toContain("Watchlist only");
    expect(offButton.textContent).toContain("(0)");
    expect(offButton.className).toContain("min-h-11");
    await fireEvent.click(offButton);
    expect(onToggleWatch).toHaveBeenCalledWith(true);
    idle.unmount();

    render(BoardFilterBar, {
      props: {
        filters: { ...DEFAULT_BOARD_FILTERS, watch: true },
        onToggleWatch,
        watchCount: 3,
      },
    });
    const onButton = screen.getByRole("button", { name: "Show all titles, 3 saved" });
    expect(onButton.getAttribute("aria-pressed")).toBe("true");
    expect(onButton.textContent).toContain("(3)");
    expect(screen.getByText("Bookmark a title to save it here. Saved titles stay on this device.")).toBeTruthy();
    await fireEvent.click(onButton);
    expect(onToggleWatch).toHaveBeenLastCalledWith(false);
  });

  it("input and clear button are at least 44px targets", () => {
    renderBar({ q: "x" });
    const input = screen.getByLabelText("Search title or author");
    expect(input.className).toContain("min-h-11");
    expect(screen.getByRole("button", { name: "Clear search" }).className).toContain("min-h-11");
  });
});
