/* Timeline: dated milestones only where law or official program rules set the date.
 * Ported from js/timeline.js (guide) and quest/js/timeline.js (status marks, undated checklist). */
import { useEffect, useRef, useState } from "react";
import { D, M } from "../lib/data.js";
import { Icon } from "../lib/icon.jsx";
import { Ext, hooks, prefixed } from "../lib/ui.jsx";
import { useAutoHeight } from "../lib/motion.jsx";
import { useJourney } from "../journey/Journey.jsx";
import HEADS from "../content/heads.json";

const GUIDE_MILESTONES = [
  { d: -730, only: "retirement", title: "Preseparation counseling should begin", detail: "For an anticipated retirement, counseling commences as soon as possible during the 24 months before retirement.", src: "usc1142" },
  { d: -365, title: "Latest start for preseparation counseling (TAP)", detail: "Counseling must commence no later than 365 days before separation or retirement.", src: "usc1142" },
  { d: -180, title: "BDD window opens", detail: "Full-time active duty with a known separation date can file a pre-discharge claim through BDD. Be available for VA exams within 45 days.", src: "bdd" },
  { d: -90, title: "BDD window closes", detail: "Last day to file through BDD, and the last day to add conditions to an existing BDD claim. After this, file a standard pre-discharge claim.", src: "bdd" },
  { d: -90, title: "CAPSTONE must be completed", detail: "Mandatory CAPSTONE event which must be completed no later than 90 days prior to separation to verify you have met Career Readiness Standards (CRS) and received the transition services requested.", src: "navyTap" },
  { d: 0, title: "Separation / retirement day", detail: "Your DD214 is issued. Update DEERS and transition your health coverage.", src: null },
  { d: 180, title: "TAMP coverage ends (if you qualify for TAMP)", detail: "TAMP provides 180 days of premium-free health care after regular TRICARE ends. Not everyone qualifies.", src: "tamp" }
];
const QUEST_MILESTONES = [
  { id: "tap-early", d: -730, only: "retirement", title: "Preseparation counseling should begin", detail: "For an anticipated retirement, counseling commences as soon as possible during the 24 months before retirement.", src: "usc1142" },
  { id: "tap-latest", d: -365, title: "Latest start for preseparation counseling (TAP)", detail: "Usually no later than 365 days before separation or retirement. If unanticipated or certain demobilizations make this infeasible, begin as soon as possible.", src: "usc1142" },
  { id: "bdd-open", d: -180, title: "BDD window opens", detail: "Full-time active duty with a known separation date can file a pre-discharge claim through BDD. Be available for VA exams within 45 days. Special-handling claims may be excluded.", src: "bdd" },
  { id: "bdd-close", d: -90, title: "BDD window closes", detail: "Last day to file through BDD, and the last day to add conditions to an existing BDD claim. After this, file a standard pre-discharge claim.", src: "bdd" },
  { id: "capstone", d: -90, title: "CAPSTONE must be completed", detail: "Mandatory CAPSTONE event which must be completed no later than 90 days prior to separation to verify you have met Career Readiness Standards (CRS) and received the transition services requested.", src: "navyTap" },
  { id: "separation", d: 0, title: "Separation / retirement day", detail: "Confirm your separation documents, DEERS and health coverage transition.", src: null },
  { id: "tamp-end", d: 180, title: "Estimated TAMP coverage end (if eligible)", detail: "TAMP provides 180 days of coverage after regular TRICARE ends. Confirm the actual start and end dates in DEERS.", src: "tamp" }
];
function priorYear(date, n) {
  const [y, m, d] = date.split("-").map(Number), year = y - n;
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return [year, String(m).padStart(2, "0"), String(Math.min(d, last)).padStart(2, "0")].join("-");
}

