/**
 * check-fe-honesty.mjs — BookPulse frontend honesty/structure probes.
 *
 * Node builtins only (no new dependencies). Each probe FAILS on the pre-fix
 * tree (BASE_SHA 7c06b86) and must PASS after the honest-usable fixes.
 * Backend demo fixtures/tests are exempt by explicit path allowlist below.
 *
 * Run: npm run check:honesty   (exit 1 on any failure, 0 when clean)
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const norm = (p) => p.replace(/\\/g, "/");
const rel = (p) => norm(relative(root, p));

const failures = [];
const warnings = [];
function fail(probe, file, detail) {
  failures.push(`[${probe}] ${rel(file)} — ${detail}`);
}
function warn(probe, file, detail) {
  warnings.push(`[${probe}] ${rel(file)} — ${detail}`);
}

function walk(dir, exts) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

const srcJsx = walk(join(root, "src"), [".jsx", ".js"]).filter(
  (f) => !rel(f).startsWith("scripts/")
);
const indexHtml = join(root, "index.html");
const indexCss = join(root, "src/index.css");
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const textOf = (p) => readFileSync(p, "utf8");

/** Code-only view of a source file: strip block and line comments so honest
 *  explanatory comments naming a missing contract field don't false-positive
 *  phantom-field probes. (Strings survive; acceptable for these greps.) */
function codeOnly(t) {
  return t
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .split("\n")
    .map((l) => {
      const i = l.indexOf("//");
      // Keep URLs (https://) intact; strip true trailing comments only.
      if (i >= 0 && !l.slice(Math.max(0, i - 5), i + 2).includes("https:")) return l.slice(0, i);
      return l;
    })
    .join("\n");
}

