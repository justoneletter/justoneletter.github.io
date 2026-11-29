/* States: one picker for every state, DC and territory. Without JavaScript every panel stays visible.
 * Opens the state in the URL hash (states.html#TX), else the state saved in the on-device profile.
 * The saved state's panel carries the readiness-plan review checkbox. */
"use strict";
(function () {
  const pick = $("#state-pick"); if (!pick) return;
  const panels = $$(".state-panel"), empty = $("#state-empty");
  const codes = panels.map(p => p.dataset.state);
  const profileState = loadProfile().state, names = ATUJourneyModel.STATE_NAMES;
  panels.forEach(panel => {
    const own = panel.dataset.state;
    const controls = document.createElement("div");
    controls.className = "card card-flat state-journey";
    if (own === profileState && names[own]) {
      controls.innerHTML = '<label class="check"><input type="checkbox"><span></span></label><p class="subtle"></p>';
      const box = controls.querySelector("input");
      controls.querySelector("label span").textContent = "I reviewed official guidance for " + names[own];
      controls.querySelector("p").textContent = "Check this after examining the relevant state sources. Your review is part of your readiness plan.";
      box.checked = !!Journey.read().stateChecks[own];
      box.addEventListener("change", () => { if (!Journey.stateCheck(own, box.checked)) box.checked = !!Journey.read().stateChecks[own]; });
      document.addEventListener("atu:journey-change", e => { box.checked = !!e.detail.state.stateChecks[own]; });
    } else {
      controls.innerHTML = '<p class="subtle">Want this jurisdiction included in your readiness plan? <a href="index.html#onboarding">Choose your residence in your profile.</a></p>';
    }
    panel.append(controls);
  });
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
  show(codes.includes(fromHash()) ? fromHash() : profileState);
})();
