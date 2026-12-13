import { describe, expect, it } from "vitest";
import { PLATFORM_CONFIG, PLATFORM_ORDER } from "./platform-config";

describe("platform config", () => {
  it("keeps the legacy labels, sublabels and stat columns per platform", () => {
    expect(PLATFORM_ORDER).toEqual(["booktokph", "phbookclub", "goodreads"]);
    expect(PLATFORM_CONFIG.booktokph).toMatchObject({
      label: "BookTokPH",
      sublabel: "Trending on TikTok Philippines",
      statLabel: "Mentions",
      statKey: "mentions",
      accentBg: "bg-signal",
      icon: "hash",
    });
    expect(PLATFORM_CONFIG.phbookclub).toMatchObject({
      label: "r/phbookclub",
      sublabel: "Trending on Reddit Philippines",
      statLabel: "Discussions",
      statKey: "mentions",
      accentBg: "bg-platform-reddit",
      icon: "message-circle",
    });
    expect(PLATFORM_CONFIG.goodreads).toMatchObject({
      label: "Goodreads",
      sublabel: "Trending on Goodreads Philippines",
      statLabel: "Reviews",
      statKey: "reviews",
      accentBg: "bg-platform-goodreads",
      icon: "book-open",
    });
  });

  it("formats stats exactly like legacy (K at 1000+, else string, 0 for falsy)", () => {
    const { formatStat } = PLATFORM_CONFIG.booktokph;
    expect(formatStat(51700)).toBe("51.7K");
    expect(formatStat(1000)).toBe("1.0K");
    expect(formatStat(999)).toBe("999");
    expect(formatStat(0)).toBe("0");
    expect(formatStat(undefined)).toBe("0");
    expect(formatStat("1200")).toBe("1200");
  });
});
