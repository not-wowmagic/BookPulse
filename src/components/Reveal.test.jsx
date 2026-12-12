import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Reveal from "./Reveal";

afterEach(() => {
  delete globalThis.IntersectionObserver;
  vi.restoreAllMocks();
});

describe("Reveal", () => {
  it("renders children visible by default when IntersectionObserver is missing", () => {
    render(<Reveal><p>rankings</p></Reveal>);
    expect(screen.getByText("rankings")).toBeTruthy();
    expect(screen.getByText("rankings").parentElement.className).not.toContain("reveal-armed");
  });

  it("arms then reveals on intersection and disconnects", () => {
    let callback;
    let disconnected = false;
    globalThis.IntersectionObserver = class {
      constructor(cb) { callback = cb; }
      observe() {}
      disconnect() { disconnected = true; }
    };
    render(<Reveal y={30}><span>card</span></Reveal>);
    const el = screen.getByText("card").parentElement;
    expect(el.className).toContain("reveal-armed");
    act(() => callback([{ isIntersecting: true }]));
    expect(el.className).toContain("reveal-revealed");
    expect(disconnected).toBe(true);
  });

  it("does not arm when the user prefers reduced motion", () => {
    globalThis.IntersectionObserver = class {
      observe() { throw new Error("must not observe"); }
      disconnect() {}
    };
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true });
    render(<Reveal><span>calm</span></Reveal>);
    expect(screen.getByText("calm").parentElement.className).not.toContain("reveal-armed");
  });
});
