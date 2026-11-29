/* States: accessible tabs (arrow keys), preselect the state saved in the on-device profile. */
"use strict";
(function () {
  const list=$('[role="tablist"]');if(!list)return;
  const p=loadProfile(), names=ATUJourneyModel.STATE_NAMES;
  const fallback=document.createElement("button");fallback.type="button";fallback.className="tab";fallback.id="tab-other";fallback.setAttribute("role","tab");fallback.setAttribute("aria-controls","panel-other");fallback.setAttribute("aria-selected","false");fallback.tabIndex=-1;fallback.textContent="Other states & territories";list.append(fallback);
  const other=document.createElement("div");other.className="tab-panel";other.id="panel-other";other.hidden=true;other.setAttribute("role","tabpanel");other.setAttribute("aria-labelledby",fallback.id);
  other.innerHTML='<article class="card stack"><h2 class="h3">Look up your local programs</h2><p>Detailed summaries for this jurisdiction are still being researched. Use the VA directory to find your state or territory veterans affairs office. Check education, property tax, health, employment and transportation benefits and confirm local eligibility.</p><p><a href="https://discover.va.gov/external-resources/" target="_blank" rel="noopener noreferrer">DiscoverVA — state and territorial resources</a></p></article>';
  $("#panel-VA").after(other);
  const tabs = $$('[role="tab"]');
  const profileState=p.state;
  tabs.forEach(tab=>{
    const code=tab.id.slice(4), panel=$("#"+tab.getAttribute("aria-controls"));
    const own=code==="other"&&!["CA","TX","FL","VA"].includes(profileState)?profileState:code;
    const controls=document.createElement("div");
    controls.className="card card-flat state-journey";
    if(own && own===profileState && names[own]){
      controls.innerHTML='<label class="check"><input type="checkbox"><span></span></label><p class="subtle"></p>';
      const box=controls.querySelector("input");
      controls.querySelector("label span").textContent="I reviewed official guidance for "+names[own];
      controls.querySelector("p").textContent="Check this after examining the relevant state sources. Your review is part of your readiness plan.";
      box.checked=!!Journey.read().stateChecks[own];
      box.addEventListener("change",()=>{if(!Journey.stateCheck(own,box.checked))box.checked=!!Journey.read().stateChecks[own];});
      document.addEventListener("atu:journey-change",e=>{box.checked=!!e.detail.state.stateChecks[own];});
    }else{
      controls.innerHTML='<p class="subtle">Want this jurisdiction included in your readiness plan? <a href="index.html#onboarding">Choose your residence in your profile.</a></p>';
    }
    panel.append(controls);
  });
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
  const st = loadProfile().state; const pre = st && ($("#tab-" + st)||fallback);
  if (pre) select(pre);
})();
