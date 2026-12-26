/* Shell: header, client-side router with route transitions, toast, reveals, theme, mobile nav. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import GuideHeader from "../content/guide/header.jsx";
import QuestHeader from "../content/quest/header.jsx";
import Footer from "../content/footer.jsx";
import FooterStates from "../content/footer-states.jsx";
import META from "../content/meta.json";
import { AppCtx, hooks, prefixed, reduceMotion } from "../lib/ui.jsx";
import { observeReveals } from "../lib/motion.jsx";
import { JourneyProvider, JourneyHeader, JourneyNotice } from "../journey/Journey.jsx";
import { loaders, routeFor, urlFor, baseFrom } from "./routes.js";

const FOOTERS = { footer: Footer, "footer-states": FooterStates };
const NAV_PAGE = { "index.html": "index", "benefits.html": "benefits", "calculators.html": "calculators", "timeline.html": "timeline", "states.html": "states", "sources.html": "sources" };
const wait = ms => new Promise(r => setTimeout(r, ms));

function Header({ variant, page, mounted }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState(null);
  const navRef = useRef(null), btnRef = useRef(null);
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const onMq = e => { let stored = null; try { stored = localStorage.getItem("atu-theme"); } catch (_) {} if (!stored) setTheme(e.matches ? "dark" : "light"); };
    if (mq && mq.addEventListener) mq.addEventListener("change", onMq);
    return () => { window.removeEventListener("scroll", onScroll); if (mq && mq.removeEventListener) mq.removeEventListener("change", onMq); };
  }, []);
  useEffect(() => {
    if (!theme) return;
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = theme === "dark" ? "#060a14" : "#f3f6fa";
  }, [theme]);
  const setNav = useCallback((v, focusBack) => {
    setOpen(v);
    document.body.classList.toggle("nav-open", v);
    if (v) requestAnimationFrame(() => { const first = navRef.current && navRef.current.querySelector("a"); first && first.focus({ preventScroll: true }); });
    else if (focusBack && btnRef.current) btnRef.current.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") setNav(false, true); };
    const onDoc = e => { if (navRef.current && !navRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) setNav(false); };
    const bp = variant === "quest" ? 880 : 768;
    const onResize = () => { if (window.innerWidth > bp) setNav(false); };
    document.addEventListener("keydown", onKey); document.addEventListener("click", onDoc); window.addEventListener("resize", onResize);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onDoc); window.removeEventListener("resize", onResize); };
  }, [open, variant]);
  useEffect(() => () => document.body.classList.remove("nav-open"), []);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let pill = nav.querySelector(".nav-glass-pill");
    if (!pill) { pill = document.createElement("span"); pill.className = "nav-glass-pill"; pill.setAttribute("aria-hidden", "true"); nav.prepend(pill); }
    const moveTo = el => {
      if (!el || window.innerWidth <= 880) { pill.classList.remove("is-ready"); return; }
      const nr = nav.getBoundingClientRect(), er = el.getBoundingClientRect();
      if (!er.width) { pill.classList.remove("is-ready"); return; }
      pill.style.setProperty("--pill-x", (er.left - nr.left) + "px");
      pill.style.setProperty("--pill-y", (er.top - nr.top) + "px");
      pill.style.setProperty("--pill-w", er.width + "px");
      pill.style.setProperty("--pill-h", er.height + "px");
      pill.classList.add("is-ready");
    };
    const active = () => nav.querySelector('a[aria-current="page"]');
    const sync = () => moveTo(active());
    sync();
    const onOver = e => { const a = e.target.closest && e.target.closest("a"); if (a && nav.contains(a)) moveTo(a); };
    const onLeave = () => sync();
    nav.addEventListener("pointerover", onOver);
    nav.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", sync);
    return () => { nav.removeEventListener("pointerover", onOver); nav.removeEventListener("pointerleave", onLeave); window.removeEventListener("resize", sync); };
  }, [page, variant, mounted]);

  const props = prefixed({
    "site-header": cls => ({ className: cls + (scrolled ? " scrolled" : "") }),
    "site-nav": cls => ({
      className: cls + (open ? " open" : ""), ref: navRef,
      onClick: e => { if (e.target.closest("a")) setNav(false); },
      onKeyDown: e => {
        if (e.key !== "Tab" || !open) return;
        const links = Array.from(navRef.current.querySelectorAll("a")), last = links[links.length - 1];
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); btnRef.current.focus(); }
      }
    }),
    "theme-toggle": () => mounted && theme ? {
      "aria-label": theme === "dark" ? "Switch to light theme" : "Switch to dark theme", "aria-pressed": String(theme === "dark"),
      onClick: () => { const next = theme === "dark" ? "light" : "dark"; setTheme(next); try { localStorage.setItem("atu-theme", next); } catch (e) {} }
    } : {},
    "nav-toggle": () => ({ ref: btnRef, "aria-expanded": String(open), "aria-label": open ? "Close menu" : "Open menu", onClick: () => setNav(!open) })
  }, [["nav:", href => ({ "aria-current": NAV_PAGE[href] === page ? "page" : undefined })]]);
  const slots = variant === "quest" ? { "journey-header": <JourneyHeader /> } : {};
  const H = variant === "quest" ? QuestHeader : GuideHeader;
  return <H {...hooks(props, slots)} />;
}

export function App({ variant, page: page0, Initial, htmlStyle }) {
  const [route, setRoute] = useState({ page: page0, Comp: Initial, n: 0, hash: "", restore: null });
  const [phase, setPhase] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [version, setVersion] = useState(0);
  const [toastState, setToastState] = useState({ msg: "", show: false });
  const [announce, setAnnounce] = useState("");
  const toastTimer = useRef(null), base = useRef(null), busy = useRef(0);
  const routeRef = useRef(route); routeRef.current = route;

  const toast = useCallback(msg => {
    setToastState({ msg, show: true });
    clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToastState(t => ({ ...t, show: false })), 2600);
  }, []);
  const bump = useCallback(() => setVersion(v => v + 1), []);

  const navigate = useCallback(async (href, { push = true, restore = null } = {}) => {
    const url = new URL(href, location.href);
    const page = routeFor(variant, base.current, url.pathname);
    if (!page) { location.assign(url.href); return; }
    const ticket = ++busy.current;
    const slow = setTimeout(() => setLoading(true), 120);
    let mod;
    try { mod = await loaders[variant][page](); } catch (e) { location.assign(url.href); return; }
    clearTimeout(slow); setLoading(false);
    if (ticket !== busy.current) return;
    if (push) {
      try { history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, ""); } catch (e) {}
      history.pushState({ scroll: 0 }, "", urlFor(base.current, page, htmlStyle) + url.search + url.hash);
    }
    const swap = () => flushSync(() => setRoute(r => ({ page, Comp: mod.default, n: r.n + 1, hash: url.hash, restore })));
    if (reduceMotion()) { swap(); return; }
    setPhase("route-leave");
    await wait(130);
    if (ticket !== busy.current) return;
    swap();
    setPhase("route-enter");
    setTimeout(() => { if (ticket === busy.current) setPhase(""); }, 450);
  }, [variant, htmlStyle]);

  useEffect(() => {
    base.current = baseFrom(location.pathname, page0);
    setMounted(true);
    const onClick = e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      const page = routeFor(variant, base.current, url.pathname);
      if (!page) return;
      if (page === routeRef.current.page) {
        if (url.hash) return;             // same page: let the browser jump to the anchor
        if (url.search === location.search) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" }); return; }
      }
      e.preventDefault();
      navigate(url.href);
    };
    const onPop = e => {
      const page = routeFor(variant, base.current, location.pathname);
      if (!page) { location.reload(); return; }
      if (page === routeRef.current.page) return;   // hash-only history step
      navigate(location.href, { push: false, restore: e.state && typeof e.state.scroll === "number" ? e.state.scroll : 0 });
    };
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => { document.removeEventListener("click", onClick); window.removeEventListener("popstate", onPop); };
  }, [variant, navigate]);

  // After a client-side route change: title/meta, scroll, focus, screen-reader announcement.
  useLayoutEffect(() => {
    if (route.n === 0) return;
    const m = META[variant][route.page];
    document.title = m.title;
    for (const [sel, val] of m.tags) { const el = document.head.querySelector(sel); if (el) el.setAttribute("content", val); }
    const target = route.hash && document.getElementById(decodeURIComponent(route.hash.slice(1)));
    if (target) target.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: route.restore || 0, behavior: "instant" });
    const main = document.getElementById("main");
    if (main && !target) main.focus({ preventScroll: true });
    setAnnounce(m.title);
  }, [route.n]);

  // Scroll reveals for the current page, including content React adds later.
  useEffect(() => {
    const main = document.getElementById("main"); if (!main) return;
    let stop = observeReveals(main);
    const mo = new MutationObserver(() => { stop(); stop = observeReveals(main); });
    mo.observe(main, { childList: true, subtree: true });
    return () => { mo.disconnect(); stop(); };
  }, [route.n]);

  const ctx = useMemo(() => ({ variant, page: route.page, mounted, version, bump, toast, navigate }), [variant, route.page, mounted, version, bump, toast, navigate]);
  const F = FOOTERS[META[variant][route.page].footer] || Footer;
  const Comp = route.Comp;
  const body = <>
    <div className={"route-progress" + (loading ? " on" : "")} aria-hidden="true"></div>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header variant={variant} page={route.page} mounted={mounted} />
    <main id="main" tabIndex={-1} className={phase || undefined}>
      <Comp key={route.n} />
    </main>
    <F h={() => ({})} s={(k, f) => f ?? null} />
    <div className={"toast" + (toastState.show ? " show" : "")} role="status" aria-live="polite" id="toast">{toastState.msg}</div>
    {variant === "quest" ? <JourneyNotice /> : null}
    <p className="sr-only" aria-live="polite" id="route-announcer">{announce}</p>
  </>;
  return <AppCtx.Provider value={ctx}>{variant === "quest" ? <JourneyProvider>{body}</JourneyProvider> : body}</AppCtx.Provider>;
}
