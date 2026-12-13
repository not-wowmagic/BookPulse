// measure-first-load.mjs - home first-load JS/CSS from the built chunk graph
// (commit 156). Method: parse the prerendered home HTML
// (.svelte-kit/output/prerendered/pages/index.html) for modulepreload links
// (JS) and stylesheet links (CSS. Those links are exactly the entry/node
// closure SvelteKit emits for "/", cross-checked against
// .svelte-kit/output/client/.vite/manifest.json imports. Each file is gzipped
// with node:zlib gzipSync over its raw bytes (same per-file method as
// scripts/measure.mjs) and summed. Total shipped JS/CSS comes from
// measure.mjs. Usage: node scripts/measure-first-load.mjs
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const CLIENT_DIR = join(root, ".svelte-kit/output/client");
const HTML_PATH = join(root, ".svelte-kit/output/prerendered/pages/index.html");
if (!existsSync(HTML_PATH) || !existsSync(CLIENT_DIR)) {
  console.error("built output missing: run npm run build first");
  process.exit(2);
}
const html = readFileSync(HTML_PATH, "utf8");
// SvelteKit emits href before rel; match either order and keep only _app assets
// (the Google Fonts stylesheet is first-party-external, not shipped CSS).
const jsHrefs = [...html.matchAll(/<link[^>]*href="([^"]+)"[^>]*rel="modulepreload"[^>]*>/g)]
  .map((m) => m[1])
  .filter((href) => href.includes("/_app/"));
const cssHrefs = [...html.matchAll(/<link[^>]*href="([^"]+)"[^>]*rel="stylesheet"[^>]*>/g)]
  .map((m) => m[1])
  .filter((href) => href.includes("/_app/"));

function measure(hrefs) {
  let bytes = 0;
  let gzipBytes = 0;
  const files = [];
  for (const href of hrefs) {
    const rel = href.replace(/^\.\//, "").replace(/^_app\//, "_app/");
    const path = join(CLIENT_DIR, rel);
    const buf = readFileSync(path);
    const gz = gzipSync(buf).length;
    bytes += buf.length;
    gzipBytes += gz;
    files.push({ file: rel.replace(/\\/g, "/"), bytes: buf.length, gzipBytes: gz });
  }
  return { count: files.length, bytes, gzipBytes, files };
}

const js = measure(jsHrefs);
const css = measure(cssHrefs);
console.log(
  JSON.stringify(
    {
      method:
        "prerendered index.html modulepreload/stylesheet closure, per-file node:zlib gzipSync summed (same method as scripts/measure.mjs)",
      firstLoadJs: js,
      firstLoadCss: css,
    },
    null,
    2,
  ),
);
