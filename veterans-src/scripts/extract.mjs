/* One-time code generator: turns the hand-tuned static HTML of the pre-React guide
 * into JSX modules so every word, number, link and date carries over byte-for-byte.
 * Interactive regions get hook points: h(key) spreads props, s(key, fallback) fills slots.
 * Usage: node scripts/extract.mjs <legacy studio/veterans dir>
 * Output: src/content/** (committed). Re-run only if you want to regenerate from a snapshot. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { parseDocument } from "htmlparser2";

const SRC = path.resolve(process.argv[2] || "../studio/veterans");
const OUT = path.resolve("src/content");
const PAGES = ["index", "benefits", "calculators", "timeline", "states", "sources"];

// icons.js is the single source for icon path data: load it so inline SVGs can be verified.
const iconsCtx = {}; vm.createContext(iconsCtx);
vm.runInContext(fs.readFileSync(path.join(SRC, "js/icons.js"), "utf8") + ";this.ICONS=ICONS;this.icon=icon;", iconsCtx);
const { ICONS, icon } = iconsCtx;
fs.mkdirSync(path.resolve("src/lib"), { recursive: true });
fs.writeFileSync(path.resolve("src/lib/icon-data.js"), "/* Copied from the pre-React js/icons.js (Lucide-style paths). */\nexport const ICONS = " + JSON.stringify(ICONS, null, 0).replace(/","/g, '",\n"') + ";\n");

let iconHits = 0, iconMisses = 0;
function iconize(html) {
  return html.replace(/<svg class="([^"]*)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1\.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">(.*?)<\/svg>/gs, (all, cls, inner) => {
    const toks = cls.split(" ");
    for (let i = toks.length - 1; i >= 0; i--) {
      const m = /^i-(.+)$/.exec(toks[i]);
      if (!m) continue;
      const name = m[1], base = toks.slice(0, i).concat(toks.slice(i + 1)).join(" ");
      if (ICONS[name] !== undefined && icon(name, base) === all) { iconHits++; return `<x-icon n="${name}" c="${base}"></x-icon>`; }
    }
    iconMisses++; return all;
  });
}

const ATTR = { class: "className", for: "htmlFor", tabindex: "tabIndex", autocomplete: "autoComplete", spellcheck: "spellCheck", inputmode: "inputMode",
  novalidate: "noValidate", readonly: "readOnly", maxlength: "maxLength", minlength: "minLength", colspan: "colSpan", rowspan: "rowSpan", crossorigin: "crossOrigin",
  srcset: "srcSet", datetime: "dateTime", enterkeyhint: "enterKeyHint", "stroke-width": "strokeWidth", "stroke-linecap": "strokeLinecap", "stroke-linejoin": "strokeLinejoin",
  "fill-rule": "fillRule", "clip-rule": "clipRule", "stroke-miterlimit": "strokeMiterlimit", "stroke-dasharray": "strokeDasharray", focusable: "focusable", "xlink:href": "xlinkHref" };
const BOOL = new Set(["hidden", "required", "disabled", "multiple", "open", "novalidate", "readonly", "checked", "selected", "autofocus"]);
const VOID = new Set(["br", "input", "img", "hr", "meta", "link", "source", "wbr", "col", "area"]);
const NO_WS = new Set(["select", "optgroup", "table", "thead", "tbody", "tfoot", "tr", "colgroup"]);
const q = s => JSON.stringify(s);

