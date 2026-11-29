/* States: one picker for every state, DC and territory. Without JavaScript every panel stays visible.
 * Opens the state in the URL hash (states.html#TX), else the state saved in the on-device profile. */
"use strict";
(function () {
  const pick = $("#state-pick"); if (!pick) return;
  const panels = $$(".state-panel"), empty = $("#state-empty");
  const codes = panels.map(p => p.dataset.state);
  $("#state-picker").hidden = false;
  function show(code, push) {
    const ok = codes.includes(code);
    panels.forEach(p => { p.hidden = p.dataset.state !== code; });
    empty.hidden = ok; pick.value = ok ? code : "";
    if (push) history.replaceState(null, "", location.pathname + location.search + (ok ? "#" + code : ""));
  }
  pick.addEventListener("change", () => show(pick.value, true));
  const fromHash = () => location.hash.slice(1).toUpperCase();
  window.addEventListener("hashchange", () => { if (codes.includes(fromHash())) show(fromHash()); });
  show(codes.includes(fromHash()) ? fromHash() : loadProfile().state);
})();
