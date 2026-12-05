/* Home: onboarding form ⇄ localStorage profile, and a dashboard ranked from those answers.
 * Ported from js/dashboard.js (guide) and quest/js/dashboard.js (Quest). */
import { useEffect, useMemo, useRef, useState } from "react";
import { D, M } from "../lib/data.js";
import { Icon } from "../lib/icon.jsx";
import { Cite, Ext, hooks, money, reduceMotion, useApp } from "../lib/ui.jsx";
import { CountUp } from "../lib/motion.jsx";
import { useJourney, JourneyDashboard } from "../journey/Journey.jsx";

const EDU_LABEL = { degree: "Degree", vocational: "Vocational training", family: "Transfer GI Bill" };
const GOAL_LABEL = { home: "Buy a home", jobs: "Job search", health: "Health care" };
const hasAnswers = p => !!(p.status || p.rating || p.state || p.sepDate || p.education || (p.goals && p.goals.length) || p.hasSpouse || p.kidsUnder18 || p.kidsSchool);

function readForm(form) {
  const fd = new FormData(form);
  const n = v => { const x = parseInt(v, 10); return Number.isFinite(x) && x > 0 ? Math.min(x, 15) : 0; };
  return {
    status: fd.get("status") || "", branch: fd.get("branch") || "", sepDate: fd.get("sepDate") || "",
    rating: fd.get("rating") || "", hasSpouse: form.hasSpouse.checked,
    kidsUnder18: n(fd.get("kidsUnder18")), kidsSchool: n(fd.get("kidsSchool")), parents: n(fd.get("parents")),
    state: fd.get("state") || "", education: fd.get("education") || "", goals: fd.getAll("goals"), savedAt: new Date().toISOString().slice(0, 10)
  };
}
function fillForm(form, p) {
  for (const k of ["status", "branch", "sepDate", "rating", "state", "education"]) if (form[k]) form[k].value = p[k] || "";
  form.hasSpouse.checked = !!p.hasSpouse;
  form.kidsUnder18.value = p.kidsUnder18 || ""; form.kidsSchool.value = p.kidsSchool || ""; form.parents.value = String(p.parents || 0);
  form.querySelectorAll('input[name="goals"]').forEach(c => c.checked = (p.goals || []).includes(c.value));
}

function CompCard({ p }) {
  const r = p.rating;
  if (r === "" || r == null) return <div className="card span-5 fade-in"><p className="kpi-label"><Icon n="wallet" c="i i-sm" /> Est. monthly VA compensation</p>
    <p className="kpi">—</p><p className="muted small">Add your combined rating to estimate your payment from VA's 2026 tables, including dependents.</p>
    <p className="cluster"><a className="link-arrow" href="calculators.html#combined">Combine your ratings <Icon n="arrow-right" /></a></p></div>;
  const res = D.vaComp({ rating: r, spouse: p.hasSpouse, parents: p.parents, kidsUnder18: p.kidsUnder18, kidsSchool: p.kidsSchool });
  return <div className="card span-5 fade-in"><p className="kpi-label"><Icon n="wallet" c="i i-sm" /> Est. monthly VA compensation</p>
    <p className="kpi">{res.total ? <CountUp value={res.total} format={money} /> : "$0.00"}<small>/mo</small></p>
    {res.lines.length ? <ul className="breakdown">{res.lines.map((l, i) => <li key={i}><span>{l.label}</span><span>{money(l.amount)}</span></li>)}<li className="total"><span>Estimated total</span><span>{money(res.total)}</span></li></ul> : null}
    <div className="notes">{res.notes.map((n, i) => { const todo = /^TODO/.test(n); return <div key={i} className={"alert " + (todo ? "alert-warning" : "alert-info")}><Icon n={todo ? "alert" : "info"} c="i i-sm" /><span>{n}</span></div>; })}</div>
    <Cite k="vaRates" extra=" · Estimate only, before any offsets." />
    <p><a className="link-arrow" href="calculators.html#va-comp">Adjust in calculator <Icon n="arrow-right" /></a></p></div>;
}

