import { createContext, useContext } from "react";
import { Icon } from "./icon.jsx";
import { D } from "./data.js";

export const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
export const reduceMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Ext({ url, children, className }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" className={className}>{children}<span className="sr-only"> (opens official site in a new tab)</span></a>;
}
export function Cite({ k, extra }) {
  const s = D.SOURCES[k];
  const bits = [s.effective && `Effective ${s.effective}`, s.pageUpdated && `Page updated ${s.pageUpdated}`, s.reviewed && `Reviewed ${s.reviewed}`].filter(Boolean).join(" · ");
  return <p className="cite"><Icon n="file" /><span>Source: <Ext url={s.url}>{s.title}</Ext>{bits ? " · " + bits : ""}{extra || ""}</span></p>;
}
export function Alert({ kind, children }) {
  return <div className={`alert alert-${kind}`}><Icon n={kind === "danger" || kind === "warning" ? "alert" : "info"} c="i i-sm" /><span>{children}</span></div>;
}

/* App-wide services (toast, profile version, navigation). */
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

/* Hook-point helpers for generated content: h(key, cls) → props, s(key, fallback) → node. */
const EMPTY = {};
export function hooks(props, slots) {
  return {
    h: (key, cls) => { const v = props[key]; return typeof v === "function" ? v(cls) : (v || EMPTY); },
    s: (key, fallback) => { if (!(key in slots)) return fallback === undefined ? null : fallback; const v = slots[key]; return typeof v === "function" ? v(fallback) : v; }
  };
}
/* Lazy maps: compute props for a key prefix, e.g. "card:" + id. */
export function prefixed(map, prefixes) {
  return new Proxy(map, {
    has: (t, k) => k in t || prefixes.some(([p]) => typeof k === "string" && k.startsWith(p)),
    get: (t, k) => {
      if (k in t) return t[k];
      for (const [p, fn] of prefixes) if (typeof k === "string" && k.startsWith(p)) return cls => fn(k.slice(p.length), cls);
      return undefined;
    }
  });
}
