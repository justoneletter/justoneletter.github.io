/* Timeline: dated milestones only where law or official program rules set the date. */
"use strict";
(function () {
  const form = $("#tl-form"), out = $("#timeline"); if (!form) return;
  const MILESTONES = [
    { d: -730, only: "retirement", title: "Preseparation counseling should begin", detail: "For an anticipated retirement, counseling commences as soon as possible during the 24 months before retirement.", src: "usc1142" },
    { d: -365, title: "Latest start for preseparation counseling (TAP)", detail: "Counseling must commence no later than 365 days before separation or retirement.", src: "usc1142" },
    { d: -180, title: "BDD window opens", detail: "Full-time active duty with a known separation date can file a pre-discharge claim through BDD. Be available for VA exams within 45 days.", src: "bdd" },
    { d: -90, title: "BDD window closes", detail: "Last day to file through BDD, and the last day to add conditions to an existing BDD claim. After this, file a standard pre-discharge claim.", src: "bdd" },
    { d: -90, title: "CAPSTONE must be completed", detail: "Mandatory CAPSTONE event which must be completed no later than 90 days prior to separation to verify you have met Career Readiness Standards (CRS) and received the transition services requested.", src: "navyTap" },
    { d: 0, title: "Separation / retirement day", detail: "Your DD214 is issued. Update DEERS and transition your health coverage.", src: null },
    { d: 180, title: "TAMP coverage ends (if you qualify for TAMP)", detail: "TAMP provides 180 days of premium-free health care after regular TRICARE ends. Not everyone qualifies.", src: "tamp" }
  ];
  function build(sep, type) {
    const today = todayIso();
    const items = MILESTONES.filter(m => !m.only || m.only === type).map(m => ({ ...m, date: shiftDate(sep, m.d) }));
    let nowIdx = items.findIndex(m => m.date >= today);
    out.innerHTML = `<ol class="tl fade-in">${items.map((m, i) => {
      const past = m.date < today, now = i === nowIdx;
      const rel = daysBetween(today, m.date);
      return `<li class="${past ? "past" : ""} ${now ? "now" : ""}"><span class="tl-dot" aria-hidden="true"></span>
        <p class="tl-date">${fmtDate(m.date)} · ${rel === 0 ? "today" : rel > 0 ? `in ${rel} days` : `${-rel} days ago`}${now ? ' <span class="badge badge-primary">Next up</span>' : ""}</p>
        <h3>${esc(m.title)}</h3><p>${esc(m.detail)}${m.src ? ` ${extLink(SOURCES[m.src].url, "Source")}` : ""}</p></li>`;
    }).join("")}</ol>`;
    out.classList.add("field");
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = form.date.value;
    if (!d) { form.date.setAttribute("aria-invalid", "true"); out.innerHTML = `<div class="alert alert-danger field">${icon("alert", "i i-sm")}<span>Enter your separation or retirement date.</span></div>`; form.date.focus(); return; }
    form.date.removeAttribute("aria-invalid");
    build(d, form.type.value);
  });
  const p = loadProfile();
  if (p.sepDate) { form.date.value = p.sepDate; if (["active-retiring", "retiree"].includes(p.status)) form.type.value = "retirement"; build(p.sepDate, form.type.value); }
})();
