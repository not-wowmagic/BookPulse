import { describe, expect, it } from "vitest";
import { bookHref, sourceDisplayLabel } from "./book-detail-types";

describe("bookHref", () => {
  it("encodes the canonicalKey verbatim into one path segment", () => {
    const href = bookHref("fourth wing::rebecca yarros");
    expect(href).toBe("/book/fourth%20wing%3A%3Arebecca%20yarros");
    expect(decodeURIComponent(href.slice("/book/".length))).toBe("fourth wing::rebecca yarros");
  });

  it("never emits a raw hash or query delimiter from key text", () => {
    const href = bookHref("a b::c d");
    expect(href).not.toContain("#");
    expect(href).not.toContain("?");
    expect(href).not.toContain(" ");
  });
});

describe("sourceDisplayLabel", () => {
  it("maps the three tracked sources to home board labels", () => {
    expect(sourceDisplayLabel("tiktok")).toBe("BookTokPH");
    expect(sourceDisplayLabel("reddit")).toBe("r/phbookclub");
    expect(sourceDisplayLabel("goodreads")).toBe("Goodreads");
  });

  it("passes unknown sources through unchanged", () => {
    expect(sourceDisplayLabel("nyt")).toBe("nyt");
  });
});
