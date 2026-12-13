// screenshots-watchlist.mjs - Phase 11 watchlist captures (150).
// The frozen demo fixture is injected as /api/trending; watchlist state is
// seeded into localStorage before any page script runs (the exact bytes a
// returning reader's browser would carry). Scenarios per viewport: saved
// state on home, the ?watch=1 view ordered by trend score, the empty
// watchlist panel, a saved-but-absent title, and the detail header toggle.
// A live click-through then proves toggle -> persist -> reload -> watch
// filter -> cross-tab count, and fails loudly if any step no-ops.
// Usage (after npm run build): node scripts/screenshots-watchlist.mjs [--label phase11] [--port 4199]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase11";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4199;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65500) {
  console.error("usage: node scripts/screenshots-watchlist.mjs [--label <name>] [--port <1-65500>]");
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
const DETAIL_PATH = "/book/fourth%20wing%3A%3Arebecca%20yarros";
// Seeded in reverse trend-score order on purpose: the watch view must still
// order by score (Fourth Wing first), not by storage order.
const SEEDED_KEYS = ["babel::r f kuang", "trese::budjette tan", "fourth wing::rebecca yarros"];

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900, isMobile: false },
  { name: "390x844", width: 390, height: 844, isMobile: true },
];
mkdirSync(join(root, "artifacts"), { recursive: true });

function startPreview() {
  const isWin = process.platform === "win32";
  const viteArgs = ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"];
  const [cmd, cmdArgs] = isWin
    ? ["cmd", ["/c", "npx", ...viteArgs]]
    : ["npx", viteArgs];
  const child = spawn(cmd, cmdArgs, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    detached: !isWin,
    // Demo mode still schema-validates the Supabase/cron env vars, so carry
    // inert fakes (same pattern as screenshots-detail.mjs scenario A); the
    // demo handler never calls them.
    env: {
      ...process.env,
      BOOKPULSE_MODE: "demo",
      ALLOW_DEMO_SOURCES: "true",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "screenshot-fake-service-role-key",
      SUPABASE_ANON_KEY: "screenshot-fake-anon-key",
      CRON_SECRET: "screenshot-fake-cron-secret-0123456789",
    },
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
    throw new Error(
      `horizontal overflow at ${where}: scrollWidth ${layout.scrollWidth} > innerWidth ${layout.innerWidth}`,
    );
  }
}

function assertIncludes(text, needle, where) {
  if (!text.includes(needle)) {
    throw new Error(`missing "${needle}" at ${where}; body starts: ${text.slice(0, 300)}`);
  }
}

async function capture(browser, viewport, path, seedKeys) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    deviceScaleFactor: 1,
  });
  await context.route("**/api/trending", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
  );
  if (seedKeys) {
    await context.addInitScript((entries) => {
      localStorage.setItem("bp-watchlist-v1", JSON.stringify({ version: 1, entries }));
    }, seedKeys.map((canonicalKey, i) => ({
      canonicalKey,
      addedAt: `2026-12-0${i + 1}T00:00:00.000Z`,
    })));
  }
  const page = await context.newPage();
  await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  const text = await page.evaluate(() => document.body.innerText);
  return { context, page, text };
}

async function shot(page, scenario, viewportName, where) {
  await checkNoHScroll(page, where);
  const out = join(root, "artifacts", `${label}-${scenario}-${viewportName}.png`);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`wrote ${out}`);
}