function BddCard({ p }) {
  const bar = useRef(null);
  const w = D.bddWindow(p.sepDate);
  useEffect(() => {
    const el = bar.current; if (!el) return;
    // bar spans 365 days before separation → separation day (positions set via CSSOM; CSP-safe)
    const span = 365, left = d => Math.max(0, Math.min(100, (1 - d / span) * 100));
    const band = el.querySelector("span"), mark = el.querySelector("i");
    band.style.left = left(180) + "%"; band.style.width = (left(90) - left(180)) + "%";
    const dts = D.daysBetween(D.todayIso(), p.sepDate);
    if (dts >= 0 && dts <= span) { mark.style.left = left(dts) + "%"; mark.hidden = false; } else mark.hidden = true;
  }, [p.sepDate]);
  const badge = { upcoming: "badge-info", open: "badge-success", closed: "badge-warning", past: "badge" }[w.status.key];
  return <div className="card span-12 fade-in" id="bdd-card"><div className="rec-top"><p className="kpi-label"><Icon n="calendar" c="i i-sm" /> BDD filing window</p><span className={"badge " + badge}><span className="dot"></span>{w.status.text}</span></div>
    <div className="dates"><div className="date-cell"><span className="tiny">Opens (180 days before)</span><strong>{D.fmtDate(w.opens)}</strong></div><div className="date-cell"><span className="tiny">Closes (90 days before)</span><strong>{D.fmtDate(w.closes)}</strong></div></div>
    <div className="window-bar" aria-hidden="true" ref={bar}><span></span><i></i></div>
    <p className="subtle">Separation date {D.fmtDate(p.sepDate)} · {w.daysToSeparation >= 0 ? w.daysToSeparation + " days away" : "passed"}. Applies to full-time active duty with VA exam availability within 45 days.</p>
    <Cite k="bdd" /></div>;
}

