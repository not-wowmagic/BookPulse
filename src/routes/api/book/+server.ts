import type { RequestEvent } from "@sveltejs/kit";
import bookHandler from "../../../../api/book.js";

// Served by the SvelteKit app instead of a standalone Vercel function: the
// handler in api/book.js is unchanged and still the only implementation.
export const prerender = false;

// Runtime note (098): see src/routes/api/health/+server.ts - the function used
// to declare `runtime: "edge"`; it now runs on the app's nodejs22.x function,
// so its `x-bookpulse-runtime: edge` response header is parity, not triage data.
export const GET = (event: RequestEvent) => bookHandler(event.request);
