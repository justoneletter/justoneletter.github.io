/* Benefits: live search + category filter over the generated cards (ported from js/benefits.js);
 * Quest adds the plan filter and per-card review / plan / source-check controls. */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { hooks, prefixed, useApp } from "../lib/ui.jsx";
import { useJourney } from "../journey/Journey.jsx";

function Highlight({ text, term }) {
  if (!term) return text;
  const i = text.toLowerCase().indexOf(term);
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + term.length)}</mark>{text.slice(i + term.length)}</>;
}

function CardControls({ id, journey }) {
  const { s, snap, api } = journey;
  const v = s.benefits[id];
  const status = [snap.recommended.includes(id) ? "Recommended for your profile" : "", v === "planned" ? "Added to your plan" : v === "reviewed" ? "Reviewed" : ""].filter(Boolean).join(" · ");
  const desc = id + "-title";
  return <div className="benefit-journey"><p className="subtle benefit-journey-status">{status}</p><div className="cluster">
    <button type="button" className="btn btn-sm journey-review" aria-describedby={desc} aria-pressed={String(!!v)} disabled={v === "planned"} onClick={() => api.benefit(id, s.benefits[id] === "reviewed" ? null : "reviewed")}>{v ? "Reviewed" : "Mark reviewed"}</button>
    <button type="button" className="btn btn-sm journey-plan" aria-describedby={desc} aria-pressed={String(v === "planned")} onClick={() => api.benefit(id, s.benefits[id] === "planned" ? "reviewed" : "planned")}>{v === "planned" ? "Remove from plan" : "Add to plan"}</button>
    <label className="check journey-source"><input type="checkbox" checked={!!s.sources[id]} onChange={e => api.source(id, e.target.checked)} /> Official source checked</label>
  </div></div>;
}

export default function Benefits({ Content, variant }) {
  const quest = variant === "quest";
  const journey = useJourney();
  const qRef = useRef(null);
  const [index, setIndex] = useState(null);     // {cards:[{id,cat,text,title}], cats:[]} read from the rendered markup
  const [q, setQ] = useState("");
  const [active, setActive] = useState("All");
  const [scope, setScope] = useState("all");
  const [flash, setFlash] = useState(null);
  const dq = useDeferredValue(q);

  useEffect(() => {
    const main = document.getElementById("main");
    const cards = Array.from(main.querySelectorAll(".benefit")).map(c => ({ id: c.id, cat: c.dataset.cat, text: c.textContent.toLowerCase().replace(/\s+/g, " "), title: c.querySelector("h3").textContent }));
    // Quest controls are appended to each card; search over the card's own content only (as before).
    if (quest) cards.forEach(c => { const el = document.getElementById(c.id), extra = el.querySelector(".benefit-journey"); if (extra) c.text = c.text.replace(extra.textContent.toLowerCase().replace(/\s+/g, " "), ""); });
    const cats = Array.from(main.querySelectorAll(".cat-group")).map(g => g.dataset.group);
    const params = new URLSearchParams(location.search);
    if (params.get("q")) { qRef.current.value = params.get("q"); setQ(params.get("q")); }
    if (params.get("cat") && cats.includes(params.get("cat"))) setActive(params.get("cat"));
    setIndex({ cards, cats });
    if (location.hash) {
      const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t && t.classList.contains("benefit")) { setFlash(t.id); setTimeout(() => setFlash(null), 2400); }
    }
    const onKey = e => { if (e.key === "/" && document.activeElement !== qRef.current && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); qRef.current.focus(); } };
    const onHash = () => { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.classList.contains("benefit")) { setFlash(t.id); setTimeout(() => setFlash(null), 2400); } };
    document.addEventListener("keydown", onKey); window.addEventListener("hashchange", onHash);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", onHash); };
  }, []);

  const pushUrl = (term, cat) => {
    const u = new URL(location.href);
    term ? u.searchParams.set("q", term) : u.searchParams.delete("q");
    cat !== "All" ? u.searchParams.set("cat", cat) : u.searchParams.delete("cat");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  };

  const view = useMemo(() => {
    if (!index) return null;
    const term = dq.toLowerCase().trim(), words = term.split(/\s+/).filter(Boolean);
    const st = journey ? journey.s : null, snap = journey ? journey.snap : null;
    const visible = {}, groups = {};
    let shown = 0;
    for (const c of index.cards) {
      const matchesPlan = !quest || scope === "all" || (scope === "recommended" && snap.recommended.includes(c.id)) ||
        (scope === "remaining" && snap.recommended.includes(c.id) && !st.benefits[c.id]) ||
        (scope === "planned" && st.benefits[c.id] === "planned") || (scope === "reviewed" && !!st.benefits[c.id]);
      const ok = matchesPlan && (active === "All" || c.cat === active) && words.every(w => c.text.includes(w));
      visible[c.id] = ok; if (ok) { shown++; groups[c.cat] = true; }
    }
    const counts = Object.fromEntries(index.cats.map(cat => [cat, index.cards.filter(x => x.cat === cat).length]));
    const count = `${shown} of ${index.cards.length} benefits` + (active !== "All" ? ` in ${active}` : "") + (term ? ` matching “${dq.trim()}”` : "");
    return { visible, groups, shown, counts, count, first: words[0] || "" };
  }, [index, dq, active, scope, journey && journey.s, journey && journey.snap]);

  const titles = useMemo(() => index ? Object.fromEntries(index.cards.map(c => [c.id, c.title])) : {}, [index]);

  const props = prefixed({
    q: { ref: qRef, onInput: e => { setQ(e.target.value); pushUrl(e.target.value.trim(), active); } },
    "no-results": view ? { hidden: view.shown > 0 } : {},
    "reset-filters": { onClick: () => { qRef.current.value = ""; setQ(""); setScope("all"); setActive("All"); pushUrl("", "All"); qRef.current.focus(); } }
  }, [
    ["card:", (id, cls) => {
      const p = {};
      if (view) p.hidden = !view.visible[id];
      if (flash === id) p.className = cls + " flash";
      return p;
    }],
    ["h3:", id => quest ? { id: id + "-title" } : {}],
    ["g:", group => view ? { hidden: !view.groups[group] } : {}]
  ]);
  const slots = prefixed({}, [
    ["t:", (id, fallback) => view && view.first ? <Highlight text={titles[id]} term={view.first} /> : fallback],
    ["bj:", id => quest && journey ? <CardControls id={id} journey={journey} /> : null]
  ]);
  if (view) {
    slots.chips = ["All", ...index.cats].map(c => <button key={c} type="button" className="chip" aria-pressed={String(c === active)} data-cat={c} onClick={() => { setActive(c); pushUrl(qRef.current.value.trim(), c); }}>{c} <span className="count">{c === "All" ? index.cards.length : view.counts[c]}</span></button>);
    slots.count = view.count;
  }
  if (quest) slots["journey-filter"] = <div className="journey-filter"><label className="label" htmlFor="journey-filter">Plan filter</label>
    <select className="select" id="journey-filter" value={scope} onChange={e => setScope(e.target.value)}><option value="all">All benefits</option><option value="recommended">Recommended for me</option><option value="remaining">Recommended — remaining</option><option value="planned">Added to my plan</option><option value="reviewed">Reviewed or added</option></select></div>;
  return <Content {...hooks(props, slots)} />;
}
