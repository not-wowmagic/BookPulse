// cls-probe.mjs - Phase 12 layout-shift probe (153).
// Loads the built home page with the frozen fixture books given synthetic
// cover URLs, delays every cover response by 2.5s (worst-case late paint),
// scrolls the full page to trigger lazy loads, and sums PerformanceObserver
// layout-shift values (excluding shifts flagged hadRecentInput). Writes
// artifacts/cls-<label>.json and prints the total. A reserved-size cover
// slot must report 0.
// Usage (after npm run build): node scripts/cls-probe.mjs [--label before|after] [--port 4199]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "before";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4199;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65500) {
  console.error("usage: node scripts/cls-probe.mjs [--label <name>] [--port <1-65500>]");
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
const synthetic = {
  ...fixture,
  books: fixture.books.map((book, i) => ({
    ...book,
    coverUrl: `https://covers.example.test/book-${i}.jpg`,
  })),
};
// 200x300 SVG cover (natural size >10px, so BookCover keeps the <img>;
// a 1x1 would trip the missing-cover fallback and measure the wrong thing).
const COVER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#888"/></svg>';
mkdirSync(join(root, "artifacts"), { recursive: true });

function startPreview() {
  const isWin = process.platform === "win32";
  const viteArgs = ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"];
  const child = spawn(isWin ? "cmd" : "npx", isWin ? ["/c", "npx", ...viteArgs] : viteArgs, {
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

const server = startPreview();
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch();
  const results = [];
  for (const vp of [
    { name: "1440x900", width: 1440, height: 900 },
    { name: "390x844", width: 390, height: 844 },
  ]) {
    const context = await browser.newContext({ viewport: vp });
    await context.route("**/api/trending", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(synthetic) }),
    );
    await context.route("https://covers.example.test/**", async (route) => {
      await new Promise((r) => setTimeout(r, 2500));
      await route.fulfill({ status: 200, contentType: "image/svg+xml", body: COVER_SVG });
    });
    await context.addInitScript(() => {
      window.__shifts = [];
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__shifts.push(entry.value);
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch {
        window.__shifts = ["unsupported"];
      }
    });
    const page = await context.newPage();
    await page.goto(baseURL, { waitUntil: "load", timeout: 60000 });
    // Fonts settle first: webfont swaps are layout shift too, and they are not
    // the covers. The cover-attributable number is the delta after this point
    // (covers are still in flight: 2.5s delay vs instant fixture fetch).
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await page.waitForTimeout(800);
    const baseline = await page.evaluate(() => ({
      sum: window.__shifts.reduce((s, v) => s + v, 0),
      count: window.__shifts.length,
    }));
    await page.evaluate(async () => {
      const step = () => window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step()) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 400));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(3000);
    const shifts = await page.evaluate(() => window.__shifts);
    const cls = shifts.reduce((sum, v) => sum + v, 0);
    const coverPhaseCls = cls - baseline.sum;
    const covers = await page.evaluate(() =>
      [...document.querySelectorAll("img")].map((img) => ({
        loading: img.getAttribute("loading"),
        decoding: img.getAttribute("decoding"),
        width: img.getAttribute("width"),
        height: img.getAttribute("height"),
      })),
    );
    const row = {
      label,
      viewport: vp.name,
      cls,
      coverPhaseCls,
      baselineCls: baseline.sum,
      shiftCount: shifts.length,
      shifts,
      covers,
    };
    results.push(row);
    console.log(
      `${vp.name}: CLS=${cls} (cover-phase delta=${coverPhaseCls}, ${shifts.length} shifts, ${covers.length} cover imgs)`,
    );
    await context.close();
  }
  writeFileSync(join(root, "artifacts", `cls-${label}.json`), JSON.stringify(results, null, 2));
  console.log(`wrote artifacts/cls-${label}.json`);
} finally {
  if (browser) await browser.close().catch(() => {});
  await killServer(server);
}
process.exit(0);
