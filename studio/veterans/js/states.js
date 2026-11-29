/* States: accessible tabs (arrow keys), preselect the state saved in the on-device profile. */
"use strict";
(function () {
  const tabs = $$('[role="tab"]'); if (!tabs.length) return;
  function select(tab, focus) {
    tabs.forEach(t => { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $("#" + t.getAttribute("aria-controls")).hidden = !on; });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", e => {
      const k = e.key; let j = null;
      if (k === "ArrowRight") j = (i + 1) % tabs.length; else if (k === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length; else if (k === "Home") j = 0; else if (k === "End") j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(tabs[j], true); }
    });
  });
  const st = loadProfile().state; const pre = st && $("#tab-" + st);
  if (pre) select(pre);
})();
