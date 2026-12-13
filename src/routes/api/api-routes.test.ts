import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { resetCachedEnvForTests } from "../../../backend/config/env.js";
import { GET as healthGet } from "./health/+server";
import { GET as trendingGet } from "./trending/+server";
import { GET as cronGet, POST as cronPost } from "./cron/ingest/+server";
import { GET as adminGet, POST as adminPost } from "./admin/cover-override/+server";

// The generated handler types are route-specific; these tests drive them with a
// minimal event, so one shared signature keeps the calls honest and typed.
type Delegate = (event: RequestEvent) => Response | Promise<Response>;
const healthRoute = healthGet as unknown as Delegate;
const trendingRoute = trendingGet as unknown as Delegate;
const cronGetRoute = cronGet as unknown as Delegate;
const cronPostRoute = cronPost as unknown as Delegate;
const adminGetRoute = adminGet as unknown as Delegate;
const adminPostRoute = adminPost as unknown as Delegate;

// The cutover's only new server seam: four +server delegates that hand the
// unchanged api/ handlers a RequestEvent. These tests call the route modules
// directly, so a broken shim fails here instead of in production.
const ENV_KEYS = [
  "BOOKPULSE_ENV",
  "BOOKPULSE_MODE",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CRON_SECRET",
  "ADMIN_EDIT_TOKEN",
  "PHT_TIMEZONE",
  "SWR_FRESH_SECONDS",
  "SWR_STALE_SECONDS",
];

function event(url: string, init?: RequestInit): RequestEvent {
  return { request: new Request(url, init), url: new URL(url) } as unknown as RequestEvent;
}

// Unreachable Supabase: the edge-style handlers must report the handler's own
// error shape, which is enough to prove they ran.
const BASE_URL = "http://localhost/api";

beforeEach(() => {
  resetCachedEnvForTests();
  process.env.BOOKPULSE_ENV = "development";
  process.env.BOOKPULSE_MODE = "demo";
  process.env.SUPABASE_URL = "http://127.0.0.1:9/";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test-key";
  process.env.CRON_SECRET = "route-test-cron-secret-000000000";
  process.env.ADMIN_EDIT_TOKEN = "route-test-admin-token-000000";
  process.env.PHT_TIMEZONE = "Asia/Manila";
});

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
  resetCachedEnvForTests();
});

describe("api route delegates", () => {
  it("cron: rejects a request without the shared secret", async () => {
    const response = await cronGetRoute(event(`${BASE_URL}/cron/ingest`));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  it("cron: rejects a wrong bearer token on POST", async () => {
    const response = await cronPostRoute(
      event(`${BASE_URL}/cron/ingest`, {
        method: "POST",
        headers: { authorization: "Bearer wrong-secret" },
      }),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  it("admin: rejects a request without the admin token", async () => {
    const response = await adminGetRoute(event(`${BASE_URL}/admin/cover-override?canonicalKey=x`));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  it("health: answers with the handler's JSON and cache headers", async () => {
    const response = await healthRoute(event(`${BASE_URL}/health`));
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    // The frozen handler still advertises its original runtime; a delegate
    // response carrying it proves the handler was entered.
    expect(response.headers.get("x-bookpulse-runtime")).toBe("edge");
    // The unreachable Supabase must surface as the handler's own catch branch,
    // not as a delegate failure to build the request.
    const body = await response.json();
    expect(body.status).toBe("error");
    expect(body.message).toMatch(/fetch|connect|ECONNREFUSED/i);
  });

  it("trending: answers with the handler's JSON and cache headers", async () => {
    const response = await trendingRoute(event(`${BASE_URL}/trending`));
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toContain("s-maxage=30");
    expect(response.headers.get("x-bookpulse-runtime")).toBe("edge");
    const body = await response.json();
    expect(body.status).toBe("error");
    expect(body.message).toMatch(/fetch|connect|ECONNREFUSED/i);
  });

  it("admin: reads and forwards a POST body before rejecting the token", async () => {
    const response = await adminPostRoute(
      event(`${BASE_URL}/admin/cover-override`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Trese", coverUrl: "https://example.com/trese.jpg" }),
      }),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });
});


