import type { RequestEvent, RequestHandler } from "./$types";
import coverOverrideHandler from "../../../../../api/admin/cover-override.js";
import { createNodeRequest, createNodeResponse } from "$lib/server/node-handler";

// Same handler as the standalone Vercel function in api/admin/cover-override.js.
export const prerender = false;

const handle: RequestHandler = async (event: RequestEvent) => {
  const body = event.request.method === "POST" ? await event.request.text() : undefined;
  return coverOverrideHandler(createNodeRequest(event, body), createNodeResponse());
};

export const GET = handle;
export const POST = handle;
