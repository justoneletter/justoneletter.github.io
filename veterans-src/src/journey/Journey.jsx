/* Quest readiness layer, ported from quest/js/journey.js. The model (scoring, rules) stays in
 * quest/js/journey-model.js, loaded as a classic script; localStorage is the only persistence. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { D, M } from "../lib/data.js";
import { Icon } from "../lib/icon.jsx";
import { useApp } from "../lib/ui.jsx";
import { SmoothDetails, CountUp } from "../lib/motion.jsx";

const JourneyCtx = createContext(null);
export const useJourney = () => useContext(JourneyCtx);

function readState() {
  const m = M();
  try { return m.normalize(JSON.parse(localStorage.getItem(m.KEY) || "{}")); } catch { return m.fresh(); }
}
function profileNow() {
  try { const p = D.loadProfile(); return p && typeof p === "object" && !Array.isArray(p) ? p : {}; } catch { return {}; }
}
function snapshotOf(s, p) {
  let ranked = [];
  try { ranked = D.rankBenefits(p); } catch {}
  return M().calculate(s, p, ranked, D.FEDERAL_BENEFITS);
}

export function JourneyProvider({ children }) {
  const app = useApp();
  const [st, setSt] = useState(() => { const s = M().fresh(); return { s, snap: snapshotOf(s, {}), ready: false }; });
  const [notice, setNotice] = useState(null);
  const snapRef = useRef(st.snap);
  const refresh = useCallback(() => {
    const s = readState(), snap = snapshotOf(s, profileNow());
    snapRef.current = snap;
    setSt({ s, snap, ready: true });
    return snap;
  }, []);
  useEffect(() => {
    refresh();
    const onStorage = e => { if (e.key === M().KEY || e.key === D.PROFILE_KEY || e.key === null) { refresh(); app.bump(); } };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", refresh);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("pageshow", refresh); };
  }, []);
  // profile edits elsewhere change recommendations
  useEffect(() => { if (st.ready) refresh(); }, [app.version]);

  const api = useMemo(() => {
    const byId = new Map(D.FEDERAL_BENEFITS.map(b => [b.id, b]));
    function announce(before, after) {
      const newly = after.badges.find(b => b.earned && !before.badges.find(x => x.id === b.id)?.earned);
      if (after.score <= before.score && !newly) return;
      const milestone = after.rank !== before.rank ? after.rank : newly?.title;
      if (!milestone) return;
      setNotice({ milestone, key: Date.now() });
    }
    function update(mutator, options = {}) {
      const s = readState(), before = options.before || snapshotOf(s, profileNow());
      mutator(s);
      const clean = M().normalize(s);
      try { localStorage.setItem(M().KEY, JSON.stringify(clean)); }
      catch { app.toast("Progress could not be saved. Check your browser storage settings."); return false; }
      const after = refresh();
      if (!options.quiet) announce(before, after);
      return true;
    }
    return {
      read: readState,
      snapshot: (s = readState(), p = profileNow()) => snapshotOf(s, p),
      refresh,
      clear() {
        try { localStorage.removeItem(M().KEY); }
        catch { app.toast("Your browser did not allow progress to be erased."); return false; }
        setNotice(null); refresh(); return true;
      },
      profileSaved(p, previous) {
        const before = snapshotOf(readState(), previous);
        return update(s => {
          s.profileConfirmed = true;
          const changed = key => String(p[key] ?? "") !== String(previous[key] ?? "");
          if (previous.savedAt && ["rating", "hasSpouse", "kidsUnder18", "kidsSchool", "parents"].some(changed)) { delete s.calculators.compensation; delete s.deferred.compensation; }
          if (previous.savedAt && changed("rating")) { delete s.calculators.combined; delete s.deferred.combined; }
          if (previous.savedAt && (changed("sepDate") || changed("status"))) { s.timeline = null; delete s.calculators.bdd; delete s.deferred.bdd; }
        }, { before });
      },
      benefit(id, status) {
        if (!byId.has(id)) return false;
        return update(s => { if (status === null) { delete s.benefits[id]; delete s.sources[id]; } else s.benefits[id] = status; });
      },
      source(id, on) { if (byId.has(id)) return update(s => { if (on) s.sources[id] = true; else delete s.sources[id]; }); },
      calculator(id, summary, values = {}) { if (!Object.hasOwn(M().TOOLS, id)) return; return update(s => { s.calculators[id] = { summary, values }; delete s.deferred[id]; }); },
      defer(id, on) { if (Object.hasOwn(M().TOOLS, id)) return update(s => { if (on) { s.deferred[id] = true; delete s.calculators[id]; } else delete s.deferred[id]; }); },
      stateCheck(code, on) { if (M().STATES.includes(code)) return update(s => { if (on) s.stateChecks[code] = true; else delete s.stateChecks[code]; }); },
      timeline(mode, date, type) {
        const m = M();
        if (mode === "dated" && (!m.dateValid(date) || !m.validType(type))) return false;
        return update(s => {
          const t = s.timeline;
          if (mode === "checklist") s.timeline = { mode };
          else if (t?.mode !== "dated" || date !== t.date || type !== t.type) s.timeline = { mode, date, type, marks: {} };
        });
      },
      milestone(id, value, dated) {
        return update(s => {
          const marks = dated ? s.timeline?.marks : s.checklist;
          if (!marks) return;
          if (value) marks[id] = value; else delete marks[id];
        });
      }
    };
  }, [refresh, app]);

  const value = useMemo(() => ({ ...st, api, notice, setNotice }), [st, api, notice]);
  return <JourneyCtx.Provider value={value}>{children}</JourneyCtx.Provider>;
}

/* Compact header widget (inserted before the theme toggle on every Quest page). */
export function JourneyHeader() {
  const { snap } = useJourney();
  return <a id="journey-header" href="index.html#journey" className="journey-header" aria-label={"My Journey, " + snap.score + " percent, " + snap.rank}>
    <span className="journey-header-top"><span className="journey-header-label">My Journey</span><strong className="journey-header-value">{snap.score}%</strong></span>
    <progress max="100" value={snap.score} aria-label="Readiness progress"></progress>
    <span className="journey-header-rank">{snap.rank}</span>
  </a>;
}

