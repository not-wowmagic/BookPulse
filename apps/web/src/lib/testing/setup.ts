import { cleanup } from "@testing-library/svelte";
import { afterEach } from "vitest";

// Component tests share one jsdom document; unmount after each test so
// queries never see another test's tree (RTL auto-cleanup needs globals).
afterEach(() => {
  cleanup();
});
