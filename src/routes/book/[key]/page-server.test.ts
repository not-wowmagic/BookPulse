import { describe, expect, it, vi } from "vitest";
import type { BookDetailPageData } from "$lib/book-detail-types";
import { load } from "./+page.server";

// Event stub: load only reads params.key, url.searchParams and fetch.
function event(key: string, search = "", fetchImpl: typeof fetch) {
  return {
    params: { key },
    url: new URL(`http://localhost/book/x${search}`),
    fetch: fetchImpl,
  } as never;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("book detail server load", () => {
  it("passes the canonicalKey verbatim and defaults days to the API 30", async () => {
    const fetchFn = vi.fn(async (..._args: unknown[]) => jsonResponse(200, { book: { title: "Trese" } }));
    const result = await load(event("trese::budjette tan", "", fetchFn as never));
    const calledUrl = String(fetchFn.mock.calls[0][0]);
    expect(calledUrl).toContain("key=trese%3A%3Abudjette+tan");
    expect(calledUrl).not.toContain("days=");
    expect((result as unknown as BookDetailPageData).kind).toBe("ok");
  });

  it("clamps an all-digits ?days= into 7..30 and omits non-numeric values", async () => {
    const fetchFn = vi.fn(async (..._args: unknown[]) => jsonResponse(200, { book: { title: "Trese" } }));
    await load(event("trese::budjette tan", "?days=99", fetchFn as never));
    expect(String(fetchFn.mock.calls[0][0])).toContain("days=30");
    await load(event("trese::budjette tan", "?days=abc", fetchFn as never));
    expect(String(fetchFn.mock.calls[1][0])).not.toContain("days=");
    await load(event("trese::budjette tan", "?days=3", fetchFn as never));
    expect(String(fetchFn.mock.calls[2][0])).toContain("days=7");
  });

  it("throws the API message on 404 so +error owns the not-found state", async () => {
    const fetchFn = vi.fn(async (..._args: unknown[]) =>
      jsonResponse(404, { status: "error", code: "book_not_found", message: "No book found" }),
    );
    await expect(load(event("missing::someone", "", fetchFn as never))).rejects.toMatchObject({
      status: 404,
    });
  });

  it("returns a warming kind on 503 instead of throwing", async () => {
    const fetchFn = vi.fn(async (..._args: unknown[]) =>
      jsonResponse(503, { status: "warming", code: "snapshot_warming", message: "warming up" }),
    );
    const result = await load(event("trese::budjette tan", "", fetchFn as never));
    expect(result).toEqual({ kind: "warming", message: "warming up" });
  });

  it("returns an error kind on 500", async () => {
    const fetchFn = vi.fn(async (..._args: unknown[]) =>
      jsonResponse(500, { status: "error", code: "internal_error", message: "boom" }),
    );
    const result = await load(event("trese::budjette tan", "", fetchFn as never));
    expect(result).toEqual({ kind: "error", message: "boom" });
  });
});
