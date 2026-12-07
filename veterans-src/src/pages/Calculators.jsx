/* Calculators — all math lives in data.js (unit-tested); this file only wires the forms.
 * Ported from js/calculators.js (guide) and quest/js/calculators.js (Quest additions). */
import { useEffect, useRef, useState } from "react";
import { D, M } from "../lib/data.js";
import { Icon } from "../lib/icon.jsx";
import { Alert, Ext, hooks, prefixed, money, useApp } from "../lib/ui.jsx";
import { CountUp, useAutoHeight } from "../lib/motion.jsx";
import { useJourney } from "../journey/Journey.jsx";

const LIMBS = [["", "None"], ["arm-l", "Left arm"], ["arm-r", "Right arm"], ["leg-l", "Left leg"], ["leg-r", "Right leg"], ["mus-l", "Paired muscle — left"], ["mus-r", "Paired muscle — right"]];
const TOOL_BY_SECTION = { combined: "combined", "va-comp": "compensation", bdd: "bdd", retirement: "retirement", sbp: "sbp", "gi-bill": "education" };

function SaveButton({ onSave }) {
  const [saved, setSaved] = useState(false);
  return <button type="button" className={"btn btn-primary btn-sm" + (saved ? " is-saved" : "")} onClick={() => { if (onSave()) setSaved(true); }}>{saved ? "Saved to your plan" : "Save estimate to my plan"}</button>;
}

function ToolJourney({ id, journey }) {
  const { s, api } = journey;
  const name = M().TOOLS[id][0];
  const checked = !!s.deferred[id];
  return <div className="calc-journey"><label className="check"><input type="checkbox" aria-label={"Defer " + name + " for my plan"} checked={checked} onChange={e => api.defer(id, e.target.checked)} /> Reviewed — not applicable or information unavailable</label>
    <p className="subtle" aria-live="polite">{s.calculators[id] ? "Saved to your plan: " + s.calculators[id].summary : checked ? "Marked reviewed; no estimate saved." : "Save a meaningful estimate to advance your plan."}</p></div>;
}