/* Hook rules. Return {props, children, append, before, cls} keys. ctx carries the enclosing benefit id. */
function rules(el, page, variant, ctx) {
  const a = el.attribs || {}, id = a.id, cls = (a.class || "").split(/\s+/), r = {};
  const has = c => cls.includes(c);
  // header (generated per variant)
  if (page === "header") {
    if (el.name === "header") r.props = "site-header";
    if (id === "site-nav") r.props = "site-nav";
    if (el.name === "a" && el.parent && el.parent.attribs && el.parent.attribs.id === "site-nav") r.props = "nav:" + a.href;
    if (has("theme-toggle")) { r.props = "theme-toggle"; if (variant === "quest") r.before = "journey-header"; }
    if (has("nav-toggle")) r.props = "nav-toggle";
    if (r.props && a.class) r.cls = a.class;
    return r;
  }
  if (page === "index") {
    if (id === "onboard-form" || id === "clear" || id === "claim-help-dash") r.props = id;
    if (id === "f-state") r.children = "f-state";
    if (id === "dash-sub" || id === "dash" || id === "journey-content") r.children = id;
    if (has("help-for-you") && ctx.help) r.props = "help-for-you";
    if (has("help-reason") && ctx.help) { r.props = "help-reason"; r.children = "help-reason"; }
  }
  if (page === "benefits") {
    if (id === "q" || id === "no-results" || id === "reset-filters") r.props = id;
    if (id === "chips") { r.children = "chips"; r.before = "journey-filter"; }
    if (id === "count") r.children = "count";
    if (el.name === "article" && has("benefit")) { r.props = "card:" + id; r.append = "bj:" + id; }
    if (el.name === "h3" && ctx.benefit) { r.props = "h3:" + ctx.benefit; r.children = "t:" + ctx.benefit; }
    if (el.name === "section" && has("cat-group")) r.props = "g:" + a["data-group"];
  }
  if (page === "calculators") {
    if (/^(va-comp|combined|bdd|retirement|sbp|gi-bill)-form$/.test(id || "")) r.props = id;
    if (/^(va-comp|combined|bdd|retirement|sbp|gi-bill)-out$/.test(id || "")) r.children = id;
    if (id === "rating-rows") r.children = id;
    if (id === "vc-rating") r.children = id;
    if (id === "add-rating" || id === "example-rating" || id === "gi-bah-field") r.props = id;
    if (el.name === "section" && has("tool")) r.append = "tool:" + id;
    if (el.name === "a" && ctx.subnav) r.props = "subnav:" + a.href;
  }
  if (page === "timeline") {
    if (id === "tl-form") r.props = id;
    if (id === "timeline") { r.props = id; r.children = id; }
    if (has("form-actions") && ctx.tlform) r.append = "tl-actions";
    if (el.name === "li" && a["data-check"]) { r.props = "check:" + a["data-check"]; r.append = "mark:" + a["data-check"]; }
  }
  if (page === "states") {
    if (id === "state-picker" || id === "state-pick" || id === "state-empty") r.props = id;
    if (el.name === "section" && has("state-panel")) { r.props = "panel:" + a["data-state"]; r.append = "sj:" + a["data-state"]; }
  }
  if (r.props && a.class) r.cls = a.class;
  return r;
}

function attrsJsx(el, skip = new Set()) {
  const out = [];
  let selectDefault = null;
  if (el.name === "select") {
    const sel = [];
    (function walk(n) { for (const c of n.children || []) { if (c.name === "option" && c.attribs && "selected" in c.attribs) sel.push(c.attribs.value ?? textOf(c)); walk(c); } })(el);
    if (sel.length) selectDefault = sel[0];
  }
  for (const [k0, v] of Object.entries(el.attribs || {})) {
    if (skip.has(k0)) continue;
    if (k0 === "style") throw new Error("inline style found");
    if (/^on/i.test(k0)) throw new Error("inline handler found");
    if (el.name === "option" && k0 === "selected") continue;
    let k = ATTR[k0] || k0;
    if (el.name === "input" && k0 === "value") k = "defaultValue";
    if (el.name === "input" && k0 === "checked") { out.push("defaultChecked"); continue; }
    if (BOOL.has(k0) && (v === "" || v === k0)) { out.push(k); continue; }
    out.push(`${k}=${q(v)}`);
  }
  if (selectDefault !== null) out.push(`defaultValue=${q(selectDefault)}`);
  return out.length ? " " + out.join(" ") : "";
}
function textOf(n) { return n.type === "text" ? n.data : (n.children || []).map(textOf).join(""); }

function gen(nodes, page, variant, ctx, pre) {
  let s = "";
  for (const n of nodes) s += genNode(n, page, variant, ctx, pre);
  return s;
}
function genNode(n, page, variant, ctx, pre) {
  if (n.type === "comment" || n.type === "directive") return "";
  if (n.type === "text") {
    let t = n.data;
    const parentName = n.parent && n.parent.name;
    if (!pre) { if (NO_WS.has(parentName) && !t.trim()) return ""; t = t.replace(/\s+/g, " "); }
    if (!t) return "";
    return `{${q(t)}}`;
  }
  if (n.type !== "tag" && n.type !== "script" && n.type !== "style") return "";
  if (n.name === "script") throw new Error("script inside content");
  if (n.name === "x-icon") return `<Icon n=${q(n.attribs.n)} c=${q(n.attribs.c)}/>`;
  const a = n.attribs || {};
  const sub = { ...ctx };
  if (page === "benefits" && n.name === "article" && (a.class || "").split(/\s+/).includes("benefit")) sub.benefit = a.id;
  if (page === "benefits" && n.name === "h3" && ctx.benefit) { if (ctx.h3done) {} }
  if (page === "index" && a["data-help-card"] !== undefined && a.id === "claim-help-dash") sub.help = true;
  if (page === "calculators" && (a.class || "").split(/\s+/).includes("subnav")) sub.subnav = true;
  if (page === "timeline" && a.id === "tl-form") sub.tlform = true;
  const r = rules(n, page, variant, ctx);
  const skip = new Set(page === "header" && n.name === "a" ? ["aria-current"] : []);
  let attrs = attrsJsx(n, skip);
  if (r.props) attrs += ` {...h(${q(r.props)}${r.cls ? ", " + q(r.cls) : ""})}`;
  const isPre = pre || n.name === "pre" || n.name === "textarea";
  let open = `<${n.name}${attrs}`;
  let res;
  if (VOID.has(n.name)) res = open + "/>";
  else {
    let inner = gen(n.children || [], page, variant, sub, isPre);
    if (r.children) inner = `{s(${q(r.children)}, ${inner ? "<>" + inner + "</>" : "null"})}`;
    if (r.append) inner += `{s(${q(r.append)})}`;
    res = `${open}>${inner}</${n.name}>`;
  }
  if (r.before) res = `{s(${q(r.before)})}` + res;
  return res;
}

