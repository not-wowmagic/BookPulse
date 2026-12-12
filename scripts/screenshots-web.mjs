// screenshots-web.mjs — headless captures for the SvelteKit app in apps/web (090).
// Same fixture-mocked /api/trending route as scripts/screenshots.mjs so the
// legacy and new captures render identical data at identical viewports.
// Usage: node scripts/screenshots-web.mjs --label phase5-after [--port 4174]
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const appDir = join(root, "apps", "web");
const args = process.argv.slice(2);
const labelIndex = args.indexOf("--label");
const label = labelIndex >= 0 ? args[labelIndex + 1] : "phase5-after";
const portIndex = args.indexOf("--port");
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4174;
if (!label || label.startsWith("--") || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("usage: node scripts/screenshots-web.mjs [--label <name>] [--port <1-65535>]");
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
    cwd: appDir,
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
  const context = await browser.newContext({ viewport, isMobile, hasTouch: isMobile, deviceScaleFactor: 1 });
  await context.route("**/api/trending", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
  );
  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: "networkidle", timeout: 60000 });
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
process.exit(0);
