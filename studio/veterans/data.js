/* AFTER THE UNIFORM — shared data and pure calculation helpers.
 * Every figure here is copied from an official source named next to it.
 * Nothing in this file talks to the network. */
"use strict";

/* ---------- Sources & effective dates ---------- */
const SOURCES = {
  vaRates: {
    title: "VA.gov — Current Veterans Disability Compensation Rates (2026 rates)",
    url: "https://www.va.gov/disability/compensation-rates/veteran-rates/",
    effective: "December 1, 2025", pageUpdated: "November 2, 2026", reviewed: "2026-11-28"
  },
  cfr425: { title: "38 CFR § 4.25 — Combined ratings table", url: "https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.25", reviewed: "2026-11-28" },
  cfr426: { title: "38 CFR § 4.26 — Bilateral factor", url: "https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.26", effective: "amended 88 FR 22917, Apr. 14, 2023", reviewed: "2026-11-28" },
  bdd: { title: "VA.gov — Benefits Delivery at Discharge (BDD) program", url: "https://www.va.gov/disability/how-to-file-claim/when-to-file/pre-discharge-claim/", reviewed: "2026-11-28" },
  gi: {
    title: "VA.gov — Post-9/11 GI Bill rates", url: "https://www.va.gov/education/benefit-rates/post-9-11-gi-bill-rates/",
    effective: "August 1, 2026 – July 31, 2027", reviewed: "2026-11-28"
  },
  giCompare: { title: "VA GI Bill Comparison Tool", url: "https://www.va.gov/education/gi-bill-comparison-tool/" },
  bahLookup: { title: "DoD Defense Travel Management Office — BAH rate lookup", url: "https://www.travel.dod.mil/Allowances/Basic-Allowance-for-Housing/BAH-Rate-Lookup/" },
  usc1142: { title: "10 U.S.C. § 1142 — Preseparation counseling", url: "https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title10-section1142&num=0&edition=prelim", reviewed: "2026-11-28" },
  tamp: { title: "TRICARE — Transitional Assistance Management Program", url: "https://www.tricare.mil/Plans/SpecialPrograms/TAMP", reviewed: "2026-11-28" },
  dfasRet: { title: "DFAS — Estimate your retired pay", url: "https://www.dfas.mil/RetiredMilitary/plan/estimate/" },
  brs: { title: "DoD — Blended Retirement System", url: "https://militarypay.defense.gov/BlendedRetirement/" },
  sbp: { title: "DFAS — Survivor Benefit Plan", url: "https://www.dfas.mil/RetiredMilitary/survivors/sbp/" },
  vaFindRep: { title: "VA.gov — Find a VA accredited representative or VSO", url: "https://www.va.gov/get-help-from-accredited-representative/find-rep/", reviewed: "2026-11-28" },
  vaRepFaq: { title: "VA.gov — VA accredited representative FAQs", url: "https://www.va.gov/resources/va-accredited-representative-faqs/", pageUpdated: "August 8, 2024", reviewed: "2026-11-28" },
  vfwClaims: { title: "VFW — VA Claims & Separation Benefits (National Veterans Service)", url: "https://www.vfw.org/assistance/va-claims-separation-benefits", reviewed: "2026-11-28" }
};

/* ---------- VA disability compensation, 2026 rates, effective Dec 1, 2025 ----------
 * Source: SOURCES.vaRates (va.gov/disability/compensation-rates/veteran-rates/).
 * Copied verbatim from the VA tables; do not edit without re-checking that page. */
const VA_RATES_2026 = {
  // 10% and 20%: no added amount for dependents (per VA note on the same page)
  low: { 10: 180.42, 20: 356.66 },
  // Rows keyed by dependent status; columns 30..100
  noChild: {
    alone:        {30:552.47, 40:795.84, 50:1132.90, 60:1435.02, 70:1808.45, 80:2102.15, 90:2362.30, 100:3938.58},
    spouse:       {30:617.47, 40:882.84, 50:1241.90, 60:1566.02, 70:1961.45, 80:2277.15, 90:2559.30, 100:4158.17},
    spouse1p:     {30:669.47, 40:952.84, 50:1329.90, 60:1671.02, 70:2084.45, 80:2417.15, 90:2717.30, 100:4334.41},
    spouse2p:     {30:721.47, 40:1022.84, 50:1417.90, 60:1776.02, 70:2207.45, 80:2557.15, 90:2875.30, 100:4510.65},
    p1:           {30:604.47, 40:865.84, 50:1220.90, 60:1540.02, 70:1931.45, 80:2242.15, 90:2520.30, 100:4114.82},
    p2:           {30:656.47, 40:935.84, 50:1308.90, 60:1645.02, 70:2054.45, 80:2382.15, 90:2678.30, 100:4291.06}
  },
  withChild: { // basic rate already includes 1 child
    alone:        {30:596.47, 40:853.84, 50:1205.90, 60:1523.02, 70:1910.45, 80:2219.15, 90:2494.30, 100:4085.43},
    spouse:       {30:666.47, 40:947.84, 50:1322.90, 60:1663.02, 70:2074.45, 80:2406.15, 90:2704.30, 100:4318.99},
    spouse1p:     {30:718.47, 40:1017.84, 50:1410.90, 60:1768.02, 70:2197.45, 80:2546.15, 90:2862.30, 100:4495.23},
    spouse2p:     {30:770.47, 40:1087.84, 50:1498.90, 60:1873.02, 70:2320.45, 80:2686.15, 90:3020.30, 100:4671.47},
    p1:           {30:648.47, 40:923.84, 50:1293.90, 60:1628.02, 70:2033.45, 80:2359.15, 90:2652.30, 100:4261.67},
    p2:           {30:700.47, 40:993.84, 50:1381.90, 60:1733.02, 70:2156.45, 80:2499.15, 90:2810.30, 100:4437.91}
  },
  added: {
    childUnder18: {30:32.00, 40:43.00, 50:54.00, 60:65.00, 70:76.00, 80:87.00, 90:98.00, 100:109.11},
    childSchool:  {30:105.00, 40:140.00, 50:176.00, 60:211.00, 70:246.00, 80:281.00, 90:317.00, 100:352.45},
    spouseAA:     {30:61.00, 40:81.00, 50:101.00, 60:121.00, 70:141.00, 80:161.00, 90:181.00, 100:201.41}
  }
};
const ROW_LABELS = {
  alone: "Veteran alone", spouse: "With spouse", spouse1p: "With spouse and 1 parent", spouse2p: "With spouse and 2 parents",
  p1: "With 1 parent", p2: "With 2 parents"
};

/** Estimate monthly VA compensation from the 2026 VA tables.
 * opts: {rating, spouse:bool, spouseAA:bool, parents:0-2, kidsUnder18:int, kidsSchool:int}
 * Returns {total, lines:[{label, amount}], notes:[]} or null when not applicable. */
