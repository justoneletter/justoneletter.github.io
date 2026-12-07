/* States: one picker for every state, DC and territory. Without JavaScript every panel stays visible.
 * Opens the state in the URL hash (states.html#TX), else the state saved in the on-device profile.
 * Quest: the saved state's panel carries the readiness-plan review checkbox. */
import { useEffect, useRef, useState } from "react";
import { D, M } from "../lib/data.js";
import { hooks, prefixed } from "../lib/ui.jsx";
import { useJourney } from "../journey/Journey.jsx";

export default function States({ Content, variant }) {
  const quest = variant === "quest";
  const journey = useJourney();
  const pickRef = useRef(null);
  const [codes, setCodes] = useState(null);
  const [code, setCode] = useState("");
  const [profileState, setProfileState] = useState(null);

  useEffect(() => {
    const all = Array.from(document.querySelectorAll(".state-panel")).map(p => p.dataset.state);
    const ps = D.loadProfile().state;
    const fromHash = () => location.hash.slice(1).toUpperCase();
    setCodes(all); setProfileState(ps || "");
    setCode(all.includes(fromHash()) ? fromHash() : (all.includes(ps) ? ps : ""));
    const onHash = () => { if (all.includes(fromHash())) setCode(fromHash()); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => { if (pickRef.current && codes) pickRef.current.value = code; }, [code, codes]);

  const props = prefixed({
    "state-picker": codes ? { hidden: false } : {},
    "state-pick": { ref: pickRef, onChange: e => { const c = e.target.value, ok = codes.includes(c); setCode(ok ? c : ""); history.replaceState(history.state, "", location.pathname + location.search + (ok ? "#" + c : "")); } },
    "state-empty": codes ? { hidden: codes.includes(code) } : {}
  }, [["panel:", st => codes ? { hidden: st !== code } : {}]]);
  const slots = prefixed({}, [["sj:", own => {
    if (!quest) return null;
    const names = M().STATE_NAMES;
    if (profileState && own === profileState && names[own]) {
      const checked = !!journey.s.stateChecks[own];
      return <div className="card card-flat state-journey"><label className="check"><input type="checkbox" checked={checked} onChange={e => journey.api.stateCheck(own, e.target.checked)} /><span>{"I reviewed official guidance for " + names[own]}</span></label><p className="subtle">Check this after examining the relevant state sources. Your review is part of your readiness plan.</p></div>;
    }
    return <div className="card card-flat state-journey"><p className="subtle">Want this jurisdiction included in your readiness plan? <a href="index.html#onboarding">Choose your residence in your profile.</a></p></div>;
  }]]);
  return <Content {...hooks(props, slots)} />;
}
