import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { TrendingEnvelope } from "../trending-types";

/**
 * Loads the frozen /api/trending demo response (commit 005) from its single
 * canonical path, walking up from the app dir so tests run from apps/web or
 * the repo root. No copy is kept in apps/web.
 */
export function loadDemoFixture(): TrendingEnvelope {
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    const candidate = join(dir, "backend", "tests", "fixtures", "trendingDemoResponse.json");
    if (existsSync(candidate)) return JSON.parse(readFileSync(candidate, "utf8")) as TrendingEnvelope;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`frozen trending fixture not found from ${process.cwd()}`);
}
