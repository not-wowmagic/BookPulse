// screenshots-phase12.mjs - Phase 12 five-width proof tour (151).
// Home states through the frozen fixture intercept: ok/demo, stale, warming,
// error, loading (delayed snapshot), empty-filter, search+filtered, and the
// seeded watchlist view. Detail states through the real SSR route: happy and
// 404 in demo mode, insufficient-history and warming against a fake Supabase
// REST. Every capture asserts no horizontal overflow and records the page
// height; the run writes artifacts/phase12-index.json (gitignored).
// Usage (after npm run build):
//   node scripts/screenshots-phase12.mjs [--label phase12] [--port 4199]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase12";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4199;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65500) {
  console.error("usage: node scripts/screenshots-phase12.mjs [--label <name>] [--port <1-65500>]");
  process.exit(2);
}
if (!existsSync(join(root, ".svelte-kit/output/client"))) {
  console.error("build output missing: run npm run build first");
  process.exit(2);
}
const baseURL = `http://127.0.0.1:${port}`;
const fixture = JSON.parse(
  readFileSync(join(root, "backend/tests/fixtures/trendingDemoResponse.json"), "utf8"),
);
const FOURTH_WING = "/book/fourth%20wing%3A%3Arebecca%20yarros";
const ABSENT = "/book/unknown%20book%3A%3Aunknown%20author";
const VIEWPORTS = [
  { name: "320x700", width: 320, height: 700, isMobile: true },
  { name: "390x844", width: 390, height: 844, isMobile: true },
  { name: "768x1024", width: 768, height: 1024, isMobile: false },
  { name: "1024x768", width: 1024, height: 768, isMobile: false },
  { name: "1440x900", width: 1440, height: 900, isMobile: false },
];
const SEEDED_KEYS = ["babel::r f kuang", "trese::budjette tan", "fourth wing::rebecca yarros"];
mkdirSync(join(root, "artifacts"), { recursive: true });
const index = [];

function startPreview(extraEnv) {
  const isWin = process.platform === "win32";
  const viteArgs = ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"];
  const child = spawn(isWin ? "cmd" : "npx", isWin ? ["/c", "npx", ...viteArgs] : viteArgs, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    detached: !isWin,
    env: { ...process.env, ...extraEnv },
  });
  child.stderrTail = "";
  child.stderr.on("data", (chunk) => {
    child.stderrTail = (child.stderrTail + chunk).slice(-2000);
  });
  child.stdoutTail = "";
  child.stdout.on("data", (chunk) => {
    child.stdoutTail = (child.stdoutTail + chunk).slice(-2000);
  });
  return child;
}

async function waitForServer(server, timeoutMs = 60000) {
  let serverExit = null;
  server.once("exit", (code) => {
    serverExit = code;
  });
  server.once("error", (err) => {
    serverExit = `spawn error: ${err.message}`;
  });
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (serverExit !== null) {
      throw new Error(
        `preview server died before ready (exit ${serverExit}); stderr: ${server.stderrTail || "(empty)"}`,
      );
    }
    // eslint-disable-next-line no-control-regex -- stripping ANSI color codes is the point
    const banner = server.stdoutTail.replace(/\x1b\[[0-9;]*m/g, "");
    if (/Local:\s+http/.test(banner)) {
      try {
        const res = await fetch(baseURL, { signal: AbortSignal.timeout(2000) });
        if (res.ok || res.status < 500) return;
      } catch {
        // banner printed but not accepting yet
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`preview server did not come up at ${baseURL}; stderr: ${server.stderrTail || "(empty)"}`);
}

async function killServer(server) {
  if (!server) return;
  if (process.platform === "win32") {
    try {
      execFileSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
    } catch {
      server.kill("SIGKILL");
    }
  } else {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
}

async function settle(page) {
  await page.waitForTimeout(1000);
  await page.evaluate(async () => {
    const step = () => window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step()) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1200);
}

async function measure(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    height: document.body.scrollHeight,
  }));
}

async function shot(page, scenario, viewportName, where) {
  const layout = await measure(page);
  if (layout.scrollWidth > layout.innerWidth + 1) {
    throw new Error(
      `horizontal overflow at ${where}: scrollWidth ${layout.scrollWidth} > innerWidth ${layout.innerWidth}`,
    );
  }
  const out = join(root, "artifacts", `${label}-${scenario}-${viewportName}.png`);
  await page.screenshot({ path: out, fullPage: true });
  index.push({ file: `artifacts/${label}-${scenario}-${viewportName}.png`, scenario, viewport: viewportName, ...layout });
  console.log(`wrote ${out} (h=${layout.height})`);
}

