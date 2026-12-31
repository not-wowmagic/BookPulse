import type { RequestEvent, RequestHandler } from "./$types";
import ingestCronHandler from "../../../../../api/cron/ingest.js";
import { createNodeRequest, createNodeResponse } from "$lib/server/node-handler";

// Same handler as the standalone Vercel function in api/cron/ingest.js, still
// triggered by the daily cron entry (0 22 * * * UTC) in vercel.json.
export const prerender = false;

const handle: RequestHandler = async (event: RequestEvent) =>
  ingestCronHandler(createNodeRequest(event), createNodeResponse());

export const GET = handle;
export const POST = handle;
