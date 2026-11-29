/* Benefits: live search + category filter over the pre-rendered cards (ported from the live page's search). */
"use strict";
(function () {
  const q = $("#q"), chipsEl = $("#chips"), count = $("#count"), empty = $("#no-results");
  const cards = $$(".benefit"), groups = $$(".cat-group");
  if (!q) return;
  const cats = groups.map(g => g.dataset.group);
  let active = "All";
  // keep original text for highlight restore
  cards.forEach(c => { c._text = c.textContent.toLowerCase().replace(/\s+/g, " "); c._title = c.querySelector("h3"); c._t0 = c._title.textContent; });
  const scope = document.createElement("select");
  scope.className="select"; scope.id="journey-filter";
  scope.innerHTML='<option value="all">All benefits</option><option value="recommended">Recommended for me</option><option value="remaining">Recommended — remaining</option><option value="planned">Added to my plan</option><option value="reviewed">Reviewed or added</option>';
  const scopeLabel=document.createElement("label");scopeLabel.className="label";scopeLabel.htmlFor=scope.id;scopeLabel.textContent="Plan filter";
  const scopeField=document.createElement("div");scopeField.className="journey-filter";scopeField.append(scopeLabel,scope);
  chipsEl.before(scopeField);
  let state=Journey.read(), progress=Journey.snapshot(state);
  cards.forEach(card=>{
    const id=card.id;
    const controls=document.createElement("div"); controls.className="benefit-journey";
    controls.innerHTML='<p class="subtle benefit-journey-status"></p><div class="cluster"><button type="button" class="btn btn-sm journey-review">Mark reviewed</button><button type="button" class="btn btn-sm journey-plan">Add to plan</button><label class="check journey-source"><input type="checkbox"> Official source checked</label></div>';
    card.append(controls);
    const review=controls.querySelector(".journey-review"), plan=controls.querySelector(".journey-plan"), source=controls.querySelector("input");
    for(const button of [review,plan])button.setAttribute("aria-describedby",card.querySelector("h3").id ||= id+"-title");
    review.addEventListener("click",()=>Journey.benefit(id,state.benefits[id]==="reviewed"?null:"reviewed"));
    plan.addEventListener("click",()=>Journey.benefit(id,state.benefits[id]==="planned"?"reviewed":"planned"));
    source.addEventListener("change",()=>{ if(!Journey.source(id,source.checked)) source.checked=!!state.sources[id]; });
    card._journeyControls=controls;
  });
  function paintControls(){
    cards.forEach(card=>{
      const id=card.id,c=card._journeyControls,v=state.benefits[id];
      c.querySelector(".benefit-journey-status").textContent=[progress.recommended.includes(id)?"Recommended for your profile":"",v==="planned"?"Added to your plan":v==="reviewed"?"Reviewed":""].filter(Boolean).join(" · ");
      const review=c.querySelector(".journey-review"),plan=c.querySelector(".journey-plan"),src=c.querySelector("input");
      review.textContent=v?"Reviewed":"Mark reviewed";
      review.setAttribute("aria-pressed",String(!!v));
      // A saved benefit remains reviewed if removed from the plan.
      review.disabled=v==="planned";
      plan.textContent=v==="planned"?"Remove from plan":"Add to plan";
      plan.setAttribute("aria-pressed",String(v==="planned"));
      src.checked=!!state.sources[id];
    });
  }
  paintControls();
  const counts = Object.fromEntries(cats.map(c => [c, cards.filter(x => x.dataset.cat === c).length]));
  chipsEl.innerHTML = ["All", ...cats].map(c => `<button type="button" class="chip" aria-pressed="${c === "All"}" data-cat="${esc(c)}">${esc(c)} <span class="count">${c === "All" ? cards.length : counts[c]}</span></button>`).join("");

  function highlight(el, text, term) {
    if (!term) { el.textContent = text; return; }
    const i = text.toLowerCase().indexOf(term);
    if (i < 0) { el.textContent = text; return; }
    el.innerHTML = esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + term.length)) + "</mark>" + esc(text.slice(i + term.length));
  }
  function apply(push) {
    const term = q.value.toLowerCase().trim();
    const words = term.split(/\s+/).filter(Boolean);
    let shown = 0;
    cards.forEach(c => {
      const matchesPlan=scope.value==="all" || (scope.value==="recommended" && progress.recommended.includes(c.id)) ||
        (scope.value==="remaining" && progress.recommended.includes(c.id) && !state.benefits[c.id]) ||
        (scope.value==="planned" && state.benefits[c.id]==="planned") || (scope.value==="reviewed" && !!state.benefits[c.id]);
      const ok = matchesPlan && (active === "All" || c.dataset.cat === active) && words.every(w => c._text.includes(w));
      c.hidden = !ok; if (ok) shown++;
      highlight(c._title, c._t0, words[0] || "");
    });
    groups.forEach(g => g.hidden = !$$(".benefit", g).some(c => !c.hidden));
    empty.hidden = shown > 0;
    count.textContent = `${shown} of ${cards.length} benefits` + (active !== "All" ? ` in ${active}` : "") + (term ? ` matching “${q.value.trim()}”` : "");
    if (push) {
      const u = new URL(location.href);
      term ? u.searchParams.set("q", q.value.trim()) : u.searchParams.delete("q");
      active !== "All" ? u.searchParams.set("cat", active) : u.searchParams.delete("cat");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  }
  q.addEventListener("input", () => apply(true));
  scope.addEventListener("change",()=>apply(false));
  document.addEventListener("atu:journey-change",e=>{state=e.detail.state;progress=e.detail.result;paintControls();apply(false);});
  chipsEl.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    active = b.dataset.cat;
    $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    apply(true);
  });
  $("#reset-filters").addEventListener("click", () => { q.value = ""; scope.value="all"; active = "All"; $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.cat === "All"))); apply(true); q.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "/" && document.activeElement !== q && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
  const params = new URLSearchParams(location.search);
  if (params.get("q")) q.value = params.get("q");
  if (params.get("cat") && cats.includes(params.get("cat"))) { active = params.get("cat"); $$(".chip", chipsEl).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.cat === active))); }
  apply(false);
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && t.classList.contains("benefit")) { t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 2400); } }
})();