// ── P1: No fabricated data in frontend ──────────────────────────────────────
// Forbids Math.random, TELEMETRY, sine-noise velocity curves, seed-hash
// history generators, generated scoreHistory/delta7d/spreadTimeline.
const P1_PATTERNS = [
  { re: /Math\.random\s*\(/, label: "Math.random() call in browser code" },
  { re: /TELEMETRY/, label: "TELEMETRY fabricated feed" },
  { re: /Math\.sin\s*\(/, label: "sine-noise curve synthesis" },
  { re: /seedHash|generateScoreHistory|generateDelta7d|generateSpreadTimeline/, label: "generated history/timeline synthesis" },
  { re: /\bscoreHistory\b/, label: "phantom scoreHistory field (not in contract)" },
  { re: /\bdelta7d\b/, label: "phantom delta7d field (not in contract)" },
  { re: /\bspreadTimeline\b/i, label: "phantom spreadTimeline field (not in contract)" },
  { re: /\baffiliates\b/, label: "phantom affiliates field (not in contract)" },
];
for (const f of srcJsx) {
  const t = codeOnly(textOf(f));
  for (const { re, label } of P1_PATTERNS) {
    if (re.test(t)) fail("P1", f, label);
  }
}
// engine.js + books.js data modules must not exist as production imports;
// deletion is Fix 5, but until then P1 already fails on their contents.

// ── P2: No unqualified freshness lies ───────────────────────────────────────
const P2_PATTERNS = [
  { re: /60 second|every 60|60s\b.*(auto|refresh|update)/i, label: "60-second freshness claim" },
  { re: /Auto-refresh:\s*60s/i, label: "Hero auto-refresh 60s claim" },
  { re: /Auto-updated every 60/i, label: "board auto-update 60s claim" },
  { re: /Every 6 hours/i, label: "6-hour collection claim (cron is 15 min)" },
  { re: /updated automatically, consumed instantly/i, label: "instant-update claim" },
];
const FRESHNESS_FILES = [...srcJsx, indexHtml];
for (const f of FRESHNESS_FILES) {
  const t = textOf(f);
  for (const { re, label } of P2_PATTERNS) {
    if (re.test(t)) fail("P2", f, label);
  }
  // Unqualified "real-time" / "live" for data freshness: allow only honest
  // negations ("not real-time", "no real-time") or the word in methodology
  // explaining limits. Flag bare marketing uses.
  const lines = t.split("\n");
  lines.forEach((line, i) => {
    if (/\breal-?time\b/i.test(line) && !/\bnot\b.*real-?time/i.test(line) && !/no real-?time/i.test(line)) {
      // index.html title/description and Hero/Footer marketing copy count here;
      // Methodology negations are exempted by the "not" guard above.
      if (!/Methodology\.jsx/.test(rel(f))) {
        warn("P2", f, `line ${i + 1}: unqualified "real-time" — ${line.trim().slice(0, 110)}`);
      }
    }
    if (/\bLIVE SYNC\b/.test(line)) fail("P2", f, `line ${i + 1}: always-green LIVE SYNC pill`);
    if (/["']3 platforms["']|>3 platforms</.test(line)) fail("P2", f, `line ${i + 1}: "3 platforms" live claim`);
  });
}

// ── P3: No bounce/elastic ───────────────────────────────────────────────────
for (const f of [...srcJsx, indexHtml, indexCss]) {
  const t = textOf(f);
  if (/animate-bounce/.test(t)) fail("P3", f, "animate-bounce utility (violates no-bounce doctrine)");
  if (/\b(bounce|elastic)\b/i.test(t.replace(/\/\/.*$/gm, ""))) {
    // Comments allowed; code uses flagged. Simple guard: strip // comments per line above.
    const codeLines = t.split("\n").filter((l) => !/^\s*\/\//.test(l));
    if (/\b(bounce|elastic)\b/i.test(codeLines.join("\n"))) {
      fail("P3", f, "bounce/elastic easing reference in code");
    }
  }
}

// ── P4: No GSAP-gated visibility (opacity:0 initial styles on content) ─────
for (const f of srcJsx) {
  const t = textOf(f);
  const lines = t.split("\n");
  lines.forEach((line, i) => {
    if (/style=\{\{[^}]*opacity:\s*0\s*\}\}/.test(line) || /opacity:\s*0\s*[},]/.test(line) && /style=/.test(line)) {
      fail("P4", f, `line ${i + 1}: inline opacity:0 initial style gates content visibility`);
    }
    if (/["']opacity-0["']/.test(line) && !/hover:|focus:/.test(line)) {
      fail("P4", f, `line ${i + 1}: opacity-0 class gates content visibility`);
    }
  });
}

// ── P5: Theme coherence ─────────────────────────────────────────────────────
{
  const allSrc = srcJsx.map(textOf).join("\n");
  const css = existsSync(indexCss) ? textOf(indexCss) : "";
  const hasToggle = /data-theme|bp-dark-mode/.test(allSrc);
  if (hasToggle) {
    const hasDark = /\[data-theme\s*=\s*["']dark["']\]/.test(css);
    const hasPaper = /\[data-theme\s*=\s*["']paper["']\]/.test(css);
    if (!hasDark || !hasPaper) {
      fail("P5", join(root, "src/index.css"), `data-theme writes exist but [data-theme="dark"]=${hasDark} [data-theme="paper"]=${hasPaper} (both required)`);
    }
  } else if (/bp-dark-mode/.test(css)) {
    fail("P5", indexCss, "orphan bp-dark-mode CSS without toggle");
  }
  if (/localStorage\.setItem\(["']bp-dark-mode["']/.test(allSrc) && !hasToggle) {
    fail("P5", join(root, "src/hooks/useBookData.js"), "dead bp-dark-mode write with zero CSS consumers");
  }
}

// ── P6: Reachability — every component imported transitively from App ──────
{
  const files = walk(join(root, "src"), [".jsx", ".js"]);
  const textByNorm = new Map(files.map((f) => [norm(f), textOf(f)]));
  const resolveImport = (fromFile, spec) => {
    if (!spec.startsWith(".")) return null;
    const dir = dirname(fromFile);
    const p = join(dir, spec);
    for (const ext of ["", ".jsx", ".js", ".tsx", ".ts"]) {
      if (existsSync(p + ext)) return norm(p + ext);
    }
    for (const ext of [".jsx", ".js"]) {
      const cand = join(p, `index${ext}`);
      if (existsSync(cand)) return norm(cand);
    }
    return norm(p);
  };
  const reachable = new Set();
  const queue = [norm(join(root, "src/main.jsx")), norm(join(root, "src/App.jsx"))];
  while (queue.length) {
    const f = queue.pop();
    if (reachable.has(f)) continue;
    reachable.add(f);
    const text = textByNorm.get(f) || "";
    const re = /(?:from\s+|import\s*\(?\s*)["']([^"'\s]+)["']/g;
    let m;
    while ((m = re.exec(text))) {
      const r = resolveImport(f, m[1]);
      if (r && !reachable.has(r)) queue.push(r);
    }
  }
  const ALLOWLIST = new Map(); // path -> reason (empty: nothing exempt)
  for (const f of files) {
    const r = rel(f);
    if (!r.startsWith("src/components/") && !r.startsWith("src/services/") && !r.startsWith("src/data/") && !r.startsWith("src/utils/")) continue;
    if (r.endsWith("index.css") || r.endsWith("main.jsx") || r.endsWith("App.jsx")) continue;
    if (ALLOWLIST.has(r)) continue;
    if (!reachable.has(norm(f))) {
      fail("P6", f, "unreachable from src/main.jsx/App.jsx (delete or wire in)");
    }
  }
  // Transitive orphan check: file imported only by unreachable files still fails
  // (handled above since reachability is transitive from App).
}

// ── P7: Contract fields — UI reads only contract fields ─────────────────────
// Confirmed against api/trending.js + backend/tests/fixtures/contracts.v1.json:
// books carry coverUrl (not cover), trendScore, mentions24h, sources,
// previousTrendScore, scoreChange, previousRank, rankChange, canonicalKey.
// Phantom fields forbidden anywhere in src/:
const P7_PHANTOMS = ["velocityScore", "velocity", "isPHAuthor", "vibe", "genre", "trending:"];
for (const f of srcJsx) {
  const t = codeOnly(textOf(f));
  for (const name of P7_PHANTOMS) {
    const re = new RegExp(`\\b${name.replace(":", "")}\\b`);
    if (name === "trending:") {
      if (/\.trending\b|trending\s*:/.test(t)) fail("P7", f, "phantom `trending` flag (not in trending payload)");
    } else if (re.test(t)) {
      fail("P7", f, `phantom field \`${name}\` not provided by /api/trending contract`);
    }
  }
  if (/\.cover\b(?!Url)/.test(t) && /book\.cover(?![A-Za-z])/.test(t)) {
    fail("P7", f, "reads book.cover — contract field is coverUrl");
  }
  if (/cover=\{[^}]*\.cover[^U]/.test(t)) {
    fail("P7", f, "passes .cover to BookCover — contract field is coverUrl");
  }
}
// coverUrl must be the field components pass:
for (const f of srcJsx) {
  const t = codeOnly(textOf(f));
  if (/cover=\{book\.cover\}/.test(t) || /cover=\{primary\.cover\}/.test(t)) {
    fail("P7", f, "passes .cover instead of .coverUrl");
  }
}
// NYT phantom source in 3 files:
for (const f of srcJsx) {
  if (/\bNYT\b/.test(codeOnly(textOf(f)))) fail("P7", f, "phantom NYT source label");
}

// ── P8: Secrets — no VITE_-prefixed secrets ─────────────────────────────────
const P8_RE = /VITE_[A-Z_]*(SECRET|SERVICE_ROLE|TOKEN|REDIS|CRON|ADMIN)/;
const secretFiles = [
  ...srcJsx,
  indexHtml,
  join(root, "vite.config.js"),
  ...(existsSync(join(root, ".env.example")) ? [join(root, ".env.example")] : []),
];
for (const f of secretFiles) {
  if (!existsSync(f)) continue;
  if (P8_RE.test(textOf(f))) fail("P8", f, "VITE_-prefixed secret reference in browser-exposed file");
}

// ── P9: Capability claims match installed deps ───────────────────────────────
// Every backticked/inline GSAP capability named in agent docs must exist in
// package.json deps or src imports. SplitText/morphSVG/etc. are Club plugins.
{
  const docFiles = [join(root, "SKILL.md"), join(root, "AGENTS.md")].filter(existsSync);
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
  const srcText = srcJsx.map(textOf).join("\n");
  const CLUB = ["SplitText", "morphSVG", "DrawSVG", "MotionPath", "ScrollSmoother", "InertiaPlugin"];
  for (const f of docFiles) {
    const t = textOf(f);
    for (const cap of CLUB) {
      if (new RegExp(cap, "i").test(t) && !new RegExp(cap).test(srcText)) {
        fail("P9", f, `claims GSAP capability "${cap}" with no import in src/ (Club plugin, not installed)`);
      }
    }
    if (/useGSAP/.test(t) && !/useGSAP/.test(srcText)) {
      fail("P9", f, 'claims "useGSAP" with no import in src/');
    }
  }
  if (!deps.gsap) fail("P9", join(root, "package.json"), "gsap dependency missing (unexpected)");
}

// ── P10: Font-loading duplication ───────────────────────────────────────────
{
  const html = textOf(indexHtml);
  const css = existsSync(indexCss) ? textOf(indexCss) : "";
  const htmlFonts = /fonts\.googleapis\.com/.test(html);
  const cssImports = [...css.matchAll(/@import\s+url\(["']([^"']+)["']\)/g)].map((m) => m[1]).filter((u) => u.includes("googleapis"));
  if (htmlFonts && cssImports.length > 0) {
    fail("P10", indexCss, `@import font loading duplicates index.html <link> (${cssImports.join(", ")})`);
  }
  if (/IBM[\s+]+Plex[\s+]+Mono/i.test(css) && !/IBM[\s+]+Plex[\s+]+Mono/i.test(html)) {
    // informational only if the CSS demands a font the HTML never loads
    warn("P10", indexCss, "IBM Plex Mono referenced in CSS but not loaded in index.html");
  }
}

// ── P11: Every in-page anchor resolves to a rendered id ────────────────────
// Catches nav/footer links pointing at sections that lost their id (the
// #source-health dead-anchor bug found in Phase 4).
{
  const all = [...srcJsx, indexHtml];
  const ids = new Set();
  const anchors = [];
  for (const f of all) {
    const t = textOf(f);
    for (const m of t.matchAll(/\bid=["']([A-Za-z][\w-]*)["']/g)) ids.add(m[1]);
    for (const m of t.matchAll(/href=["'](#[A-Za-z][\w-]*)["']/g)) anchors.push({ file: f, href: m[1] });
  }
  for (const { file, href } of anchors) {
    if (href === "#") {
      fail("P11", file, 'href="#" (no destination — use a real anchor or a button)');
      continue;
    }
    if (!ids.has(href.slice(1))) fail("P11", file, `anchor ${href} has no matching id in the app`);
  }
}

// ── Report ───────────────────────────────────────────────────────────────────
for (const w of warnings) console.log(`WARN ${w}`);
if (failures.length) {
  console.log(`\ncheck:honesty FAILED — ${failures.length} failure(s):`);
  for (const f of failures) console.log(`  ${f}`);
  console.log(`\n(${warnings.length} warning(s) omitted from failure count)`);
  process.exit(1);
}
console.log(`check:honesty PASSED — all probes green (${warnings.length} warning(s)).`);
