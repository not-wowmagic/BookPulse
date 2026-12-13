import type { RequestEvent } from "@sveltejs/kit";

/**
 * Minimal Node request shape for the unchanged Vercel-style handlers under
 * api/. They read `method`, `headers`, `query` and (admin) `body`; nothing
 * else. Keeping this shim here means api/*.js stays the single implementation.
 */
export type NodeRequestShim = {
  method: string;
  headers: Record<string, string>;
  query: Record<string, string>;
  body?: unknown;
};

export function createNodeRequest(event: RequestEvent, body?: unknown): NodeRequestShim {
  const headers: Record<string, string> = {};
  event.request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const query: Record<string, string> = {};
  event.url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  return { method: event.request.method, headers, query, body };
}

/** `res.status(...).json(...)` / `res.setHeader(...)` from the Vercel helpers. */
export function createNodeResponse() {
  let statusCode = 200;
  const headers = new Headers({ "content-type": "application/json; charset=utf-8" });

  const res = {
    setHeader(name: string, value: string) {
      headers.set(name, value);
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(value: unknown): Response {
      return new Response(JSON.stringify(value), { status: statusCode, headers });
    },
  };

  return res;
}
