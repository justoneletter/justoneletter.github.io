/* Build: bundle the React app into studio/veterans/app/ and prerender every route to HTML.
 * Usage: npm run build   (from veterans-src/). Never touches anything outside studio/veterans/. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";
import * as esbuild from "esbuild";

const ROOT = path.resolve(".");
const SITE = path.resolve("../studio/veterans");
const APP = path.join(SITE, "app");
const TMP = path.resolve(".tmp");
const HEADS = JSON.parse(fs.readFileSync("src/content/heads.json", "utf8"));
const ROUTES = { guide: ["index", "benefits", "calculators", "timeline", "states", "sources", "privacy"], quest: ["index", "benefits", "calculators", "timeline", "states", "sources"] };
const FILE = (variant, page) => path.join(SITE, variant === "quest" ? "quest" : "", page + ".html");

/* ---- Heads: verbatim from the pre-React pages; Privacy is derived from Home's. ---- */
function privacyHead(h) {
  const t = "Privacy — After the Uniform", d = "Built to know as little about you as possible. No account, no analytics, no trackers; your answers stay on this device.";
  return h.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${d}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${t}`).replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${t}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${d}`).replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${d}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1https://just1letter.com/veterans/privacy`);
}
HEADS.guide.privacy = { head: privacyHead(HEADS.guide.index.head), footer: "footer" };
const decode = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const META = {};
for (const v of Object.keys(ROUTES)) {
  META[v] = {};
  for (const p of ROUTES[v]) {
    const h = HEADS[v][p].head, tags = [];
    for (const [sel, re] of [['meta[name="description"]', /<meta name="description" content="([^"]*)"/], ['meta[property="og:title"]', /<meta property="og:title" content="([^"]*)"/],
      ['meta[property="og:description"]', /<meta property="og:description" content="([^"]*)"/], ['meta[property="og:url"]', /<meta property="og:url" content="([^"]*)"/],
      ['meta[property="og:image"]', /<meta property="og:image" content="([^"]*)"/], ['meta[property="og:image:alt"]', /<meta property="og:image:alt" content="([^"]*)"/],
      ['meta[name="twitter:title"]', /<meta name="twitter:title" content="([^"]*)"/], ['meta[name="twitter:description"]', /<meta name="twitter:description" content="([^"]*)"/],
      ['meta[name="twitter:image"]', /<meta name="twitter:image" content="([^"]*)"/]]) { const m = re.exec(h); if (m) tags.push([sel, decode(m[1])]); }
    META[v][p] = { title: decode(/<title>([^<]*)<\/title>/.exec(h)[1]), footer: HEADS[v][p].footer, tags };
  }
}
fs.writeFileSync("src/content/meta.json", JSON.stringify(META));

/* ---- Client bundle ---- */
fs.rmSync(APP, { recursive: true, force: true });
const common = { bundle: true, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", logLevel: "warning", loader: { ".json": "json" } };
const entryPoints = {};
for (const v of Object.keys(ROUTES)) for (const p of ROUTES[v]) entryPoints[`${v}-${p}`] = `src/entries/${v}-${p}.jsx`;
const client = await esbuild.build({ ...common, entryPoints, outdir: APP, format: "esm", splitting: true, minify: true, target: ["es2020"],
  entryNames: "[name]-[hash]", chunkNames: "[name]-[hash]", metafile: true });
await esbuild.build({ entryPoints: ["src/styles/motion.css"], outfile: path.join(APP, "motion.css"), bundle: true, minify: true, legalComments: "none", logLevel: "warning" });
const outputs = client.metafile.outputs;
const rel = f => path.relative(APP, path.resolve(f)).split(path.sep).join("/");
const entryOut = (v, p) => Object.keys(outputs).find(f => outputs[f].entryPoint === `src/entries/${v}-${p}.jsx`);
function staticDeps(f, seen = new Set()) {
  for (const imp of outputs[f].imports) if (imp.kind === "import-statement" && !seen.has(imp.path)) { seen.add(imp.path); staticDeps(imp.path, seen); }
  return seen;
}

/* ---- SSR bundle + prerender ---- */
fs.mkdirSync(TMP, { recursive: true });
await esbuild.build({ ...common, entryPoints: ["src/ssr.jsx"], outfile: path.join(TMP, "ssr.cjs"), platform: "node", format: "cjs" });
const require = createRequire(import.meta.url);
const NAMES = ["SOURCES", "VA_RATES_2027", "ROW_LABELS", "vaComp", "combineValues", "roundVA", "LIMB_PAIRS", "qualifyingPairs", "evalWithBilateral", "combinedRating", "shiftDate", "daysBetween", "todayIso", "fmtDate", "bddWindow", "GI_2026", "rateOfPursuit", "giMHA", "ACTIVE", "RETIRING", "ratingNum", "kidsCount", "rankBenefits", "FEDERAL_BENEFITS", "STATE_VERIFIED", "STATE_INFO", "STATE_BENEFITS", "PROFILE_KEY", "loadProfile", "saveProfile", "clearProfile"];
function loadGlobals(variant) {
  const src = fs.readFileSync(path.join(SITE, variant === "quest" ? "quest" : "", "data.js"), "utf8");
  const got = new Function("module", src + `\n;return {${NAMES.join(",")}};`)(undefined);
  Object.assign(globalThis, got);
  globalThis.ATUJourneyModel = variant === "quest" ? require(path.join(SITE, "quest/js/journey-model.js")) : undefined;
}
const ssr = require(path.join(TMP, "ssr.cjs"));
const sizes = [];
for (const variant of Object.keys(ROUTES)) {
  loadGlobals(variant);
  const pre = variant === "quest" ? "../app/" : "app/";
  for (const page of ROUTES[variant]) {
    const html = ssr.render(variant, page);
    const mainOut = entryOut(variant, page);
    const deps = staticDeps(mainOut);
    const preload = [...deps].map(d => `<link rel="modulepreload" href="${pre}${rel(d)}">`).join("\n");
    let head = HEADS[variant][page].head.trim();
    head = head.replace(/(<link rel="stylesheet" href="(?:styles|journey)\.css">)(?![\s\S]*<link rel="stylesheet" href="(?:styles|journey)\.css">)/, `$1\n<link rel="stylesheet" href="${pre}motion.css">`);
    const scripts = `<script src="data.js"></script>${variant === "quest" ? '<script src="js/journey-model.js"></script>' : ""}<script type="module" src="${pre}${rel(mainOut)}"></script>`;
    const doc = `<!DOCTYPE html>\n<html lang="en">\n<head>\n${head}\n${preload}\n</head>\n<body>\n<div id="app" data-variant="${variant}" data-page="${page}">${html}</div>\n${scripts}\n</body>\n</html>\n`;
    fs.writeFileSync(FILE(variant, page), doc);
    sizes.push([path.relative(SITE, FILE(variant, page)), doc.length]);
  }
}

/* ---- Retire the pre-React page scripts (the shared data and model files stay). ---- */
for (const f of ["app.js", "icons.js", "dashboard.js", "benefits.js", "calculators.js", "states.js", "timeline.js", "journey.js"])
  for (const dir of ["js", "quest/js"]) fs.rmSync(path.join(SITE, dir, f), { force: true });

/* ---- Report ---- */
let total = 0, totalGz = 0;
const rows = Object.keys(outputs).filter(f => f.endsWith(".js")).map(f => { const b = fs.readFileSync(f); const gz = zlib.gzipSync(b, { level: 9 }).length; total += b.length; totalGz += gz; return [rel(f), b.length, gz]; });
rows.sort((a, b) => b[2] - a[2]);
const report = { total, totalGz, files: rows, perPage: {} };
for (const v of Object.keys(ROUTES)) for (const p of ROUTES[v]) {
  const files = new Set([entryOut(v, p), ...staticDeps(entryOut(v, p))]);
  let gz = 0; for (const f of files) gz += zlib.gzipSync(fs.readFileSync(f), { level: 9 }).length;
  report.perPage[`${v}/${p}`] = gz;
}
fs.writeFileSync(path.join(TMP, "bundle-report.json"), JSON.stringify(report, null, 1));
console.log(`JS total ${(total / 1024).toFixed(1)} KB, gzip ${(totalGz / 1024).toFixed(1)} KB across ${rows.length} files`);
for (const [k, v] of Object.entries(report.perPage)) console.log(`  ${k}: ${(v / 1024).toFixed(1)} KB gz loaded`);
