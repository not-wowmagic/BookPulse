// screenshots-detail.mjs - Phase 9 detail-route captures (136).
// Two scenarios through the real SSR route:
//  A) demo mode preview: /api/book serves the frozen fixture book + labeled
//     synthetic ramp (happy), and a valid-but-absent key (404 via +error).
//  B) production mode preview against a fake Supabase REST in this script:
//     the read_models row carries the fixture books, source_mentions answers
//     empty, so the handler returns insufficient_history (honest empty state).
// Home row-press evidence uses the frozen /api/trending browser intercept.
// Usage: npm run build && node scripts/screenshots-detail.mjs [--label phase9-detail] [--port 4199]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase9-detail";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4199;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65500) {
  console.error("usage: node scripts/screenshots-detail.mjs [--label <name>] [--port <1-65500>]");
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
  { name: "1440x900", width: 1440, height: 900, isMobile: false },
  { name: "390x844", width: 390, height: 844, isMobile: true },
];
mkdirSync(join(root, "artifacts"), { recursive: true });

function startPreview(extraEnv) {
  const isWin = process.platform === "win32";
  const viteArgs = ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"];
  const [cmd, cmdArgs] = isWin ? ["cmd", ["/c", "npx", ...viteArgs]] : ["npx", viteArgs];
  const child = spawn(cmd, cmdArgs, {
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
      throw new Error(`preview server died before ready (exit ${serverExit}); stderr: ${server.stderrTail || "(empty)"}`);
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
  await page.waitForTimeout(1200);
  // Walk the page so every Reveal arms and reveals, then return to the top.
  await page.evaluate(async () => {
    const step = () => window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step()) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 350));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
}

async function checkNoHScroll(page, where) {
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (layout.scrollWidth > layout.innerWidth + 1) {
    throw new Error(`horizontal overflow at ${where}: scrollWidth ${layout.scrollWidth} > innerWidth ${layout.innerWidth}`);
  }
}

async function capture(browser, name, viewport, path) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  await checkNoHScroll(page, `${name} ${path}`);
  const out = join(root, "artifacts", `${label}-${name}.png`);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`wrote ${out}`);
  await context.close();
  return out;
}

// Fake Supabase REST for scenario B: read_models carries the fixture books,
// source_mentions is empty for every query (insufficient_history).
function startFakeRest(fakePort) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    res.setHeader("content-type", "application/json");
    if (url.pathname.endsWith("/read_models")) {
      res.end(
        JSON.stringify([
          {
            payload: {
              status: "ok",
              mode: "production",
              generatedAtUtc: "2026-12-13T00:00:00.000Z",
              books: fixture.books,
            },
            updated_at: "2026-12-13T00:00:00.000Z",
          },
        ]),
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

let browser;
let fakeRest;
try {
  browser = await chromium.launch();

  // Scenario A: demo-mode preview (fixture book + labeled synthetic series).
  // Demo mode still schema-validates the Supabase/cron env vars (env.js), so
  // scenario A carries inert fakes; the demo handler never calls them.
  let server = startPreview({
    BOOKPULSE_MODE: "demo",
    ALLOW_DEMO_SOURCES: "true",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "screenshot-fake-service-role-key",
    SUPABASE_ANON_KEY: "screenshot-fake-anon-key",
    CRON_SECRET: "screenshot-fake-cron-secret-0123456789",
  });
  try {
    await waitForServer(server);
    for (const vp of VIEWPORTS) {
      await capture(browser, `happy-${vp.name}`, vp, FOURTH_WING);
      await capture(browser, `notfound-${vp.name}`, vp, ABSENT);
    }
    // 320px overflow probe on the happy detail page (narrowest honesty width).
    const narrow = await browser.newContext({ viewport: { width: 320, height: 700 } });
    const narrowPage = await narrow.newPage();
    await narrowPage.goto(`${baseURL}${FOURTH_WING}`, { waitUntil: "networkidle", timeout: 60000 });
    await checkNoHScroll(narrowPage, `happy-320x700 ${FOURTH_WING}`);
    console.log("320px happy detail: no horizontal overflow");
    await narrow.close();

    // Home row-press evidence: focus the first row press link, shoot the row.
    const homeCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await homeCtx.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
    );
    const home = await homeCtx.newPage();
    await home.goto(`${baseURL}/`, { waitUntil: "networkidle", timeout: 60000 });
    const pressLink = home.locator('#trending-board a.book-row-press').first();
    await pressLink.waitFor({ state: "visible", timeout: 30000 });
    await pressLink.focus();
    await home.waitForTimeout(300);
    const row = home.locator('#trending-board [role="row"][aria-label]').first();
    const rowOut = join(root, "artifacts", `${label}-row-press-1440x900.png`);
    await row.screenshot({ path: rowOut });
    console.log(`wrote ${rowOut}`);
    await homeCtx.close();
  } finally {
    await killServer(server);
  }

  // Scenario B: production preview + fake REST with zero captured mentions.
  const fakePort = port + 7;
  fakeRest = await startFakeRest(fakePort);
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
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.isMobile,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      await page.goto(`${baseURL}${FOURTH_WING}`, { waitUntil: "networkidle", timeout: 60000 });
      await settle(page);
      const text = await page.evaluate(() => document.body.innerText);
      if (!text.includes("Not enough history yet")) {
        throw new Error(`insufficient state missing at ${vp.name}; body starts: ${text.slice(0, 200)}`);
      }
      await checkNoHScroll(page, `insufficient-${vp.name}`);
      const out = join(root, "artifacts", `${label}-insufficient-${vp.name}.png`);
      await page.screenshot({ path: out, fullPage: true });
      console.log(`wrote ${out}`);
      await context.close();
    }
  } finally {
    await killServer(server);
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  if (fakeRest) fakeRest.close();
}
process.exit(0);
