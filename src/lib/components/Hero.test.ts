import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Hero from "./Hero.svelte";

describe("Hero", () => {
  it("154: waiting state names the missing snapshot in text and aria, never a synced time", () => {
    render(Hero, { props: { lastUpdated: null } });
    expect(screen.getByText(/Waiting for first snapshot/)).toBeTruthy();
    expect(screen.getByLabelText("Waiting for the first snapshot")).toBeTruthy();
    expect(screen.queryByText(/Last synced/)).toBeNull();
  });

  it("154: dated snapshot shows the PHT date, not a bare time of day", () => {
    render(Hero, { props: { lastUpdated: new Date("2026-12-13T00:00:00.000Z") } });
    expect(screen.getByText(/Latest snapshot: .*Dec 13/)).toBeTruthy();
    expect(screen.getByLabelText(/Latest snapshot at .*Dec 13.* Philippine time/)).toBeTruthy();
  });

  it("154: demo mode is labelled in the hero meta row", () => {
    render(Hero, { props: { lastUpdated: null, mode: "demo" } });
    expect(screen.getByText("Demo data")).toBeTruthy();
  });

  it("154: production mode carries no demo label", () => {
    render(Hero, { props: { lastUpdated: null, mode: "production" } });
    expect(screen.queryByText("Demo data")).toBeNull();
  });

  it("154: cadence and platform count derive from the store/config constants", () => {
    render(Hero, { props: { lastUpdated: null } });
    expect(screen.getByText("Auto-refresh: 60s")).toBeTruthy();
    expect(screen.getByText("3 platforms")).toBeTruthy();
    const cta = screen.getByRole("link", { name: /View the trending board/ });
    expect(cta.getAttribute("href")).toBe("#trending-board");
  });
});