async function homeCapture(browser, viewport, scenario, path, routeSetup, seedKeys) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    deviceScaleFactor: 1,
  });
  await routeSetup(context);
  if (seedKeys) {
    await context.addInitScript((entries) => {
      localStorage.setItem("bp-watchlist-v1", JSON.stringify({ version: 1, entries }));
    }, seedKeys.map((canonicalKey, i) => ({
      canonicalKey,
      addedAt: `2026-12-0${i + 1}T00:00:00.000Z`,
    })));
  }
  const page = await context.newPage();
  if (scenario === "loading") {
    await page.goto(`${baseURL}${path}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(1500);
  } else {
    await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
    await settle(page);
  }
  await shot(page, scenario, viewport.name, `${scenario}-${viewport.name}`);
  await context.close();
}

const fulfill = (status, body) => async (context) => {
  await context.route("**/api/trending", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }),
  );
};

const HOME_SCENARIOS = [
  ["demo-ok", "/", fulfill(200, fixture), null],
  ["stale", "/", fulfill(200, { ...fixture, status: "stale", mode: "production" }), null],
  ["warming", "/", fulfill(503, { status: "warming", mode: "production", books: [] }), null],
  ["error", "/", fulfill(500, { status: "error", message: "Trending API returned 500 (simulated outage)" }), null],
  ["loading", "/", async (context) => {
    await context.route("**/api/trending", async (route) => {
      await new Promise((r) => setTimeout(r, 4000));
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) });
    });
  }, null],
  ["empty-filter", "/?q=zzzznotabook", fulfill(200, fixture), null],
  ["filtered", "/?q=yarros&sort=mentions&src=goodreads", fulfill(200, fixture), null],
  ["watchlist", "/?watch=1", fulfill(200, fixture), SEEDED_KEYS],
];

async function detailCapture(browser, viewport, scenario, path) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  await shot(page, scenario, viewport.name, `${scenario}-${viewport.name}`);
  await context.close();
}

// Fake Supabase REST: read_models carries the fixture books (or stays empty
// for the warming scenario), source_mentions is empty (insufficient history).
function startFakeRest(fakePort, withSnapshot) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    res.setHeader("content-type", "application/json");
    if (url.pathname.endsWith("/read_models")) {
      res.end(
        withSnapshot
          ? JSON.stringify([{
              payload: {
                status: "ok",
                mode: "production",
                generatedAtUtc: "2026-12-13T00:00:00.000Z",
                books: fixture.books,
              },
              updated_at: "2026-12-13T00:00:00.000Z",
            }])
          : "[]",
      );
      return;
    }
    if (url.pathname.endsWith("/source_mentions")) {
      res.setHeader("content-range", "0-0/0");
      res.end("[]");
      return;
    }
    res.statusCode = 404;
    res.end("{}");
  });
  return new Promise((resolve) => {
    server.listen(fakePort, "127.0.0.1", () => resolve(server));
  });
}

const DEMO_ENV = {
  BOOKPULSE_MODE: "demo",
  ALLOW_DEMO_SOURCES: "true",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "screenshot-fake-service-role-key",
  SUPABASE_ANON_KEY: "screenshot-fake-anon-key",
  CRON_SECRET: "screenshot-fake-cron-secret-0123456789",
};

let browser;
let fakeRest;
try {
  browser = await chromium.launch();

  // Home states: plain preview, every payload through the browser intercept.
  let server = startPreview({});
  try {
    await waitForServer(server);
    for (const [scenario, path, routeSetup, seedKeys] of HOME_SCENARIOS) {
      for (const vp of VIEWPORTS) {
        await homeCapture(browser, vp, scenario, path, routeSetup, seedKeys);
      }
    }
  } finally {
    await killServer(server);
  }

  // Detail happy + 404 in demo mode (real SSR route, fixture handler).
  server = startPreview(DEMO_ENV);
  try {
    await waitForServer(server);
    for (const vp of VIEWPORTS) {
      await detailCapture(browser, vp, "detail-happy", FOURTH_WING);
      await detailCapture(browser, vp, "detail-notfound", ABSENT);
    }
  } finally {
    await killServer(server);
  }

  // Detail insufficient-history: production handler, snapshot present, no captures.
  const fakePort = port + 7;
  fakeRest = await startFakeRest(fakePort, true);
  server = startPreview({
    BOOKPULSE_MODE: "production",
    SUPABASE_URL: `http://127.0.0.1:${fakePort}`,
    SUPABASE_SERVICE_ROLE_KEY: "screenshot-fake-service-role-key",
    SUPABASE_ANON_KEY: "screenshot-fake-anon-key",
    CRON_SECRET: "screenshot-fake-cron-secret-0123456789",
    ALLOW_DEMO_SOURCES: "false",
  });
  try {
    await waitForServer(server);
    for (const vp of VIEWPORTS) {
      await detailCapture(browser, vp, "detail-insufficient", FOURTH_WING);
    }
  } finally {
    await killServer(server);
  }
  fakeRest.close();
  fakeRest = null;

  // Detail warming: production handler, no published snapshot (503 in page).
  fakeRest = await startFakeRest(fakePort, false);
  server = startPreview({
    BOOKPULSE_MODE: "production",
    SUPABASE_URL: `http://127.0.0.1:${fakePort}`,
    SUPABASE_SERVICE_ROLE_KEY: "screenshot-fake-service-role-key",
    SUPABASE_ANON_KEY: "screenshot-fake-anon-key",
    CRON_SECRET: "screenshot-fake-cron-secret-0123456789",
    ALLOW_DEMO_SOURCES: "false",
  });
  try {
    await waitForServer(server);
    for (const vp of VIEWPORTS) {
      await detailCapture(browser, vp, "detail-warming", FOURTH_WING);
    }
  } finally {
    await killServer(server);
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  if (fakeRest) fakeRest.close();
}
const indexName =
  label === "phase12" ? "phase12-index.json" : `phase12-index-${label.replace(/^phase12-/, "")}.json`;
writeFileSync(join(root, "artifacts", indexName), JSON.stringify(index, null, 2));
console.log(`index: ${index.length} captures, all within viewport width`);
process.exit(0);