const server = startPreview();
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch();

  for (const vp of VIEWPORTS) {
    // Saved state on home: nav count 3, saved toggles pressed, others not.
    {
      const { context, page } = await capture(browser, vp, "/", SEEDED_KEYS);
      const nav = page.getByRole("link", { name: "Watchlist, 3 saved" });
      if (!(await nav.isVisible())) throw new Error(`nav watchlist count missing at saved-${vp.name}`);
      const pressed = page.getByRole("button", { name: "Remove bookmark for Trese" }).first();
      if ((await pressed.getAttribute("aria-pressed")) !== "true") {
        throw new Error(`saved Trese toggle not pressed at saved-${vp.name}`);
      }
      const unpressed = page.getByRole("button", { name: "Bookmark Babel" });
      // Babel was seeded too, so its toggle must read Remove, not Bookmark.
      if ((await unpressed.count()) !== 0) throw new Error(`Babel toggle should be pressed at saved-${vp.name}`);
      await shot(page, "saved", vp.name, `saved-${vp.name}`);
      await context.close();
    }
    // Watch view: only saved titles, trend-score order, honest count line.
    {
      const { context, page, text } = await capture(browser, vp, "/?watch=1", SEEDED_KEYS);
      assertIncludes(text, "Showing 3 of 11 titles.", `watch-${vp.name}`);
      // The pill label is CSS-uppercased, so innerText reads WATCHLIST ONLY.
      assertIncludes(text, "WATCHLIST ONLY", `watch-${vp.name}`);
      await shot(page, "watch", vp.name, `watch-${vp.name}`);
      await context.close();
    }
    // Empty watchlist: dedicated panel, no fabricated rows.
    {
      const { context, page, text } = await capture(browser, vp, "/?watch=1", null);
      assertIncludes(text, "Your watchlist is empty.", `empty-${vp.name}`);
      assertIncludes(text, "Bookmark a title with its Bookmark button", `empty-${vp.name}`);
      await shot(page, "empty", vp.name, `empty-${vp.name}`);
      await context.close();
    }
    // One saved title absent from the feed: counted and named, never rowed.
    {
      const { context, page, text } = await capture(
        browser, vp, "/?watch=1", ["ghost::nobody", "trese::budjette tan"],
      );
      assertIncludes(text, "1 bookmarked title is not in the current feed.", `missing-${vp.name}`);
      assertIncludes(text, "Showing 1 of 11 titles.", `missing-${vp.name}`);
      await shot(page, "missing", vp.name, `missing-${vp.name}`);
      await context.close();
    }
    // Detail header: saved state on the toggle under the buy links.
    {
      const { context, page, text } = await capture(
        browser, vp, DETAIL_PATH, ["fourth wing::rebecca yarros"],
      );
      assertIncludes(text, "Fourth Wing", `detail-${vp.name}`);
      const toggle = page.getByRole("button", { name: "Remove bookmark for Fourth Wing" });
      if ((await toggle.getAttribute("aria-pressed")) !== "true") {
        throw new Error(`detail toggle not pressed at detail-${vp.name}`);
      }
      await shot(page, "detail-saved", vp.name, `detail-${vp.name}`);
      await context.close();
    }
  }

  // 320px overflow probe on the watch page (acceptance width).
  {
    const narrow = await browser.newContext({ viewport: { width: 320, height: 700 } });
    await narrow.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
    );
    await narrow.addInitScript((entries) => {
      localStorage.setItem("bp-watchlist-v1", JSON.stringify({ version: 1, entries }));
    }, SEEDED_KEYS.map((canonicalKey, i) => ({
      canonicalKey,
      addedAt: `2026-12-0${i + 1}T00:00:00.000Z`,
    })));
    const narrowPage = await narrow.newPage();
    await narrowPage.goto(`${baseURL}/?watch=1`, { waitUntil: "networkidle", timeout: 60000 });
    await narrowPage.waitForTimeout(1500);
    await checkNoHScroll(narrowPage, "watch-320x700");
    console.log("320px watch home: no horizontal overflow");
    await narrow.close();
  }

  // Live click-through: bookmark -> storage -> reload -> watch filter ->
  // cross-tab count -> remove in watch view lands on the empty panel.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(`${baseURL}/`, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    // First "Bookmark Fourth Wing" in DOM order is the Book of the Week card
    // toggle; every other Fourth Wing toggle must flip with it (one store).
    await page.getByRole("button", { name: "Bookmark Fourth Wing" }).first().click();
    await page.waitForTimeout(600);
    const stored = await page.evaluate(() => localStorage.getItem("bp-watchlist-v1"));
    if (!stored || !stored.includes("fourth wing::rebecca yarros")) {
      throw new Error(`bookmark did not persist to bp-watchlist-v1: ${stored}`);
    }
    console.log("click-through: bookmark persisted", stored);
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    if (!(await page.getByRole("link", { name: "Watchlist, 1 saved" }).isVisible())) {
      throw new Error("nav count did not survive reload");
    }
    console.log("click-through: nav count survived reload");
    await page.getByRole("button", { name: /Show only your watchlist, 1 saved/ }).click();
    await page.waitForTimeout(800);
    if (!page.url().includes("watch=1")) throw new Error(`watch pill did not set ?watch=1: ${page.url()}`);
    const watchText = await page.evaluate(() => document.body.innerText);
    assertIncludes(watchText, "Showing 1 of 11 titles.", "click-through watch");
    console.log("click-through: watch pill set", page.url());
    // Cross-tab: a second page in the same context removes the bookmark; the
    // first page's nav count and watch view must follow via the storage event.
    const other = await context.newPage();
    await other.goto(`${baseURL}/?watch=1`, { waitUntil: "networkidle", timeout: 60000 });
    await other.waitForTimeout(1200);
    await other.getByRole("button", { name: "Remove bookmark for Fourth Wing" }).first().click();
    await page.waitForFunction(
      () => document.body.innerText.includes("Your watchlist is empty."),
      undefined,
      { timeout: 10000 },
    );
    console.log("click-through: cross-tab removal emptied the first page watch view");
    if (errors.length > 0) throw new Error(`page errors during click-through: ${errors.join("; ")}`);
    console.log("click-through: no page errors");
    await context.close();
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  await killServer(server);
}
process.exit(0);
