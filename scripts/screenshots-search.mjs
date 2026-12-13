// screenshots-search.mjs - Phase 10 home filter captures (144).
// The frozen demo fixture is injected as /api/trending; scenarios visit the
// home route with URL filter state seeded (?q=, ?src=&sort=, ?q= empty), plus
// one labelled synthetic variant whose books carry genres (the frozen fixture
// has none, so the genre control only exists there). The script also clicks
// through the live controls (debounced typing, a platform chip, back button)
// and fails if the URL does not follow. Usage (after npm run build):
//   node scripts/screenshots-search.mjs [--label phase10] [--port 4199]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase10";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4199;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65500) {
  console.error("usage: node scripts/screenshots-search.mjs [--label <name>] [--port <1-65500>]");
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

// Labelled synthetic variant: same books, real genre labels assigned per title
// so the derived genre control and ?genre= filtering can be pictured. The
// frozen fixture itself carries genre: null on every book.
const GENRE_BY_KEY = {
  "fourth wing::rebecca yarros": "Fantasy fiction",
  "the housemaid::freida mcfadden": "Thriller fiction",
  "a court of thorns and roses::sarah j maas": "Fantasy fiction",
  "iron flame::rebecca yarros": "Fantasy fiction",
  "dear debbie::freida mcfadden": "Thriller fiction",
  "sunrise on the reaping::suzanne collins": "Science fiction",
  "the love hypothesis::ali hazelwood": "Romance",
  "trese::budjette tan": "Fantasy fiction",
  "sikodiwa::carl cervantes": "Science fiction",
  "some people need killing::patricia evangelista": "Thriller fiction",
  "babel::r f kuang": "Fantasy fiction",
};
const genreFixture = {
  ...fixture,
  books: fixture.books.map((book) => ({
    ...book,
    genre: GENRE_BY_KEY[book.canonicalKey] ?? null,
  })),
};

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

async function capture(browser, scenario, viewport, path, body) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    deviceScaleFactor: 1,
  });
  await context.route("**/api/trending", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixtureFor(body)) }),
  );
  const page = await context.newPage();
  await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  const text = await page.evaluate(() => document.body.innerText);
  return { context, page, text };
}

function fixtureFor(body) {
  return body === "genre" ? genreFixture : fixture;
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
    // Search seeded in the URL (shared-link state): only Yarros titles remain.
    {
      const { context, page, text } = await capture(
        browser, "search", vp, "/?q=yarros", "demo",
      );
      assertIncludes(text, "Showing 2 of 11 titles.", `search-${vp.name}`);
      assertIncludes(text, "Fourth Wing", `search-${vp.name}`);
      await shot(page, "search", vp.name, `search-${vp.name} /?q=yarros`);
      await context.close();
    }
    // Composed filters: one platform board, mentions order, same search.
    {
      const { context, page, text } = await capture(
        browser, "filtered", vp, "/?q=yarros&sort=mentions&src=goodreads", "demo",
      );
      assertIncludes(text, "Showing 1 of 11 titles.", `filtered-${vp.name}`);
      assertIncludes(text, "Goodreads", `filtered-${vp.name}`);
      await shot(page, "filtered", vp.name, `filtered-${vp.name}`);
      await context.close();
    }
    // Empty state: nonsense search names the active filter and offers clear.
    {
      const { context, page, text } = await capture(
        browser, "empty", vp, "/?q=zzzznotabook", "demo",
      );
      assertIncludes(text, "No titles match these filters.", `empty-${vp.name}`);
      assertIncludes(text, 'Search "zzzznotabook"', `empty-${vp.name}`);
      assertIncludes(text, "Try removing the search.", `empty-${vp.name}`);
      await shot(page, "empty", vp.name, `empty-${vp.name}`);
      await context.close();
    }
    // Genre present state (synthetic labelled variant, frozen fixture has none).
    {
      const { context, page, text } = await capture(
        browser, "genre", vp, "/?genre=Fantasy%20fiction", "genre",
      );
      assertIncludes(text, "Fantasy fiction", `genre-${vp.name}`);
      assertIncludes(text, "Showing 5 of 11 titles.", `genre-${vp.name}`);
      await shot(page, "genre", vp.name, `genre-${vp.name}`);
      await context.close();
    }
  }

  // 320px overflow probe on the composed-filter page (acceptance width).
  {
    const narrow = await browser.newContext({ viewport: { width: 320, height: 700 } });
    await narrow.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
    );
    const narrowPage = await narrow.newPage();
    await narrowPage.goto(`${baseURL}/?q=yarros&sort=mentions&src=goodreads`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    await narrowPage.waitForTimeout(1500);
    await checkNoHScroll(narrowPage, "filtered-320x700");
    console.log("320px filtered home: no horizontal overflow");
    await narrow.close();
  }

  // Live click-through: type (debounced URL), toggle a chip (pushed URL),
  // then Back restores the pre-chip URL. Fails loudly if any step no-ops.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(`${baseURL}/`, { waitUntil: "networkidle", timeout: 60000 });
    await page.getByLabel("Search title or author").fill("trese");
    await page.waitForTimeout(600);
    if (!page.url().includes("q=trese")) throw new Error(`typing did not set ?q=: ${page.url()}`);
    console.log("click-through: typing set", page.url());
    await page.getByRole("button", { name: "Show only r/phbookclub" }).click();
    await page.waitForTimeout(600);
    if (!page.url().includes("src=phbookclub")) throw new Error(`chip did not set ?src=: ${page.url()}`);
    console.log("click-through: chip set", page.url());
    await page.goBack();
    await page.waitForTimeout(600);
    if (page.url().includes("src=")) throw new Error(`Back did not restore ?q= only: ${page.url()}`);
    console.log("click-through: Back restored", page.url());
    await page.getByRole("button", { name: "Clear all filters" }).click();
    await page.waitForTimeout(600);
    if (page.url().includes("q=")) throw new Error(`clear-all left ?q=: ${page.url()}`);
    console.log("click-through: clear-all restored", page.url());
    if (errors.length > 0) throw new Error(`page errors during click-through: ${errors.join("; ")}`);
    console.log("click-through: no page errors");
    await context.close();
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  await killServer(server);
}
process.exit(0);
