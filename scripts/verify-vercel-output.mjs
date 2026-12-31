// verify-vercel-output.mjs - asserts the production build still routes the API
// surface (107). `npm run build` calls this at the end, so CI and Vercel fail on
// a build whose function output lost /api/cron/ingest instead of discovering it
// when the cron fires. Also runnable on its own after a build:
//   node scripts/verify-vercel-output.mjs
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const API_ROUTES = ["/api/trending", "/api/health", "/api/book", "/api/cron/ingest", "/api/admin/cover-override"];

export function verifyVercelOutput() {
  const problems = [];
  const configPath = join(root, ".vercel", "output", "config.json");
  const serverManifestPath = join(root, ".svelte-kit", "output", "server", "manifest.js");

  if (!existsSync(configPath)) {
    problems.push(`missing build output: .vercel/output/config.json (run npm run build first)`);
  }
  if (!existsSync(serverManifestPath)) {
    problems.push(`missing server manifest: .svelte-kit/output/server/manifest.js`);
  }
  if (problems.length > 0) {
    throw new Error(problems.join("\n"));
  }

  const config = JSON.parse(readFileSync(configPath, "utf8"));
  const routes = config.routes ?? [];
  const serverManifest = readFileSync(serverManifestPath, "utf8");

  for (const route of API_ROUTES) {
    const entry = routes.find((candidate) => candidate.dest === route);
    if (!entry) problems.push(`config.json has no route targeting ${route}`);

    const functionDir = join(root, ".vercel", "output", "functions", `${route.slice(1)}.func`);
    if (!existsSync(functionDir)) {
      problems.push(`missing function directory for ${route}: .vercel/output/functions${route}.func`);
    }
    const vcConfigPath = join(functionDir, ".vc-config.json");
    if (!existsSync(vcConfigPath)) {
      problems.push(`missing .vc-config.json for ${route}`);
    } else {
      const vcConfig = JSON.parse(readFileSync(vcConfigPath, "utf8"));
      if (!vcConfig.runtime) problems.push(`${route} function has no runtime in .vc-config.json`);
      if (!vcConfig.handler) problems.push(`${route} function has no handler in .vc-config.json`);
    }

    if (!serverManifest.includes(route.slice(1))) {
      problems.push(`server manifest does not list the ${route} route`);
    }
  }

  // The bundled entry the function config points at must exist in the real
  // function directory. (On Windows the per-route directories are junctions and
  // the handler path inside .vc-config.json uses a Windows-absolute form; Vercel
  // and CI build on Linux, where the relative form resolves.)
  const bundleEntry = join(root, ".vercel", "output", "functions", "![-]", "catchall.func", ".svelte-kit", "vercel-tmp", "index.js");
  if (!existsSync(bundleEntry)) {
    problems.push("missing bundled server entry: .vercel/output/functions/![-]/catchall.func/.svelte-kit/vercel-tmp/index.js");
  }

  const vercelConfig = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
  const cron = (vercelConfig.crons ?? []).find((entry) => entry.path === "/api/cron/ingest");
  if (!cron) problems.push("vercel.json no longer declares the /api/cron/ingest cron");
  if (cron && cron.schedule !== "0 22 * * *") {
    problems.push(`cron schedule changed: ${cron.schedule} (expected 0 22 * * *)`);
  }

  if (problems.length > 0) {
    throw new Error(`vercel output verification failed:\n- ${problems.join("\n- ")}`);
  }

  console.log(
    `vercel output OK: ${API_ROUTES.length} API routes wired to real functions, server manifest lists them, cron 0 22 * * * unchanged`,
  );
}

if (process.argv[1] && process.argv[1].endsWith("verify-vercel-output.mjs")) {
  verifyVercelOutput();
}
