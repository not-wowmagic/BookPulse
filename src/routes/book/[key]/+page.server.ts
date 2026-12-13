import { error } from "@sveltejs/kit";
import type { BookDetailPageData, BookDetailResponse } from "$lib/book-detail-types";
import type { PageServerLoad } from "./$types";

// Dynamic route: the key is only known at request time, so this route opts out
// of the layout prerender (home stays prerendered). Server load mirrors the
// home client-poll pattern's endpoint contract but renders OG/meta and the
// 404 status on the server; the browser never refetches /api/book.
export const prerender = false;

// Days: an all-digits ?days= is clamped to the API window (7..30); anything
// else is omitted so the API default (30) applies. Direct API callers still
// get the frozen 400 for non-integer days; the UI just never sends one.
function clampDaysParam(raw: string | null): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  return Math.min(30, Math.max(7, Number.parseInt(raw, 10)));
}

export const load: PageServerLoad = async ({ params, url, fetch }): Promise<BookDetailPageData> => {
  const key = params.key;
  const query = new URLSearchParams({ key });
  const days = clampDaysParam(url.searchParams.get("days"));
  if (days !== null) query.set("days", String(days));

  const response = await fetch(`/api/book?${query.toString()}`, {
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json().catch(() => null)) as
    | (BookDetailResponse & { message?: string })
    | null;
  const message =
    typeof payload?.message === "string" && payload.message
      ? payload.message
      : "BookPulse could not load this book right now.";

  if (response.status === 503) {
    return { kind: "warming", message };
  }
  if (response.status === 400 || response.status === 404) {
    error(response.status, message);
  }
  if (!response.ok || !payload?.book) {
    return { kind: "error", message };
  }
  return { kind: "ok", payload };
};