export default function Calculators({ Content, variant }) {
  const quest = variant === "quest";
  const app = useApp();
  const journey = useJourney();
  const refs = { vc: useRef(null), cr: useRef(null), bdd: useRef(null), rp: useRef(null), sb: useRef(null), gi: useRef(null) };
  const [mounted, setMounted] = useState(false);
  const [vcRes, setVcRes] = useState(null);
  const rowSeq = useRef(2);
  const [rows, setRows] = useState([{ id: 1, value: "", limb: "" }, { id: 2, value: "", limb: "" }]);
  const [example, setExample] = useState(false);
  const [bddRes, setBddRes] = useState(null);
  const [rpRes, setRpRes] = useState(null);
  const [sbRes, setSbRes] = useState(null);
  const [giRes, setGiRes] = useState(null);
  const [giMode, setGiMode] = useState(null);
  const [activeTool, setActiveTool] = useState(null);
  const focusFirst = useRef(false), focusLast = useRef(false);
  useAutoHeight(".tool .result", [mounted]);

  /* ---- VA compensation ---- */
  function runVC() {
    const vc = refs.vc.current;
    vc.spouseAA.disabled = !vc.spouse.checked; if (!vc.spouse.checked) vc.spouseAA.checked = false;
    if (quest) {
      if (!M().known(vc.rating.value)) { setVcRes({ info: "Choose a known or hypothetical rating to estimate compensation. You can defer if no rating is available." }); return; }
      if (!vc.checkValidity()) { setVcRes({ danger: "Check dependent counts and enter whole numbers within the stated ranges." }); return; }
    }
    const values = { rating: vc.rating.value, spouse: vc.spouse.checked, spouseAA: vc.spouseAA.checked, parents: +vc.parents.value, kidsUnder18: +vc.kidsUnder18.value, kidsSchool: +vc.kidsSchool.value };
    setVcRes({ res: D.vaComp(values), values, n: Date.now() });
  }

  useEffect(() => {
    const profile = D.loadProfile();
    const stored = quest ? journey.api.read().calculators : {};
    const vc = refs.vc.current;
    if (quest) {
      vc.rating.value = stored.compensation?.values.rating ?? profile.rating ?? "";
    } else if (profile.rating && profile.rating !== "0") vc.rating.value = profile.rating;
    vc.spouse.checked = !!profile.hasSpouse;
    vc.kidsUnder18.value = profile.kidsUnder18 || 0; vc.kidsSchool.value = profile.kidsSchool || 0; vc.parents.value = String(profile.parents || 0);
    if (quest && stored.compensation) { const v = stored.compensation.values; vc.spouse.checked = !!v.spouse; vc.spouseAA.checked = !!v.spouseAA; vc.kidsUnder18.value = v.kidsUnder18 ?? 0; vc.kidsSchool.value = v.kidsSchool ?? 0; vc.parents.value = String(v.parents ?? 0); }
    runVC();
    if (quest && Array.isArray(stored.combined?.values.items) && stored.combined.values.items.length) {
      const items = stored.combined.values.items.map((i, k) => ({ id: k + 1, value: String(i.value), limb: i.limb || "" }));
      rowSeq.current = items.length; setRows(items);
    }
    const bf = refs.bdd.current;
    const date = (quest && stored.bdd?.values.date) || profile.sepDate;
    if (date) { bf.date.value = date; runBDD(); }
    if (quest) for (const [id, form] of [["retirement", refs.rp.current], ["sbp", refs.sb.current], ["education", refs.gi.current]]) {
      if (!stored[id]) continue;
      for (const [key, val] of Object.entries(stored[id].values)) if (form.elements[key]) form.elements[key].value = String(val);
    }
    setGiMode(refs.gi.current.mode.value);
    setMounted(true);
    // Subnav: highlight the tool in view
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) setActiveTool("#" + en.target.id); }), { rootMargin: "-45% 0px -50% 0px" });
      document.querySelectorAll(".tool").forEach(t => io.observe(t));
      return () => io.disconnect();
    }
  }, []);

  /* ---- Combined rating ---- */
  const items = rows.map(r => ({ value: +r.value || 0, limb: r.limb })).filter(i => i.value > 0);
  useEffect(() => {
    const box = document.getElementById("rating-rows"); if (!box) return;
    if (focusFirst.current) { focusFirst.current = false; const f = box.querySelector("select"); f && f.focus(); }
    if (focusLast.current) { focusLast.current = false; const all = box.querySelectorAll(".rating-row"); const last = all[all.length - 1]; last && last.querySelector("select").focus(); }
  }, [rows]);
  const setRow = (id, key, val) => { setExample(false); setRows(rs => rs.map(r => r.id === id ? { ...r, [key]: val } : r)); };
  const crOut = (() => {
    if (items.length < 1) return <div className="result-empty"><Icon n="scale" c="i i-lg" /><span>{quest ? "Enter one or more individual ratings." : "Enter two or more ratings."}</span></div>;
    const r = D.combinedRating(items);
    const steps = [];
    if (r.bilateral) {
      steps.push(<>Bilateral ratings {r.bilateral.items.join("% + ")}% combine to <strong>{r.bilateral.combined}%</strong>.</>);
      steps.push(<>Add (not combine) 10% of that value: {r.bilateral.combined} + {r.bilateral.factor} = <strong>{r.bilateral.value}%</strong>, treated as one disability.</>);
      if (r.exceptionApplied) steps.push(<>Per § 4.26(d), some bilateral ratings were combined separately because that is more favorable.</>);
    } else if (items.some(i => i.limb)) steps.push(<>No bilateral factor: it needs compensable ratings on <em>both</em> arms, both legs, or both sides of paired muscles (§ 4.26(c)).</>);
    steps.push(<>Combine in order of severity (whole-person method), rounding each step like Table I: <strong>{r.combined}%</strong>.</>);
    steps.push(<>Round to the nearest 10 (5s round up): <strong>{r.final}%</strong>.</>);
    return <>
      <p className="kpi-label">Combined rating</p><p className="kpi">{mounted ? <CountUp value={r.final} format={n => Math.round(n) + "%"} /> : r.final + "%"}</p><p className="subtle">Combined value before rounding: {r.combined}%{r.bilateral ? " · includes bilateral factor" : ""}</p>
      <ul className="calc-steps">{steps.map((s, i) => <li key={i}><Icon n="check" /><span>{s}</span></li>)}</ul>
      <p className="field"><a className="link-arrow" href="#va-comp" id="use-rating" onClick={() => { if (r.final >= 10) { refs.vc.current.rating.value = String(r.final); runVC(); } }}>Use {r.final}% in the compensation estimate <Icon n="arrow-right" /></a></p>
      {quest ? (!example ? <SaveButton key={JSON.stringify(items)} onSave={() => journey.api.calculator("combined", r.final + "% estimated combined rating", { items })} /> : <p className="subtle">This is a demonstration. Edit the example to calculate your own scenario.</p>) : null}
    </>;
  })();

  /* ---- BDD ---- */
  function runBDD() {
    const bf = refs.bdd.current, d = bf.date.value;
    const ok = quest ? M().dateValid(d) : !!d;
    if (!ok) { bf.date.setAttribute("aria-invalid", "true"); setBddRes({ error: true }); return; }
    bf.date.removeAttribute("aria-invalid");
    setBddRes({ w: D.bddWindow(d), d });
  }

  const vcOut = vcRes && (vcRes.info ? <Alert kind="info">{vcRes.info}</Alert> : vcRes.danger ? <Alert kind="danger">{vcRes.danger}</Alert> : <>
    <p className="kpi-label">Estimated monthly payment</p><p className="kpi"><CountUp value={vcRes.res.total} format={money} /><small>/mo</small></p>
    <ul className="breakdown">{vcRes.res.lines.map((l, i) => <li key={i}><span>{l.label}</span><span>{money(l.amount)}</span></li>)}<li className="total"><span>Total</span><span>{money(vcRes.res.total)}</span></li></ul>
    <div className="notes">{vcRes.res.notes.map((n, i) => <Alert key={i} kind={/^TODO/.test(n) ? "warning" : "info"}>{n}</Alert>)}</div>
    <p className="subtle field">2027 rates, effective December 1, 2026. Tax-free. Estimate only.</p>
    {quest && Number.isFinite(vcRes.res.total) ? <SaveButton key={vcRes.n} onSave={() => journey.api.calculator("compensation", money(vcRes.res.total) + "/month · " + (vcRes.values.rating === "tdiu" ? "TDIU" : vcRes.values.rating + "%"), vcRes.values)} /> : null}
  </>);

  const bddOut = bddRes && (bddRes.error ? <Alert kind="danger">Enter your last day of active duty.</Alert> : (() => {
    const w = bddRes.w, badge = { upcoming: "badge-info", open: "badge-success", closed: "badge-warning", past: "badge" }[w.status.key];
    return <>
      <p className="kpi-label">Your BDD window</p><p className="kpi kpi-date num">{D.fmtDate(w.opens)} <small>through</small></p><p className="kpi kpi-date num">{D.fmtDate(w.closes)}</p>
      <p className="field"><span className={"badge " + badge}><span className="dot"></span>{w.status.text}</span></p>
      <ul className="calc-steps"><li><Icon n="check" /><span>Opens 180 days before separation ({w.opens}).</span></li><li><Icon n="check" /><span>Closes 90 days before separation ({w.closes}). You can add conditions until then.</span></li>
        <li><Icon n="check" /><span>Include the Separation Health Assessment Part A self-assessment with your claim.</span></li></ul>
      {w.status.key === "closed" || w.status.key === "past" ? <p className="field"><Ext url="https://www.va.gov/disability/how-to-file-claim/">How to file a standard claim</Ext></p> : null}
      {quest ? <SaveButton key={bddRes.d + w.opens} onSave={() => journey.api.calculator("bdd", w.opens + " to " + w.closes, { date: bddRes.d })} /> : null}
    </>;
  })());

  const onRP = e => {
    e.preventDefault();
    const rp = refs.rp.current, base = +rp.base.value, years = +rp.years.value, sys = rp.system.value;
    if (quest ? (!(base > 0) || !(years > 0) || !rp.checkValidity() || !Number.isFinite(base * years)) : (!(base > 0) || !(years > 0))) {
      setRpRes({ error: quest ? "Enter a valid retired pay base and creditable years greater than zero." : "Enter a retired pay base and creditable years greater than zero." }); return;
    }
    const mult = sys === "brs" ? 0.02 : 0.025, pct = mult * years * 100, monthly = base * mult * years;
    setRpRes({ base, years, sys, pct, monthly });
    if (quest) journey.api.calculator("retirement", money(monthly) + "/month gross", { base, years, system: sys });
  };
  const rpOut = rpRes && (rpRes.error ? <Alert kind="danger">{rpRes.error}</Alert> : <>
    <p className="kpi-label">Gross monthly estimate</p><p className="kpi"><CountUp value={rpRes.monthly} format={money} /><small>/mo</small></p>
    <ul className="breakdown"><li><span>Multiplier ({rpRes.sys === "brs" ? "BRS 2.0%" : "High-3 2.5%"} × {rpRes.years} yrs)</span><span>{rpRes.pct.toFixed(1)}%</span></li><li><span>Retired pay base</span><span>{money(rpRes.base)}</span></li><li className="total"><span>Gross monthly</span><span>{money(rpRes.monthly)}</span></li></ul>
    <p className="subtle field">Excludes VA waiver/offsets, taxes, SBP premiums and other deductions.</p></>);

  const onSB = e => {
    e.preventDefault();
    const sb = refs.sb.current, base = +sb.base.value;
    if (quest ? (!(base > 0) || !sb.checkValidity() || !Number.isFinite(base)) : !(base > 0)) { setSbRes({ error: quest ? "Enter a valid base amount greater than zero." : "Enter a base amount greater than zero." }); return; }
    setSbRes({ base });
    if (quest) journey.api.calculator("sbp", money(base * .55) + "/month estimated spouse annuity", { base });
  };
  const sbOut = sbRes && (sbRes.error ? <Alert kind="danger">{sbRes.error}</Alert> : <>
    <p className="kpi-label">Spouse annuity (55%)</p><p className="kpi"><CountUp value={sbRes.base * 0.55} format={money} /><small>/mo</small></p>
    <ul className="breakdown"><li><span>Monthly premium (6.5% of base)</span><span>{money(sbRes.base * 0.065)}</span></li><li><span>Covered base</span><span>{money(sbRes.base)}</span></li></ul>
    <p className="subtle field">Typical spouse-only coverage. Child, former-spouse and other elections differ.</p></>);

  const onGI = e => {
    e.preventDefault();
    const gi = refs.gi.current;
    if (quest && !gi.checkValidity()) { setGiRes({ error: "Enter valid credits, tier and applicable housing allowance." }); return; }
    const r = D.giMHA({ mode: gi.mode.value, bah: gi.bah.value, tier: gi.tier.value, credits: gi.credits.value, fullTime: gi.fullTime.value });
    if (r.error) { setGiRes({ error: r.error }); return; }
    const values = Object.fromEntries(new FormData(gi));
    if (r.ineligible) { setGiRes({ r, ineligible: true }); if (quest) journey.api.calculator("education", "$0/month · rate of pursuit at or below 50%", values); return; }
    const mode = gi.mode.value;
    const baseLabel = mode === "online" ? "Online-only maximum (half the national average MHA)" : mode === "foreign" ? "Foreign-school maximum (national average MHA)" : "E-5 with-dependents BAH you entered";
    setGiRes({ r, baseLabel, mode });
    if (quest && Number.isFinite(r.monthly)) journey.api.calculator("education", money(r.monthly) + "/month estimated MHA", values);
  };
  const giOut = giRes && (giRes.error ? <Alert kind="danger">{giRes.error}</Alert> : giRes.ineligible ? <>
    <p className="kpi-label">Monthly housing allowance</p><p className="kpi">$0</p><Alert kind="warning">{`Rate of pursuit ${Math.round(giRes.r.rop * 100)}%. ${giRes.r.reason}`}</Alert></> : <>
    <p className="kpi-label">Estimated monthly housing allowance</p><p className="kpi"><CountUp value={giRes.r.monthly} format={money} /><small>/mo</small></p>
    <ul className="breakdown"><li><span>{giRes.baseLabel}</span><span>{money(giRes.r.base)}</span></li><li><span>Eligibility tier</span><span>× {Math.round(giRes.r.tier * 100)}%</span></li><li><span>Rate of pursuit (rounded to nearest tenth)</span><span>× {Math.round(giRes.r.rop * 100)}%</span></li><li className="total"><span>Estimate</span><span>{money(giRes.r.monthly)}</span></li></ul>
    <p className="subtle field">{giRes.mode === "resident" ? "Based on the BAH figure you entered from the DoD lookup. " : ""}Rates for Aug 1, 2026 – Jul 31, 2027. Paid at the end of each month; not paid during breaks. Confirm in the GI Bill Comparison Tool.</p></>);

  const ratingOpts = [<option key="" value="">—</option>, ...Array.from({ length: 10 }, (_, i) => <option key={i} value={(i + 1) * 10}>{(i + 1) * 10}%</option>)];
  const rowsUi = rows.map((r, idx) => <div className="rating-row" key={r.id}>
    <label className="sr-only" htmlFor={"rv-" + r.id}>Rating {r.id}</label><select className="select num" id={"rv-" + r.id} value={r.value} onChange={e => setRow(r.id, "value", e.target.value)}>{ratingOpts}</select>
    <label className="sr-only" htmlFor={"rl-" + r.id}>Body part for rating {r.id}</label><select className="select" id={"rl-" + r.id} value={r.limb} onChange={e => setRow(r.id, "limb", e.target.value)}>{LIMBS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    <button type="button" className="icon-btn" aria-label={"Remove rating " + r.id} onClick={() => { setExample(false); focusFirst.current = true; setRows(rs => rs.filter(x => x.id !== r.id)); }}><Icon n="x" c="i i-sm" /></button>
  </div>);

  const props = prefixed({
    "va-comp-form": { ref: refs.vc, onChange: () => runVC(), onSubmit: e => { e.preventDefault(); runVC(); } },
    "combined-form": { ref: refs.cr, onSubmit: e => e.preventDefault() },
    "bdd-form": { ref: refs.bdd, onSubmit: e => { e.preventDefault(); runBDD(); } },
    "retirement-form": { ref: refs.rp, onSubmit: onRP },
    "sbp-form": { ref: refs.sb, onSubmit: onSB },
    "gi-bill-form": { ref: refs.gi, onSubmit: onGI, onChange: e => { if (e.target.name === "mode") setGiMode(e.target.value); } },
    "add-rating": { onClick: () => { focusLast.current = true; setRows(rs => [...rs, { id: ++rowSeq.current, value: "", limb: "" }]); } },
    "example-rating": { onClick: () => { setExample(true); const base = rowSeq.current; rowSeq.current += 4; setRows([[60, ""], [20, ""], [10, "leg-l"], [10, "leg-r"]].map(([v, l], i) => ({ id: base + i + 1, value: String(v), limb: l }))); app.toast("Loaded the 38 CFR 4.26 example: 60, 20, 10 and 10 (bilateral legs)"); } },
    "gi-bah-field": giMode ? { hidden: giMode !== "resident" } : {}
  }, [["subnav:", (href, cls) => ({ className: (cls ? cls + " " : "") + (activeTool === href ? "active" : "") || undefined })]]);
  const slots = prefixed({ "rating-rows": rowsUi, "combined-out": crOut }, [
    ["tool:", sectionId => quest && journey ? <ToolJourney id={TOOL_BY_SECTION[sectionId]} journey={journey} /> : null]
  ]);
  if (vcOut) slots["va-comp-out"] = vcOut;
  if (bddOut) slots["bdd-out"] = bddOut;
  if (rpOut) slots["retirement-out"] = rpOut;
  if (sbOut) slots["sbp-out"] = sbOut;
  if (giOut) slots["gi-bill-out"] = giOut;
  if (quest) slots["vc-rating"] = f => <><option value="">Unknown / choose rating</option><option value="0">0%</option>{f}</>;
  return <Content {...hooks(props, slots)} />;
}
