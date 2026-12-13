// measure.mjs — sizes for the lean-down budgets (commit 003).
// Reports LOC / file count / dep count split frontend vs backend, plus
// built JS/CSS sizes (raw + gzip) from dist/assets when a build exists.
// Usage: node scripts/measure.mjs [--budgets budgets.json]
// With --budgets: exits 1 if any budget key exceeds its limit by >5%.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const CODE_EXT = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx", ".css"]);

function extOf(p) {
  const i = p.lastIndexOf(".");
  return i < 0 ? "" : p.slice(i).toLowerCase();
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (CODE_EXT.has(extOf(name))) out.push(p);
  }
  return out;
}

function measureTree(topDirs) {
  const files = topDirs.flatMap((d) => (existsSync(join(root, d)) ? walk(join(root, d)) : []));
  let loc = 0;
  let nonEmptyLoc = 0;
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    const lines = text.split(/\r?\n/);
    loc += lines.length;
    nonEmptyLoc += lines.filter((l) => l.trim().length > 0).length;
  }
  return { files: files.length, loc, nonEmptyLoc };
}

function builtAssets() {
  const dir = join(root, "dist", "assets");
  if (!existsSync(dir)) return null;
  const assets = readdirSync(dir).filter((n) => /\.(js|css)$/.test(n)).sort();
  let jsBytes = 0, jsGzip = 0, cssBytes = 0, cssGzip = 0;
  const perFile = [];
  for (const name of assets) {
    const buf = readFileSync(join(dir, name));
    const gz = gzipSync(buf).length;
    const isJs = name.endsWith(".js");
    if (isJs) { jsBytes += buf.length; jsGzip += gz; } else { cssBytes += buf.length; cssGzip += gz; }
    perFile.push({ file: `dist/assets/${name}`, bytes: buf.length, gzipBytes: gz });
  }
  // Missing either asset type is a broken build, not a 0-byte bundle:
  // report null so budget mode fails loudly instead of passing vacuously.
  if (jsBytes === 0 || cssBytes === 0) return null;
  return { jsBytes, jsGzipBytes: jsGzip, cssBytes, cssGzipBytes: cssGzip, files: perFile };
}

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const deps = Object.keys(pkg.dependencies || {});
const devDeps = Object.keys(pkg.devDependencies || {});

const frontend = measureTree(["src"]);
const backend = measureTree(["api", "backend"]);
const built = builtAssets();

const report = {
  frontend,
  backend,
  total: {
    files: frontend.files + backend.files,
    loc: frontend.loc + backend.loc,
    nonEmptyLoc: frontend.nonEmptyLoc + backend.nonEmptyLoc,
  },
  deps: { dependencies: deps.length, devDependencies: devDeps.length, total: deps.length + devDeps.length },
  built,
};

console.log(JSON.stringify(report, null, 2));

// Optional budget gate: `node scripts/measure.mjs --budgets budgets.json`
const bi = process.argv.indexOf("--budgets");
if (bi >= 0) {
  const budgetPath = process.argv[bi + 1];
  if (!budgetPath || !existsSync(join(root, budgetPath))) {
    console.error(`budgets file not found: ${budgetPath || "(none given)"}`);
    process.exit(2);
  }
  const budgets = JSON.parse(readFileSync(join(root, budgetPath), "utf8"));
  if (!built) {
    console.error("budget check requires a build in dist/ (run npm run build first)");
    process.exit(2);
  }
  const actual = {
    "built.jsGzipBytes": built.jsGzipBytes,
    "built.cssGzipBytes": built.cssGzipBytes,
    "built.jsBytes": built.jsBytes,
    "built.cssBytes": built.cssBytes,
    "frontend.loc": frontend.loc,
    "backend.loc": backend.loc,
    "total.loc": report.total.loc,
    "deps.total": report.deps.total,
  };
  let failed = false;
  for (const [key, limit] of Object.entries(budgets)) {
    const value = actual[key];
    if (value === undefined) {
      console.error(`unknown budget key: ${key}`);
      failed = true;
      continue;
    }
    const over = value > limit * 1.05;
    console.error(`${over ? "OVER" : "ok"}  ${key}: ${value} vs budget ${limit} (+5% slack)`);
    if (over) failed = true;
  }
  if (failed) process.exit(1);
}
