/* Shared UI: theme toggle, mobile nav, header state, scroll reveals, toast, helpers. No network calls. */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
const extLink = (url, text, cls) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${cls ? ` class="${cls}"` : ""}>${text}<span class="sr-only"> (opens official site in a new tab)</span></a>`;
function citeHtml(key, extra) {
  const s = SOURCES[key];
  const bits = [s.effective && `Effective ${esc(s.effective)}`, s.pageUpdated && `Page updated ${esc(s.pageUpdated)}`, s.reviewed && `Reviewed ${esc(s.reviewed)}`].filter(Boolean).join(" · ");
  return `<p class="cite">${icon("file")}<span>Source: ${extLink(s.url, esc(s.title))}${bits ? " · " + bits : ""}${extra || ""}</span></p>`;
}
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---- Theme ---- */
const THEME_KEY = "atu-theme";
const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
function currentTheme() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  const meta = $('meta[name="theme-color"]'); if (meta) meta.content = t === "dark" ? "#070b13" : "#f6f7f9";
  $$(".theme-toggle").forEach(b => { b.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme"); b.setAttribute("aria-pressed", String(t === "dark")); });
}
applyTheme(currentTheme());
$$(".theme-toggle").forEach(b => b.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
}));
if (mq && mq.addEventListener) mq.addEventListener("change", e => {
  let stored = null; try { stored = localStorage.getItem(THEME_KEY); } catch (_) {}
  if (!stored) applyTheme(e.matches ? "dark" : "light");
});

/* ---- Mobile nav ---- */
const navBtn = $(".nav-toggle"), nav = $("#site-nav");
function setNav(open, focusBack) {
  if (!navBtn || !nav) return;
  navBtn.setAttribute("aria-expanded", String(open));
  navBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  nav.classList.toggle("open", open);
  document.body.classList.toggle("nav-open", open);
  if (open) { const first = nav.querySelector("a"); first && first.focus({ preventScroll: true }); }
  else if (focusBack) navBtn.focus();
}
if (navBtn && nav) {
  navBtn.addEventListener("click", () => setNav(navBtn.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) setNav(false, true); });
  document.addEventListener("click", e => { if (nav.classList.contains("open") && !nav.contains(e.target) && !navBtn.contains(e.target)) setNav(false); });
  nav.addEventListener("click", e => { if (e.target.closest("a")) setNav(false); });
  // keep keyboard focus inside the open menu (menu + toggle)
  nav.addEventListener("keydown", e => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const links = $$("a", nav); const last = links[links.length - 1];
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); navBtn.focus(); }
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 768 && nav.classList.contains("open")) setNav(false); });
}

/* ---- Header border on scroll ---- */
const header = $(".site-header");
const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* ---- Scroll reveals (CSS disables them under prefers-reduced-motion) ---- */
function observeReveals(root) {
  const els = $$(".reveal:not(.in)", root || document);
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  els.forEach(e => io.observe(e));
}
observeReveals();
