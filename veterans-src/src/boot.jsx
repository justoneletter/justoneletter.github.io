/* Client boot: hydrate the prerendered page, then App takes over navigation. */
import { hydrateRoot } from "react-dom/client";
import { App } from "./app/App.jsx";

export function boot(Route) {
  const el = document.getElementById("app");
  const { variant, page } = el.dataset;
  hydrateRoot(el, <App variant={variant} page={page} Initial={Route} htmlStyle={/\.html$/.test(location.pathname)} />,
    { onRecoverableError: e => console.error("[hydrate]", e) });
}
