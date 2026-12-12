// preflight.mjs — local mirror of CI (011). Runs sequentially:
// lint → apps/web typecheck → frontend tests → backend tests → build → measure (+ budgets when wired).
// apps/web has its own toolchain (SvelteKit), so it is gated with its own check
// script; legacy gates are never dropped.
// Exits non-zero at the first failing step. Usage: npm run preflight
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");

function run(command, args) {
  return new Promise((resolve) => {
    const isWin = process.platform === "win32";
    const [file, argv] = isWin
      ? ["cmd", ["/c", command, ...args]]
      : [command, args];
    const child = spawn(file, argv, { cwd: root, stdio: "inherit" });
    child.on("error", (err) => {
      console.error(`failed to start ${command}: ${err.message}`);
      resolve(1);
    });
    child.on("exit", (code, signal) => resolve(signal ? 1 : code ?? 1));
  });
}

const hasBudgets = existsSync(join(root, "budgets.json"));
const steps = [
  ["lint", "npm", ["run", "lint"]],
  ["apps/web typecheck", "npm", ["run", "check:web"]],
  ["frontend tests", "npm", ["run", "test:frontend"]],
  ["apps/web tests", "npm", ["run", "test:web"]],
  ["backend tests", "npm", ["run", "test:backend"]],
  ["build", "npm", ["run", "build"]],
  ["apps/web build", "npm", ["run", "build:web"]],
  hasBudgets
    ? ["measure + budgets", "node", ["scripts/measure.mjs", "--budgets", "budgets.json"]]
    : ["measure", "node", ["scripts/measure.mjs"]],
];

const started = Date.now();
for (const [name, command, args] of steps) {
  console.log(`\n=== preflight: ${name} ===`);
  const code = await run(command, args);
  if (code !== 0) {
    console.error(`\npreflight FAILED at step "${name}" (exit ${code})`);
    process.exit(code);
  }
  console.log(`--- ${name} OK ---`);
}
console.log(`\npreflight PASSED (${steps.length} steps) in ${((Date.now() - started) / 1000).toFixed(1)}s`);