function vaComp(opts) {
  const o = Object.assign({rating:0, spouse:false, spouseAA:false, parents:0, kidsUnder18:0, kidsSchool:0}, opts || {});
  let r = o.rating === "tdiu" ? 100 : Number(o.rating);
  const notes = [];
  if (o.rating === "tdiu") notes.push("TDIU is paid at the 100% rate.");
  if (!r || r < 10) return { total: 0, lines: [], notes: ["A 0% rating is service-connected but not paid."] };
  if (r <= 20) {
    const amt = VA_RATES_2026.low[r];
    const n = [];
    if (o.spouse || o.parents || o.kidsUnder18 || o.kidsSchool) n.push("At 10% and 20%, VA does not pay a higher rate for dependents.");
    return { total: amt, lines: [{ label: `${r}% basic rate`, amount: amt }], notes: n };
  }
  const parents = Math.max(0, Math.min(2, Number(o.parents) || 0));
  const u18 = Math.max(0, Math.floor(Number(o.kidsUnder18) || 0));
  const sch = Math.max(0, Math.floor(Number(o.kidsSchool) || 0));
  const kids = u18 + sch;
  const rowKey = o.spouse ? (parents ? `spouse${parents}p` : "spouse") : (parents ? `p${parents}` : "alone");
  const table = u18 > 0 ? VA_RATES_2026.withChild : VA_RATES_2026.noChild;
  const base = table[rowKey][r];
  const lines = [{ label: `${r}% basic rate — ${ROW_LABELS[rowKey].toLowerCase()}${u18 ? ", 1 child under 18" : ", no children under 18"}`, amount: base }];
  // The basic "with child" rate covers one child. Count an under-18 child first when there is one.
  let addU18 = u18, addSch = sch;
  if (u18 > 0) addU18 -= 1;
  if (kids > 0 && u18 === 0) notes.push("School-age dependent estimate uses the no-child basic rate plus the school-child added amount for each eligible child. Confirm individual eligibility and amounts with VA.");
  if (addU18 > 0) lines.push({ label: `${addU18} additional child${addU18>1?"ren":""} under 18 × $${VA_RATES_2026.added.childUnder18[r].toFixed(2)}`, amount: addU18 * VA_RATES_2026.added.childUnder18[r] });
  if (addSch > 0) lines.push({ label: `${addSch} additional child${addSch>1?"ren":""} 18–23 in school × $${VA_RATES_2026.added.childSchool[r].toFixed(2)}`, amount: addSch * VA_RATES_2026.added.childSchool[r] });
  if (o.spouse && o.spouseAA) lines.push({ label: "Spouse receiving Aid and Attendance", amount: VA_RATES_2026.added.spouseAA[r] });
  const total = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  return { total, lines, notes };
}

/* ---------- Combined ratings (38 CFR 4.25) + bilateral factor (38 CFR 4.26) ---------- */
/** Combine ratings exactly like Table I: order by severity, each step rounded to a whole number. */
function combineValues(vals) {
  const v = vals.map(Number).filter(x => x > 0).sort((a, b) => b - a);
  if (!v.length) return 0;
  let c = v[0];
  for (let i = 1; i < v.length; i++) c = Math.round(c + v[i] * (100 - c) / 100);
  return Math.min(c, 100);
}
/** Convert to nearest number divisible by 10; values ending in 5 round up (4.25(a)). */
function roundVA(c) { return Math.min(100, Math.floor((c + 5) / 10) * 10); }

const LIMB_PAIRS = { "arm-l":"arms", "arm-r":"arms", "leg-l":"legs", "leg-r":"legs", "mus-l":"muscles", "mus-r":"muscles" };
function qualifyingPairs(items) {
  // 4.26(c): compensable disability in each of 2 paired extremities / paired skeletal muscles
  const pairs = new Set();
  for (const p of ["arms","legs","muscles"]) {
    const pre = p === "arms" ? "arm" : p === "legs" ? "leg" : "mus";
    const L = items.some(i => i.limb === pre + "-l" && i.value >= 10);
    const R = items.some(i => i.limb === pre + "-r" && i.value >= 10);
    if (L && R) pairs.add(p);
  }
  return pairs;
}
function evalWithBilateral(bil, others) {
  if (!bil.length) { const c = combineValues(others.map(i => i.value)); return { combined: c, bilateral: null }; }
  const bilCombined = combineValues(bil.map(i => i.value));
  const factor = Math.round(bilCombined * 0.1 * 10) / 10;   // 10% of that value, ADDED (not combined)
  const bilValue = Math.round(bilCombined + factor);         // treated as one disability
  const c = combineValues([bilValue, ...others.map(i => i.value)]);
  return { combined: c, bilateral: { items: bil.map(i => i.value), combined: bilCombined, factor, value: bilValue } };
}
/** items: [{value:Number, limb:""|"arm-l"|"arm-r"|"leg-l"|"leg-r"|"mus-l"|"mus-r"}]
 * Returns {combined, final, bilateral, order, exceptionApplied} — applies 4.26(d) by keeping the most favorable result. */
function combinedRating(items) {
  const all = items.map(i => ({ value: Number(i.value) || 0, limb: i.limb || "" })).filter(i => i.value > 0);
  if (!all.length) return { combined: 0, final: 0, bilateral: null, exceptionApplied: false };
  const pairs = qualifyingPairs(all);
  const candidates = all.filter(i => i.limb && pairs.has(LIMB_PAIRS[i.limb]));
  const baseline = evalWithBilateral(candidates, all.filter(i => !candidates.includes(i)));
  let best = baseline, bestSub = candidates;
  // 4.26(d): try removing bilateral disabilities from the calculation if that is more favorable
  const n = candidates.length;
  if (n && n <= 12) {
    for (let mask = 0; mask < (1 << n); mask++) {
      const sub = candidates.filter((_, k) => mask & (1 << k));
      if (sub.length && qualifyingPairs(sub).size === 0) continue;
      const subPairs = qualifyingPairs(sub);
      if (sub.some(i => !subPairs.has(LIMB_PAIRS[i.limb]))) continue;
      const res = evalWithBilateral(sub, all.filter(i => !sub.includes(i)));
      if (roundVA(res.combined) > roundVA(best.combined) || (roundVA(res.combined) === roundVA(best.combined) && res.combined > best.combined)) { best = res; bestSub = sub; }
    }
  }
  return { combined: best.combined, final: roundVA(best.combined), bilateral: best.bilateral, exceptionApplied: bestSub.length !== candidates.length, pairs: [...pairs] };
}

