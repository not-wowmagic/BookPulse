// measure-web.mjs — gzip totals for the SvelteKit client build (092).
// Method mirrors scripts/measure.mjs: every built JS/CSS file is gzipped with
// node:zlib gzipSync and summed, so the numbers are directly comparable with
// the legacy dist/assets baseline (JS 79829 B gzip, CSS 9562 B gzip at Phase 4).
// Only the CLIENT output is measured (.svelte-kit/output/client); server bundles
// are not shipped to the browser. Usage: npm run measure:web  (after a build)
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const clientDir = join(root, "apps", "web", ".svelte-kit", "output", "client");

if (!existsSync(clientDir)) {
  console.error("no client build found; run `npm run build` in apps/web first");
  process.exit(2);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const files = walk(clientDir).filter((f) => /\.(js|css)$/.test(f));
let jsBytes = 0;
let jsGzip = 0;
let cssBytes = 0;
let cssGzip = 0;
const perFile = [];

for (const file of files) {
  const buffer = readFileSync(file);
  const gzip = gzipSync(buffer).length;
  const isJs = file.endsWith(".js");
  if (isJs) {
    jsBytes += buffer.length;
    jsGzip += gzip;
  } else {
    cssBytes += buffer.length;
    cssGzip += gzip;
  }
  perFile.push({
    file: file.slice(clientDir.length + 1).replace(/\\/g, "/"),
    bytes: buffer.length,
    gzipBytes: gzip,
  });
}

const baseline = { jsGzipBytes: 79829, cssGzipBytes: 9562 };
console.log(
  JSON.stringify(
    {
      files: files.length,
      built: { jsBytes, jsGzipBytes: jsGzip, cssBytes, cssGzipBytes: cssGzip },
      deltaVsReactBaseline: {
        jsGzipBytes: jsGzip - baseline.jsGzipBytes,
        jsGzipPercent: Number((((jsGzip - baseline.jsGzipBytes) / baseline.jsGzipBytes) * 100).toFixed(1)),
        cssGzipBytes: cssGzip - baseline.cssGzipBytes,
        cssGzipPercent: Number((((cssGzip - baseline.cssGzipBytes) / baseline.cssGzipBytes) * 100).toFixed(1)),
      },
      perFile: perFile.sort((a, b) => b.gzipBytes - a.gzipBytes),
    },
    null,
    2,
  ),
);
