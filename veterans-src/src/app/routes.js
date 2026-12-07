/* Public URLs are unchanged: /veterans/<page> and /veterans/quest/<page>. */
export const ROUTES = {
  guide: ["index", "benefits", "calculators", "timeline", "states", "sources", "privacy"],
  quest: ["index", "benefits", "calculators", "timeline", "states", "sources"]
};
export const loaders = {
  guide: {
    index: () => import("../routes/guide-index.jsx"),
    benefits: () => import("../routes/guide-benefits.jsx"),
    calculators: () => import("../routes/guide-calculators.jsx"),
    timeline: () => import("../routes/guide-timeline.jsx"),
    states: () => import("../routes/guide-states.jsx"),
    sources: () => import("../routes/guide-sources.jsx"),
    privacy: () => import("../routes/guide-privacy.jsx")
  },
  quest: {
    index: () => import("../routes/quest-index.jsx"),
    benefits: () => import("../routes/quest-benefits.jsx"),
    calculators: () => import("../routes/quest-calculators.jsx"),
    timeline: () => import("../routes/quest-timeline.jsx"),
    states: () => import("../routes/quest-states.jsx"),
    sources: () => import("../routes/quest-sources.jsx")
  }
};
/* Base path of the current variant, derived from the URL of the page that was loaded. */
export function baseFrom(pathname, page) {
  if (pathname.endsWith("/")) return pathname;
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  return pathname.slice(0, pathname.length - last.length);
}
export function routeFor(variant, base, pathname) {
  if (!pathname.startsWith(base)) return null;
  let rest = pathname.slice(base.length);
  if (rest === "" ) return "index";
  if (rest.includes("/")) return null;
  rest = rest.replace(/\.html$/, "");
  return ROUTES[variant].includes(rest) ? rest : null;
}
export function urlFor(base, page, htmlStyle) {
  if (page === "index") return base;
  return base + page + (htmlStyle ? ".html" : "");
}