/* ---------- Dates (UTC, date-only) ---------- */
function shiftDate(iso, days) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
function daysBetween(fromIso, toIso) { return Math.round((new Date(toIso + "T00:00:00Z") - new Date(fromIso + "T00:00:00Z")) / 86400000); }
function todayIso() { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); }
function fmtDate(iso) { return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" }); }

/** BDD window: 180 to 90 days before separation (VA.gov BDD page). */
function bddWindow(sepIso, today) {
  today = today || todayIso();
  const opens = shiftDate(sepIso, -180), closes = shiftDate(sepIso, -90);
  const left = daysBetween(today, sepIso);
  let status;
  if (left > 180) status = { key: "upcoming", text: `Opens in ${daysBetween(today, opens)} days` };
  else if (left >= 90) status = { key: "open", text: `Open now — ${daysBetween(today, closes)} days left to file through BDD` };
  else if (left >= 0) status = { key: "closed", text: "Fewer than 90 days left — file a standard pre-discharge claim instead" };
  else status = { key: "past", text: "Separation date has passed — file a standard claim" };
  return { opens, closes, daysToSeparation: left, status };
}

/* ---------- Post-9/11 GI Bill housing (MHA), AY Aug 1 2026 – Jul 31 2027 ----------
 * Source: SOURCES.gi. Online-only max $1,198 (half the national average MHA);
 * foreign school max $2,396 (national average). Resident MHA = E-5 with-dependents BAH at the school ZIP. */
const GI_2026 = { onlineMax: 1198, foreignMax: 2396,
  tiers: [ {pct:100,label:"100% — 36+ months (1,095+ days), Purple Heart, or 30+ days with SC discharge"},
           {pct:90,label:"90% — 30–35 months"}, {pct:80,label:"80% — 24–29 months"}, {pct:70,label:"70% — 18–23 months"},
           {pct:60,label:"60% — 6–17 months"}, {pct:50,label:"50% — 90 days–5 months"} ] };
function rateOfPursuit(credits, fullTime) {
  const c = Number(credits), f = Number(fullTime);
  if (!(c > 0) || !(f > 0)) return null;
  return Math.min(1, Math.round((c / f) * 10) / 10);   // rounded to nearest tenth (VA.gov example: 9/12 → 80%)
}
/** mode: "resident" | "online" | "foreign"; bah: user-entered E-5 w/ dependents BAH from DTMO (resident only) */
function giMHA({ mode, bah, tier, credits, fullTime }) {
  const rop = rateOfPursuit(credits, fullTime);
  if (rop === null) return { error: "Enter the credits you're taking and your school's full-time credit load." };
  if (rop <= 0.5) return { ineligible: true, rop, reason: "Your rate of pursuit must be more than 50% to receive MHA." };
  let base;
  if (mode === "online") base = GI_2026.onlineMax;
  else if (mode === "foreign") base = GI_2026.foreignMax;
  else { base = Number(bah); if (!(base > 0)) return { error: "Look up the E-5 with-dependents BAH for your school's ZIP code, then enter it." }; }
  const t = Number(tier) / 100;
  return { rop, base, tier: t, monthly: Math.round(base * t * rop * 100) / 100 };
}

/* ---------- Dashboard relevance ranking ---------- */
const ACTIVE = ["active-separating", "active-retiring", "medical"];
const RETIRING = ["active-retiring", "retiree", "gray", "medical"];
function ratingNum(p) { return p.rating === "tdiu" ? 100 : (p.rating === "" || p.rating == null ? null : Number(p.rating)); }
function kidsCount(p) { return (Number(p.kidsUnder18) || 0) + (Number(p.kidsSchool) || 0); }

/** Returns [{benefit, score, reasons[]}] sorted best first. Pure function of the profile. */
function rankBenefits(p, today) {
  p = p || {}; today = today || todayIso();
  const r = ratingNum(p), st = p.status || "", kids = kidsCount(p), dep = p.hasSpouse || kids > 0 || Number(p.parents) > 0;
  const sepLeft = p.sepDate ? daysBetween(today, p.sepDate) : null;
  const edu = p.education || "", goals = p.goals || [];
  const out = [];
  const add = (id, pts, why) => { let e = out.find(x => x.id === id); if (!e) { e = { id, score: 0, reasons: [] }; out.push(e); } e.score += pts; if (why) e.reasons.push(why); };
  const isActive = ACTIVE.includes(st) || (st === "guard" && sepLeft !== null && sepLeft >= 0);
  // Claims
  if (isActive) add("va-comp", 4, "File before or soon after you separate");
  if (["veteran","retiree","gray"].includes(st)) add("va-comp", 3, "Veterans can file any time after service");
  if (r !== null && r > 0) add("va-comp", 3, `You reported a ${p.rating === "tdiu" ? "TDIU" : r + "%"} rating`);
  if (isActive && sepLeft !== null) {
    if (sepLeft >= 90 && sepLeft <= 180) add("bdd", 10, "Your BDD window is open now");
    else if (sepLeft > 180 && sepLeft <= 730) add("bdd", 7, `Your BDD window opens ${fmtDate(shiftDate(p.sepDate, -180))}`);
    else if (sepLeft > 730) add("bdd", 3, "Plan ahead: BDD opens 180 days before separation");
  } else if (isActive) add("bdd", 5, "Add your separation date to see your BDD window");
  // Free, accredited claim help — relevant to almost everyone who files
  if (isActive && sepLeft !== null && sepLeft >= 90 && sepLeft <= 730) add("claim-help", 6, "A free VSO representative can help prepare your BDD claim");
  else if (isActive) add("claim-help", 4, "A free VSO representative can help you file before you separate");
  if (r === null && ["veteran","retiree","gray","guard"].includes(st)) add("claim-help", 4, "Free accredited help filing your first claim");
  if (r !== null && r > 0 && r < 100) add("claim-help", 3, "Free help with increases, new conditions or decision reviews");
  if (st === "survivor" || st === "spouse") add("claim-help", 2, "VSOs also help families and survivors with claims");
  if (r === null && st && st !== "spouse" && st !== "survivor") add("itf", 5, "No rating yet — an intent to file can protect your effective date");
  if (r !== null && r > 0 && r < 100) add("supplemental", 2, "If you have new evidence about a prior decision");
  if (r !== null && r >= 30 && dep) add("add-dependents", 7, "Rated 30%+ with dependents — make sure VA has them on file");
  if (st && st !== "spouse" && st !== "survivor") add("pact", 2, "Toxic-exposure presumptives may apply to your service");
  if (r !== null && (r >= 60 || p.rating === "tdiu")) add("tdiu", p.rating === "tdiu" ? 3 : 4, "Check individual ratings and whether service-connected disabilities prevent substantially gainful employment");
  // Retirement
  if (RETIRING.includes(st) || st === "guard") { add("high3", 4, "Retirement pay applies to your status"); add("brs", 3, "Check which retirement system you are under"); }
  if (st === "active-separating") add("brs", 2, "BRS members keep their TSP when they separate");
  if (st === "active-retiring") add("sbp", p.hasSpouse ? 8 : 5, p.hasSpouse ? "SBP election is due at retirement and needs spouse input" : "SBP election is due at retirement");
  else if (st === "retiree" || st === "gray") add("sbp", 2, "Review your SBP coverage");
  if (RETIRING.includes(st) && r !== null && r >= 50) add("crdp", 8, "Check qualifying retirement status, retired-pay entitlement and the 50% VA rating threshold");
  if (RETIRING.includes(st) && r !== null && r > 0) add("crsc", 4, p.branch ? `Combat-related conditions — apply through the ${p.branch} CRSC office` : "Combat-related conditions may qualify");
  // Healthcare
  if (RETIRING.includes(st) || st === "guard" || st === "spouse") add("tricare", 4, "TRICARE eligibility depends on your status");
  if (st === "active-separating") { add("tamp", 5, "TAMP may give 180 days of coverage after separation"); add("tricare", 1); }
  if (goals.includes("health")) { add("va-health", 4, "You want to set up health care"); add("tricare", 1); }
  if (["veteran","active-separating","active-retiring","retiree","medical"].includes(st)) add("va-health", 2, "Most veterans can apply for VA health care");
  if (r !== null && r >= 50) add("va-health", 2, "Higher ratings get more copay exemptions");
  // Education
  if (edu === "degree" || edu === "vocational") add("gi-bill", 7, edu === "degree" ? "You plan to earn a degree" : "You plan vocational or certificate training");
  if (edu === "family") { add("gi-transfer", isActive ? 9 : 2, isActive ? "Transfer must be approved while you're still serving" : "Transfer generally must be approved while serving"); add("gi-bill", 2); }
  if (r !== null && r >= 10 && (edu || goals.includes("jobs"))) add("vre", 6, "Rated 10%+ with education or employment goals");
  else if (r !== null && r >= 10) add("vre", 3, "VR&E can help if your disability affects work");
  // Housing / employment
  if (goals.includes("home")) add("va-loan", 7, r !== null && r > 0 ? "Buying a home — funding fee is waived if you receive VA compensation" : "You plan to buy a home");
  else if (st && st !== "spouse" && st !== "survivor") add("va-loan", 1);
  if (goals.includes("jobs")) { add("fed-pref", 5, "You're looking for work"); }
  if (st === "active-separating" || st === "active-retiring") add("fed-pref", 2, "Veterans' preference applies to federal jobs");
  if (st === "guard") add("userra", 8, "Guard/Reserve: protects your civilian job during service");
  // Family & survivors
  if (st === "survivor") { add("dic", 10, "Surviving spouses may qualify for DIC"); add("champva", 4, "Health coverage for eligible survivors"); }
  if ((st === "spouse" || st === "survivor") || (r === 100 && dep)) add("champva", 3, "Possible coverage for eligible dependents");
  const byId = Object.fromEntries(FEDERAL_BENEFITS.map(b => [b.id, b]));
  return out.filter(e => byId[e.id] && e.score > 0).map(e => ({ benefit: byId[e.id], score: e.score, reasons: e.reasons }))
            .sort((a, b) => b.score - a.score);
}

const FEDERAL_BENEFITS = [
  {id:"claim-help", category:"VA Disability", title:"Get Free Help With Your Claim (Accredited Representatives)", summary:"VA-accredited Veterans Service Organization (VSO) representatives — from groups like the VFW, DAV and American Legion — can help you gather evidence, file a claim, or request a decision review. VA says their services on your claim are always free.", eligibility:"Any Veteran, service member, family member or survivor with a VA benefit claim. VA also accredits attorneys and claims agents, who may charge fees only after VA decides your initial claim.", how:"Search VA's Find a VA accredited representative tool by ZIP code, confirm the person is accredited, then appoint them (VA Form 21-22 for a VSO). Never pay anyone to help file your initial claim.", source:"https://www.va.gov/get-help-from-accredited-representative/find-rep/", verified:"2026-11-28"},
  {id:"bdd", category:"VA Disability", title:"Benefits Delivery at Discharge (BDD)", summary:"File a disability claim before you separate so a decision can arrive sooner. Window: 180 to 90 days before your separation date.", eligibility:"Full-time active duty (incl. Guard, Reserve, Coast Guard) with a known separation date 180–90 days away, available for VA exams within 45 days of filing.", how:"File online or with an accredited rep and include the Separation Health Assessment Part A self-assessment.", source:"https://www.va.gov/disability/how-to-file-claim/when-to-file/pre-discharge-claim/", verified:"2026-11-28"},
  {id:"itf", category:"VA Disability", title:"Intent to File", summary:"Tells VA you plan to file a claim, which can preserve an earlier effective date while you gather evidence.", eligibility:"Anyone planning to file for disability compensation or pension.", how:"Submit an intent to file online, by phone, or with an accredited representative.", source:"https://www.va.gov/resources/your-intent-to-file-a-va-claim/", verified:"2026-11-28"},
  {id:"supplemental", category:"VA Disability", title:"Supplemental Claim", summary:"Ask VA to review a prior decision using new and relevant evidence. Check effective-date rules before delaying.", eligibility:"You received a VA decision and have new and relevant evidence.", how:"File VA Form 20-0995 online or with an accredited representative.", source:"https://www.va.gov/decision-reviews/supplemental-claim/", verified:"2026-11-28"},
  {id:"add-dependents", category:"VA Disability", title:"Add Dependents to Your VA Compensation", summary:"Veterans rated 30% or higher may receive added compensation for a spouse, children, or dependent parents.", eligibility:"Combined rating of 30% or higher with qualifying dependents.", how:"Add or remove dependents on VA.gov (VA Form 21-686c).", source:"https://www.va.gov/disability/add-remove-dependent/", verified:"2026-11-28"},
  {id:"tamp", category:"Healthcare", title:"Transitional Assistance Management Program (TAMP)", summary:"180 days of premium-free TRICARE coverage after regular TRICARE benefits end, for eligible separating members and families.", eligibility:"Certain separating members (e.g., involuntary separation, some Guard/Reserve) and eligible family.", how:"Confirm eligibility with your service personnel office; coverage is tied to your DEERS record.", source:"https://www.tricare.mil/Plans/SpecialPrograms/TAMP", verified:"2026-11-28"},
  {id:"gi-transfer", category:"Education", title:"Transfer Post-9/11 GI Bill to Family", summary:"Eligible service members may transfer unused Post-9/11 GI Bill entitlement to a spouse or children. Transfer must be approved while you are still serving.", eligibility:"Currently serving members who meet DoD service and obligation requirements.", how:"Request transfer through your branch's TEB portal before separating.", source:"https://www.va.gov/education/transfer-post-9-11-gi-bill-benefits/", verified:"2026-11-28"},
  {id:"va-comp", category:"VA Disability", title:"VA Disability Compensation", summary:"Tax-free monthly payment for service-connected conditions. Based on combined rating and dependents.", eligibility:"Service-connected disability, honorable (or certain other) discharge.", how:"File claim on VA.gov or with accredited rep. Intent to File preserves effective date.", source:"https://www.va.gov/disability/", verified:"2026-11-28"},
  {id:"pact", category:"VA Disability", title:"PACT Act Presumptives", summary:"Expands presumptive service connection for toxic exposures (burn pits, Agent Orange, etc.).", eligibility:"Qualifying service locations and conditions.", how:"File or request review of denied claim.", source:"https://www.va.gov/resources/the-pact-act-and-your-va-benefits/", verified:"2026-11-28"},
  {id:"tdiu", category:"VA Disability", title:"Total Disability Individual Unemployability (TDIU)", summary:"Paid at 100% rate when service-connected disabilities prevent substantial gainful employment.", eligibility:"Typically 60% one condition or 70% combined with one at 40%+, plus unemployability evidence.", how:"VA Form 21-8940 + supporting evidence.", source:"https://www.va.gov/disability/eligibility/special-claims/unemployability/", verified:"2026-11-28"},
  {id:"high3", category:"Retirement", title:"High-3 / High-36 Retirement", summary:"2.5% × years of service × average of highest 36 months of basic pay.", eligibility:"Entered service Sep 8 1980–Dec 31 2017 and did not opt into BRS; 20+ years active (or qualifying Reserve).", how:"Automatic with retirement orders. DFAS pays.", source:"https://www.dfas.mil/RetiredMilitary/plan/estimate/", verified:"2026-11-28"},
  {id:"brs", category:"Retirement", title:"Blended Retirement System (BRS)", summary:"2.0% × years × High-36 + TSP automatic 1% and up to 4% matching.", eligibility:"Entered on/after Jan 1 2018, or opted in during 2018.", how:"TSP contributions via myPay. Pension automatic at retirement.", source:"https://militarypay.defense.gov/BlendedRetirement/", verified:"2026-11-28"},
  {id:"sbp", category:"Retirement", title:"Survivor Benefit Plan (SBP)", summary:"Annuity for spouse/children (typically 55% of covered base). Premium ~6.5% of base for spouse coverage.", eligibility:"Elect at retirement. Can elect full, partial, or none (with spouse concurrence for less than full).", how:"Election on retirement paperwork / DFAS.", source:"https://www.dfas.mil/RetiredMilitary/survivors/sbp/", verified:"2026-11-28"},
  {id:"crdp", category:"Retirement", title:"Concurrent Retirement and Disability Pay (CRDP)", summary:"Restores retired pay offset by VA compensation for retirees rated 50%+.", eligibility:"Generally a qualifying longevity retiree entitled to retired pay with a VA rating of at least 50%. Reserve retirement age and Chapter 61 rules can limit eligibility.", how:"Automatic once conditions met. DFAS/VA coordinate.", source:"https://www.dfas.mil/RetiredMilitary/disability/crdp/", verified:"2026-11-28"},
  {id:"crsc", category:"Retirement", title:"Combat-Related Special Compensation (CRSC)", summary:"Tax-free payment for combat-related disabilities. Cannot receive both CRSC and CRDP; choose higher.", eligibility:"Retiree with combat-related conditions.", how:"Apply via branch CRSC board.", source:"https://www.dfas.mil/RetiredMilitary/disability/crsc/", verified:"2026-11-28"},
  {id:"tricare", category:"Healthcare", title:"TRICARE (Prime, Select, For Life, Reserve)", summary:"Health coverage for active, retiree, Reserve, and eligible family. TFL at Medicare eligibility.", eligibility:"Varies by status, age, and enrollment.", how:"DEERS enrollment + plan selection via milConnect / TRICARE.", source:"https://www.tricare.mil/", verified:"2026-11-28"},
  {id:"va-health", category:"Healthcare", title:"VA Healthcare", summary:"Priority groups based on rating, income, special status. Many copay exemptions at higher ratings.", eligibility:"Most veterans with qualifying service/discharge.", how:"Apply on VA.gov or at local facility.", source:"https://www.va.gov/health-care/", verified:"2026-11-28"},
  {id:"gi-bill", category:"Education", title:"Post-9/11 GI Bill", summary:"Tuition, monthly housing allowance (MHA), books stipend. Transferable with service obligation.", eligibility:"Qualifying active service after Sep 10 2001.", how:"Apply via VA.gov; Certificate of Eligibility.", source:"https://www.va.gov/education/about-gi-bill-benefits/post-9-11/", verified:"2026-11-28"},
  {id:"vre", category:"Education", title:"Veteran Readiness & Employment (VR&E / Chapter 31)", summary:"Education, training, or employment services for service-connected disabilities that impair employability.", eligibility:"Veterans may apply with at least a 10% service-connected rating and a discharge other than dishonorable. A counselor determines entitlement; separate rules apply before discharge.", how:"Apply on VA.gov.", source:"https://www.va.gov/careers-employment/vocational-rehabilitation/", verified:"2026-11-28"},
  {id:"va-loan", category:"Housing", title:"VA Home Loan", summary:"$0 down, no PMI, competitive rates. Funding fee (waived for disability compensation recipients).", eligibility:"Qualifying service and discharge.", how:"Certificate of Eligibility via VA.gov or lender.", source:"https://www.va.gov/housing-assistance/home-loans/", verified:"2026-11-28"},
  {id:"userra", category:"Employment", title:"USERRA", summary:"Protects job rights for military service members and veterans.", eligibility:"Members who leave civilian job for service.", how:"Contact DOL VETS if issues arise.", source:"https://www.dol.gov/agencies/vets/programs/userra", verified:"2026-11-28"},
  {id:"fed-pref", category:"Employment", title:"Federal Veterans' Preference & Special Hiring", summary:"Points preference, Veterans Recruitment Appointment, 30%+ disabled hiring authority.", eligibility:"Honorable discharge; higher for disabled.", how:"USAJOBS with supporting documents.", source:"https://www.opm.gov/policy-data-oversight/veterans-services/vet-guide-for-hr-professionals/", verified:"2026-11-28"},
  {id:"dic", category:"Survivors", title:"Dependency and Indemnity Compensation (DIC)", summary:"Tax-free compensation for eligible survivors after a qualifying service-related death or when total disability met specific duration requirements.", eligibility:"Qualifying relationship and death. For certain non-service-connected deaths, total disability must have lasted 10 years before death, 5 years continuously from discharge, or 1 year for certain former prisoners of war.", how:"VA Form 21P-534EZ.", source:"https://www.va.gov/disability/dependency-indemnity-compensation/", verified:"2026-11-28"},
  {id:"champva", category:"Family", title:"CHAMPVA", summary:"Health coverage for eligible dependents of permanently and totally disabled or deceased veterans.", eligibility:"Not eligible for TRICARE; veteran 100% P&T or died from SC condition.", how:"Apply via VA.", source:"https://www.va.gov/health-care/family-caregiver-benefits/champva/", verified:"2026-11-28"},
{"id": "guide-initial-disability-claim", "category": "VA Disability", "title": "Initial disability claim", "summary": "If an injury or illness began during service, or service made it worse, you can ask VA to review it for disability compensation.", "eligibility": "A current condition connected to qualifying service; no retirement required.", "how": "Gather records and contact an accredited representative; file VA Form 21-526EZ.", "source": "https://www.va.gov/disability/how-to-file-claim/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-direct-service-connection", "category": "VA Disability", "title": "Direct service connection", "summary": "Medical records, lay statements and medical opinions may establish the link; a diagnosis alone does not prove service connection.", "eligibility": "Current disability and evidence of service incurrence or aggravation.", "how": "Organize a chronology and identify missing evidence.", "source": "https://www.va.gov/disability/how-to-file-claim/evidence-needed/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-secondary-service-connection", "category": "VA Disability", "title": "Secondary service connection", "summary": "The relationship must be supported by evidence; a list of common conditions is not a diagnosis or proof.", "eligibility": "A separate disability caused or aggravated by an already service-connected condition.", "how": "Ask a treating clinician and VSO about your documented history.", "source": "https://www.va.gov/disability/how-to-file-claim/evidence-needed/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-increase-in-rating", "category": "VA Disability", "title": "Increase in rating", "summary": "Current severity and functional impact matter. Review can result in an increase, unchanged rating or reduction when warranted.", "eligibility": "An existing service-connected condition has worsened.", "how": "Compare medical evidence with the rating criteria before filing.", "source": "https://www.va.gov/disability/eligibility/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-zero-percent-rating", "category": "VA Disability", "title": "Zero percent rating", "summary": "A 0% rating can establish service connection and open certain benefits; it usually pays no monthly compensation alone.", "eligibility": "VA has granted service connection without compensable severity.", "how": "Read the decision, confirm eligibility for care, and document changes.", "source": "https://www.va.gov/disability/about-disability-ratings/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-agent-orange", "category": "VA Disability", "title": "Agent Orange", "summary": "Vietnam-era, certain Thailand, Guam, Laos and other qualifying service may be covered under distinct rules.", "eligibility": "Qualifying herbicide exposure and disease or evidence of actual exposure.", "how": "Review exact locations and dates, then seek accredited assistance.", "source": "https://www.va.gov/disability/eligibility/hazardous-materials-exposure/agent-orange/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-gulf-war-illness", "category": "VA Disability", "title": "Gulf War illness", "summary": "Certain undiagnosed illnesses and medically unexplained chronic multisymptom illnesses have special rules.", "eligibility": "Qualifying Southwest Asia service and covered symptoms or conditions.", "how": "Review deployment records and clinical evaluation.", "source": "https://www.va.gov/health-care/health-needs-conditions/health-issues-related-to-service-era/gulf-war/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-camp-lejeune-exposure", "category": "VA Disability", "title": "Camp Lejeune exposure", "summary": "VA has separate compensation and health care rules for contaminated water exposure.", "eligibility": "Qualifying service at Camp Lejeune or MCAS New River during specified dates.", "how": "Check dates, days present, and listed conditions.", "source": "https://www.va.gov/disability/eligibility/hazardous-materials-exposure/camp-lejeune-water-contamination/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-military-sexual-trauma-mst", "category": "VA Disability", "title": "Military sexual trauma (MST)", "summary": "VA disability claims and MST-related health care have different eligibility rules. Alternative evidence may support claims.", "eligibility": "Veterans affected by sexual assault or harassment during military service.", "how": "Contact a VA MST coordinator or accredited representative; no need to disclose details in this portal.", "source": "https://www.va.gov/health-care/health-needs-conditions/military-sexual-trauma/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-chronic-illness-after-discharge", "category": "VA Disability", "title": "Chronic illness after discharge", "summary": "Some conditions may qualify without direct documentation during service; timing and severity requirements vary.", "eligibility": "Certain listed chronic illnesses manifested within applicable presumptive periods.", "how": "Review the applicable condition-specific criteria.", "source": "https://www.va.gov/disability/eligibility/illnesses-within-one-year-of-discharge/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-c-p-examinations", "category": "VA Disability", "title": "C&P examinations", "summary": "An exam is evidence gathering, not routine treatment. Describe actual symptoms, frequency, flare-ups and limitations accurately.", "eligibility": "VA or contractor schedules a disability evaluation.", "how": "Attend, reschedule promptly if needed, and submit supporting records separately.", "source": "https://www.va.gov/resources/va-claim-exam/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-higher-level-review", "category": "VA Disability", "title": "Higher-Level Review", "summary": "A senior reviewer considers existing record; optional informal conference. Generally one year from decision notice.", "eligibility": "Disagree with eligible recent decision; no new evidence.", "how": "Use Form 20-0996 and identify factual or legal errors.", "source": "https://www.va.gov/decision-reviews/higher-level-review/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-board-appeal", "category": "VA Disability", "title": "Board appeal", "summary": "Choose direct review, evidence submission or hearing docket; each has different evidence rules.", "eligibility": "Eligible decision within applicable review deadline.", "how": "Review decision notice and Form 10182 with accredited help.", "source": "https://www.va.gov/decision-reviews/board-appeal/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-claim-status-and-decision-letters", "category": "VA Disability", "title": "Claim status and decision letters", "summary": "Track requests and decisions; retain award, denial, effective dates and reasons.", "eligibility": "Anyone with a submitted VA claim.", "how": "Sign in to VA.gov and respond to evidence requests promptly.", "source": "https://www.va.gov/claim-or-appeal-status/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-accredited-representation", "category": "VA Disability", "title": "Accredited representation", "summary": "Accredited VSO help is free. Accredited attorneys/agents may charge in permitted circumstances; avoid unaccredited claims mills.", "eligibility": "Veterans and eligible family claimants.", "how": "Verify accreditation before signing agreements or sharing records.", "source": "https://www.va.gov/get-help-from-accredited-representative/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-permanent-and-total-p-t", "category": "Money", "title": "Permanent and total (P&T)", "summary": "P&T is a separate status; 100% or TDIU is not necessarily permanent. May open family benefits.", "eligibility": "VA finds total service-connected disability permanent.", "how": "Check the benefits summary letter and decision for explicit P&T status.", "source": "https://www.benefits.va.gov/BENEFITS/derivative_sc.asp", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-special-monthly-compensation-smc", "category": "Money", "title": "Special monthly compensation (SMC)", "summary": "Special compensation can be payable beyond ordinary rating amounts; criteria differ by level.", "eligibility": "Specific severe disabilities, loss of use, aid and attendance or housebound circumstances.", "how": "Ask a VSO to review documented limitations and qualifying conditions.", "source": "https://www.va.gov/disability/compensation-rates/special-monthly-compensation-rates/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-dependent-compensation", "category": "Money", "title": "Dependent compensation", "summary": "Spouse, qualifying children and dependent parents may affect payment; report changes to prevent overpayments.", "eligibility": "Combined disability rating at least 30% and eligible dependents.", "how": "Add or remove dependents using VA.gov; confirm school attendance where applicable.", "source": "https://www.va.gov/view-change-dependents/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-pension", "category": "Money", "title": "VA pension", "summary": "Needs-based pension is not military retired pay. VA generally pays the greater of pension or compensation, not both.", "eligibility": "Qualifying wartime service, financial limits, and age or disability requirements.", "how": "Check service dates, income, net worth and medical expenses.", "source": "https://www.va.gov/pension/eligibility/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-pension-aid-and-attendance-housebound", "category": "Money", "title": "Pension aid and attendance / housebound", "summary": "May increase a qualifying pension; distinct from compensation SMC.", "eligibility": "Eligible VA pension recipient meeting additional criteria.", "how": "Check eligibility and obtain medical evidence if applicable.", "source": "https://www.va.gov/pension/aid-attendance-housebound/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-temporary-100-rating", "category": "Money", "title": "Temporary 100% rating", "summary": "Temporary total disability may apply under specific treatment and recovery rules.", "eligibility": "Qualifying hospitalization, surgery or immobilization for a service-connected condition.", "how": "Review hospitalization or surgery records with VSO.", "source": "https://www.va.gov/disability/eligibility/special-claims/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-clothing-allowance", "category": "Money", "title": "Clothing allowance", "summary": "Annual payment subject to specific requirements.", "eligibility": "Qualifying service-connected condition and prescribed prosthetic, orthopedic device or skin medication damaging clothing.", "how": "Check application rules and deadline with VA prosthetics.", "source": "https://www.va.gov/disability/eligibility/special-claims/clothing-allowance/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-automobile-allowance-adaptive-equipment", "category": "Money", "title": "Automobile allowance / adaptive equipment", "summary": "Grant or adaptive equipment benefit is not available based on rating alone.", "eligibility": "Certain qualifying service-connected disabilities affecting mobility or other specified functions.", "how": "Obtain VA authorization before purchasing when required.", "source": "https://www.va.gov/disability/eligibility/special-claims/automobile-allowance-adaptive-equipment/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-ssdi-ssi", "category": "Money", "title": "SSDI / SSI", "summary": "VA ratings do not determine SSA disability; 100% P&T may qualify for expedited SSDI processing, not automatic approval.", "eligibility": "Separate Social Security disability, work credit or means-tested eligibility.", "how": "Check SSA rules, work record and application.", "source": "https://www.ssa.gov/disability", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-tsp-and-former-military-accounts", "category": "Money", "title": "TSP and former military accounts", "summary": "Evaluate fees, investments, beneficiary designations, taxes and rollover options; no need to withdraw simply because you separated.", "eligibility": "Former service member with TSP or other retirement accounts.", "how": "Sign in and review account before making distribution decisions.", "source": "https://www.tsp.gov/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-unemployment-compensation-ucx", "category": "Money", "title": "Unemployment compensation (UCX)", "summary": "Eligibility and weekly benefit depend on state law and service record; file promptly if unemployed.", "eligibility": "Qualifying former service and state unemployment requirements.", "how": "Apply through your state workforce agency with DD214.", "source": "https://www.dol.gov/agencies/eta/unemployment-insurance", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-health-care-enrollment", "category": "Healthcare", "title": "VA health care enrollment", "summary": "VA health care can cover regular appointments, preventive care, prescriptions, and more. You can apply even if you haven’t filed a disability claim.", "eligibility": "Qualifying service and discharge; duration, income, exposure and exceptions may matter.", "how": "Apply with Form 10-10EZ and ask about priority group and copays.", "source": "https://www.va.gov/health-care/how-to-apply/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-priority-groups-and-costs", "category": "Healthcare", "title": "VA priority groups and costs", "summary": "Rating, income, exposure and other factors determine priority and copays; 50% or more generally qualifies for priority group 1.", "eligibility": "Enrolled or prospective VA patient.", "how": "Confirm your assigned group and current costs.", "source": "https://www.va.gov/health-care/eligibility/priority-groups/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-dental-care", "category": "Healthcare", "title": "VA dental care", "summary": "Some veterans at 100% schedular or paid at 100% due to unemployability qualify for comprehensive dental care; temporary ratings alone do not qualify under that category.", "eligibility": "Specific dental eligibility class, not all enrolled veterans.", "how": "Ask dental eligibility office; recent separation dental window may apply.", "source": "https://www.va.gov/health-care/about-va-health-benefits/dental-care/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-dental-insurance-vadip", "category": "Healthcare", "title": "VA dental insurance (VADIP)", "summary": "Optional purchased dental insurance when comprehensive VA dental is unavailable or extra coverage desired.", "eligibility": "Eligible VA health care enrollees and CHAMPVA beneficiaries.", "how": "Compare plan premiums and coverage.", "source": "https://www.va.gov/health-care/about-va-health-benefits/dental-care/dental-insurance/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-community-care", "category": "Healthcare", "title": "Community care", "summary": "VA authorization is generally needed for planned outside care; not a blanket civilian insurance policy.", "eligibility": "Enrolled veteran meeting VA community care criteria.", "how": "Ask VA care team before scheduling non-VA services.", "source": "https://www.va.gov/communitycare/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-urgent-care", "category": "Healthcare", "title": "Urgent care", "summary": "Use a VA-network urgent care provider; verify eligibility, network and copay.", "eligibility": "Eligible enrolled veteran meeting recent VA care requirements.", "how": "Find in-network location and confirm before visit.", "source": "https://www.va.gov/resources/getting-urgent-care-at-va-or-in-network-community-providers/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-emergency-care", "category": "Healthcare", "title": "Emergency care", "summary": "Do not delay emergency treatment. Notify VA within 72 hours of emergency care at a non-VA facility when possible; notification does not guarantee payment.", "eligibility": "Emergency circumstances; payment eligibility has separate rules.", "how": "Call 911 for emergencies; contact VA emergency reporting at 844-724-7842.", "source": "https://www.va.gov/resources/getting-emergency-care-at-non-va-facilities/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-mental-health-and-vet-centers", "category": "Healthcare", "title": "Mental health and Vet Centers", "summary": "Counseling, readjustment and family support may be available even without a disability award.", "eligibility": "VA mental health and Vet Center programs have different criteria.", "how": "Find a local VA facility or Vet Center; crisis line 988 then 1.", "source": "https://www.vetcenter.va.gov/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-hearing-vision-prosthetics", "category": "Healthcare", "title": "Hearing, vision, prosthetics", "summary": "Hearing aids, glasses, prosthetic devices and other rehabilitation services may be available under VA rules.", "eligibility": "Clinical need and applicable VA eligibility.", "how": "Ask primary care team for evaluation and referral.", "source": "https://www.va.gov/health-care/about-va-health-benefits/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-travel-reimbursement", "category": "Healthcare", "title": "Travel reimbursement", "summary": "Mileage and approved transportation may be reimbursed; typically file within 30 days.", "eligibility": "Qualifying appointments and veteran eligibility (rating, income, care type or other criteria).", "how": "Use beneficiary travel self-service or contact travel office.", "source": "https://www.va.gov/health-care/get-reimbursed-for-travel-pay/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-whole-health-and-rehabilitation", "category": "Healthcare", "title": "Whole Health and rehabilitation", "summary": "Personal health planning, pain management, rehabilitation and wellness resources.", "eligibility": "Veterans eligible for relevant VA services.", "how": "Ask your VA team about local programs.", "source": "https://www.va.gov/wholehealth/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-civilian-insurance-transition-coverage", "category": "Healthcare", "title": "Civilian insurance / transition coverage", "summary": "Retiree TRICARE is not automatic. Some qualify for 180-day TAMP or purchased CHCBP; otherwise consider employer insurance, Marketplace or Medicaid.", "eligibility": "Ordinary separation without retiree status.", "how": "Verify eligibility and deadlines; do not assume VA covers dependents.", "source": "https://www.tricare.mil/LifeEvents/Separating", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-montgomery-gi-bill", "category": "Education", "title": "Montgomery GI Bill", "summary": "Different payment structure and expiration rules from Post-9/11 GI Bill; some veterans may qualify for additional entitlement under current rules.", "eligibility": "Qualifying MGIB service and election history.", "how": "Request VA comparison before making irrevocable elections.", "source": "https://www.va.gov/education/about-gi-bill-benefits/montgomery-active-duty/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-gi-bill-comparison-tool", "category": "Education", "title": "GI Bill comparison tool", "summary": "Compare approved schools, tuition, housing estimates, outcomes and warnings; verify program approval separately.", "eligibility": "Prospective or current student.", "how": "Compare programs and contact school certifying official.", "source": "https://www.va.gov/education/gi-bill-comparison-tool/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-yellow-ribbon", "category": "Education", "title": "Yellow Ribbon", "summary": "May help cover tuition above GI Bill maximums; school participation and rules apply.", "eligibility": "Eligible at the 100% Post-9/11 benefit level and attending participating program.", "how": "Ask school certifying official about availability.", "source": "https://www.va.gov/education/about-gi-bill-benefits/post-9-11/yellow-ribbon-program/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-apprenticeships-ojt-and-certifications", "category": "Education", "title": "Apprenticeships, OJT and certifications", "summary": "Housing or training payments and reimbursement for certain tests may apply.", "eligibility": "Eligible GI Bill beneficiary in approved training.", "how": "Confirm approval before paying for training or exams.", "source": "https://www.va.gov/education/about-gi-bill-benefits/how-to-use-benefits/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-military-transcripts-and-credits", "category": "Education", "title": "Military transcripts and credits", "summary": "JST or CCAF records may reduce degree requirements, depending on school evaluation.", "eligibility": "Former service member with training or college records.", "how": "Request official transcript and credit evaluation.", "source": "https://jst.doded.mil/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-education-counseling-chapter-36", "category": "Education", "title": "Education counseling (Chapter 36)", "summary": "Career and education counseling can help select an appropriate path.", "eligibility": "Eligible service members, veterans and certain dependents.", "how": "Review personalized career planning and guidance eligibility.", "source": "https://www.va.gov/careers-employment/education-and-career-counseling/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-gi-bill-family-transfer", "category": "Education", "title": "GI Bill family transfer", "summary": "Most veterans cannot initiate a new transfer after leaving service. Previously transferred benefits may remain usable.", "eligibility": "Previously approved transfer while serving, or qualifying exception.", "how": "Verify existing transfer in milConnect and dependent eligibility.", "source": "https://milconnect.dmdc.osd.mil/milconnect/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-federal-employment", "category": "Career", "title": "Federal employment", "summary": "Honorable discharge alone does not guarantee preference. Disabled veterans may qualify for additional authorities.", "eligibility": "Veterans meeting specific preference or appointment rules.", "how": "Check job announcement and obtain DD214, VA letter and SF-15 if required.", "source": "https://www.usajobs.gov/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-american-job-centers", "category": "Career", "title": "American Job Centers", "summary": "Free job search, labor market, interview and resume services; priority rules apply to eligible veterans.", "eligibility": "Veterans seeking employment or training.", "how": "Locate local center and ask about veteran services.", "source": "https://www.careeronestop.org/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-employment-rights-and-accommodations", "category": "Career", "title": "Employment rights and accommodations", "summary": "USERRA, ADA and other laws can protect rights in different circumstances.", "eligibility": "Workers with qualifying military service or disability.", "how": "Seek DOL VETS or Job Accommodation Network guidance.", "source": "https://www.dol.gov/agencies/vets", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-veteran-entrepreneurship", "category": "Career", "title": "Veteran entrepreneurship", "summary": "SBA training, counseling and financing resources; veteran-owned certification has separate criteria.", "eligibility": "Veteran considering a small business.", "how": "Contact a Veterans Business Outreach Center.", "source": "https://www.sba.gov/business-guide/grow-your-business/veteran-owned-businesses", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-veteran-federal-contracting-vetcert", "category": "Career", "title": "Veteran federal contracting (VetCert)", "summary": "Certification may enable competition for set-asides; ownership, control and size requirements apply.", "eligibility": "Eligible veteran-owned or service-disabled veteran-owned small business.", "how": "Review SBA certification before bidding.", "source": "https://www.sba.gov/veterans/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-mentorship-and-career-networking", "category": "Career", "title": "Mentorship and career networking", "summary": "Use free mentor, industry and veteran career resources; programs have their own eligibility.", "eligibility": "Transitioning veterans and former service members.", "how": "Start with DOL's TAP employment resource materials.", "source": "https://www.dol.gov/EFCTmaterials", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-funding-fee-exemption", "category": "Housing", "title": "VA funding fee exemption", "summary": "Exemption is distinct from general loan eligibility; refund may apply if qualifying effective date precedes closing.", "eligibility": "Certain compensation recipients or other qualifying circumstances.", "how": "Confirm exemption on COE before closing.", "source": "https://www.va.gov/housing-assistance/home-loans/funding-fee-and-closing-costs/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-housing-adaptation-grants-sah-sha", "category": "Housing", "title": "Housing adaptation grants (SAH/SHA)", "summary": "Grants can help adapt a home; rating alone is insufficient.", "eligibility": "Certain severe service-connected disabilities.", "how": "Review disability-specific criteria before construction.", "source": "https://www.va.gov/housing-assistance/disability-housing-grants/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-hisa-home-modifications", "category": "Housing", "title": "HISA home modifications", "summary": "Separate from SAH/SHA; clinical and benefit rules apply.", "eligibility": "Eligible VA patient with medically necessary home modifications.", "how": "Ask VA prosthetics about application and required prescription.", "source": "https://www.prosthetics.va.gov/psas/HISA2.asp", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-housing-stability-and-homelessness", "category": "Housing", "title": "Housing stability and homelessness", "summary": "VA can screen for SSVF, HUD-VASH and other local resources; eligibility differs.", "eligibility": "Veteran experiencing homelessness or risk of losing housing.", "how": "Call 877-424-3838 for homeless veteran assistance.", "source": "https://www.va.gov/homeless/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-mortgage-payment-trouble", "category": "Housing", "title": "Mortgage payment trouble", "summary": "VA loan technicians may offer guidance and servicer coordination; assistance is not guaranteed.", "eligibility": "Veteran experiencing mortgage hardship.", "how": "Contact servicer and VA promptly before missing further payments.", "source": "https://www.va.gov/housing-assistance/home-loans/trouble-making-payments/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-champva-family-health-coverage", "category": "Family", "title": "CHAMPVA family health coverage", "summary": "Family health benefit, separate from veteran's VA care. Other health insurance rules apply.", "eligibility": "Qualifying spouse or dependent of a veteran with service-connected P&T or qualifying survivor; not eligible for TRICARE.", "how": "Verify P&T and apply for each eligible family member.", "source": "https://www.va.gov/family-and-caregiver-benefits/health-and-disability/champva/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-chapter-35-dea", "category": "Family", "title": "Chapter 35 DEA", "summary": "Education benefit with separate eligibility, time limits and election rules.", "eligibility": "Eligible spouse or child of qualifying P&T veteran or survivor.", "how": "Review eligibility and apply; coordinate with school.", "source": "https://www.va.gov/education/survivor-dependent-benefits/dependents-education-assistance/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-caregiver-support", "category": "Family", "title": "Caregiver support", "summary": "General caregiver resources and comprehensive caregiver assistance have different criteria; comprehensive program may provide stipend and other support.", "eligibility": "Veteran and caregiver meeting program-specific requirements.", "how": "Contact VA caregiver support team for screening.", "source": "https://www.caregiver.va.gov/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-dic-survivor-compensation", "category": "Family", "title": "DIC survivor compensation", "summary": "Tax-free survivor benefit; relationship, cause of death or rating duration rules apply.", "eligibility": "Qualifying survivors after service-connected death or certain total disability circumstances.", "how": "Keep records and review survivor eligibility with VSO.", "source": "https://www.va.gov/family-and-caregiver-benefits/survivor-compensation/dependency-indemnity-compensation/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-survivors-pension", "category": "Family", "title": "Survivors pension", "summary": "Needs-based benefit distinct from DIC; additional aid and attendance may apply.", "eligibility": "Certain surviving spouses and children of wartime veterans with financial eligibility.", "how": "Review survivor pension criteria and financial limits.", "source": "https://www.va.gov/pension/survivors-pension/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-vgli-life-insurance", "category": "Family", "title": "VGLI life insurance", "summary": "Usually apply within 1 year and 120 days of separation; first 240 days generally without proof of good health.", "eligibility": "Eligible former SGLI member within conversion period.", "how": "Check separation date and conversion deadline immediately.", "source": "https://www.va.gov/life-insurance/options-eligibility/vgli/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-valife", "category": "Family", "title": "VALife", "summary": "Guaranteed-acceptance whole life coverage under program rules, with waiting period for full coverage.", "eligibility": "Veteran with service-connected rating, including 0%, and age rules.", "how": "Compare premiums, waiting period and other options.", "source": "https://www.va.gov/life-insurance/options-eligibility/valife/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-burial-and-memorial-benefits", "category": "Family", "title": "Burial and memorial benefits", "summary": "National cemetery, marker, flag, honors and burial allowance are different benefits.", "eligibility": "Veteran or eligible family member meeting cemetery or allowance requirements.", "how": "Consider pre-need eligibility and keep DD214 available.", "source": "https://www.va.gov/burials-memorials/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-veteran-id-options", "category": "Everyday", "title": "Veteran ID options", "summary": "VIC, VHIC, state veteran designation and DoD ID are different. VIC alone does not grant installation access.", "eligibility": "Veterans meeting credential-specific rules.", "how": "Choose appropriate ID and confirm eligibility.", "source": "https://www.va.gov/records/get-veteran-id-cards/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-commissary-exchange-mwr", "category": "Everyday", "title": "Commissary / exchange / MWR", "summary": "Access rules depend on credentials, installation and activity; honorably discharged veterans may qualify for online exchange shopping separately.", "eligibility": "Service-connected disabled veterans, Purple Heart recipients, former POWs and certain caregivers, among other eligible groups.", "how": "Verify ID and base visitor procedures before going.", "source": "https://www.va.gov/resources/commissary-and-exchange-privileges-for-veterans/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-national-parks-pass", "category": "Everyday", "title": "National parks pass", "summary": "Lifetime military pass covers qualifying federal entrance and standard amenity fees, not every recreation cost.", "eligibility": "Eligible US veterans and Gold Star families.", "how": "Review documentation and obtain pass.", "source": "https://www.nps.gov/planyourvisit/veterans-and-gold-star-families-free-access.htm", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-state-benefits", "category": "Everyday", "title": "State benefits", "summary": "Look for tuition waivers, property tax relief, hunting/fishing, DMV and employment benefits; never assume a national rating threshold applies.", "eligibility": "Varies by residence, service, disability and program.", "how": "Use state veterans agency and county VSO.", "source": "https://discover.va.gov/external-resources/?_resource_type=state-veterans-affairs-office", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-property-tax-relief", "category": "Everyday", "title": "Property tax relief", "summary": "Some programs require P&T, others different ratings or wartime service, income and residency.", "eligibility": "Homeowners satisfying state and local veteran exemption rules.", "how": "Contact county assessor before filing deadlines.", "source": "https://discover.va.gov/external-resources/?_resource_type=state-veterans-affairs-office", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-military-records-and-dd214", "category": "Records & assistance", "title": "Military records and DD214", "summary": "Get separation, personnel, medical and award records; preserve copies securely.", "eligibility": "Veterans or authorized requesters.", "how": "Use National Archives or branch records system.", "source": "https://www.va.gov/records/get-military-service-records/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-benefit-letters", "category": "Records & assistance", "title": "VA benefit letters", "summary": "Download rating, service verification and benefit summary letters for applications.", "eligibility": "Veteran with VA account and applicable benefits.", "how": "Sign in to VA.gov; confirm P&T separately.", "source": "https://www.va.gov/records/download-va-letters/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-military-record-corrections", "category": "Records & assistance", "title": "Military record corrections", "summary": "Branch correction boards and discharge review boards have distinct requirements and time limits.", "eligibility": "Veteran seeking to correct service record or discharge documentation.", "how": "Consult accredited or qualified legal assistance.", "source": "https://www.archives.gov/veterans/military-service-records/correct-service-records.html", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-va-fraud-and-identity-protection", "category": "Records & assistance", "title": "VA fraud and identity protection", "summary": "Do not pay for guaranteed ratings or share account credentials. Verify accreditation and report suspicious activity.", "eligibility": "Anyone applying for benefits.", "how": "Use official VA channels and secure copies.", "source": "https://www.va.gov/resources/how-to-protect-your-identity-and-your-va-benefits-from-scammers/", "verified": "Prior edition — agency recheck pending"},
{"id": "guide-legal-assistance", "category": "Records & assistance", "title": "Legal assistance", "summary": "Legal aid and veteran legal clinics may help with housing, debt, discharge and benefit matters; eligibility differs.", "eligibility": "Veteran with civil legal or benefits issue.", "how": "Locate VA legal services resources or local legal aid.", "source": "https://www.va.gov/ogc/legalservices.asp", "verified": "Prior edition — agency recheck pending"}
];

const STATE_BENEFITS = {
  CA: [
    {title:"Disabled Veteran Property Tax Exemption", summary:"Basic and low-income / 100% exemptions. Primary residence required.", source:"https://www.boe.ca.gov/proptaxes/dv_exemption.htm"},
    {title:"College Fee Waiver (CalVet)", summary:"Tuition/fee waivers at California public colleges for eligible veterans and dependents.", source:"https://www.calvet.ca.gov/VetServices/Pages/College-Fee-Waiver.aspx"},
    {title:"Disabled Veteran License Plates", summary:"Special plates; certain fees waived.", source:"https://www.dmv.ca.gov/portal/vehicle-registration/license-plates-decals-and-placards/disabled-veteran-dv-license-plates/"}
  ],
  TX: [
    {title:"Hazlewood Act", summary:"Up to 150 hours tuition exemption at Texas public institutions for eligible veterans and dependents (Legacy program).", source:"https://www.tvc.texas.gov/education/hazlewood-act/"},
    {title:"Property Tax Exemption", summary:"100% disabled veterans may receive full homestead exemption.", source:"https://comptroller.texas.gov/taxes/property-tax/exemptions/"}
  ],
  FL: [
    {title:"Homestead Property Tax Exemption", summary:"Additional exemptions for disabled veterans; full for 100% permanent.", source:"https://floridarevenue.com/property/Pages/Taxpayers_Exemptions.aspx"},
    {title:"Tuition Waiver", summary:"State tuition waiver options for certain veterans and dependents.", source:"https://www.floridastudentfinancialaidsg.org/"}
  ],
  VA: [
    {title:"Real Property Tax Relief", summary:"Exemptions or reductions for disabled veterans meeting rating and residency rules.", source:"https://www.dvs.virginia.gov/"},
    {title:"Tuition Assistance", summary:"Virginia Military Survivors and Dependents Education Program and other state aid.", source:"https://www.dvs.virginia.gov/education-employment"}
  ]
};

/* ---------- On-device profile (localStorage only) ---------- */
const PROFILE_KEY = "atu-profile";
function loadProfile(){ try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") || {}; } catch { return {}; } }
function saveProfile(p){ try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); return true; } catch { return false; } }
function clearProfile(){ try { localStorage.removeItem(PROFILE_KEY); } catch {} }

if (typeof module !== "undefined") module.exports = { SOURCES, VA_RATES_2026, vaComp, combineValues, roundVA, combinedRating, shiftDate, daysBetween, bddWindow, GI_2026, rateOfPursuit, giMHA, rankBenefits, FEDERAL_BENEFITS, STATE_BENEFITS };
