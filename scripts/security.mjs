// security.mjs - the `security` gate (105): dependency audit + secret scan.
//
// 1. `npm audit --json` must report no high or critical advisory that is not in
//    ACCEPTED below. Acceptance is per advisory id, never per package, so a new
//    advisory in the same package fails the gate.
// 2. gitleaks scans the working tree and git history with .gitleaks.toml.
//    The binary is not committed: CI downloads a pinned release and passes
//    GITLEAKS_BIN; locally it is looked up on PATH, then artifacts/bin.
//
// Usage: npm run security
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");

// Advisory ids accepted for this phase, with the reason. Removing an entry is
// the fix; adding one needs an owner decision.
const ACCEPTED = new Map([
  [
    "GHSA-3R8G-JCQQ-3P5J",
    "@sveltejs/kit <3: DoS while parsing form data from remote functions. The app has no form actions or remote functions; the fix ships with @sveltejs/kit 3, which requires vite 8, TypeScript 6 and vite-plugin-svelte 7 (a full toolchain major). Tracked in BLOCKERS.md.",
  ],
]);

function quote(value) {
  const text = String(value);
  return /[\s"]/.test(text) ? `"${text.replace(/"/g, '\\"')}"` : text;
}

// One command line with shell:true (npm is a .cmd shim on Windows). Arguments
// are constants or a resolved binary path, so nothing untrusted is interpolated.
function run(command, args = [], options = {}) {
  return spawnSync([command, ...args].map(quote).join(" "), {
    cwd: root,
    shell: true,
    encoding: "utf8",
    ...options,
  });
}

const NPM = "npm";

function advisoryId(url) {
  const match = /(GHSA-[a-z0-9-]+)/i.exec(url ?? "");
  return match ? match[1].toUpperCase() : String(url ?? "").toUpperCase();
}

let failed = false;

// --- 1. dependency audit -----------------------------------------------------
console.log("=== security: npm audit (high and critical) ===");
const audit = run(NPM, ["audit", "--json"]);
let report;
try {
  report = JSON.parse(audit.stdout);
} catch {
  console.error("npm audit did not return JSON; rerunning verbosely:");
  console.error(audit.stdout || audit.stderr);
  process.exit(1);
}

// Fail closed: a registry outage still exits 1 with parseable JSON
// ({"error": ...}), so an empty vulnerabilities map must not read as "clean".
if (report.error || typeof report.vulnerabilities !== "object" || report.vulnerabilities === null) {
  console.error("npm audit did not return a vulnerability report; refusing to pass vacuously:");
  console.error(JSON.stringify(report.error ?? report, null, 2).slice(0, 2000));
  if (audit.stderr) console.error(audit.stderr);
  process.exit(1);
}

const blockers = [];
const accepted = [];
for (const [name, vulnerability] of Object.entries(report.vulnerabilities ?? {})) {
  if (vulnerability.severity !== "high" && vulnerability.severity !== "critical") continue;
  const advisories = vulnerability.via.filter((entry) => typeof entry === "object");
  if (advisories.length === 0) {
    // Propagated only: the originating advisory is reported on its own package.
    continue;
  }
  for (const advisory of advisories) {
    if (advisory.severity !== "high" && advisory.severity !== "critical") continue;
    const id = advisoryId(advisory.url);
    const entry = { package: name, id, severity: advisory.severity, title: advisory.title };
    (ACCEPTED.has(id) ? accepted : blockers).push(entry);
  }
}

for (const entry of accepted) {
  console.log(`ACCEPTED  ${entry.severity}  ${entry.package}  ${entry.id}`);
  console.log(`          ${ACCEPTED.get(entry.id)}`);
}
for (const entry of blockers) {
  console.error(`BLOCKING  ${entry.severity}  ${entry.package}  ${entry.id}`);
  console.error(`          ${entry.title}`);
}
if (blockers.length > 0) {
  console.error(`\nsecurity FAILED: ${blockers.length} unaccepted high/critical advisory(ies)`);
  failed = true;
}

// --- 2. secret scan ---------------------------------------------------------
console.log("\n=== security: gitleaks ===");
const candidates = [
  process.env.GITLEAKS_BIN,
  join(root, "artifacts", "bin", process.platform === "win32" ? "gitleaks.exe" : "gitleaks"),
].filter(Boolean);
let gitleaks = candidates.find((candidate) => existsSync(candidate));
if (!gitleaks) {
  const onPath = run("gitleaks", ["version"]);
  if (onPath.status === 0) gitleaks = "gitleaks";
}
if (!gitleaks) {
  console.error(
    "gitleaks not found. Install it (https://github.com/gitleaks/gitleaks/releases) and set GITLEAKS_BIN, or drop the binary in artifacts/bin.",
  );
  process.exit(1);
}

const scan = run(gitleaks, [
  "detect",
  "--source",
  root,
  "--config",
  join(root, ".gitleaks.toml"),
  "--redact",
  "--no-banner",
  "--verbose",
]);
process.stdout.write(scan.stdout ?? "");
process.stderr.write(scan.stderr ?? "");
if (scan.status !== 0) {
  console.error("\nsecurity FAILED: gitleaks reported findings (or could not scan)");
  failed = true;
}

if (failed) process.exit(1);
console.log(`\nsecurity PASSED (audit: ${accepted.length} accepted advisory(ies), 0 unaccepted; gitleaks clean)`);


