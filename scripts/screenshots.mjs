// screenshots.mjs — headless before/after captures for the lean-down run (009).
// One-time setup on a fresh checkout: npx playwright install chromium
// Usage: node scripts/screenshots.mjs --label phase1-before [--port 4173]
// Captures full-page 1440x900 and 390x844 (mobile, touch) PNGs into
// artifacts/<label>-1440x900.png and artifacts/<label>-390x844.png.
// Serves the production build via `vite preview` and mocks /api/trending
// from the frozen demo fixture (backend/tests/fixtures) so before/after
// captures render identical data.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase1-before";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4173;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("usage: node scripts/screenshots.mjs [--label <name>] [--port <1-65535>]");
  process.exit(2);
}
const baseURL = `http://127.0.0.1:${port}`;

const fixture = JSON.parse(
  readFileSync(join(root, "backend/tests/fixtures/trendingDemoResponse.json"), "utf8"),
);

function startPreview() {
  const isWin = process.platform === "win32";
  const viteArgs = ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"];
  const [cmd, cmdArgs] = isWin
    ? ["cmd", ["/c", "npx", ...viteArgs]]
    : ["npx", viteArgs];
  const child = spawn(cmd, cmdArgs, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    detached: !isWin, // POSIX: own process group so teardown can kill the tree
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

async function waitForServer(server, timeoutMs = 30000) {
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
    // Gate on our own child's banner, not just the port probe: with
    // --strictPort a foreign server on the port would answer the probe
    // while our vite is still about to die with EADDRINUSE.
    // eslint-disable-next-line no-control-regex -- stripping ANSI color codes is the point
    const banner = server.stdoutTail.replace(/\x1b\[[0-9;]*m/g, "");
    if (!/Local:\s+http/.test(banner)) {
      await new Promise((r) => setTimeout(r, 500));
      continue;
    }
    try {
      const res = await fetch(baseURL, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return;
    } catch {
      // banner printed but not accepting yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`preview server did not come up at ${baseURL}; stderr: ${server.stderrTail || "(empty)"}`);
}

async function capture(browser, name, viewport, isMobile) {
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: 1,
  });
  await context.route("**/api/trending", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
  );
  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
  // Let GSAP entrance animations + lazy sections settle before capturing.
  await page.waitForTimeout(1500);
  // Scroll through the page so ScrollTrigger reveals fire (full-page
  // capture alone does not trigger them), then return to the top.
  await page.evaluate(async () => {
    const step = () => window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step()) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 350));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2000);
  const out = join(root, "artifacts", `${label}-${name}.png`);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`wrote ${out}`);
  await context.close();
}

const server = startPreview();
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch();
  mkdirSync(join(root, "artifacts"), { recursive: true });
  await capture(browser, "1440x900", { width: 1440, height: 900 }, false);
  await capture(browser, "390x844", { width: 390, height: 844 }, true);
} finally {
  if (browser) await browser.close().catch(() => {});
  // Kill the whole tree: on Windows the preview runs under cmd/npx, and
  // killing only the wrapper leaves the vite grandchild holding the port.
  if (process.platform === "win32") {
    try {
      execFileSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
    } catch {
      server.kill("SIGKILL");
    }
  } else {
    try {
      process.kill(-server.pid, "SIGTERM"); // process group (detached spawn)
    } catch {
      server.kill("SIGTERM");
    }
  }
}
process.exit(0);
