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
  const table = kids > 0 ? VA_RATES_2026.withChild : VA_RATES_2026.noChild;
  const base = table[rowKey][r];
  const lines = [{ label: `${r}% basic rate — ${ROW_LABELS[rowKey].toLowerCase()}${kids ? ", 1 child" : ", no children"}`, amount: base }];
  // The basic "with child" rate covers one child. Count an under-18 child first when there is one.
  let addU18 = u18, addSch = sch;
  if (kids > 0) { if (u18 > 0) addU18 -= 1; else addSch -= 1; }
  if (kids > 0 && u18 === 0) notes.push("TODO (verify): all of your children are 18–23 and in school. VA's basic \"with 1 child\" rate is used for the first child; VA may compute a school-child rate differently. Confirm with VA.");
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
  if (r !== null && (r >= 60 || p.rating === "tdiu")) add("tdiu", p.rating === "tdiu" ? 3 : 4, "Your rating may meet TDIU schedular thresholds");
  // Retirement
  if (RETIRING.includes(st) || st === "guard") { add("high3", 4, "Retirement pay applies to your status"); add("brs", 3, "Check which retirement system you are under"); }
  if (st === "active-separating") add("brs", 2, "BRS members keep their TSP when they separate");
  if (st === "active-retiring") add("sbp", p.hasSpouse ? 8 : 5, p.hasSpouse ? "SBP election is due at retirement and needs spouse input" : "SBP election is due at retirement");
  else if (st === "retiree" || st === "gray") add("sbp", 2, "Review your SBP coverage");
  if (RETIRING.includes(st) && r !== null && r >= 50) add("crdp", 8, "Retiree rated 50%+ may receive CRDP");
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
  {id:"crdp", category:"Retirement", title:"Concurrent Retirement and Disability Pay (CRDP)", summary:"Restores retired pay offset by VA compensation for retirees rated 50%+.", eligibility:"Military retiree with VA rating ≥50%.", how:"Automatic once conditions met. DFAS/VA coordinate.", source:"https://www.dfas.mil/RetiredMilitary/disability/crdp/", verified:"2026-11-28"},
  {id:"crsc", category:"Retirement", title:"Combat-Related Special Compensation (CRSC)", summary:"Tax-free payment for combat-related disabilities. Cannot receive both CRSC and CRDP; choose higher.", eligibility:"Retiree with combat-related conditions.", how:"Apply via branch CRSC board.", source:"https://www.dfas.mil/RetiredMilitary/disability/crsc/", verified:"2026-11-28"},
  {id:"tricare", category:"Healthcare", title:"TRICARE (Prime, Select, For Life, Reserve)", summary:"Health coverage for active, retiree, Reserve, and eligible family. TFL at Medicare eligibility.", eligibility:"Varies by status, age, and enrollment.", how:"DEERS enrollment + plan selection via milConnect / TRICARE.", source:"https://www.tricare.mil/", verified:"2026-11-28"},
  {id:"va-health", category:"Healthcare", title:"VA Healthcare", summary:"Priority groups based on rating, income, special status. Many copay exemptions at higher ratings.", eligibility:"Most veterans with qualifying service/discharge.", how:"Apply on VA.gov or at local facility.", source:"https://www.va.gov/health-care/", verified:"2026-11-28"},
  {id:"gi-bill", category:"Education", title:"Post-9/11 GI Bill", summary:"Tuition, monthly housing allowance (MHA), books stipend. Transferable with service obligation.", eligibility:"Qualifying active service after Sep 10 2001.", how:"Apply via VA.gov; Certificate of Eligibility.", source:"https://www.va.gov/education/about-gi-bill-benefits/post-9-11/", verified:"2026-11-28"},
  {id:"vre", category:"Education", title:"Veteran Readiness & Employment (VR&E / Chapter 31)", summary:"Education, training, or employment services for service-connected disabilities that impair employability.", eligibility:"Generally 10%+ rating with employment handicap, or 20%+ with serious employment handicap.", how:"Apply on VA.gov.", source:"https://www.va.gov/careers-employment/vocational-rehabilitation/", verified:"2026-11-28"},
  {id:"va-loan", category:"Housing", title:"VA Home Loan", summary:"$0 down, no PMI, competitive rates. Funding fee (waived for disability compensation recipients).", eligibility:"Qualifying service and discharge.", how:"Certificate of Eligibility via VA.gov or lender.", source:"https://www.va.gov/housing-assistance/home-loans/", verified:"2026-11-28"},
  {id:"userra", category:"Employment", title:"USERRA", summary:"Protects job rights for military service members and veterans.", eligibility:"Members who leave civilian job for service.", how:"Contact DOL VETS if issues arise.", source:"https://www.dol.gov/agencies/vets/programs/userra", verified:"2026-11-28"},
  {id:"fed-pref", category:"Employment", title:"Federal Veterans' Preference & Special Hiring", summary:"Points preference, Veterans Recruitment Appointment, 30%+ disabled hiring authority.", eligibility:"Honorable discharge; higher for disabled.", how:"USAJOBS with supporting documents.", source:"https://www.opm.gov/policy-data-oversight/veterans-services/vet-guide-for-hr-professionals/", verified:"2026-11-28"},
  {id:"dic", category:"Survivors", title:"Dependency and Indemnity Compensation (DIC)", summary:"Tax-free monthly benefit for surviving spouses/children of veterans who died from service-connected causes or while rated 100%/TDIU.", eligibility:"Qualifying death and relationship.", how:"VA Form 21P-534EZ.", source:"https://www.va.gov/disability/dependency-indemnity-compensation/", verified:"2026-11-28"},
  {id:"champva", category:"Family", title:"CHAMPVA", summary:"Health coverage for eligible dependents of permanently and totally disabled or deceased veterans.", eligibility:"Not eligible for TRICARE; veteran 100% P&T or died from SC condition.", how:"Apply via VA.", source:"https://www.va.gov/health-care/family-caregiver-benefits/champva/", verified:"2026-11-28"}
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