function NextSteps({ p, variant, stateLabel }) {
  const s = [];
  const r = p.rating === "tdiu" ? 100 : (p.rating === "" ? null : Number(p.rating));
  const active = ["active-separating", "active-retiring", "medical"].includes(p.status);
  if (p.sepDate && active) {
    const w = D.bddWindow(p.sepDate);
    if (w.status.key === "upcoming") s.push(<><strong>Gather records for BDD.</strong> Your window opens {D.fmtDate(w.opens)}.</>);
    if (w.status.key === "open") s.push(<><strong>File your BDD claim</strong> before {D.fmtDate(w.closes)}.</>);
    if (w.status.key === "closed") s.push(<><strong>File a standard pre-discharge claim</strong> — fewer than 90 days remain.</>);
    const counsel = D.shiftDate(p.sepDate, -365);
    if (D.daysBetween(D.todayIso(), counsel) > 0) s.push(<><strong>Start preseparation counseling</strong> no later than {D.fmtDate(counsel)} (10 U.S.C. § 1142).</>);
  } else if (active) s.push(<><strong>Add your separation date</strong> to see your BDD window and deadlines.</>);
  if (r === null && p.status && !["spouse", "survivor"].includes(p.status)) s.push(<><strong>Consider an intent to file</strong> to protect your effective date while you gather evidence.</>);
  if (r !== null && r >= 30 && (p.hasSpouse || p.kidsUnder18 || p.kidsSchool || p.parents)) s.push(<><strong>Confirm VA has your dependents</strong> on file so you're paid the dependent rate.</>);
  if (p.status === "active-retiring") s.push(<><strong>Decide on SBP</strong>{p.hasSpouse ? " with your spouse" : ""} before your retirement date.</>);
  if (p.state && D.STATE_INFO[p.state]) {
    const sb = D.STATE_BENEFITS[p.state] || [];
    if (sb.length) sb.slice(0, 2).forEach(b => s.push(<><strong>{stateLabel[p.state]}:</strong> review <Ext url={b.source}>{b.title}</Ext>.</>));
    else s.push(<><strong>{stateLabel[p.state]}:</strong> check local programs with the <Ext url={D.STATE_INFO[p.state].url}>{D.STATE_INFO[p.state].agency}</Ext>.</>);
  }
  s.push(<><strong>Verify everything</strong> on VA.gov or with an <Ext url={D.SOURCES.vaFindRep.url}>accredited representative</Ext>.</>);
  return <div className="card span-7 fade-in"><p className="kpi-label"><Icon n="flag" c="i i-sm" /> {variant === "quest" ? "Benefits and deadline considerations" : "Recommended next steps"}</p><ol className="steps">{s.slice(0, 6).map((x, i) => <li key={i}>{x}</li>)}</ol></div>;
}

function Recs({ ranked }) {
  if (!ranked.length) return <div className="card span-12"><div className="empty"><span className="icon-tile"><Icon n="compass" /></span><h3 className="h3">Add your status to see matches</h3><p>Your current answers don't point to specific benefits yet. Choose your status above, or <a href="benefits.html">browse everything</a>.</p></div></div>;
  ranked = ranked.filter(x => x.benefit.id !== "claim-help");
  const top = ranked.slice(0, 6);
  return <div className="span-12"><div className="rec-top"><h3 className="h3">Benefits ranked for you</h3><span className="subtle">{top.length} of {ranked.length} matches · <a href="benefits.html">see all benefits</a></span></div>
    <div className="grid grid-3">{top.map((x, i) => {
      const b = x.benefit, strong = x.score >= 7;
      return <article key={b.id} className="card rec reveal"><div className="rec-top"><span className="badge">{b.category}</span><span className={"badge " + (strong ? "badge-success" : "badge-info")}>{strong ? "Strong match" : "Possible match"}</span></div>
        <h3 className="h3"><span className="sr-only">{i + 1}. </span>{b.title}</h3><p>{b.summary}</p>
        <ul className="why" aria-label="Why this is recommended">{x.reasons.slice(0, 2).map((r, j) => <li key={j}><Icon n="check" /><span>{r}</span></li>)}</ul>
        <div className="rec-foot"><span>Reviewed {b.verified}</span><span className="cluster"><a className="link-arrow" href={"benefits.html#" + b.id}>Details <Icon n="arrow-right" /></a></span></div></article>;
    })}</div></div>;
}

export default function Home({ Content, variant }) {
  const app = useApp();
  const journey = useJourney();
  const quest = variant === "quest";
  const formRef = useRef(null);
  const [p, setP] = useState(null);           // null until mounted (SSR shows the static skeleton)
  const [statusLabel, setStatusLabel] = useState({});

  useEffect(() => {
    const form = formRef.current;
    setStatusLabel(Object.fromEntries(Array.from(form.querySelectorAll("#f-status option")).map(o => [o.value, o.textContent])));
    fillForm(form, D.loadProfile());
    setP(D.loadProfile());
    if (quest) {
      const onStorage = e => { if (e.key === D.PROFILE_KEY || e.key === null) { fillForm(form, D.loadProfile()); setP(D.loadProfile()); } };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }
  }, []);
  useEffect(() => { if (p !== null) setP(D.loadProfile()); }, [app.version]);

  const stateLabel = useMemo(() => quest ? M().STATE_NAMES : Object.assign(Object.fromEntries(Object.entries(D.STATE_INFO).map(([k, v]) => [k, v.name])), { other: "Other location" }), [quest]);
  const answered = p && hasAnswers(p);
  const ranked = useMemo(() => answered ? D.rankBenefits(p) : null, [p, answered]);
  const helpHit = ranked && ranked.find(x => x.benefit.id === "claim-help");

  const onSubmit = e => {
    e.preventDefault();
    const form = formRef.current, np = readForm(form);
    if (quest) {
      const previous = D.loadProfile();
      if (!np.status) { app.toast("Choose your current service status to personalize your plan."); form.status.focus(); return; }
      if (np.sepDate && !M().dateValid(np.sepDate)) { app.toast("Enter a valid transition date from 1900 to 2200."); form.sepDate.focus(); return; }
      if (!D.saveProfile(np)) app.toast("Couldn't save — your browser blocked local storage.");
      else { journey.api.profileSaved(np, previous); app.toast("Saved on this device"); }
    } else {
      if (!D.saveProfile(np)) app.toast("Couldn't save — your browser blocked local storage.");
      else app.toast("Saved on this device");
    }
    setP(D.loadProfile()); app.bump();
    document.getElementById("dashboard").scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" });
  };
  const onClear = () => {
    const form = formRef.current;
    if (quest) {
      if (!confirm("Erase your profile, progress, saved calculations and benefit selections from this device?")) return;
      if (!D.clearProfile()) { app.toast("Your browser did not allow profile data to be erased."); return; }
      const cleared = journey.api.clear(); form.reset(); setP({}); app.bump();
      if (cleared) app.toast("Your plan data was erased from this device");
    } else {
      if (!confirm("Erase your saved answers from this device?")) return;
      D.clearProfile(); form.reset(); setP({}); app.bump(); app.toast("Your answers were erased from this device");
    }
  };

  let dash = undefined, dashSub = undefined;
  if (p !== null) {
    if (!answered) {
      dashSub = "Built from your answers, on this device.";
      dash = <div className="empty fade-in"><span className="icon-tile"><Icon n="layout" /></span><h3 className="h3">Your dashboard is empty</h3>
        <p>Answer a few optional questions and we'll rank the benefits most likely to apply to you, estimate your VA compensation, and show your BDD window.</p>
        <a className="btn btn-primary" href="#onboarding">Start personalizing <Icon n="arrow-right" c="i i-arrow" /></a></div>;
    } else {
      const kids = p.kidsUnder18 + p.kidsSchool;
      const chips = [p.status && statusLabel[p.status], p.branch, p.rating && (p.rating === "tdiu" ? "TDIU" : p.rating + "% rating"), p.state && stateLabel[p.state],
        p.hasSpouse && "Spouse", kids && `${kids} child${kids > 1 ? "ren" : ""}`,
        p.parents && `${p.parents} parent${p.parents > 1 ? "s" : ""}`, p.education && EDU_LABEL[p.education], ...(p.goals || []).map(g => GOAL_LABEL[g])].filter(Boolean);
      dashSub = `Saved on this device${p.savedAt ? " · " + p.savedAt : ""}.`;
      dash = <>
        <div className="profile-chips field" aria-label="Your answers">{chips.map((c, i) => <span key={i} className="badge">{c}</span>)}<a className="badge badge-primary" href="#onboarding">Edit</a></div>
        <div className="dash-grid fade-in"><CompCard p={p} /><NextSteps p={p} variant={variant} stateLabel={stateLabel} />{p.sepDate ? <BddCard p={p} /> : null}<Recs ranked={ranked} /></div>
      </>;
    }
  }

  const props = {
    "onboard-form": { ref: formRef, onSubmit },
    clear: { onClick: onClear },
    "claim-help-dash": cls => ({ className: cls + (helpHit ? " is-recommended" : "") }),
    "help-for-you": p !== null ? { hidden: !helpHit } : {},
    "help-reason": p !== null ? { hidden: !helpHit } : {}
  };
  const slots = {
    "help-reason": f => helpHit && helpHit.reasons.length ? helpHit.reasons[0] + "." : (p !== null ? "" : f)
  };
  if (dash !== undefined) { slots.dash = dash; slots["dash-sub"] = dashSub; }
  if (quest) {
    slots["f-state"] = <><option value="">Select…</option>{Object.entries(M().STATE_NAMES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</>;
    if (journey.ready) slots["journey-content"] = <JourneyDashboard />;
  }
  return <Content {...hooks(props, slots)} />;
}
