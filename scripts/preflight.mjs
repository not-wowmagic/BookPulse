// preflight.mjs - local mirror of the CI jobs, in the same order. Runs
// sequentially and exits non-zero at the first failing step.
//
// Gate map (one toolchain: SvelteKit app at the repo root + Node backend):
//   1. lint           -> eslint . (backend/, api/, scripts/, plain JS)
//   2. typecheck      -> svelte-kit sync + svelte-check --fail-on-warnings
//   3. test-backend   -> node --test backend/tests/*.test.js        (74 tests)
//   4. test-frontend  -> vitest run (src/**/*.test.ts)              (28 tests)
//   5. build          -> adapter-vercel production build
//   6. bundle-budget  -> gzip budgets from .svelte-kit/output/client
//   7. e2e-smoke      -> Playwright vs a built preview   (commit 104)
//   8. security       -> npm audit --audit-level=high + gitleaks (commit 105)
//
// Usage: npm run preflight
import { spawn } from "node:child_process";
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

const steps = [
  ["lint", "npm", ["run", "lint"]],
  ["typecheck", "npm", ["run", "typecheck"]],
  ["test-backend", "npm", ["run", "test-backend"]],
  ["test-frontend", "npm", ["run", "test-frontend"]],
  ["build", "npm", ["run", "build"]],
  ["bundle-budget", "npm", ["run", "bundle-budget"]],
  ["e2e-smoke", "npm", ["run", "e2e-smoke"]],
  ["security", "npm", ["run", "security"]],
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
