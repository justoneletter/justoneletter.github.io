/* Accessible cross-page readiness UI. The only persistence is localStorage.
 * This module deliberately provides no rewards for visits, clicks, streaks,
 * loading a demonstration, or recalculating the same numbers.
 */
"use strict";
const Journey = (() => {
  const M = ATUJourneyModel;
  const catalog = FEDERAL_BENEFITS;
  const byId = new Map(catalog.map(b=>[b.id,b]));
  let lastSnapshot;
  function read() {
    try { return M.normalize(JSON.parse(localStorage.getItem(M.KEY) || "{}")); }
    catch { return M.fresh(); }
  }
  function profile() {
    const p = loadProfile();
    return p && typeof p==="object" && !Array.isArray(p) ? p : {};
  }
  function snapshot(s=read(), p=profile()) {
    let ranked = [];
    try { ranked = rankBenefits(p); } catch {}
    return M.calculate(s,p,ranked,catalog);
  }
  function announce(before, after) {
    const newly = after.badges.find(b => b.earned && !before.badges.find(x=>x.id===b.id)?.earned);
    if (after.score <= before.score && !newly) return;
    const milestone = after.rank!==before.rank ? after.rank : newly?.title;
    if (!milestone) return;
    const notice = $("#journey-notice");
    notice.querySelector("strong").textContent=milestone;
    const link=notice.querySelector("a");
    link.href=after.next?.href || "index.html#journey";
    link.textContent=after.next ? "Next: "+after.next.title : "Review your completed plan";
    notice.hidden=false;
  }
  function update(mutator, options={}) {
    const s=read(), before=options.before||snapshot(s);
    mutator(s);
    const clean=M.normalize(s);
    try { localStorage.setItem(M.KEY,JSON.stringify(clean)); }
    catch { toast("Progress could not be saved. Check your browser storage settings."); return false; }
    refresh();
    if (!options.quiet) announce(before,lastSnapshot);
    return true;
  }
  function clear() {
    try { localStorage.removeItem(M.KEY); }
    catch { toast("Your browser did not allow progress to be erased."); return false; }
    $("#journey-notice").hidden=true;
    refresh();
    return true;
  }
  function renderHeader(result) {
    const widget=$("#journey-header");
    if (!widget) return;
    widget.querySelector("progress").value=result.score;
    widget.querySelector(".journey-header-value").textContent=result.score+"%";
    widget.querySelector(".journey-header-rank").textContent=result.rank;
    widget.setAttribute("aria-label", "My Journey, "+result.score+" percent, "+result.rank);
  }
  function renderDashboard(s,result) {
    const panel=$("#journey-content"); if (!panel) return;
    const {score,rank,tasks,badges,next}=result;
    const rankNames=["Orientation","Profile Complete","Benefits Mapped","Calculators Run","Timeline Locked","Transition Ready"];
    const targetList=result.recommended.map(id=>{
      const b=byId.get(id), status=s.benefits[id];
      return `<li><a href="benefits.html#${esc(id)}">${esc(b.title)}</a><span class="badge ${status?"badge-success":""}">${status==="planned"?"Added to plan":status==="reviewed"?"Reviewed":"Remaining"}</span></li>`;
    }).join("");
    const saved=Object.keys(s.benefits).filter(id=>s.benefits[id]==="planned" && byId.has(id)).map(id=>`<li><a href="benefits.html#${esc(id)}">${esc(byId.get(id).title)}</a></li>`).join("");
    const estimates=Object.entries(s.calculators).map(([id,v])=>`<li><a href="${M.TOOLS[id][1]}">${esc(M.TOOLS[id][0])}</a><strong>${esc(v.summary)}</strong></li>`).join("");
    panel.innerHTML=`
      <div class="journey-overview">
        <div class="journey-score-block"><p class="kpi-label">Transition readiness</p><div class="journey-score"><span>${score}</span><small>%</small></div><progress class="journey-meter" max="100" value="${score}" aria-label="Transition readiness"></progress><p class="journey-rank">${esc(rank)}</p>
          <p class="subtle">Measures your self-reported planning progress. Eligibility and official completion are determined by the relevant agencies.</p></div>
        <div class="journey-next"><p class="eyebrow">Recommended next step</p><h3 class="h2">${next?esc(next.title):"Your plan is complete"}</h3><p>${next?esc(next.detail):"Revisit your plan as your circumstances or agency guidance change."}</p>
          <a class="btn btn-primary" href="${next?esc(next.href):"benefits.html"}">${next?"Continue this step":"Explore benefits"}</a></div>
      </div>
      <ol class="journey-ranks" aria-label="Readiness ranks">${rankNames.map((r,i)=>`<li class="${i<rankNames.indexOf(rank)?"passed":i===rankNames.indexOf(rank)?"current":""}"${r===rank?' aria-current="step"':""}>${esc(r)}</li>`).join("")}</ol>
      <div class="journey-columns">
        <section><h3 class="h3">Your action plan</h3><p class="subtle">${tasks.filter(t=>t.complete).length} of ${tasks.length} planning steps resolved</p>
        <ul class="journey-tasks">${tasks.map(t=>`<li><span class="journey-check ${t.complete?"is-done":""}" aria-hidden="true">${t.complete?"✓":""}</span><div><a href="${esc(t.href)}">${esc(t.title)}</a><small>${esc(t.detail)}</small></div><span class="journey-points">${Math.floor(t.fraction*t.weight)} / ${t.weight}<span class="sr-only"> points</span></span></li>`).join("")}</ul></section>
        <section><h3 class="h3">Achievements</h3><p class="subtle">${badges.filter(b=>b.earned).length} of ${badges.length} earned</p><ul class="journey-badges">${badges.map(b=>`<li class="${b.earned?"earned":""}"><span aria-hidden="true">${icon(b.earned?"check-circle":"lock","i i-sm")}</span><div><strong>${esc(b.title)}</strong><small>${esc(b.detail)}</small></div><span class="sr-only">${b.earned?"Earned":"Not yet earned"}</span></li>`).join("")}</ul></section>
      </div>
      <details class="journey-detail"><summary>Personally recommended benefits (${result.recommended.length})</summary>${targetList?`<ul class="journey-benefit-list">${targetList}</ul>`:"<p>Save your profile to see personalized recommendations.</p>"}</details>
      <details class="journey-detail"><summary>Benefits added to my plan (${Object.values(s.benefits).filter(v=>v==="planned").length})</summary>${saved?`<ul>${saved}</ul>`:"<p>Use Add to plan on any benefit card.</p>"}</details>
      <details class="journey-detail"><summary>Saved calculator results (${Object.keys(s.calculators).length})</summary>${estimates?`<ul class="journey-benefit-list">${estimates}</ul>`:"<p>Save results from the calculators as you work through your plan.</p>"}</details>
      <div class="journey-controls"><p class="subtle">Private on this browser. Reset progress at any time. Your planning checklist may change when your profile changes.</p>
        <button type="button" class="btn btn-ghost btn-danger" id="reset-journey">Reset progress</button></div>`;
    $("#reset-journey").addEventListener("click",()=>{
      if(confirm("Reset all readiness progress, saved benefits, timeline checks, and calculator results? Your profile answers will stay.")){
        if(clear()){toast("Readiness progress reset"); $("#journey").focus();}
      }
    });
  }
  function refresh() {
    const s=read(); lastSnapshot=snapshot(s);
    renderHeader(lastSnapshot); renderDashboard(s,lastSnapshot);
    const notice=$("#journey-notice");
    if(notice&&!notice.hidden){
      const link=notice.querySelector("a");
      link.href=lastSnapshot.next?.href||"index.html#journey";
      link.textContent=lastSnapshot.next?"Next: "+lastSnapshot.next.title:"Review your completed plan";
    }
    document.dispatchEvent(new CustomEvent("atu:journey-change",{detail:{state:s,result:lastSnapshot}}));
  }
  function profileSaved(p,previous) {
    const before=snapshot(read(),previous);
    return update(s=>{
      s.profileConfirmed=true;
      // Avoid silently carrying a household estimate or dated checklist across
      // a profile change. Keep unrelated benefit reviews and general records.
      const changed = key => String(p[key]??"") !== String(previous[key]??"");
      if(previous.savedAt && ["rating","hasSpouse","kidsUnder18","kidsSchool","parents"].some(changed)){
        delete s.calculators.compensation; delete s.deferred.compensation;
      }
      if(previous.savedAt && changed("rating")){delete s.calculators.combined; delete s.deferred.combined;}
      if(previous.savedAt && (changed("sepDate")||changed("status"))){
        s.timeline=null; delete s.calculators.bdd; delete s.deferred.bdd;
      }
    },{before});
  }
  function benefit(id,status) {
    if (!byId.has(id)) return false;
    return update(s=>{
      if(status===null) {delete s.benefits[id]; delete s.sources[id];}
      else s.benefits[id]=status;
    });
  }
  function source(id,on) { if(byId.has(id)) return update(s=>{if(on)s.sources[id]=true;else delete s.sources[id];}); }
  function calculator(id, summary, values={}) {
    if (!Object.hasOwn(M.TOOLS,id)) return;
    return update(s=>{s.calculators[id]={summary,values};delete s.deferred[id];});
  }
  function defer(id,on) { if(Object.hasOwn(M.TOOLS,id))return update(s=>{if(on){s.deferred[id]=true;delete s.calculators[id];}else delete s.deferred[id];}); }
  function stateCheck(code,on) {if(M.STATES.includes(code))return update(s=>{if(on)s.stateChecks[code]=true;else delete s.stateChecks[code];});}
  function timeline(mode,date,type) {
    if(mode==="dated"&&(!M.dateValid(date)||!M.validType(type)))return false;
    return update(s=>{
      const t=s.timeline;
      if(mode==="checklist")s.timeline={mode};
      else if(t?.mode!=="dated"||date!==t.date||type!==t.type)s.timeline={mode,date,type,marks:{}};
    });
  }
  function milestone(id,value,dated) {
    return update(s=>{
      const marks=dated?s.timeline?.marks:s.checklist;
      if(!marks)return;
      if(value)marks[id]=value;else delete marks[id];
    });
  }
  // Header link stays compact even on phone-sized screens. Full details on Home.
  const header=document.createElement("a");
  header.id="journey-header";header.href="index.html#journey";header.className="journey-header";
  header.innerHTML='<span class="journey-header-top"><span class="journey-header-label">My Journey</span><strong class="journey-header-value">0%</strong></span><progress max="100" value="0" aria-label="Readiness progress"></progress><span class="journey-header-rank">Orientation</span>';
  $(".header-inner").insertBefore(header,$(".theme-toggle"));
  const notice=document.createElement("aside");
  notice.id="journey-notice"; notice.className="journey-notice";notice.hidden=true;
  notice.innerHTML='<div role="status" aria-live="polite"><span class="journey-check is-done" aria-hidden="true">✓</span><div><strong></strong><a href="index.html#journey"></a></div></div><button class="icon-btn" type="button" aria-label="Dismiss milestone">×</button>';
  notice.querySelector("button").addEventListener("click",()=>{notice.hidden=true;});
  document.body.append(notice);
  window.addEventListener("storage",e=>{if(e.key===M.KEY||e.key===PROFILE_KEY||e.key===null)refresh();});
  window.addEventListener("pageshow",refresh);
  refresh();
  return {read,snapshot,refresh,clear,profileSaved,benefit,source,calculator,defer,stateCheck,timeline,milestone};
})();
