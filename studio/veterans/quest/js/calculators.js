/* Calculators — all math lives in data.js (unit-tested); this file only wires the forms. */
"use strict";
(function () {
  const alertBox = (kind, msg) => `<div class="alert alert-${kind}">${icon(kind === "danger" ? "alert" : kind === "warning" ? "alert" : "info", "i i-sm")}<span>${msg}</span></div>`;
  const profile = loadProfile();
  const stored = Journey.read().calculators;
  // Explicit review actions can resolve an unavailable tool without inventing
  // a rating or dollar value. Saved estimates and deferrals are mutually exclusive.
  Object.entries(ATUJourneyModel.TOOLS).forEach(([id,[name,href]])=>{
    const tool=$(href.slice(href.indexOf("#"))); if(!tool)return;
    const line=document.createElement("div");line.className="calc-journey";
    line.innerHTML='<label class="check"><input type="checkbox"> Reviewed — not applicable or information unavailable</label><p class="subtle" aria-live="polite"></p>';
    tool.append(line);
    const box=line.querySelector("input"), status=line.querySelector("p");
    box.setAttribute("aria-label","Defer "+name+" for my plan");
    function paint(s){box.checked=!!s.deferred[id];status.textContent=s.calculators[id]?"Saved to your plan: "+s.calculators[id].summary:box.checked?"Marked reviewed; no estimate saved.":"Save a meaningful estimate to advance your plan.";}
    box.addEventListener("change",()=>{if(!Journey.defer(id,box.checked))paint(Journey.read());});
    document.addEventListener("atu:journey-change",e=>paint(e.detail.state));paint(Journey.read());
  });
  function saveButton(out,id,summary,values) {
    const button=document.createElement("button");button.type="button";button.className="btn btn-primary btn-sm";button.textContent="Save estimate to my plan";
    out.append(button);
    button.addEventListener("click",()=>{if(Journey.calculator(id,summary,values)){button.textContent="Saved to your plan";}});
  }

  /* ---- VA compensation ---- */
  const vc = $("#va-comp-form"), vcOut = $("#va-comp-out");
  vc.rating.prepend(new Option("Unknown / choose rating",""),new Option("0%","0"));
  vc.rating.value = stored.compensation?.values.rating ?? profile.rating ?? "";
  vc.spouse.checked = !!profile.hasSpouse;
  vc.kidsUnder18.value = profile.kidsUnder18 || 0; vc.kidsSchool.value = profile.kidsSchool || 0; vc.parents.value = String(profile.parents || 0);
  if(stored.compensation){const v=stored.compensation.values;vc.spouse.checked=!!v.spouse;vc.spouseAA.checked=!!v.spouseAA;vc.kidsUnder18.value=v.kidsUnder18??0;vc.kidsSchool.value=v.kidsSchool??0;vc.parents.value=String(v.parents??0);}
  function runVC() {
    vc.spouseAA.disabled = !vc.spouse.checked; if (!vc.spouse.checked) vc.spouseAA.checked = false;
    if (!ATUJourneyModel.known(vc.rating.value)) {vcOut.innerHTML=alertBox("info","Choose a known or hypothetical rating to estimate compensation. You can defer if no rating is available.");return;}
    if(!vc.checkValidity()){vcOut.innerHTML=alertBox("danger","Check dependent counts and enter whole numbers within the stated ranges.");return;}
    const values={ rating: vc.rating.value, spouse: vc.spouse.checked, spouseAA: vc.spouseAA.checked, parents: +vc.parents.value, kidsUnder18: +vc.kidsUnder18.value, kidsSchool: +vc.kidsSchool.value };
    const res = vaComp(values);
    vcOut.innerHTML = `<p class="kpi-label">Estimated monthly payment</p><p class="kpi">${money(res.total)}<small>/mo</small></p>
      <ul class="breakdown">${res.lines.map(l => `<li><span>${esc(l.label)}</span><span>${money(l.amount)}</span></li>`).join("")}<li class="total"><span>Total</span><span>${money(res.total)}</span></li></ul>
      <div class="notes">${res.notes.map(n => alertBox(/^TODO/.test(n) ? "warning" : "info", esc(n))).join("")}</div>
      <p class="subtle field">2026 rates, effective December 1, 2025. Tax-free. Estimate only.</p>`;
    if(Number.isFinite(res.total))saveButton(vcOut,"compensation",money(res.total)+"/month · "+(values.rating==="tdiu"?"TDIU":values.rating+"%"),values);
  }
  vc.addEventListener("input", runVC); vc.addEventListener("change", runVC); vc.addEventListener("submit", e => { e.preventDefault(); runVC(); });
  runVC();

  /* ---- Combined rating + bilateral factor ---- */
  const rows = $("#rating-rows"), crOut = $("#combined-out");
  const ratingOpts = `<option value="">—</option>` + Array.from({ length: 10 }, (_, i) => `<option value="${(i + 1) * 10}">${(i + 1) * 10}%</option>`).join("");
  const limbOpts = [["", "None"], ["arm-l", "Left arm"], ["arm-r", "Right arm"], ["leg-l", "Left leg"], ["leg-r", "Right leg"], ["mus-l", "Paired muscle — left"], ["mus-r", "Paired muscle — right"]].map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  let rowId = 0;
  let example = false;
  function addRow(value, limb) {
    const id = ++rowId;
    const d = document.createElement("div");
    d.className = "rating-row";
    d.innerHTML = `<label class="sr-only" for="rv-${id}">Rating ${id}</label><select class="select num" id="rv-${id}">${ratingOpts}</select>
      <label class="sr-only" for="rl-${id}">Body part for rating ${id}</label><select class="select" id="rl-${id}">${limbOpts}</select>
      <button type="button" class="icon-btn" aria-label="Remove rating ${id}">${icon("x", "i i-sm")}</button>`;
    d.querySelector(`#rv-${id}`).value = value || ""; d.querySelector(`#rl-${id}`).value = limb || "";
    d.querySelector("button").addEventListener("click", () => { example=false;d.remove(); runCR(); const f = rows.querySelector("select"); f && f.focus(); });
    rows.appendChild(d);
    return d;
  }
  function runCR() {
    const items = $$(".rating-row", rows).map(r => { const s = $$("select", r); return { value: +s[0].value || 0, limb: s[1].value }; }).filter(i => i.value > 0);
    if (items.length < 1) { crOut.innerHTML = `<div class="result-empty">${icon("scale", "i i-lg")}<span>Enter one or more individual ratings.</span></div>`; return; }
    const r = combinedRating(items);
    const steps = [];
    const others = items.filter(i => !(r.bilateral && i.limb && LIMB_PAIRS[i.limb] && r.pairs.includes(LIMB_PAIRS[i.limb]))).map(i => i.value);
    if (r.bilateral) {
      steps.push(`Bilateral ratings ${r.bilateral.items.join("% + ")}% combine to <strong>${r.bilateral.combined}%</strong>.`);
      steps.push(`Add (not combine) 10% of that value: ${r.bilateral.combined} + ${r.bilateral.factor} = <strong>${r.bilateral.value}%</strong>, treated as one disability.`);
      if (r.exceptionApplied) steps.push(`Per § 4.26(d), some bilateral ratings were combined separately because that is more favorable.`);
    } else if (items.some(i => i.limb)) steps.push(`No bilateral factor: it needs compensable ratings on <em>both</em> arms, both legs, or both sides of paired muscles (§ 4.26(c)).`);
    steps.push(`Combine in order of severity (whole-person method), rounding each step like Table I: <strong>${r.combined}%</strong>.`);
    steps.push(`Round to the nearest 10 (5s round up): <strong>${r.final}%</strong>.`);
    crOut.innerHTML = `<p class="kpi-label">Combined rating</p><p class="kpi">${r.final}%</p><p class="subtle">Combined value before rounding: ${r.combined}%${r.bilateral ? ` · includes bilateral factor` : ""}</p>
      <ul class="calc-steps">${steps.map(s => `<li>${icon("check")}<span>${s}</span></li>`).join("")}</ul>
      <p class="field"><a class="link-arrow" href="#va-comp" id="use-rating">Use ${r.final}% in the compensation estimate ${icon("arrow-right")}</a></p>`;
    $("#use-rating").addEventListener("click", () => { if (r.final >= 10) { vc.rating.value = String(r.final); runVC(); } });
    if(!example)saveButton(crOut,"combined",r.final+"% estimated combined rating",{items});
    else crOut.append(Object.assign(document.createElement("p"),{className:"subtle",textContent:"This is a demonstration. Edit the example to calculate your own scenario."}));
  }
  rows.addEventListener("change", ()=>{example=false;runCR();});
  $("#add-rating").addEventListener("click", () => { const d = addRow(); d.querySelector("select").focus(); });
  $("#example-rating").addEventListener("click", () => { example=true;rows.innerHTML = ""; [[60, ""], [20, ""], [10, "leg-l"], [10, "leg-r"]].forEach(([v, l]) => addRow(v, l)); runCR(); toast("Loaded the 38 CFR 4.26 example: 60, 20, 10 and 10 (bilateral legs)"); });
  $("#combined-form").addEventListener("submit", e => { e.preventDefault(); runCR(); });
  if(Array.isArray(stored.combined?.values.items)&&stored.combined.values.items.length){stored.combined.values.items.forEach(i=>addRow(i.value,i.limb));}
  else {addRow();addRow();} runCR();

  /* ---- BDD ---- */
  const bf = $("#bdd-form"), bOut = $("#bdd-out");
  if (stored.bdd?.values.date || profile.sepDate) bf.date.value = stored.bdd?.values.date || profile.sepDate;
  function runBDD() {
    const d = bf.date.value;
    if (!ATUJourneyModel.dateValid(d)) { bf.date.setAttribute("aria-invalid", "true"); bOut.innerHTML = alertBox("danger", "Enter your last day of active duty."); return; }
    bf.date.removeAttribute("aria-invalid");
    const w = bddWindow(d);
    const badge = { upcoming: "badge-info", open: "badge-success", closed: "badge-warning", past: "badge" }[w.status.key];
    bOut.innerHTML = `<p class="kpi-label">Your BDD window</p><p class="kpi kpi-date num">${fmtDate(w.opens)} <small>through</small></p><p class="kpi kpi-date num">${fmtDate(w.closes)}</p>
      <p class="field"><span class="badge ${badge}"><span class="dot"></span>${esc(w.status.text)}</span></p>
      <ul class="calc-steps"><li>${icon("check")}<span>Opens 180 days before separation (${w.opens}).</span></li><li>${icon("check")}<span>Closes 90 days before separation (${w.closes}). You can add conditions until then.</span></li>
      <li>${icon("check")}<span>Include the Separation Health Assessment Part A self-assessment with your claim.</span></li></ul>
      ${w.status.key === "closed" || w.status.key === "past" ? `<p class="field">${extLink("https://www.va.gov/disability/how-to-file-claim/", "How to file a standard claim")}</p>` : ""}`;
    saveButton(bOut,"bdd",w.opens+" to "+w.closes,{date:d});
  }
  bf.addEventListener("submit", e => { e.preventDefault(); runBDD(); });
  if (bf.date.value) runBDD();

  /* ---- Retired pay ---- */
  const rp = $("#retirement-form"), rpOut = $("#retirement-out");
  rp.addEventListener("submit", e => {
    e.preventDefault();
    const base = +rp.base.value, years = +rp.years.value, sys = rp.system.value;
    if (!(base > 0) || !(years > 0) || !rp.checkValidity() || !Number.isFinite(base*years)) { rpOut.innerHTML = alertBox("danger", "Enter a valid retired pay base and creditable years greater than zero."); return; }
    const mult = sys === "brs" ? 0.02 : 0.025, pct = mult * years * 100, monthly = base * mult * years;
    rpOut.innerHTML = `<p class="kpi-label">Gross monthly estimate</p><p class="kpi">${money(monthly)}<small>/mo</small></p>
      <ul class="breakdown"><li><span>Multiplier (${sys === "brs" ? "BRS 2.0%" : "High-3 2.5%"} × ${years} yrs)</span><span>${pct.toFixed(1)}%</span></li><li><span>Retired pay base</span><span>${money(base)}</span></li><li class="total"><span>Gross monthly</span><span>${money(monthly)}</span></li></ul>
      <p class="subtle field">Excludes VA waiver/offsets, taxes, SBP premiums and other deductions.</p>`;
    Journey.calculator("retirement",money(monthly)+"/month gross",{base,years,system:sys});
  });

  /* ---- SBP ---- */
  const sb = $("#sbp-form"), sbOut = $("#sbp-out");
  sb.addEventListener("submit", e => {
    e.preventDefault();
    const base = +sb.base.value;
    if (!(base > 0) || !sb.checkValidity() || !Number.isFinite(base)) { sbOut.innerHTML = alertBox("danger", "Enter a valid base amount greater than zero."); return; }
    sbOut.innerHTML = `<p class="kpi-label">Spouse annuity (55%)</p><p class="kpi">${money(base * 0.55)}<small>/mo</small></p>
      <ul class="breakdown"><li><span>Monthly premium (6.5% of base)</span><span>${money(base * 0.065)}</span></li><li><span>Covered base</span><span>${money(base)}</span></li></ul>
      <p class="subtle field">Typical spouse-only coverage. Child, former-spouse and other elections differ.</p>`;
    Journey.calculator("sbp",money(base*.55)+"/month estimated spouse annuity",{base});
  });

  /* ---- GI Bill MHA ---- */
  const gi = $("#gi-bill-form"), giOut = $("#gi-bill-out"), bahField = $("#gi-bah-field");
  const syncMode = () => { bahField.hidden = gi.mode.value !== "resident"; };
  gi.mode.addEventListener("change", syncMode); syncMode();
  gi.addEventListener("submit", e => {
    e.preventDefault();
    if(!gi.checkValidity()){giOut.innerHTML=alertBox("danger","Enter valid credits, tier and applicable housing allowance.");return;}
    const r = giMHA({ mode: gi.mode.value, bah: gi.bah.value, tier: gi.tier.value, credits: gi.credits.value, fullTime: gi.fullTime.value });
    if (r.error) { giOut.innerHTML = alertBox("danger", esc(r.error)); return; }
    const values=Object.fromEntries(new FormData(gi));
    if (r.ineligible) { giOut.innerHTML = `<p class="kpi-label">Monthly housing allowance</p><p class="kpi">$0</p>${alertBox("warning", `Rate of pursuit ${Math.round(r.rop * 100)}%. ${esc(r.reason)}`)}`; Journey.calculator("education","$0/month · rate of pursuit at or below 50%",values);return; }
    const baseLabel = gi.mode.value === "online" ? "Online-only maximum (half the national average MHA)" : gi.mode.value === "foreign" ? "Foreign-school maximum (national average MHA)" : "E-5 with-dependents BAH you entered";
    giOut.innerHTML = `<p class="kpi-label">Estimated monthly housing allowance</p><p class="kpi">${money(r.monthly)}<small>/mo</small></p>
      <ul class="breakdown"><li><span>${baseLabel}</span><span>${money(r.base)}</span></li><li><span>Eligibility tier</span><span>× ${Math.round(r.tier * 100)}%</span></li><li><span>Rate of pursuit (rounded to nearest tenth)</span><span>× ${Math.round(r.rop * 100)}%</span></li><li class="total"><span>Estimate</span><span>${money(r.monthly)}</span></li></ul>
      <p class="subtle field">${gi.mode.value === "resident" ? "Based on the BAH figure you entered from the DoD lookup. " : ""}Rates for Aug 1, 2026 – Jul 31, 2027. Paid at the end of each month; not paid during breaks. Confirm in the GI Bill Comparison Tool.</p>`;
    if(Number.isFinite(r.monthly))Journey.calculator("education",money(r.monthly)+"/month estimated MHA",values);
  });
  for(const [id,form] of [["retirement",rp],["sbp",sb],["education",gi]]){
    if(!stored[id])continue;
    for(const [key,val] of Object.entries(stored[id].values)){if(form.elements[key])form.elements[key].value=String(val);}
  }
  syncMode();

  /* ---- Subnav: highlight the tool in view ---- */
  const links = $$(".subnav a");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id)); }), { rootMargin: "-45% 0px -50% 0px" });
    $$(".tool").forEach(t => io.observe(t));
  }
})();
