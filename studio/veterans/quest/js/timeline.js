/* Timeline: dated milestones only where law or official program rules set the date. */
"use strict";
(function () {
  const form = $("#tl-form"), out = $("#timeline"); if (!form) return;
  const MILESTONES = [
    { id:"tap-early", d: -730, only: "retirement", title: "Preseparation counseling should begin", detail: "For an anticipated retirement, counseling commences as soon as possible during the 24 months before retirement.", src: "usc1142" },
    { id:"tap-latest", d: -365, title: "Latest start for preseparation counseling (TAP)", detail: "Usually no later than 365 days before separation or retirement. If unanticipated or certain demobilizations make this infeasible, begin as soon as possible.", src: "usc1142" },
    { id:"bdd-open", d: -180, title: "BDD window opens", detail: "Full-time active duty with a known separation date can file a pre-discharge claim through BDD. Be available for VA exams within 45 days. Special-handling claims may be excluded.", src: "bdd" },
    { id:"bdd-close", d: -90, title: "BDD window closes", detail: "Last day to file through BDD, and the last day to add conditions to an existing BDD claim. After this, file a standard pre-discharge claim.", src: "bdd" },
    { id:"capstone", d: -90, title: "CAPSTONE must be completed", detail: "Mandatory CAPSTONE event which must be completed no later than 90 days prior to separation to verify you have met Career Readiness Standards (CRS) and received the transition services requested.", src: "navyTap" },
    { id:"separation", d: 0, title: "Separation / retirement day", detail: "Confirm your separation documents, DEERS and health coverage transition.", src: null },
    { id:"tamp-end", d: 180, title: "Estimated TAMP coverage end (if eligible)", detail: "TAMP provides 180 days of coverage after regular TRICARE ends. Confirm the actual start and end dates in DEERS.", src: "tamp" }
  ];
  function addMark(target,id,dated,label){
    const wrapper=document.createElement("div");wrapper.className="timeline-mark";
    const select=document.createElement("select");select.className="select";select.id="milestone-"+id;
    select.add(new Option("To do",""));select.add(new Option("Done","done"));select.add(new Option("Not applicable","not-applicable"));
    const caption=document.createElement("label");caption.className="label";caption.htmlFor=select.id;caption.textContent="Your status";select.setAttribute("aria-label","Status for "+label);
    wrapper.append(caption,select);target.append(wrapper);
    const paint=s=>{select.value=(dated?s.timeline?.marks?.[id]:s.checklist[id])||"";select.disabled=dated&&s.timeline?.mode!=="dated";target.classList.toggle("milestone-closed",!!select.value);};
    paint(Journey.read());
    select.addEventListener("change",()=>{if(!Journey.milestone(id,select.value,dated))paint(Journey.read());});
  }
  function priorYear(date,n){
    const [y,m,d]=date.split("-").map(Number), year=y-n;
    const last=new Date(Date.UTC(year,m,0)).getUTCDate();
    return [year,String(m).padStart(2,"0"),String(Math.min(d,last)).padStart(2,"0")].join("-");
  }
  function build(sep, type) {
    const today = todayIso();
    const items = MILESTONES.filter(m => !m.only || m.only === type).map(m => ({ ...m, date: m.id==="tap-early"?priorYear(sep,2):shiftDate(sep, m.d) }));
    const marks=Journey.read().timeline?.marks||{};
    let nowIdx = items.findIndex(m => m.date >= today && !marks[m.id]);
    out.innerHTML = `<ol class="tl fade-in">${items.map((m, i) => {
      const past = m.date < today, now = i === nowIdx;
      const rel = daysBetween(today, m.date);
      return `<li data-milestone="${m.id}" class="${past ? "past" : ""} ${now ? "now" : ""}"><span class="tl-dot" aria-hidden="true"></span>
        <p class="tl-date">${fmtDate(m.date)} · ${rel === 0 ? "today" : rel > 0 ? `in ${rel} days` : `${-rel} days ago`}${now ? ' <span class="badge badge-primary">Next up</span>' : ""}</p>
        <h3>${esc(m.title)}</h3><p>${esc(m.detail)}${m.src ? ` ${extLink(SOURCES[m.src].url, "Source")}` : ""}</p></li>`;
    }).join("")}</ol>`;
    items.forEach(m=>addMark(out.querySelector('[data-milestone="'+m.id+'"]'),m.id,true,m.title));
    out.dataset.date=sep;out.dataset.type=type;
    out.classList.add("field");
  }
  const modeButton=document.createElement("button");modeButton.type="button";modeButton.className="btn btn-ghost";
  modeButton.textContent="Use undated checklist";
  modeButton.addEventListener("click",()=>{if(Journey.timeline("checklist")){out.innerHTML='<p class="alert alert-info">Your undated checklist is active. Mark each task done or not applicable. You can add a date later.</p>';$("#checklist").scrollIntoView({block:"start"});}});
  form.querySelector(".form-actions").append(modeButton);
  const checkItems = $$("#checklist li[data-check]");
  if (checkItems.length !== ATUJourneyModel.CHECKLIST.length || checkItems.some((li,i)=>li.dataset.check!==ATUJourneyModel.CHECKLIST[i])) {
    throw new Error("Checklist markup does not match ATUJourneyModel.CHECKLIST");
  }
  checkItems.forEach(li=>addMark(li,li.dataset.check,false,li.textContent.trim()));
  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = form.date.value;
    if (!ATUJourneyModel.dateValid(d)) { form.date.setAttribute("aria-invalid", "true"); out.innerHTML = `<div class="alert alert-danger field">${icon("alert", "i i-sm")}<span>Enter your separation or retirement date.</span></div>`; form.date.focus(); return; }
    form.date.removeAttribute("aria-invalid");
    if(Journey.timeline("dated",d,form.type.value) && (out.dataset.date!==d||out.dataset.type!==form.type.value||!out.querySelector("[data-milestone]"))) build(d, form.type.value);
  });
  const p = loadProfile();
  const saved=Journey.read().timeline;
  if(saved?.mode==="dated"){form.date.value=saved.date;form.type.value=saved.type;build(saved.date,saved.type);}
  else if (ATUJourneyModel.dateValid(p.sepDate)) { form.date.value = p.sepDate; if (["active-retiring", "retiree"].includes(p.status)) form.type.value = "retirement"; }
  if(saved?.mode==="checklist")out.innerHTML='<p class="alert alert-info">Your undated checklist is active.</p>';
  document.addEventListener("atu:journey-change",e=>{
    const s=e.detail.state;
    const t=s.timeline;
    if(t?.mode==="dated" && (out.dataset.date!==t.date||out.dataset.type!==t.type)){form.date.value=t.date;form.type.value=t.type;build(t.date,t.type);}
    else if(t?.mode!=="dated"&&out.querySelector("[data-milestone]"))out.replaceChildren();
    $$("#checklist li[data-check]").forEach(li=>{const sel=li.querySelector("select");sel.value=s.checklist[li.dataset.check]||"";li.classList.toggle("milestone-closed",!!sel.value);});
    $$("[data-milestone]",out).forEach(li=>{const sel=li.querySelector("select");sel.value=s.timeline?.marks?.[li.dataset.milestone]||"";sel.disabled=s.timeline?.mode!=="dated";li.classList.toggle("milestone-closed",!!sel.value);});
  });
})();
