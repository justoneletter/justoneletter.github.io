/* Micro-interactions. Every effect checks prefers-reduced-motion and falls back to an instant change. */
import { useEffect, useRef, useState } from "react";
import { reduceMotion } from "./ui.jsx";

/* Animated number. The final, exact value is always what remains in the DOM; while it counts,
 * the nearest live region is marked aria-busy so screen readers announce only the final value. */
export function CountUp({ value, format, duration = 650 }) {
  const animate = typeof window !== "undefined" && !reduceMotion() && Number.isFinite(value);
  const [shown, setShown] = useState(() => (animate && value !== 0 ? 0 : value));
  const prev = useRef(animate ? 0 : value), ref = useRef(null);
  useEffect(() => {
    const start = prev.current;
    prev.current = value;
    if (start === value || reduceMotion() || !Number.isFinite(value) || !Number.isFinite(start)) { setShown(value); return; }
    const live = ref.current && ref.current.closest("[aria-live]");
    if (live) live.setAttribute("aria-busy", "true");
    let raf, t0;
    const ease = t => 1 - Math.pow(1 - t, 3);
    const step = ts => {
      if (t0 === undefined) t0 = ts;
      const t = Math.min(1, (ts - t0) / duration);
      setShown(t < 1 ? start + (value - start) * ease(t) : value);
      if (t < 1) raf = requestAnimationFrame(step); else if (live) live.removeAttribute("aria-busy");
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); if (live) live.removeAttribute("aria-busy"); };
  }, [value]);
  return <span ref={ref} className="count-up">{format(shown)}</span>;
}

/* Smoothly animate a container's height when its content changes size. */
export function useAutoHeight(selector, deps) {
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const els = Array.from(document.querySelectorAll(selector));
    const last = new Map(), busy = new Set();
    const ro = new ResizeObserver(entries => {
      for (const e of entries) {
        const el = e.target, h = el.getBoundingClientRect().height, prev = last.get(el);
        if (busy.has(el)) continue;
        last.set(el, h);
        if (prev === undefined || Math.abs(prev - h) < 4 || reduceMotion() || !el.animate) continue;
        busy.add(el);
        const a = el.animate([{ height: prev + "px", overflow: "hidden" }, { height: h + "px", overflow: "hidden" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
        a.onfinish = a.oncancel = () => { busy.delete(el); last.set(el, el.getBoundingClientRect().height); };
      }
    });
    els.forEach(el => ro.observe(el));
    return () => ro.disconnect();
  }, deps);
}

/* <details> that opens and closes with a height animation. */
export function SmoothDetails({ className, summary, children }) {
  const ref = useRef(null), anim = useRef(null);
  const onClick = e => {
    const d = ref.current;
    if (!d || reduceMotion() || !d.animate) return;
    e.preventDefault();
    const sum = d.querySelector("summary");
    const closedH = sum.offsetHeight + (d.offsetHeight - d.clientHeight);
    if (anim.current) anim.current.cancel();
    if (d.open) {
      const startH = d.offsetHeight;
      anim.current = d.animate([{ height: startH + "px" }, { height: closedH + "px" }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
      d.style.overflow = "hidden";
      anim.current.onfinish = () => { d.open = false; d.style.overflow = ""; anim.current = null; };
    } else {
      const startH = d.offsetHeight;
      d.open = true;
      const endH = d.offsetHeight;
      d.style.overflow = "hidden";
      anim.current = d.animate([{ height: startH + "px" }, { height: endH + "px" }], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
      anim.current.onfinish = () => { d.style.overflow = ""; anim.current = null; };
    }
  };
  return <details ref={ref} className={className}><summary onClick={onClick}>{summary}</summary>{children}</details>;
}

/* Scroll reveals: marks .reveal elements with data-in when they enter the viewport.
 * A data attribute (not a class) so React re-renders never strip it. */
export function observeReveals(root) {
  const els = Array.from((root || document).querySelectorAll(".reveal:not([data-in])"));
  if (typeof IntersectionObserver === "undefined" || reduceMotion()) { els.forEach(e => e.setAttribute("data-in", "")); return () => {}; }
  const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.setAttribute("data-in", ""); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  els.forEach(e => io.observe(e));
  return () => io.disconnect();
}