export function JourneyNotice() {
  const { notice, setNotice, snap } = useJourney();
  return <aside id="journey-notice" className="journey-notice" hidden={!notice}>
    <div role="status" aria-live="polite"><span className="journey-check is-done" aria-hidden="true">✓</span><div><strong>{notice ? notice.milestone : ""}</strong><a href={snap.next?.href || "index.html#journey"}>{notice ? (snap.next ? "Next: " + snap.next.title : "Review your completed plan") : ""}</a></div></div>
    <button className="icon-btn" type="button" aria-label="Dismiss milestone" onClick={() => setNotice(null)}>×</button>
  </aside>;
}

const RANKS = ["Orientation", "Profile Complete", "Benefits Mapped", "Calculators Run", "Timeline Locked", "Transition Ready"];
export function JourneyDashboard() {
  const { s, snap, api } = useJourney();
  const app = useApp();
  const byId = new Map(D.FEDERAL_BENEFITS.map(b => [b.id, b]));
  const { score, rank, tasks, badges, next } = snap;
  const m = M();
  const targetList = snap.recommended.map(id => {
    const b = byId.get(id), status = s.benefits[id];
    return <li key={id}><a href={"benefits.html#" + id}>{b.title}</a><span className={"badge " + (status ? "badge-success" : "")}>{status === "planned" ? "Added to plan" : status === "reviewed" ? "Reviewed" : "Remaining"}</span></li>;
  });
  const saved = Object.keys(s.benefits).filter(id => s.benefits[id] === "planned" && byId.has(id)).map(id => <li key={id}><a href={"benefits.html#" + id}>{byId.get(id).title}</a></li>);
  const estimates = Object.entries(s.calculators).map(([id, v]) => <li key={id}><a href={m.TOOLS[id][1]}>{m.TOOLS[id][0]}</a><strong>{v.summary}</strong></li>);
  const ri = RANKS.indexOf(rank);
  return <>
    <div className="journey-overview">
      <div className="journey-score-block"><p className="kpi-label">Transition readiness</p><div className="journey-score"><span><CountUp value={score} format={n => String(Math.round(n))} /></span><small>%</small></div><progress className="journey-meter" max="100" value={score} aria-label="Transition readiness"></progress><p className="journey-rank">{rank}</p>
        <p className="subtle">Measures your self-reported planning progress. Eligibility and official completion are determined by the relevant agencies.</p></div>
      <div className="journey-next"><p className="eyebrow">Recommended next step</p><h3 className="h2">{next ? next.title : "Your plan is complete"}</h3><p>{next ? next.detail : "Revisit your plan as your circumstances or agency guidance change."}</p>
        <a className="btn btn-primary" href={next ? next.href : "benefits.html"}>{next ? "Continue this step" : "Explore benefits"}</a></div>
    </div>
    <ol className="journey-ranks" aria-label="Readiness ranks">{RANKS.map((r, i) => <li key={r} className={i < ri ? "passed" : i === ri ? "current" : ""} aria-current={r === rank ? "step" : undefined}>{r}</li>)}</ol>
    <div className="journey-columns">
      <section><h3 className="h3">Your action plan</h3><p className="subtle">{tasks.filter(t => t.complete).length} of {tasks.length} planning steps resolved</p>
        <ul className="journey-tasks">{tasks.map(t => <li key={t.id}><span className={"journey-check " + (t.complete ? "is-done" : "")} aria-hidden="true">{t.complete ? "✓" : ""}</span><div><a href={t.href}>{t.title}</a><small>{t.detail}</small></div><span className="journey-points">{Math.floor(t.fraction * t.weight)} / {t.weight}<span className="sr-only"> points</span></span></li>)}</ul></section>
      <section><h3 className="h3">Achievements</h3><p className="subtle">{badges.filter(b => b.earned).length} of {badges.length} earned</p><ul className="journey-badges">{badges.map(b => <li key={b.id} className={b.earned ? "earned" : ""}><span aria-hidden="true"><Icon n={b.earned ? "check-circle" : "lock"} c="i i-sm" /></span><div><strong>{b.title}</strong><small>{b.detail}</small></div><span className="sr-only">{b.earned ? "Earned" : "Not yet earned"}</span></li>)}</ul></section>
    </div>
    <SmoothDetails className="journey-detail" summary={`Personally recommended benefits (${snap.recommended.length})`}>{targetList.length ? <ul className="journey-benefit-list">{targetList}</ul> : <p>Save your profile to see personalized recommendations.</p>}</SmoothDetails>
    <SmoothDetails className="journey-detail" summary={`Benefits added to my plan (${Object.values(s.benefits).filter(v => v === "planned").length})`}>{saved.length ? <ul>{saved}</ul> : <p>Use Add to plan on any benefit card.</p>}</SmoothDetails>
    <SmoothDetails className="journey-detail" summary={`Saved calculator results (${Object.keys(s.calculators).length})`}>{estimates.length ? <ul className="journey-benefit-list">{estimates}</ul> : <p>Save results from the calculators as you work through your plan.</p>}</SmoothDetails>
    <div className="journey-controls"><p className="subtle">Private on this browser. Reset progress at any time. Your planning checklist may change when your profile changes.</p>
      <button type="button" className="btn btn-ghost btn-danger" id="reset-journey" onClick={() => {
        if (confirm("Reset all readiness progress, saved benefits, timeline checks, and calculator results? Your profile answers will stay.")) {
          if (api.clear()) { app.toast("Readiness progress reset"); document.getElementById("journey")?.focus(); }
        }
      }}>Reset progress</button></div>
  </>;
}
