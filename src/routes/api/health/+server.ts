import healthHandler from "../../../../api/health.js";

// Served by the SvelteKit app instead of a standalone Vercel function: the
// handler in api/health.js is unchanged and still the only implementation.
export const prerender = false;

// Runtime note (098): the function used to declare `runtime: "edge"`. Mixed
// runtimes make adapter-vercel split the output into symlinked function
// bundles, which cannot be built on this Windows box (EPERM symlink, no
// Developer Mode) - so the route runs on the app's nodejs22.x function. Adding
// `export const config = { runtime: "edge" }` back is the whole change, but it
// should be done where a deployment can verify the split output. The handler
// still sends `x-bookpulse-runtime: edge`, which is now historical parity and
// not an accurate ops signal.
export const GET = () => healthHandler();
