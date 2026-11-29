/* Home: onboarding form ⇄ localStorage profile, and a dashboard ranked from those answers. */
"use strict";
(function () {
  const form = $("#onboard-form"), dash = $("#dash");
  if (!form || !dash) return;
  const STATUS_LABEL = Object.fromEntries($$("#f-status option").map(o => [o.value, o.textContent]));
  const EDU_LABEL = { degree: "Degree", vocational: "Vocational training", family: "Transfer GI Bill" };
  const GOAL_LABEL = { home: "Buy a home", jobs: "Job search", health: "Health care" };
  const STATE_LABEL = ATUJourneyModel.STATE_NAMES;
  form.state.replaceChildren(new Option("Select…",""), ...Object.entries(STATE_LABEL).map(([code,name])=>new Option(name,code)));

  function readForm() {
    const fd = new FormData(form);
    const n = v => { const x = parseInt(v, 10); return Number.isFinite(x) && x > 0 ? Math.min(x, 15) : 0; };
    return {
      status: fd.get("status") || "", branch: fd.get("branch") || "", sepDate: fd.get("sepDate") || "",
      rating: fd.get("rating") || "", hasSpouse: form.hasSpouse.checked,
      kidsUnder18: n(fd.get("kidsUnder18")), kidsSchool: n(fd.get("kidsSchool")), parents: n(fd.get("parents")),
      state: fd.get("state") || "", education: fd.get("education") || "", goals: fd.getAll("goals"), savedAt: new Date().toISOString().slice(0, 10)
    };
  }
  function fillForm(p) {
    for (const k of ["status", "branch", "sepDate", "rating", "state", "education"]) if (form[k]) form[k].value = p[k] || "";
    form.hasSpouse.checked = !!p.hasSpouse;
    form.kidsUnder18.value = p.kidsUnder18 || ""; form.kidsSchool.value = p.kidsSchool || ""; form.parents.value = String(p.parents || 0);
    $$('input[name="goals"]', form).forEach(c => c.checked = (p.goals || []).includes(c.value));
  }
  const hasAnswers = p => !!(p.status || p.rating || p.state || p.sepDate || p.education || (p.goals && p.goals.length) || p.hasSpouse || p.kidsUnder18 || p.kidsSchool);

  function emptyState() {
    dash.innerHTML = `<div class="empty fade-in"><span class="icon-tile">${icon("layout")}</span><h3 class="h3">Your dashboard is empty</h3>
      <p>Answer a few optional questions and we'll rank the benefits most likely to apply to you, estimate your VA compensation, and show your BDD window.</p>
      <a class="btn btn-primary" href="#onboarding">Start personalizing ${icon("arrow-right", "i i-arrow")}</a></div>`;
    $("#dash-sub").textContent = "Built from your answers, on this device.";
  }

  function compCard(p) {
    const r = p.rating;
    if (r === "" || r == null) return `<div class="card span-5 fade-in"><p class="kpi-label">${icon("wallet", "i i-sm")} Est. monthly VA compensation</p>
      <p class="kpi">—</p><p class="muted small">Add your combined rating to estimate your payment from VA's 2026 tables, including dependents.</p>
      <p class="cluster" ><a class="link-arrow" href="calculators.html#combined">Combine your ratings ${icon("arrow-right")}</a></p></div>`;
    const res = vaComp({ rating: r, spouse: p.hasSpouse, parents: p.parents, kidsUnder18: p.kidsUnder18, kidsSchool: p.kidsSchool });
    const lines = res.lines.map(l => `<li><span>${esc(l.label)}</span><span>${money(l.amount)}</span></li>`).join("");
    const notes = res.notes.map(n => `<div class="alert ${/^TODO/.test(n) ? "alert-warning" : "alert-info"}">${icon(/^TODO/.test(n) ? "alert" : "info", "i i-sm")}<span>${esc(n)}</span></div>`).join("");
    return `<div class="card span-5 fade-in"><p class="kpi-label">${icon("wallet", "i i-sm")} Est. monthly VA compensation</p>
      <p class="kpi">${res.total ? money(res.total) : "$0.00"}<small>/mo</small></p>
      ${lines ? `<ul class="breakdown">${lines}<li class="total"><span>Estimated total</span><span>${money(res.total)}</span></li></ul>` : ""}
      <div class="notes">${notes}</div>
      ${citeHtml("vaRates", " · Estimate only, before any offsets.")}
      <p><a class="link-arrow" href="calculators.html#va-comp">Adjust in calculator ${icon("arrow-right")}</a></p></div>`;
  }

  function bddCard(p) {
    if (!p.sepDate) return "";
    const w = bddWindow(p.sepDate);
    const badge = { upcoming: "badge-info", open: "badge-success", closed: "badge-warning", past: "badge" }[w.status.key];
    return `<div class="card span-12 fade-in" id="bdd-card"><div class="rec-top"><p class="kpi-label">${icon("calendar", "i i-sm")} BDD filing window</p><span class="badge ${badge}"><span class="dot"></span>${esc(w.status.text)}</span></div>
      <div class="dates"><div class="date-cell"><span class="tiny">Opens (180 days before)</span><strong>${fmtDate(w.opens)}</strong></div><div class="date-cell"><span class="tiny">Closes (90 days before)</span><strong>${fmtDate(w.closes)}</strong></div></div>
      <div class="window-bar" aria-hidden="true"><span></span><i></i></div>
      <p class="subtle">Separation date ${fmtDate(p.sepDate)} · ${w.daysToSeparation >= 0 ? w.daysToSeparation + " days away" : "passed"}. Applies to full-time active duty with VA exam availability within 45 days.</p>
      ${citeHtml("bdd")}</div>`;
  }
  function paintBar(p) {
    const el = $("#bdd-card .window-bar"); if (!el || !p.sepDate) return;
    // bar spans 365 days before separation → separation day
    const span = 365, left = d => Math.max(0, Math.min(100, (1 - d / span) * 100));
    const band = el.querySelector("span"), mark = el.querySelector("i");
    band.style.left = left(180) + "%"; band.style.width = (left(90) - left(180)) + "%";
    const dts = daysBetween(todayIso(), p.sepDate);
    if (dts >= 0 && dts <= span) mark.style.left = left(dts) + "%"; else mark.hidden = true;
  }

  function nextSteps(p, ranked) {
    const s = [];
    const r = p.rating === "tdiu" ? 100 : (p.rating === "" ? null : Number(p.rating));
    const active = ["active-separating", "active-retiring", "medical"].includes(p.status);
    if (p.sepDate && active) {
      const w = bddWindow(p.sepDate);
      if (w.status.key === "upcoming") s.push(`<strong>Gather records for BDD.</strong> Your window opens ${fmtDate(w.opens)}.`);
      if (w.status.key === "open") s.push(`<strong>File your BDD claim</strong> before ${fmtDate(w.closes)}.`);
      if (w.status.key === "closed") s.push(`<strong>File a standard pre-discharge claim</strong> — fewer than 90 days remain.`);
      const counsel = shiftDate(p.sepDate, -365);
      if (daysBetween(todayIso(), counsel) > 0) s.push(`<strong>Start preseparation counseling</strong> no later than ${fmtDate(counsel)} (10 U.S.C. § 1142).`);
    } else if (active) s.push(`<strong>Add your separation date</strong> to see your BDD window and deadlines.`);
    if (r === null && p.status && !["spouse", "survivor"].includes(p.status)) s.push(`<strong>Consider an intent to file</strong> to protect your effective date while you gather evidence.`);
    if (r !== null && r >= 30 && (p.hasSpouse || p.kidsUnder18 || p.kidsSchool || p.parents)) s.push(`<strong>Confirm VA has your dependents</strong> on file so you're paid the dependent rate.`);
    if (p.status === "active-retiring") s.push(`<strong>Decide on SBP</strong>${p.hasSpouse ? " with your spouse" : ""} before your retirement date.`);
    if (p.state && STATE_INFO[p.state]) { const sb = STATE_BENEFITS[p.state] || []; if (sb.length) sb.slice(0, 2).forEach(b => s.push(`<strong>${esc(STATE_LABEL[p.state])}:</strong> review ${extLink(b.source, esc(b.title))}.`)); else s.push(`<strong>${esc(STATE_LABEL[p.state])}:</strong> check local programs with the ${extLink(STATE_INFO[p.state].url, esc(STATE_INFO[p.state].agency))}.`); }
    s.push(`<strong>Verify everything</strong> on VA.gov or with an ${extLink(SOURCES.vaFindRep.url, "accredited representative")}.`);
    return `<div class="card span-7 fade-in"><p class="kpi-label">${icon("flag", "i i-sm")} Benefits and deadline considerations</p><ol class="steps">${s.slice(0, 6).map(x => `<li>${x}</li>`).join("")}</ol></div>`;
  }

  function recs(ranked) {
    if (!ranked.length) return `<div class="card span-12"><div class="empty"><span class="icon-tile">${icon("compass")}</span><h3 class="h3">Add your status to see matches</h3><p>Your current answers don't point to specific benefits yet. Choose your status above, or <a href="benefits.html">browse everything</a>.</p></div></div>`;
    ranked = ranked.filter(x => x.benefit.id !== "claim-help");   // shown in its own card below
    const top = ranked.slice(0, 6);
    const cards = top.map((x, i) => {
      const b = x.benefit, strong = x.score >= 7;
      return `<article class="card rec reveal"><div class="rec-top"><span class="badge">${esc(b.category)}</span><span class="badge ${strong ? "badge-success" : "badge-info"}">${strong ? "Strong match" : "Possible match"}</span></div>
        <h3 class="h3"><span class="sr-only">${i + 1}. </span>${esc(b.title)}</h3><p>${esc(b.summary)}</p>
        <ul class="why" aria-label="Why this is recommended">${x.reasons.slice(0, 2).map(r => `<li>${icon("check")}<span>${esc(r)}</span></li>`).join("")}</ul>
        <div class="rec-foot"><span>Reviewed ${esc(b.verified)}</span><span class="cluster"><a class="link-arrow" href="benefits.html#${esc(b.id)}">Details ${icon("arrow-right")}</a></span></div></article>`;
    }).join("");
    return `<div class="span-12"><div class="rec-top"><h3 class="h3">Benefits ranked for you</h3><span class="subtle">${top.length} of ${ranked.length} matches · <a href="benefits.html">see all benefits</a></span></div>
      <div class="grid grid-3" >${cards}</div></div>`;
  }

  /* The free-claim-help card is always visible; answers only add a "Recommended for you" note. */
  function personalizeHelp(ranked) {
    const card = $("#claim-help-dash"); if (!card) return;
    const hit = (ranked || []).find(x => x.benefit.id === "claim-help");
    const badge = $(".help-for-you", card), reason = $(".help-reason", card);
    badge.hidden = !hit; reason.hidden = !hit;
    reason.textContent = hit && hit.reasons.length ? hit.reasons[0] + "." : "";
    card.classList.toggle("is-recommended", !!hit);
  }

  function render() {
    const p = loadProfile();
    if (!hasAnswers(p)) { emptyState(); personalizeHelp(null); return; }
    const ranked = rankBenefits(p);
    personalizeHelp(ranked);
    const chips = [p.status && STATUS_LABEL[p.status], p.branch, p.rating && (p.rating === "tdiu" ? "TDIU" : p.rating + "% rating"), p.state && STATE_LABEL[p.state],
      p.hasSpouse && "Spouse", (p.kidsUnder18 + p.kidsSchool) && `${p.kidsUnder18 + p.kidsSchool} child${p.kidsUnder18 + p.kidsSchool > 1 ? "ren" : ""}`,
      p.parents && `${p.parents} parent${p.parents > 1 ? "s" : ""}`, p.education && EDU_LABEL[p.education], ...(p.goals || []).map(g => GOAL_LABEL[g])].filter(Boolean);
    $("#dash-sub").innerHTML = `Saved on this device${p.savedAt ? " · " + esc(p.savedAt) : ""}.`;
    dash.innerHTML = `<div class="profile-chips" aria-label="Your answers">${chips.map(c => `<span class="badge">${esc(c)}</span>`).join("")}<a class="badge badge-primary" href="#onboarding">Edit</a></div>
      <div class="dash-grid" style-x>${compCard(p)}${nextSteps(p, ranked)}${bddCard(p)}${recs(ranked)}</div>`.replace(" style-x", "");
    dash.querySelector(".dash-grid").classList.add("fade-in");
    dash.querySelector(".profile-chips").classList.add("field");
    paintBar(p);
    observeReveals(dash);
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    const p = readForm();
    const previous = loadProfile();
    if (!p.status) { toast("Choose your current service status to personalize your plan."); form.status.focus(); return; }
    if (p.sepDate && !ATUJourneyModel.dateValid(p.sepDate)) { toast("Enter a valid transition date from 1900 to 2200."); form.sepDate.focus(); return; }
    if (!saveProfile(p)) toast("Couldn't save — your browser blocked local storage.");
    else { Journey.profileSaved(p,previous); toast("Saved on this device"); }
    render();
    $("#dashboard").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  $("#clear").addEventListener("click", () => {
    if (!confirm("Erase your profile, progress, saved calculations and benefit selections from this device?")) return;
    if (!clearProfile()) { toast("Your browser did not allow profile data to be erased."); return; }
    const cleared = Journey.clear(); form.reset(); render();
    if (cleared) toast("Your plan data was erased from this device");
  });
  fillForm(loadProfile());
  render();
  window.addEventListener("storage",e=>{if(e.key===PROFILE_KEY||e.key===null){fillForm(loadProfile());render();}});
})();
