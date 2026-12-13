import { describe, expect, it } from "vitest";
import { spreadTimelineParts } from "./spread-timeline";

describe("spreadTimelineParts", () => {
  it("null/absent -> no timeline", () => {
    expect(spreadTimelineParts(null)).toEqual([]);
    expect(spreadTimelineParts(undefined)).toEqual([]);
    expect(spreadTimelineParts({})).toEqual([]);
  });

  it("single source -> no timeline (nothing to compare)", () => {
    expect(spreadTimelineParts({ reddit: "2026-08-20T00:00:00.000Z" })).toEqual([]);
  });

  it("two sources same capture -> Day 0 / Day 0, sorted by capture", () => {
    expect(
      spreadTimelineParts({
        goodreads: "2026-08-27T00:00:00.000Z",
        tiktok: "2026-08-27T00:00:00.000Z",
      }),
    ).toEqual(["Goodreads Day 0", "TikTok Day 0"]);
  });

  it("relative days from the earliest capture across sources", () => {
    expect(
      spreadTimelineParts({
        reddit: "2026-08-23T12:00:00.000Z",
        tiktok: "2026-08-20T00:00:00.000Z",
        goodreads: "2026-08-21T00:00:00.000Z",
      }),
    ).toEqual(["TikTok Day 0", "Goodreads Day 1", "Reddit Day 3"]);
  });

  it("invalid timestamps are dropped before the two-source check", () => {
    expect(spreadTimelineParts({ tiktok: "nope", reddit: "2026-08-20T00:00:00.000Z" })).toEqual([]);
  });
});
