import { afterEach, describe, expect, it, vi } from "vitest";

// Legacy Reveal.test.jsx contract, ported to the Svelte action:
//  visible with no IntersectionObserver, arms then reveals and disconnects,
//  and never arms under prefers-reduced-motion.
type IOCallback = (entries: { isIntersecting: boolean }[]) => void;

function installObserver() {
  const instance = {
    callback: null as IOCallback | null,
    observed: 0,
    disconnected: 0,
  };
  class FakeObserver {
    constructor(cb: IOCallback) {
      instance.callback = cb;
    }
    observe() {
      instance.observed += 1;
    }
    disconnect() {
      instance.disconnected += 1;
    }
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  return instance;
}

function makeNode() {
  return document.createElement("div");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("reveal action", () => {
  it("stays visible with no IntersectionObserver", async () => {
    // Legacy test deletes the global; an undefined-valued property would still
    // pass the `in window` check, same guard as legacy Reveal.
    // @ts-expect-error -- removing a browser global for the no-IO case
    delete globalThis.IntersectionObserver;
    const { reveal } = await import("./reveal-action");
    const node = makeNode();
    reveal(node, {});
    expect(node.className).toBe("");
    expect(node.style.getPropertyValue("--reveal-y")).toBe("");
  });

  it("arms, reveals on intersection, disconnects, then drops the classes", async () => {
    vi.useFakeTimers();
    const observer = installObserver();
    const { reveal } = await import("./reveal-action");
    const node = makeNode();
    reveal(node, { delay: 80, y: 30, duration: 600 });

    expect(node.classList.contains("reveal")).toBe(true);
    expect(node.classList.contains("reveal-armed")).toBe(true);
    expect(node.style.getPropertyValue("--reveal-y")).toBe("30px");
    expect(node.style.getPropertyValue("--reveal-delay")).toBe("80ms");
    expect(observer.observed).toBe(1);

    observer.callback?.([{ isIntersecting: true }]);
    expect(node.classList.contains("reveal-revealed")).toBe(true);
    expect(node.classList.contains("reveal-armed")).toBe(false);
    expect(observer.disconnected).toBe(1);

    vi.advanceTimersByTime(80 + 600 + 120);
    expect(node.classList.contains("reveal")).toBe(false);
    expect(node.classList.contains("reveal-revealed")).toBe(false);
    expect(node.style.getPropertyValue("--reveal-y")).toBe("");
  });

  it("never arms under prefers-reduced-motion", async () => {
    const observer = installObserver();
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal("matchMedia", matchMedia);
    const { reveal } = await import("./reveal-action");
    const node = makeNode();
    reveal(node, {});
    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(node.className).toBe("");
    expect(observer.observed).toBe(0);
  });
});