function Mark({ id, label, value, disabled, onChange }) {
  return <div className="timeline-mark"><label className="label" htmlFor={"milestone-" + id}>Your status</label>
    <select className="select" id={"milestone-" + id} aria-label={"Status for " + label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
      <option value="">To do</option><option value="done">Done</option><option value="not-applicable">Not applicable</option></select></div>;
}

function Milestones({ sep, type, quest, marks, onMark }) {
  const today = D.todayIso();
  const list = quest ? QUEST_MILESTONES : GUIDE_MILESTONES;
  const items = list.filter(m => !m.only || m.only === type).map(m => ({ ...m, date: quest && m.id === "tap-early" ? priorYear(sep, 2) : D.shiftDate(sep, m.d) }));
  const nowIdx = items.findIndex(m => m.date >= today && !(quest && marks[m.id]));
  return <ol className="tl fade-in">{items.map((m, i) => {
    const past = m.date < today, now = i === nowIdx, rel = D.daysBetween(today, m.date);
    const closed = quest && !!marks[m.id];
    return <li key={m.id || i} data-milestone={m.id} className={[past ? "past" : "", now ? "now" : "", closed ? "milestone-closed" : ""].filter(Boolean).join(" ") || undefined}><span className="tl-dot" aria-hidden="true"></span>
      <p className="tl-date">{D.fmtDate(m.date)} · {rel === 0 ? "today" : rel > 0 ? `in ${rel} days` : `${-rel} days ago`}{now ? <> <span className="badge badge-primary">Next up</span></> : null}</p>
      <h3>{m.title}</h3><p>{m.detail}{m.src ? <> <Ext url={D.SOURCES[m.src].url}>Source</Ext></> : null}</p>
      {quest ? <Mark id={m.id} label={m.title} value={marks[m.id] || ""} disabled={false} onChange={v => onMark(m.id, v)} /> : null}</li>;
  })}</ol>;
}

export default function Timeline({ Content, variant }) {
  const quest = variant === "quest";
  const journey = useJourney();
  const formRef = useRef(null);
  const [built, setBuilt] = useState(null);        // guide: {sep,type}
  const [error, setError] = useState(false);
  const [checklistNote, setChecklistNote] = useState(null);
  useAutoHeight("#timeline", []);
  const checks = HEADS[variant].timeline.checks;

  useEffect(() => {
    const form = formRef.current, p = D.loadProfile();
    if (!quest) {
      if (p.sepDate) { form.date.value = p.sepDate; if (["active-retiring", "retiree"].includes(p.status)) form.type.value = "retirement"; setBuilt({ sep: p.sepDate, type: form.type.value }); }
      return;
    }
    const saved = journey.api.read().timeline;
    if (saved?.mode === "dated") { form.date.value = saved.date; form.type.value = saved.type; }
    else if (M().dateValid(p.sepDate)) { form.date.value = p.sepDate; if (["active-retiring", "retiree"].includes(p.status)) form.type.value = "retirement"; }
    if (saved?.mode === "checklist") setChecklistNote("Your undated checklist is active.");
  }, []);
  // Quest: keep the form in step with the saved dated timeline (e.g. changed in another tab)
  const t = quest && journey.ready ? journey.s.timeline : null;
  useEffect(() => {
    if (!quest || !t || t.mode !== "dated") return;
    const form = formRef.current;
    if (form.date.value !== t.date) form.date.value = t.date;
    if (form.type.value !== t.type) form.type.value = t.type;
  }, [t && t.date, t && t.type]);

  const onSubmit = e => {
    e.preventDefault();
    const form = formRef.current, d = form.date.value;
    const ok = quest ? M().dateValid(d) : !!d;
    if (!ok) { form.date.setAttribute("aria-invalid", "true"); setError(true); form.date.focus(); return; }
    form.date.removeAttribute("aria-invalid"); setError(false);
    if (quest) { if (journey.api.timeline("dated", d, form.type.value)) setChecklistNote(null); }
    else setBuilt({ sep: d, type: form.type.value });
  };

  let out;
  if (error) out = <div className="alert alert-danger field"><Icon n="alert" c="i i-sm" /><span>Enter your separation or retirement date.</span></div>;
  else if (!quest && built) out = <Milestones sep={built.sep} type={built.type} quest={false} marks={{}} />;
  else if (quest && t && t.mode === "dated") out = <Milestones sep={t.date} type={t.type} quest marks={t.marks || {}} onMark={(id, v) => journey.api.milestone(id, v, true)} />;
  else if (quest && t && t.mode === "checklist") out = <p className="alert alert-info">{checklistNote || "Your undated checklist is active."}</p>;

  const marks = quest ? journey.s.checklist : {};
  const props = prefixed({ "tl-form": { ref: formRef, onSubmit }, timeline: out ? { className: "field" } : {} }, [
    ["check:", (id, cls) => quest && marks[id] ? { className: (cls ? cls + " " : "") + "milestone-closed" } : {}]
  ]);
  const slots = prefixed({}, [
    ["mark:", id => quest ? <Mark id={id} label={checks[id]} value={marks[id] || ""} disabled={false} onChange={v => journey.api.milestone(id, v, false)} /> : null]
  ]);
  if (out) slots.timeline = out;
  if (quest) slots["tl-actions"] = <button type="button" className="btn btn-ghost" onClick={() => {
    if (journey.api.timeline("checklist")) { setChecklistNote("Your undated checklist is active. Mark each task done or not applicable. You can add a date later."); document.getElementById("checklist").scrollIntoView({ block: "start" }); }
  }}>Use undated checklist</button>;
  return <Content {...hooks(props, slots)} />;
}
