import trendingHandler from "../../../../api/trending.js";

// Served by the SvelteKit app instead of a standalone Vercel function: the
// handler in api/trending.js is unchanged and still the only implementation.
export const prerender = false;

// Runtime note (098): see src/routes/api/health/+server.ts - the function used
// to declare `runtime: "edge"`; it now runs on the app's nodejs22.x function,
// so its `x-bookpulse-runtime: edge` response header is parity, not triage data.
export const GET = () => trendingHandler();