function pageParts(file) {
  const raw = iconize(fs.readFileSync(file, "utf8"));
  const doc = parseDocument(raw, { lowerCaseAttributeNames: false, lowerCaseTags: false, decodeEntities: true });
  const find = (n, pred) => { if (pred(n)) return n; for (const c of n.children || []) { const f = find(c, pred); if (f) return f; } return null; };
  const main = find(doc, n => n.name === "main");
  const header = find(doc, n => n.name === "header");
  const footer = find(doc, n => n.name === "footer");
  const head = raw.slice(raw.indexOf("<head>") + 6, raw.indexOf("</head>"));
  const rawFile = fs.readFileSync(file, "utf8");
  const headRaw = rawFile.slice(rawFile.indexOf("<head>") + 6, rawFile.indexOf("</head>"));
  return { doc, main, header, footer, headRaw, find };
}

function module(name, jsx, hooks) {
  return `/* GENERATED by scripts/extract.mjs from the pre-React page markup. Text, numbers, links and dates are verbatim. */\nimport { Icon } from "../../lib/icon.jsx";\nexport default function ${name}({ h, s }) {\n  return (<>${jsx}</>);\n}\n`;
}

fs.rmSync(OUT, { recursive: true, force: true });
const heads = {};
const mainHash = {};
const footers = {};
for (const variant of ["guide", "quest"]) {
  fs.mkdirSync(path.join(OUT, variant), { recursive: true });
  heads[variant] = {};
  for (const page of PAGES) {
    const file = path.join(SRC, variant === "quest" ? "quest" : "", page + ".html");
    const p = pageParts(file);
    const jsx = gen(p.main.children, page, variant, {}, false);
    const Name = page[0].toUpperCase() + page.slice(1);
    const key = page + ":" + jsx;
    if (variant === "quest" && mainHash[key]) {
      fs.writeFileSync(path.join(OUT, variant, page + ".jsx"), `/* Quest uses the same ${page} markup as the guide. */\nexport { default } from "../guide/${page}.jsx";\n`);
    } else {
      fs.writeFileSync(path.join(OUT, variant, page + ".jsx"), module(Name, jsx));
      mainHash[key] = true;
    }
    heads[variant][page] = { head: p.headRaw, mainAttrs: p.main.attribs };
    if (page === "timeline") {
      const checks = {};
      (function walk(n) { for (const c of n.children || []) { if (c.attribs && c.attribs["data-check"]) checks[c.attribs["data-check"]] = textOf(c).trim(); walk(c); } })(p.main);
      heads[variant][page].checks = checks;
    }
    if (page === "index") {
      fs.writeFileSync(path.join(OUT, variant, "header.jsx"), module("Header", gen([p.header], "header", variant, {}, false)));
      if (variant === "guide") {
        const priv = p.find(p.doc, n => n.attribs && n.attribs.id === "privacy");
        fs.writeFileSync(path.join(OUT, variant, "privacy.jsx"), module("Privacy", gen([priv], "privacy", variant, {}, false)));
      }
    }
    // footers: one module per distinct footer (the states page carries a later review date)
    const f = gen([p.footer], "footer", variant, {}, false), h0 = gen([p.header], "header", variant, {}, false);
    if (!(f in footers)) { const n = Object.keys(footers).length ? "footer-" + page : "footer"; footers[f] = n; fs.writeFileSync(path.join(OUT, n + ".jsx"), module("Footer", f).replace("../../lib", "../lib")); }
    heads[variant][page].footer = footers[f];
    const refH = fs.readFileSync(path.join(OUT, variant, "header.jsx"), "utf8");
    if (!refH.includes(h0)) throw new Error(`header differs: ${variant}/${page}`);
  }
}
fs.writeFileSync(path.join(OUT, "heads.json"), JSON.stringify(heads, null, 1));
console.log("icons inlined as <Icon>:", iconHits, "kept literal:", iconMisses);
