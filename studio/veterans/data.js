/* AFTER THE UNIFORM — shared data and pure calculation helpers.
 * Every figure here is copied from an official source named next to it.
 * Nothing in this file talks to the network. */
"use strict";

/* ---------- Sources & effective dates ---------- */
const SOURCES = {
  vaRates: {
    title: "VA.gov — Current Veterans Disability Compensation Rates (2027 rates)",
    url: "https://www.va.gov/disability/compensation-rates/veteran-rates/",
    effective: "December 1, 2026", pageUpdated: "December 2, 2026", reviewed: "2026-12-02"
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
  navyTap: { title: "MyNavy HR — Transition Assistance Program (TAP)", url: "https://www.mynavyhr.navy.mil/Career-Management/Transition/Transition-TAP/", pageUpdated: "November 2, 2026", reviewed: "2026-12-02" },
  tamp: { title: "TRICARE — Transitional Assistance Management Program", url: "https://www.tricare.mil/Plans/SpecialPrograms/TAMP", reviewed: "2026-11-28" },
  dfasRet: { title: "DFAS — Estimate your retired pay", url: "https://www.dfas.mil/RetiredMilitary/plan/estimate/" },
  brs: { title: "DoD — Blended Retirement System", url: "https://militarypay.defense.gov/BlendedRetirement/" },
  sbp: { title: "DFAS — Survivor Benefit Plan", url: "https://www.dfas.mil/RetiredMilitary/survivors/sbp/" },
  vaFindRep: { title: "VA.gov — Find a VA accredited representative or VSO", url: "https://www.va.gov/get-help-from-accredited-representative/find-rep/", reviewed: "2026-11-28" },
  vaRepFaq: { title: "VA.gov — VA accredited representative FAQs", url: "https://www.va.gov/resources/va-accredited-representative-faqs/", pageUpdated: "August 8, 2024", reviewed: "2026-11-28" },
  vfwClaims: { title: "VFW — VA Claims & Separation Benefits (National Veterans Service)", url: "https://www.vfw.org/assistance/va-claims-separation-benefits", reviewed: "2026-11-28" }
};

/* ---------- VA disability compensation, 2027 rates, effective Dec 1, 2026 ----------
 * Source: SOURCES.vaRates (va.gov/disability/compensation-rates/veteran-rates/).
 * Copied verbatim from the VA tables; do not edit without re-checking that page. */
const VA_RATES_2027 = {
  // 10% and 20%: no added amount for dependents (per VA note on the same page)
  low: { 10: 186.92, 20: 369.50 },
  // Rows keyed by dependent status; columns 30..100
  noChild: {
    alone:        {30:572.36, 40:824.49, 50:1173.68, 60:1486.68, 70:1873.55, 80:2177.83, 90:2447.34, 100:4080.37},
    spouse:       {30:640.36, 40:915.49, 50:1286.68, 60:1622.68, 70:2032.55, 80:2359.83, 90:2651.34, 100:4307.87},
    spouse1p:     {30:694.36, 40:988.49, 50:1377.68, 60:1731.68, 70:2159.55, 80:2505.83, 90:2815.34, 100:4490.45},
    spouse2p:     {30:748.36, 40:1061.49, 50:1468.68, 60:1840.68, 70:2286.55, 80:2651.83, 90:2979.34, 100:4673.03},
    p1:           {30:626.36, 40:897.49, 50:1264.68, 60:1595.68, 70:2000.55, 80:2383.83, 90:2611.34, 100:4262.95},
    p2:           {30:680.36, 40:970.49, 50:1355.68, 60:1704.68, 70:2127.55, 80:2469.83, 90:2775.34, 100:4445.53}
  },
  withChild: { // basic rate already includes 1 child
    alone:        {30:617.36, 40:884.49, 50:1249.68, 60:1577.68, 70:1979.55, 80:2298.83, 90:2583.34, 100:4232.51},
    spouse:       {30:690.36, 40:981.49, 50:1370.68, 60:1722.68, 70:2148.55, 80:2492.83, 90:2801.34, 100:4474.47},
    spouse1p:     {30:744.36, 40:1054.49, 50:1461.68, 60:1831.68, 70:2275.55, 80:2638.83, 90:2965.34, 100:4657.05},
    spouse2p:     {30:798.36, 40:1127.49, 50:1552.68, 60:1940.68, 70:2402.55, 80:2784.83, 90:3129.34, 100:4839.63},
    p1:           {30:671.36, 40:957.49, 50:1340.68, 60:1686.68, 70:2106.55, 80:2444.83, 90:2747.34, 100:4415.09},
    p2:           {30:725.36, 40:1030.49, 50:1431.68, 60:1795.68, 70:2233.55, 80:2590.83, 90:2911.34, 100:4597.67}
  },
  added: {
    childUnder18: {30:33.00, 40:45.00, 50:56.00, 60:67.00, 70:79.00, 80:90.00, 90:101.00, 100:113.04},
    childSchool:  {30:109.00, 40:146.00, 50:182.00, 60:219.00, 70:255.00, 80:292.00, 90:328.00, 100:365.14},
    spouseAA:     {30:62.00, 40:83.00, 50:105.00, 60:125.00, 70:146.00, 80:166.00, 90:188.00, 100:208.66}
  }
};
const ROW_LABELS = {
  alone: "Veteran alone", spouse: "With spouse", spouse1p: "With spouse and 1 parent", spouse2p: "With spouse and 2 parents",
  p1: "With 1 parent", p2: "With 2 parents"
};

/** Estimate monthly VA compensation from the 2027 VA tables.
 * opts: {rating, spouse:bool, spouseAA:bool, parents:0-2, kidsUnder18:int, kidsSchool:int}
 * Returns {total, lines:[{label, amount}], notes:[]} or null when not applicable. */
function vaComp(opts) {
  const o = Object.assign({rating:0, spouse:false, spouseAA:false, parents:0, kidsUnder18:0, kidsSchool:0}, opts || {});
  let r = o.rating === "tdiu" ? 100 : Number(o.rating);
  const notes = [];
  if (o.rating === "tdiu") notes.push("TDIU is paid at the 100% rate.");
  if (!r || r < 10) return { total: 0, lines: [], notes: ["A 0% rating is service-connected but not paid."] };
  if (r <= 20) {
    const amt = VA_RATES_2027.low[r];
    const n = [];
    if (o.spouse || o.parents || o.kidsUnder18 || o.kidsSchool) n.push("At 10% and 20%, VA does not pay a higher rate for dependents.");
    return { total: amt, lines: [{ label: `${r}% basic rate`, amount: amt }], notes: n };
  }
  const parents = Math.max(0, Math.min(2, Number(o.parents) || 0));
  const u18 = Math.max(0, Math.floor(Number(o.kidsUnder18) || 0));
  const sch = Math.max(0, Math.floor(Number(o.kidsSchool) || 0));
  const kids = u18 + sch;
  const rowKey = o.spouse ? (parents ? `spouse${parents}p` : "spouse") : (parents ? `p${parents}` : "alone");
  const table = u18 > 0 ? VA_RATES_2027.withChild : VA_RATES_2027.noChild;
  const base = table[rowKey][r];
  const lines = [{ label: `${r}% basic rate — ${ROW_LABELS[rowKey].toLowerCase()}${u18 ? ", 1 child under 18" : ", no children under 18"}`, amount: base }];
  // The basic "with child" rate covers one child. Count an under-18 child first when there is one.
  let addU18 = u18, addSch = sch;
  if (u18 > 0) addU18 -= 1;
  if (kids > 0 && u18 === 0) notes.push("School-age dependent estimate uses the no-child basic rate plus the school-child added amount for each eligible child. Confirm individual eligibility and amounts with VA.");
  if (addU18 > 0) lines.push({ label: `${addU18} additional child${addU18>1?"ren":""} under 18 × $${VA_RATES_2027.added.childUnder18[r].toFixed(2)}`, amount: addU18 * VA_RATES_2027.added.childUnder18[r] });
  if (addSch > 0) lines.push({ label: `${addSch} additional child${addSch>1?"ren":""} 18–23 in school × $${VA_RATES_2027.added.childSchool[r].toFixed(2)}`, amount: addSch * VA_RATES_2027.added.childSchool[r] });
  if (o.spouse && o.spouseAA) lines.push({ label: "Spouse receiving Aid and Attendance", amount: VA_RATES_2027.added.spouseAA[r] });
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
{"id": "guide-initial-disability-claim", "category": "VA Disability", "title": "Initial disability claim", "summary": "If an injury or illness began during service, or service made it worse, you can ask VA to review it for disability compensation.", "eligibility": "A current condition connected to qualifying service; no retirement required.", "how": "Gather records and contact an accredited representative; file VA Form 21-526EZ.", "source": "https://www.va.gov/disability/how-to-file-claim/", "verified": "2026-11-29"},
{"id": "guide-direct-service-connection", "category": "VA Disability", "title": "Direct service connection", "summary": "Medical records, lay statements and medical opinions may establish the link; a diagnosis alone does not prove service connection.", "eligibility": "Current disability and evidence of service incurrence or aggravation.", "how": "Organize a chronology and identify missing evidence.", "source": "https://www.va.gov/disability/how-to-file-claim/evidence-needed/", "verified": "2026-11-29"},
{"id": "guide-secondary-service-connection", "category": "VA Disability", "title": "Secondary service connection", "summary": "The relationship must be supported by evidence; a list of common conditions is not a diagnosis or proof.", "eligibility": "A separate disability caused or aggravated by an already service-connected condition.", "how": "Ask a treating clinician and VSO about your documented history.", "source": "https://www.va.gov/disability/how-to-file-claim/evidence-needed/", "verified": "2026-11-29"},
{"id": "guide-increase-in-rating", "category": "VA Disability", "title": "Increase in rating", "summary": "Current severity and functional impact matter. Medical records showing a rated condition has gotten worse support a claim for increased compensation.", "eligibility": "An existing service-connected condition has worsened.", "how": "Compare medical evidence with the rating criteria before filing.", "source": "https://www.va.gov/disability/how-to-file-claim/", "verified": "2026-11-29"},
{"id": "guide-zero-percent-rating", "category": "VA Disability", "title": "Zero percent rating", "summary": "A 0% rating can establish service connection and open certain benefits; it usually pays no monthly compensation alone.", "eligibility": "VA has granted service connection without compensable severity.", "how": "Read the decision, confirm eligibility for care, and document changes.", "source": "https://www.va.gov/health-care/eligibility/priority-groups/", "verified": "2026-11-29"},
{"id": "guide-agent-orange", "category": "VA Disability", "title": "Agent Orange", "summary": "Vietnam-era, certain Thailand, Guam, Laos and other qualifying service may be covered under distinct rules.", "eligibility": "Qualifying herbicide exposure and disease or evidence of actual exposure.", "how": "Review exact locations and dates, then seek accredited assistance.", "source": "https://www.va.gov/disability/eligibility/hazardous-materials-exposure/agent-orange/", "verified": "2026-11-29"},
{"id": "guide-gulf-war-illness", "category": "VA Disability", "title": "Gulf War illness", "summary": "Certain undiagnosed illnesses and medically unexplained chronic multisymptom illnesses have special rules.", "eligibility": "Qualifying Southwest Asia service and covered symptoms or conditions.", "how": "Review deployment records and clinical evaluation.", "source": "https://www.va.gov/disability/eligibility/hazardous-materials-exposure/gulf-war-illness-southwest-asia/", "verified": "2026-11-29"},
{"id": "guide-camp-lejeune-exposure", "category": "VA Disability", "title": "Camp Lejeune exposure", "summary": "VA has separate compensation and health care rules for contaminated water exposure.", "eligibility": "Qualifying service at Camp Lejeune or MCAS New River during specified dates.", "how": "Check dates, days present, and listed conditions.", "source": "https://www.va.gov/disability/eligibility/hazardous-materials-exposure/camp-lejeune-water-contamination/", "verified": "2026-11-29"},
{"id": "guide-military-sexual-trauma-mst", "category": "VA Disability", "title": "Military sexual trauma (MST)", "summary": "VA disability claims and MST-related health care have different eligibility rules. Alternative evidence may support claims.", "eligibility": "Veterans affected by sexual assault or harassment during military service.", "how": "Contact a VA MST coordinator or accredited representative; no need to disclose details in this portal.", "source": "https://www.va.gov/health-care/health-needs-conditions/military-sexual-trauma/", "verified": "2026-11-29"},
{"id": "guide-chronic-illness-after-discharge", "category": "VA Disability", "title": "Chronic illness after discharge", "summary": "Some conditions may qualify without direct documentation during service; timing and severity requirements vary.", "eligibility": "Certain listed chronic illnesses manifested within applicable presumptive periods.", "how": "Review the applicable condition-specific criteria.", "source": "https://www.va.gov/disability/eligibility/illnesses-within-one-year-of-discharge/", "verified": "2026-11-29"},
{"id": "guide-c-p-examinations", "category": "VA Disability", "title": "C&P examinations", "summary": "An exam is evidence gathering, not routine treatment. Describe actual symptoms, frequency, flare-ups and limitations accurately.", "eligibility": "VA or contractor schedules a disability evaluation.", "how": "Attend, reschedule promptly if needed, and submit supporting records separately.", "source": "https://www.va.gov/resources/va-claim-exam/", "verified": "2026-11-29"},
{"id": "guide-higher-level-review", "category": "VA Disability", "title": "Higher-Level Review", "summary": "A senior reviewer considers existing record; optional informal conference. Generally one year from decision notice.", "eligibility": "Disagree with eligible recent decision; no new evidence.", "how": "Use Form 20-0996 and identify factual or legal errors.", "source": "https://www.va.gov/decision-reviews/higher-level-review/", "verified": "2026-11-29"},
{"id": "guide-board-appeal", "category": "VA Disability", "title": "Board appeal", "summary": "Choose direct review, evidence submission or hearing docket; each has different evidence rules.", "eligibility": "Eligible decision within applicable review deadline.", "how": "Review decision notice and Form 10182 with accredited help.", "source": "https://www.va.gov/decision-reviews/board-appeal/", "verified": "2026-11-29"},
{"id": "guide-claim-status-and-decision-letters", "category": "VA Disability", "title": "Claim status and decision letters", "summary": "Track requests and decisions; retain award, denial, effective dates and reasons.", "eligibility": "Anyone with a submitted VA claim.", "how": "Sign in to VA.gov and respond to evidence requests promptly.", "source": "https://www.va.gov/claim-or-appeal-status/", "verified": "2026-11-29"},
{"id": "guide-accredited-representation", "category": "VA Disability", "title": "Accredited representation", "summary": "Accredited VSO help is free. Accredited attorneys/agents may charge in permitted circumstances; avoid unaccredited claims mills.", "eligibility": "Veterans and eligible family claimants.", "how": "Verify accreditation before signing agreements or sharing records.", "source": "https://www.va.gov/get-help-from-accredited-representative/", "verified": "2026-11-29"},
{"id": "guide-permanent-and-total-p-t", "category": "Money", "title": "Permanent and total (P&T)", "summary": "P&T is a separate status; 100% or TDIU is not necessarily permanent. May open family benefits.", "eligibility": "VA finds total service-connected disability permanent.", "how": "Check the benefits summary letter and decision for explicit P&T status.", "source": "https://www.benefits.va.gov/BENEFITS/derivative_sc.asp", "verified": "2026-11-29"},
{"id": "guide-special-monthly-compensation-smc", "category": "Money", "title": "Special monthly compensation (SMC)", "summary": "Special compensation can be payable beyond ordinary rating amounts; criteria differ by level.", "eligibility": "Specific severe disabilities, loss of use, aid and attendance or housebound circumstances.", "how": "Ask a VSO to review documented limitations and qualifying conditions.", "source": "https://www.va.gov/disability/compensation-rates/special-monthly-compensation-rates/", "verified": "2026-11-29"},
{"id": "guide-dependent-compensation", "category": "Money", "title": "Dependent compensation", "summary": "Spouse, qualifying children and dependent parents may affect payment; report changes to prevent overpayments.", "eligibility": "Combined disability rating at least 30% and eligible dependents.", "how": "Add or remove dependents using VA.gov; confirm school attendance where applicable.", "source": "https://www.va.gov/manage-dependents/", "verified": "2026-11-29"},
{"id": "guide-va-pension", "category": "Money", "title": "VA pension", "summary": "Needs-based pension is not military retired pay. VA generally pays the greater of pension or compensation, not both.", "eligibility": "Qualifying wartime service, financial limits, and age or disability requirements.", "how": "Check service dates, income, net worth and medical expenses.", "source": "https://www.va.gov/resources/how-are-pension-benefits-and-disability-compensation-different/", "verified": "2026-11-29"},
{"id": "guide-pension-aid-and-attendance-housebound", "category": "Money", "title": "Pension aid and attendance / housebound", "summary": "May increase a qualifying pension; distinct from compensation SMC.", "eligibility": "Eligible VA pension recipient meeting additional criteria.", "how": "Check eligibility and obtain medical evidence if applicable.", "source": "https://www.va.gov/pension/aid-attendance-housebound/", "verified": "2026-11-29"},
{"id": "guide-temporary-100-rating", "category": "Money", "title": "Temporary 100% rating", "summary": "Temporary total disability may apply under specific treatment and recovery rules.", "eligibility": "Qualifying hospitalization, surgery or immobilization for a service-connected condition.", "how": "Review hospitalization or surgery records with VSO.", "source": "https://www.va.gov/disability/eligibility/special-claims/", "verified": "2026-11-29"},
{"id": "guide-clothing-allowance", "category": "Money", "title": "Clothing allowance", "summary": "Annual payment subject to specific requirements.", "eligibility": "Qualifying service-connected condition and prescribed prosthetic, orthopedic device or skin medication damaging clothing.", "how": "Check application rules and deadline with VA prosthetics.", "source": "https://www.va.gov/disability/eligibility/special-claims/clothing-allowance/", "verified": "2026-11-29"},
{"id": "guide-automobile-allowance-adaptive-equipment", "category": "Money", "title": "Automobile allowance / adaptive equipment", "summary": "Grant or adaptive equipment benefit is not available based on rating alone.", "eligibility": "Certain qualifying service-connected disabilities affecting mobility or other specified functions.", "how": "Obtain VA authorization before purchasing when required.", "source": "https://www.va.gov/disability/eligibility/special-claims/automobile-allowance-adaptive-equipment/", "verified": "2026-11-29"},
{"id": "guide-ssdi-ssi", "category": "Money", "title": "SSDI / SSI", "summary": "VA ratings do not determine SSA disability; 100% P&T may qualify for expedited SSDI processing, not automatic approval.", "eligibility": "Separate Social Security disability, work credit or means-tested eligibility.", "how": "Check SSA rules, work record and application.", "source": "https://www.ssa.gov/people/veterans/", "verified": "2026-11-29"},
{"id": "guide-tsp-and-former-military-accounts", "category": "Money", "title": "TSP and former military accounts", "summary": "Evaluate fees, investments, beneficiary designations, taxes and rollover options; no need to withdraw simply because you separated.", "eligibility": "Former service member with TSP or other retirement accounts.", "how": "Sign in and review account before making distribution decisions.", "source": "https://www.tsp.gov/withdrawals-in-retirement/", "verified": "2026-11-29"},
{"id": "guide-unemployment-compensation-ucx", "category": "Money", "title": "Unemployment compensation (UCX)", "summary": "Eligibility and weekly benefit depend on state law and service record; file promptly if unemployed.", "eligibility": "Qualifying former service and state unemployment requirements.", "how": "Apply through your state workforce agency with DD214.", "source": "https://oui.doleta.gov/unemploy/ucx.asp", "verified": "2026-11-29"},
{"id": "guide-va-health-care-enrollment", "category": "Healthcare", "title": "VA health care enrollment", "summary": "VA health care can cover regular checkups, specialist appointments, preventive tests, and more.", "eligibility": "Qualifying service and discharge; duration, income, exposure and exceptions may matter.", "how": "Apply with Form 10-10EZ and ask about priority group and copays.", "source": "https://www.va.gov/health-care/how-to-apply/", "verified": "2026-11-29"},
{"id": "guide-va-priority-groups-and-costs", "category": "Healthcare", "title": "VA priority groups and costs", "summary": "Rating, income, exposure and other factors determine priority and copays; 50% or more generally qualifies for priority group 1.", "eligibility": "Enrolled or prospective VA patient.", "how": "Confirm your assigned group and current costs.", "source": "https://www.va.gov/health-care/eligibility/priority-groups/", "verified": "2026-11-29"},
{"id": "guide-va-dental-care", "category": "Healthcare", "title": "VA dental care", "summary": "Some veterans at 100% schedular or paid at 100% due to unemployability qualify for comprehensive dental care; temporary ratings alone do not qualify under that category.", "eligibility": "Specific dental eligibility class, not all enrolled veterans.", "how": "Ask dental eligibility office; recent separation dental window may apply.", "source": "https://www.va.gov/health-care/about-va-health-benefits/dental-care/", "verified": "2026-11-29"},
{"id": "guide-va-dental-insurance-vadip", "category": "Healthcare", "title": "VA dental insurance (VADIP)", "summary": "Optional purchased dental insurance when comprehensive VA dental is unavailable or extra coverage desired.", "eligibility": "Eligible VA health care enrollees and CHAMPVA beneficiaries.", "how": "Compare plan premiums and coverage.", "source": "https://www.va.gov/health-care/about-va-health-benefits/dental-care/dental-insurance/", "verified": "2026-11-29"},
{"id": "guide-community-care", "category": "Healthcare", "title": "Community care", "summary": "VA authorization is generally needed for planned outside care; not a blanket civilian insurance policy.", "eligibility": "Enrolled veteran meeting VA community care criteria.", "how": "Ask VA care team before scheduling non-VA services.", "source": "https://www.va.gov/resources/eligibility-for-community-care-outside-va/", "verified": "2026-11-29"},
{"id": "guide-urgent-care", "category": "Healthcare", "title": "Urgent care", "summary": "Use a VA-network urgent care provider; verify eligibility, network and copay.", "eligibility": "Eligible enrolled veteran meeting recent VA care requirements.", "how": "Find in-network location and confirm before visit.", "source": "https://www.va.gov/resources/getting-urgent-care-at-va-or-in-network-community-providers/", "verified": "2026-11-29"},
{"id": "guide-emergency-care", "category": "Healthcare", "title": "Emergency care", "summary": "Do not delay emergency treatment. Notify VA within 72 hours of emergency care at a non-VA facility when possible; notification does not guarantee payment.", "eligibility": "Emergency circumstances; payment eligibility has separate rules.", "how": "Call 911 for emergencies; contact VA emergency reporting at 844-724-7842.", "source": "https://www.va.gov/resources/getting-emergency-care-at-non-va-facilities/", "verified": "2026-11-29"},
{"id": "guide-mental-health-and-vet-centers", "category": "Healthcare", "title": "Mental health and Vet Centers", "summary": "Counseling, readjustment and family support may be available even without a disability award.", "eligibility": "VA mental health and Vet Center programs have different criteria.", "how": "Find a local VA facility or Vet Center; crisis line 988 then 1.", "source": "https://www.vetcenter.va.gov/", "verified": "2026-11-29"},
{"id": "guide-hearing-vision-prosthetics", "category": "Healthcare", "title": "Hearing, vision, prosthetics", "summary": "Hearing aids, glasses, prosthetic devices and other rehabilitation services may be available under VA rules.", "eligibility": "Clinical need and applicable VA eligibility.", "how": "Ask primary care team for evaluation and referral.", "source": "https://www.prosthetics.va.gov/psas/", "verified": "2026-11-29"},
{"id": "guide-travel-reimbursement", "category": "Healthcare", "title": "Travel reimbursement", "summary": "Mileage and approved transportation may be reimbursed; typically file within 30 days.", "eligibility": "Qualifying appointments and veteran eligibility (rating, income, care type or other criteria).", "how": "Use beneficiary travel self-service or contact travel office.", "source": "https://www.va.gov/health-care/file-travel-pay-reimbursement/", "verified": "2026-11-29"},
{"id": "guide-whole-health-and-rehabilitation", "category": "Healthcare", "title": "Whole Health and rehabilitation", "summary": "Personal health planning, pain management, rehabilitation and wellness resources.", "eligibility": "Veterans eligible for relevant VA services.", "how": "Ask your VA team about local programs.", "source": "https://www.va.gov/wholehealth/", "verified": "2026-11-29"},
{"id": "guide-civilian-insurance-transition-coverage", "category": "Healthcare", "title": "Civilian insurance / transition coverage", "summary": "TRICARE generally ends at 11:59 p.m. on your last duty day. Some qualify for 180-day TAMP or purchased CHCBP; otherwise consider employer insurance, Marketplace or Medicaid.", "eligibility": "Ordinary separation without retiree status.", "how": "Verify eligibility and deadlines; do not assume VA covers dependents.", "source": "https://www.tricare.mil/LifeEvents/Separating", "verified": "2026-11-29"},
{"id": "guide-montgomery-gi-bill", "category": "Education", "title": "Montgomery GI Bill", "summary": "Different payment structure and expiration rules from Post-9/11 GI Bill; some veterans may qualify for additional entitlement under current rules.", "eligibility": "Qualifying MGIB service and election history.", "how": "Request VA comparison before making irrevocable elections.", "source": "https://www.va.gov/education/about-gi-bill-benefits/montgomery-active-duty/", "verified": "2026-11-29"},
{"id": "guide-gi-bill-comparison-tool", "category": "Education", "title": "GI Bill comparison tool", "summary": "Search and compare schools and employers with VA-approved programs, plus licenses, certifications and national exams; verify program approval separately.", "eligibility": "Prospective or current student.", "how": "Compare programs and contact school certifying official.", "source": "https://www.va.gov/education/gi-bill-comparison-tool/", "verified": "2026-11-29"},
{"id": "guide-yellow-ribbon", "category": "Education", "title": "Yellow Ribbon", "summary": "May help cover tuition above GI Bill maximums; school participation and rules apply.", "eligibility": "Eligible at the 100% Post-9/11 benefit level and attending participating program.", "how": "Ask school certifying official about availability.", "source": "https://www.va.gov/education/about-gi-bill-benefits/post-9-11/yellow-ribbon-program/", "verified": "2026-11-29"},
{"id": "guide-apprenticeships-ojt-and-certifications", "category": "Education", "title": "Apprenticeships, OJT and certifications", "summary": "Housing or training payments and reimbursement for certain tests may apply.", "eligibility": "Eligible GI Bill beneficiary in approved training.", "how": "Confirm approval before paying for training or exams.", "source": "https://www.va.gov/education/about-gi-bill-benefits/how-to-use-benefits/", "verified": "2026-11-29"},
{"id": "guide-military-transcripts-and-credits", "category": "Education", "title": "Military transcripts and credits", "summary": "JST or CCAF records may reduce degree requirements, depending on school evaluation.", "eligibility": "Former service member with training or college records.", "how": "Request official transcript and credit evaluation.", "source": "https://jst.doded.mil/", "verified": "2026-11-29"},
{"id": "guide-education-counseling-chapter-36", "category": "Education", "title": "Education counseling (Chapter 36)", "summary": "Career and education counseling can help select an appropriate path.", "eligibility": "Eligible service members, veterans and certain dependents.", "how": "Review personalized career planning and guidance eligibility.", "source": "https://www.va.gov/careers-employment/education-and-career-counseling/", "verified": "2026-11-29"},
{"id": "guide-gi-bill-family-transfer", "category": "Education", "title": "GI Bill family transfer", "summary": "Most veterans cannot initiate a new transfer after leaving service. Previously transferred benefits may remain usable.", "eligibility": "Previously approved transfer while serving, or qualifying exception.", "how": "Verify existing transfer in milConnect and dependent eligibility.", "source": "https://www.va.gov/education/transfer-post-9-11-gi-bill-benefits/", "verified": "2026-11-29"},
{"id": "guide-federal-employment", "category": "Career", "title": "Federal employment", "summary": "Honorable discharge alone does not guarantee preference. Disabled veterans may qualify for additional authorities.", "eligibility": "Veterans meeting specific preference or appointment rules.", "how": "Check job announcement and obtain DD214, VA letter and SF-15 if required.", "source": "https://www.opm.gov/policy-data-oversight/veterans-services/vet-guide-for-hr-professionals/", "verified": "2026-11-29"},
{"id": "guide-american-job-centers", "category": "Career", "title": "American Job Centers", "summary": "Help searching for jobs, finding training and answering employment questions; comprehensive centers serve veterans among other clients.", "eligibility": "Veterans seeking employment or training.", "how": "Locate local center and ask about veteran services.", "source": "https://www.careeronestop.org/LocalHelp/AmericanJobCenters/find-american-job-centers.aspx", "verified": "2026-11-29"},
{"id": "guide-employment-rights-and-accommodations", "category": "Career", "title": "Employment rights and accommodations", "summary": "USERRA, ADA and other laws can protect rights in different circumstances.", "eligibility": "Workers with qualifying military service or disability.", "how": "Seek DOL VETS or Job Accommodation Network guidance.", "source": "https://www.dol.gov/agencies/vets", "verified": "2026-11-29"},
{"id": "guide-veteran-entrepreneurship", "category": "Career", "title": "Veteran entrepreneurship", "summary": "SBA training, counseling and financing resources; veteran-owned certification has separate criteria.", "eligibility": "Veteran considering a small business.", "how": "Contact a Veterans Business Outreach Center.", "source": "https://www.sba.gov/counseling/grow-your-business/#veteran-owned", "verified": "2026-11-29"},
{"id": "guide-veteran-federal-contracting-vetcert", "category": "Career", "title": "Veteran federal contracting (VetCert)", "summary": "Certification may enable competition for set-asides; ownership, control and size requirements apply.", "eligibility": "Eligible veteran-owned or service-disabled veteran-owned small business.", "how": "Review SBA certification before bidding.", "source": "https://www.sba.gov/veterans/", "verified": "2026-11-29"},
{"id": "guide-mentorship-and-career-networking", "category": "Career", "title": "Mentorship and career networking", "summary": "Use free mentor, industry and veteran career resources; programs have their own eligibility.", "eligibility": "Transitioning veterans and former service members.", "how": "Start with DOL's TAP employment resource materials.", "source": "https://www.dol.gov/EFCTmaterials", "verified": "2026-11-29"},
{"id": "guide-va-funding-fee-exemption", "category": "Housing", "title": "VA funding fee exemption", "summary": "Exemption is distinct from general loan eligibility; refund may apply if qualifying effective date precedes closing.", "eligibility": "Certain compensation recipients or other qualifying circumstances.", "how": "Confirm exemption on COE before closing.", "source": "https://www.va.gov/housing-assistance/home-loans/funding-fee-and-closing-costs/", "verified": "2026-11-29"},
{"id": "guide-housing-adaptation-grants-sah-sha", "category": "Housing", "title": "Housing adaptation grants (SAH/SHA)", "summary": "Grants can help adapt a home; rating alone is insufficient.", "eligibility": "Certain severe service-connected disabilities.", "how": "Review disability-specific criteria before construction.", "source": "https://www.va.gov/housing-assistance/disability-housing-grants/", "verified": "2026-11-29"},
{"id": "guide-hisa-home-modifications", "category": "Housing", "title": "HISA home modifications", "summary": "Separate from SAH/SHA; clinical and benefit rules apply.", "eligibility": "Eligible VA patient with medically necessary home modifications.", "how": "Ask VA prosthetics about application and required prescription.", "source": "https://www.prosthetics.va.gov/psas/HISA2.asp", "verified": "2026-11-29"},
{"id": "guide-housing-stability-and-homelessness", "category": "Housing", "title": "Housing stability and homelessness", "summary": "VA can screen for SSVF, HUD-VASH and other local resources; eligibility differs.", "eligibility": "Veteran experiencing homelessness or risk of losing housing.", "how": "Call 877-424-3838 for homeless veteran assistance.", "source": "https://department.va.gov/homeless/", "verified": "2026-11-29"},
{"id": "guide-mortgage-payment-trouble", "category": "Housing", "title": "Mortgage payment trouble", "summary": "VA loan technicians may offer guidance and servicer coordination; assistance is not guaranteed.", "eligibility": "Veteran experiencing mortgage hardship.", "how": "Contact servicer and VA promptly before missing further payments.", "source": "https://www.va.gov/housing-assistance/home-loans/trouble-making-payments/", "verified": "2026-11-29"},
{"id": "guide-champva-family-health-coverage", "category": "Family", "title": "CHAMPVA family health coverage", "summary": "Family health benefit, separate from veteran's VA care. Other health insurance rules apply.", "eligibility": "Qualifying spouse or dependent of a veteran with service-connected P&T or qualifying survivor; not eligible for TRICARE.", "how": "Verify P&T and apply for each eligible family member.", "source": "https://www.va.gov/family-and-caregiver-benefits/health-and-disability/champva/", "verified": "2026-11-29"},
{"id": "guide-chapter-35-dea", "category": "Family", "title": "Chapter 35 DEA", "summary": "Education benefit with separate eligibility, time limits and election rules.", "eligibility": "Eligible spouse or child of qualifying P&T veteran or survivor.", "how": "Review eligibility and apply; coordinate with school.", "source": "https://www.va.gov/family-and-caregiver-benefits/education-and-careers/dependents-education-assistance/", "verified": "2026-11-29"},
{"id": "guide-caregiver-support", "category": "Family", "title": "Caregiver support", "summary": "General caregiver resources and comprehensive caregiver assistance have different criteria; comprehensive program may provide stipend and other support.", "eligibility": "Veteran and caregiver meeting program-specific requirements.", "how": "Contact VA caregiver support team for screening.", "source": "https://www.caregiver.va.gov/", "verified": "2026-11-29"},
{"id": "guide-dic-survivor-compensation", "category": "Family", "title": "DIC survivor compensation", "summary": "Tax-free survivor benefit; relationship, cause of death or rating duration rules apply.", "eligibility": "Qualifying survivors after service-connected death or certain total disability circumstances.", "how": "Keep records and review survivor eligibility with VSO.", "source": "https://www.va.gov/family-and-caregiver-benefits/survivor-compensation/dependency-indemnity-compensation/", "verified": "2026-11-29"},
{"id": "guide-survivors-pension", "category": "Family", "title": "Survivors pension", "summary": "Needs-based benefit distinct from DIC; additional aid and attendance may apply.", "eligibility": "Certain surviving spouses and children of wartime veterans with financial eligibility.", "how": "Review survivor pension criteria and financial limits.", "source": "https://www.va.gov/family-and-caregiver-benefits/survivor-compensation/survivors-pension/", "verified": "2026-11-29"},
{"id": "guide-vgli-life-insurance", "category": "Family", "title": "VGLI life insurance", "summary": "Usually apply within 1 year and 120 days of separation; first 240 days generally without proof of good health.", "eligibility": "Eligible former SGLI member within conversion period.", "how": "Check separation date and conversion deadline immediately.", "source": "https://www.va.gov/life-insurance/options-eligibility/vgli/", "verified": "2026-11-29"},
{"id": "guide-valife", "category": "Family", "title": "VALife", "summary": "Guaranteed-acceptance whole life coverage under program rules, with waiting period for full coverage.", "eligibility": "Veteran with service-connected rating, including 0%, and age rules.", "how": "Compare premiums, waiting period and other options.", "source": "https://www.va.gov/life-insurance/options-eligibility/valife/", "verified": "2026-11-29"},
{"id": "guide-burial-and-memorial-benefits", "category": "Family", "title": "Burial and memorial benefits", "summary": "National cemetery, marker, flag, honors and burial allowance are different benefits.", "eligibility": "Veteran or eligible family member meeting cemetery or allowance requirements.", "how": "Consider pre-need eligibility and keep DD214 available.", "source": "https://www.va.gov/burials-memorials/", "verified": "2026-11-29"},
{"id": "guide-veteran-id-options", "category": "Everyday", "title": "Veteran ID options", "summary": "VIC, VHIC, state veteran designation and DoD ID are different. VIC alone does not grant installation access.", "eligibility": "Veterans meeting credential-specific rules.", "how": "Choose appropriate ID and confirm eligibility.", "source": "https://www.va.gov/records/get-veteran-id-cards/", "verified": "2026-11-29"},
{"id": "guide-commissary-exchange-mwr", "category": "Everyday", "title": "Commissary / exchange / MWR", "summary": "Access rules depend on credentials, installation and activity.", "eligibility": "Service-connected disabled veterans, Purple Heart recipients, former POWs and certain caregivers, among other eligible groups.", "how": "Verify ID and base visitor procedures before going.", "source": "https://www.va.gov/resources/commissary-and-exchange-privileges-for-veterans/", "verified": "2026-11-29"},
{"id": "guide-national-parks-pass", "category": "Everyday", "title": "National parks pass", "summary": "Lifetime military pass covers qualifying federal entrance and standard amenity fees, not every recreation cost.", "eligibility": "Eligible US veterans and Gold Star families.", "how": "Review documentation and obtain pass.", "source": "https://www.nps.gov/planyourvisit/veterans-and-gold-star-families-free-access.htm", "verified": "2026-11-29"},
{"id": "guide-state-benefits", "category": "Everyday", "title": "State benefits", "summary": "Look for tuition waivers, property tax relief, hunting/fishing, DMV and employment benefits; never assume a national rating threshold applies.", "eligibility": "Varies by residence, service, disability and program.", "how": "Use state veterans agency and county VSO.", "source": "https://discover.va.gov/external-resources/?_resource_type=state-veterans-affairs-office", "verified": "2026-11-29"},
{"id": "guide-property-tax-relief", "category": "Everyday", "title": "Property tax relief", "summary": "Some programs require P&T, others different ratings or wartime service, income and residency.", "eligibility": "Homeowners satisfying state and local veteran exemption rules.", "how": "Contact county assessor before filing deadlines.", "source": "https://discover.va.gov/external-resources/?_resource_type=state-veterans-affairs-office", "verified": "2026-11-29"},
{"id": "guide-military-records-and-dd214", "category": "Records & assistance", "title": "Military records and DD214", "summary": "Get separation, personnel, medical and award records; preserve copies securely.", "eligibility": "Veterans or authorized requesters.", "how": "Use National Archives or branch records system.", "source": "https://www.va.gov/records/get-military-service-records/", "verified": "2026-11-29"},
{"id": "guide-va-benefit-letters", "category": "Records & assistance", "title": "VA benefit letters", "summary": "Download rating, service verification and benefit summary letters for applications.", "eligibility": "Veteran with VA account and applicable benefits.", "how": "Sign in to VA.gov; confirm P&T separately.", "source": "https://www.va.gov/records/download-va-letters/", "verified": "2026-11-29"},
{"id": "guide-military-record-corrections", "category": "Records & assistance", "title": "Military record corrections", "summary": "Branch correction boards and discharge review boards have distinct requirements and time limits.", "eligibility": "Veteran seeking to correct service record or discharge documentation.", "how": "Consult accredited or qualified legal assistance.", "source": "https://www.archives.gov/veterans/military-service-records/correct-service-records.html", "verified": "2026-11-29"},
{"id": "guide-va-fraud-and-identity-protection", "category": "Records & assistance", "title": "VA fraud and identity protection", "summary": "Do not pay for guaranteed ratings or share account credentials. Verify accreditation and report suspicious activity.", "eligibility": "Anyone applying for benefits.", "how": "Use official VA channels and secure copies.", "source": "https://www.va.gov/resources/how-to-protect-your-identity-and-your-va-benefits-from-scammers/", "verified": "2026-11-29"},
{"id": "guide-legal-assistance", "category": "Records & assistance", "title": "Legal assistance", "summary": "Legal aid and veteran legal clinics may help with housing, debt, discharge and benefit matters; eligibility differs.", "eligibility": "Veteran with civil legal or benefits issue.", "how": "Locate VA legal services resources or local legal aid.", "source": "https://www.va.gov/ogc/legalservices.asp", "verified": "2026-11-29"}
];

/* State & territorial programs: each state's official veterans agency plus headline programs,
 * worded from the official page and verified on STATE_VERIFIED. No dollar figures. Territories with
 * an empty list show the official office link only. */
const STATE_VERIFIED = "2026-11-29";
const STATE_INFO = {
  AL: {name:"Alabama", agency:"Alabama Department of Veterans Affairs", url:"https://va.alabama.gov/"},
  AK: {name:"Alaska", agency:"Alaska Office of Veterans Affairs", url:"https://veterans.alaska.gov/"},
  AZ: {name:"Arizona", agency:"Arizona Department of Veterans' Services", url:"https://dvs.az.gov/"},
  AR: {name:"Arkansas", agency:"Arkansas Department of Veterans Affairs", url:"https://www.veterans.arkansas.gov/"},
  CA: {name:"California", agency:"California Department of Veterans Affairs (CalVet)", url:"https://www.calvet.ca.gov/"},
  CO: {name:"Colorado", agency:"Colorado Division of Veterans Affairs", url:"https://vets.colorado.gov/"},
  CT: {name:"Connecticut", agency:"Connecticut Department of Veterans Affairs", url:"https://portal.ct.gov/dva"},
  DE: {name:"Delaware", agency:"Delaware Office of Veterans Services", url:"https://vets.delaware.gov/"},
  DC: {name:"District of Columbia", agency:"DC Mayor's Office of Veterans Affairs", url:"https://communityaffairs.dc.gov/mova"},
  FL: {name:"Florida", agency:"Florida Department of Veterans' Affairs", url:"https://www.floridavets.org/"},
  GA: {name:"Georgia", agency:"Georgia Department of Veterans Service", url:"https://veterans.georgia.gov/"},
  HI: {name:"Hawaii", agency:"Hawaii Office of Veterans' Services", url:"https://dod.hawaii.gov/ovs/"},
  ID: {name:"Idaho", agency:"Idaho Division of Veterans Services", url:"https://veterans.idaho.gov/"},
  IL: {name:"Illinois", agency:"Illinois Department of Veterans' Affairs", url:"https://veterans.illinois.gov/"},
  IN: {name:"Indiana", agency:"Indiana Department of Veterans Affairs", url:"https://www.in.gov/dva/"},
  IA: {name:"Iowa", agency:"Iowa Department of Veterans Affairs", url:"https://dva.iowa.gov/"},
  KS: {name:"Kansas", agency:"Kansas Office of Veteran Services", url:"https://www.kovs.ks.gov/"},
  KY: {name:"Kentucky", agency:"Kentucky Department of Veterans Affairs", url:"https://veterans.ky.gov/"},
  LA: {name:"Louisiana", agency:"Louisiana Department of Veterans Affairs", url:"https://vetaffairs.la.gov/"},
  ME: {name:"Maine", agency:"Maine Bureau of Veterans' Services", url:"https://www.maine.gov/veterans/"},
  MD: {name:"Maryland", agency:"Maryland Department of Veterans and Military Families", url:"https://veterans.maryland.gov/"},
  MA: {name:"Massachusetts", agency:"Massachusetts Executive Office of Veterans Services", url:"https://www.mass.gov/orgs/executive-office-of-veterans-services"},
  MI: {name:"Michigan", agency:"Michigan Veterans Affairs Agency", url:"https://www.michigan.gov/mvaa"},
  MN: {name:"Minnesota", agency:"Minnesota Department of Veterans Affairs", url:"https://mn.gov/mdva/"},
  MS: {name:"Mississippi", agency:"Mississippi Veterans Affairs", url:"https://www.msva.ms.gov/"},
  MO: {name:"Missouri", agency:"Missouri Veterans Commission", url:"https://mvc.dps.mo.gov/"},
  MT: {name:"Montana", agency:"Montana Veterans Affairs Division", url:"https://montanadma.org/montana-veterans-affairs"},
  NE: {name:"Nebraska", agency:"Nebraska Department of Veterans' Affairs", url:"https://veterans.nebraska.gov/"},
  NV: {name:"Nevada", agency:"Nevada Department of Veterans Services", url:"https://veterans.nv.gov/"},
  NH: {name:"New Hampshire", agency:"New Hampshire Department of Military Affairs and Veterans Services", url:"https://www.nhveterans.nh.gov/"},
  NJ: {name:"New Jersey", agency:"New Jersey Department of Military and Veterans Affairs", url:"https://www.nj.gov/military/"},
  NM: {name:"New Mexico", agency:"New Mexico Department of Veterans Services", url:"https://www.dvs.nm.gov/"},
  NY: {name:"New York", agency:"New York State Department of Veterans' Services", url:"https://veterans.ny.gov/"},
  NC: {name:"North Carolina", agency:"North Carolina Department of Military and Veterans Affairs", url:"https://www.milvets.nc.gov/"},
  ND: {name:"North Dakota", agency:"North Dakota Department of Veterans Affairs", url:"https://www.veterans.nd.gov/"},
  OH: {name:"Ohio", agency:"Ohio Department of Veterans Services", url:"https://dvs.ohio.gov/"},
  OK: {name:"Oklahoma", agency:"Oklahoma Department of Veterans Affairs", url:"https://oklahoma.gov/veterans.html"},
  OR: {name:"Oregon", agency:"Oregon Department of Veterans' Affairs", url:"https://www.oregon.gov/odva/"},
  PA: {name:"Pennsylvania", agency:"Pennsylvania Department of Military and Veterans Affairs", url:"https://www.pa.gov/agencies/dmva"},
  RI: {name:"Rhode Island", agency:"Rhode Island Office of Veterans Services", url:"https://vets.ri.gov/"},
  SC: {name:"South Carolina", agency:"South Carolina Department of Veterans' Affairs", url:"https://scdva.sc.gov/"},
  SD: {name:"South Dakota", agency:"South Dakota Department of Veterans Affairs", url:"https://vetaffairs.sd.gov/"},
  TN: {name:"Tennessee", agency:"Tennessee Department of Veterans Services", url:"https://www.tn.gov/veteran.html"},
  TX: {name:"Texas", agency:"Texas Veterans Commission", url:"https://www.tvc.texas.gov/"},
  UT: {name:"Utah", agency:"Utah Department of Veterans and Military Affairs", url:"https://veterans.utah.gov/"},
  VT: {name:"Vermont", agency:"Vermont Office of Veterans Affairs", url:"https://veterans.vermont.gov/"},
  VA: {name:"Virginia", agency:"Virginia Department of Veterans Services", url:"https://www.dvs.virginia.gov/"},
  WA: {name:"Washington", agency:"Washington State Department of Veterans Affairs", url:"https://dva.wa.gov/"},
  WV: {name:"West Virginia", agency:"West Virginia Department of Veterans Assistance", url:"https://veterans.wv.gov/"},
  WI: {name:"Wisconsin", agency:"Wisconsin Department of Veterans Affairs", url:"https://dva.wi.gov/"},
  WY: {name:"Wyoming", agency:"Wyoming Veterans Commission", url:"https://www.wyomilitary.wyo.gov/resources/veteran/benefits-resources-military-records/"},
  AS: {name:"American Samoa", agency:"VA directory of state and territorial veterans offices", url:"https://discover.va.gov/external-resources/"},
  GU: {name:"Guam", agency:"Guam Office of Veterans Affairs", url:"https://gvao.guam.gov/"},
  MP: {name:"Northern Mariana Islands", agency:"VA directory of state and territorial veterans offices", url:"https://discover.va.gov/external-resources/"},
  PR: {name:"Puerto Rico", agency:"Oficina del Procurador del Veterano (Puerto Rico Veterans Advocate Office)", url:"https://www.opv.pr.gov/"},
  VI: {name:"U.S. Virgin Islands", agency:"U.S. Virgin Islands Office of Veterans Affairs", url:"https://veterans.vi.gov/va-home/"}
};
const STATE_BENEFITS = {
  AL: [
    {title:"Alabama G.I. & Dependents' Scholarship", summary:"State education benefit for eligible dependents of veterans; the veteran generally must be rated 40% or more service-connected, or meet POW, MIA or death criteria.", source:"https://va.alabama.gov/education-training/alabama-g-i-dependent-scholarship-program/"},
    {title:"State Veterans Homes", summary:"Alabama operates five state veterans homes. Applications are available from your local veterans service office or the facility.", source:"https://va.alabama.gov/veterans-services/veterans-home-program/"}
  ],
  AK: [
    {title:"Property Tax Exemption", summary:"Exemption on part of the assessed value of a primary residence for veterans with a service-connected rating of 50% or more; it can transfer to a surviving spouse aged 60 or older. Apply with your local assessor.", source:"https://veterans.alaska.gov/media/cwoco4wn/veterans-benefits-2025-web.pdf"},
    {title:"Alaska Veterans & Pioneers Home", summary:"Care at the Alaska Veterans & Pioneers Home is an earned benefit for honorably discharged veterans.", source:"https://veterans.alaska.gov/media/cwoco4wn/veterans-benefits-2025-web.pdf"},
    {title:"Tuition Waiver for Families of the Fallen", summary:"Spouses and dependents of Alaska-resident service members who died in the line of duty, were POWs or were killed in action can have University of Alaska undergraduate tuition and fees waived.", source:"https://veterans.alaska.gov/media/cwoco4wn/veterans-benefits-2025-web.pdf"}
  ],
  AZ: [
    {title:"In-State Tuition", summary:"Eligible veterans and their spouses or dependents using certain VA education benefits can be granted immediate residency for in-state tuition rates.", source:"https://dvs.az.gov/services/education/state-tuition"},
    {title:"Veteran Driver License & Plates", summary:"Add a Veteran designation to your Arizona license or ID at MVD; military and veteran license plates are available for purchase.", source:"https://dvs.az.gov/resources/veteran-license-plates"},
    {title:"Arizona State Veteran Homes", summary:"Medicare-certified skilled nursing homes for honorably separated veterans and their spouses who need skilled nursing care.", source:"https://dvs.az.gov/services/arizona-state-veteran-homes"}
  ],
  AR: [
    {title:"State Tax Exemption on Homestead", summary:"Veterans with 100% total and permanent service-connected disability, or special monthly compensation for loss of limbs or blindness, may be exempt from state taxes on their homestead and personal property; it can extend to surviving spouses and minor children.", source:"https://www.veterans.arkansas.gov/s/2024VeteransGuide-Taxes.pdf"},
    {title:"Arkansas State Veteran Homes", summary:"State veterans homes provide skilled long-term care for eligible veterans.", source:"https://www.veterans.arkansas.gov/veteran-homes-1"},
    {title:"State Benefits Overview", summary:"State benefits include tax relief, education, recreation, driver and vehicle benefits, long-term care and burial honors; a county Veteran Service Officer can help you apply at no cost.", source:"https://www.veterans.arkansas.gov/state-benefits"}
  ],
  CA: [
    {title:"Disabled Veterans' Property Tax Exemption", summary:"Reduces property tax on the principal residence of veterans rated 100% disabled or paid at the 100% rate for unemployability. Basic and low-income levels; an unmarried surviving spouse may qualify.", source:"https://www.boe.ca.gov/proptaxes/dv_exemption.htm"},
    {title:"College Fee Waiver for Veteran Dependents", summary:"Waives mandatory system-wide tuition and fees at California Community Colleges, CSU and UC campuses for eligible dependents. Books, parking and room and board are not covered.", source:"https://www.calvet.ca.gov/VetServices/Pages/College-Fee-Waiver.aspx"},
    {title:"Disabled Veteran License Plates", summary:"Qualifying disabled veterans can get DV plates, which exempt one vehicle from registration and license fees.", source:"https://www.dmv.ca.gov/portal/vehicle-registration/license-plates-decals-and-placards/disabled-veteran-dv-license-plates/"},
    {title:"Veterans Homes of California", summary:"Eight homes offering long-term care for aged and disabled veterans and eligible spouses, from independent living to 24/7 skilled nursing.", source:"https://www.calvet.ca.gov/calvet-programs/veteran-homes"}
  ],
  CO: [
    {title:"Disabled Veteran Property Tax Exemption", summary:"Partial property tax exemption on the primary residence for honorably discharged veterans rated 100% permanent and total, and for qualifying Gold Star spouses. Apply with your county assessor.", source:"https://vets.colorado.gov/property-tax-exemption"},
    {title:"Disabled Veteran License Plate", summary:"Veterans who meet the requirements can apply through the DMV for one free Disabled Veteran plate.", source:"https://vets.colorado.gov/disabled-veteran-license-services"},
    {title:"Military Retirement & State Income Tax", summary:"Special Colorado income tax rules apply to active-duty and retired servicemembers; how income is taxed depends on your situation.", source:"https://tax.colorado.gov/military-servicemembers"}
  ],
  CT: [
    {title:"Property Tax Exemption for 100% P&T Veterans", summary:"A property tax exemption for Connecticut residents who served and have a 100% permanent and total service-connected rating from VA. Apply annually, by January 1, with your town assessor.", source:"https://portal.ct.gov/-/media/opm/igpp-data-grants-mgmt/igpp-forms/d2-100-permanently-and-totally-disabled--fillable.pdf"},
    {title:"Sgt. John L. Levitow Healthcare Center", summary:"Long-term skilled nursing care for Connecticut veterans with medical conditions requiring 24-hour clinical care.", source:"https://portal.ct.gov/dva"},
    {title:"Free Bus Pass for Veterans", summary:"Connecticut Veterans Affairs provides bus passes to veterans at no cost.", source:"https://portal.ct.gov/dva"}
  ],
  DE: [
    {title:"Delaware Veterans Home", summary:"A 150-bed long-term care facility in Milford providing skilled nursing and a special needs unit for dementia care.", source:"https://vets.delaware.gov/veterans-benefits/"},
    {title:"Education Benefits for Children of the Fallen", summary:"Educational benefits for Delaware children of deceased service members, POWs and those missing in action; age and residency rules apply.", source:"https://vets.delaware.gov/veterans-benefits/"},
    {title:"Hunting, Fishing & Special Plates", summary:"Veterans with a disability rating of 60% or more can get a no-fee hunting, trapping and fishing license; special plates, including a Disabled Veteran plate, are available through the DMV.", source:"https://vets.delaware.gov/veterans-benefits/"}
  ],
  DC: [
    {title:"Disabled Veterans' Homestead Deduction", summary:"Property tax deduction on the principal residence of a DC-domiciled veteran rated total and permanent, or paid at 100% for unemployability. Ownership, unit and household-income limits apply.", source:"https://communityaffairs.dc.gov/page/disabled-veterans-homestead-deduction"},
    {title:"District Veteran Service Officers", summary:"MOVA's District Veteran Service Officers help DC veterans and families with federal VA claims and benefits.", source:"https://communityaffairs.dc.gov/mova"}
  ],
  FL: [
    {title:"Homestead Property Tax Exemptions", summary:"Florida-resident veterans with a service-related total and permanent disability may be eligible for a total exemption on their homestead; other exemptions and discounts exist for disabled veterans and surviving spouses. Apply with your county property appraiser.", source:"https://floridarevenue.com/property/Documents/pt109.pdf"},
    {title:"Scholarships for Children & Spouses (CSDDV)", summary:"Scholarships at eligible Florida schools for dependent children and spouses of veterans who died from a service-connected disability or are 100% permanent and total disabled.", source:"https://www.floridavets.org/benefits-services/scholarships-for-children-and-spouses-of-deceased-or-disabled-veterans-csddv/"},
    {title:"State Veterans' Homes", summary:"Eight skilled nursing facilities and one assisted living facility. Admission requires an honorable discharge, Florida residency and a documented need for care.", source:"https://floridavets.org/locations/state-veterans-nursing-homes/"}
  ],
  GA: [
    {title:"Disabled Veteran Homestead Tax Exemption", summary:"Homestead exemption for honorably discharged Georgia veterans who meet one of several disability criteria; it extends to un-remarried surviving spouses and minor children. Apply with your county tax officials.", source:"https://veterans.georgia.gov/disabled-veteran-homestead-tax-exemption"},
    {title:"Military Retirement Income Tax Exemption", summary:"Georgia exempts part of military retirement income from state income tax, with amounts that depend on age and earned income.", source:"https://veterans.georgia.gov/military-retirement-income-tax-exemption"},
    {title:"Veteran License Plates", summary:"Specialty plates for veterans, women veterans and retirees; one of these plates carries no registration, manufacturing or annual fee.", source:"https://veterans.georgia.gov/license-plates"},
    {title:"State War Veterans Homes", summary:"Two skilled nursing homes, in Augusta and Milledgeville, for eligible war veterans approved by VA for skilled nursing care.", source:"https://veterans.georgia.gov/state-war-veterans-homes"}
  ],
  HI: [
    {title:"Home Tax Exemptions for Totally Disabled Veterans", summary:"Home tax exemptions for totally disabled veterans; OVS also provides information on motor vehicle exemptions and veteran license plates.", source:"https://dod.hawaii.gov/ovs/benefits-and-services/"},
    {title:"State Veterans Homes", summary:"The Yukio Okutsu State Veterans Home in Hilo provides 24-hour skilled nursing and rehabilitation; the Daniel K. Akaka Veterans Home on Oahu is overseen by OVS.", source:"https://dod.hawaii.gov/ovs/state-veteran-homes/"},
    {title:"Claims Help & Advocacy", summary:"OVS helps prepare VA claims and appeals, represents veterans at VA hearings and maintains discharge documents.", source:"https://dod.hawaii.gov/ovs/benefits-and-services/"}
  ],
  ID: [
    {title:"Property Tax Benefit for 100% Disabled Veterans", summary:"Reduces property taxes on the home and up to one acre for Idaho homeowners rated 100% service-connected or paid at 100% for unemployability; no income limit. Apply with your county assessor.", source:"https://tax.idaho.gov/taxes/property/homeowners/veteran-benefit/"},
    {title:"State Benefits Overview", summary:"State benefits include Idaho State Veterans Homes, veteran specialty plates, a driver's license veteran designation, reduced hunting and fishing license fees and state hiring preference.", source:"https://veterans.idaho.gov/benefits-services/state/"}
  ],
  IL: [
    {title:"Illinois Veterans' Grant (IVG)", summary:"Pays tuition and mandatory fees at Illinois state-supported colleges, universities and community colleges for eligible Illinois veterans. Apply through ISAC.", source:"https://veterans.illinois.gov/services-benefits/education.html"},
    {title:"Standard Homestead Exemption for Veterans with Disabilities", summary:"An annual reduction in equalized assessed value on the primary residence of a qualified veteran with a disability. Apply with your county assessment office.", source:"https://tax.illinois.gov/localgovernments/property/taxrelief.html"},
    {title:"Illinois Veterans' Homes", summary:"Five homes, in Anna, Chicago, LaSalle, Manteno and Quincy, offer skilled and domiciliary care for veterans and eligible spouses.", source:"https://veterans.illinois.gov/services-benefits/homes/homes.html"}
  ],
  IN: [
    {title:"Disabled Veteran Property Tax Deductions", summary:"Deductions from the assessed value of your principal residence for veterans with a service-connected disability rating of 10% or more who meet residency rules; some surviving spouses also qualify.", source:"https://www.in.gov/dva/divisions/training-and-services/disabled-veteran-property-tax-deduction"},
    {title:"Tuition & Fee Exemption for Children of Veterans", summary:"Tuition and fee exemption at state schools for eligible children of Indiana veterans with a service-connected disability rating; a FAFSA is required each year.", source:"https://www.in.gov/dva/divisions/training-and-services/tuition-and-fee-exemption/"},
    {title:"Indiana Veterans' Home", summary:"Long-term skilled nursing, short-term rehabilitation and memory care in West Lafayette for honorably discharged Indiana veterans and their spouses.", source:"https://www.in.gov/ivh/"}
  ],
  IA: [
    {title:"Disabled Veteran Homestead Tax Credit", summary:"A property tax credit equal to the entire tax levied on a homestead for qualifying disabled veterans, surviving spouses or children.", source:"https://revenue.iowa.gov/taxes/tax-guidance/tax-credits-deductions-exemption/disabled-veteran-homestead-property-tax-credit"},
    {title:"Military Retirement Exclusion", summary:"Military retirement benefits are excluded from Iowa individual income tax regardless of age, to the extent included in federal income.", source:"https://revenue.iowa.gov/taxes/tax-guidance/individual-income-tax/military-tax-information"},
    {title:"Iowa Veterans Home", summary:"Long-term nursing and residential care for Iowa veterans and their spouses.", source:"https://dva.iowa.gov/veterans-home"}
  ],
  KS: [
    {title:"Military Retirement Not Taxed", summary:"U.S. military retirement, VA disability payments and TSP dividends are not taxed by Kansas.", source:"https://www.kovs.ks.gov/veteran-services/state-veterans-benefits-guide"},
    {title:"Homestead Property Tax Refund", summary:"The Kansas Homestead Refund Program refunds part of property tax for disabled veterans and eligible surviving spouses; value and other limits apply.", source:"https://www.kovs.ks.gov/veteran-services/state-veterans-benefits-guide"},
    {title:"Kansas Military Service Scholarship", summary:"Pays tuition and fees at public Kansas institutions for Kansas residents with qualifying post-9/11 hostile-fire service; a FAFSA is required.", source:"https://www.kovs.ks.gov/veteran-services/state-veterans-benefits-guide"},
    {title:"Kansas Veterans Homes", summary:"Veterans needing 24-hour skilled nursing care may be admitted; spouses, surviving spouses and Gold Star parents may qualify as space allows.", source:"https://www.kovs.ks.gov/veteran-homes/eligibility-admissions"}
  ],
  KY: [
    {title:"Dependent Tuition Waiver", summary:"Waives tuition (not fees, books or housing) at Kentucky state-funded schools for eligible children, spouses and surviving spouses of qualifying veterans, including veterans rated 100% service-connected.", source:"https://veterans.ky.gov/Benefits/Pages/Education-for-Veterans-in-Kentucky.aspx"},
    {title:"Kentucky Veterans Centers", summary:"Skilled long-term care communities for Kentucky veterans; veterans rated 70% or higher have no out-of-pocket cost.", source:"https://veterans.ky.gov/Veterans-Centers/Pages/default.aspx"},
    {title:"Free Claims Help", summary:"KDVA provides free professional help to veterans and dependents in obtaining federal and state benefits.", source:"https://veterans.ky.gov/Benefits/Pages/default.aspx"}
  ],
  LA: [
    {title:"Disabled Veteran Property Tax Exemption", summary:"Veterans rated 50% or higher receive an exemption in addition to the homestead exemption on their primary residence; veterans rated 100% are exempt from nearly all ad valorem taxes.", source:"https://vetaffairs.la.gov/benefits/state"},
    {title:"Military Retirement Pay Exemption", summary:"Military retirement benefits are exempt from Louisiana state taxation.", source:"https://vetaffairs.la.gov/benefits/state"},
    {title:"Title 29 Tuition Exemption", summary:"In-state tuition exemption for eligible children, spouses and surviving spouses of veterans who meet residency and other requirements.", source:"https://vetaffairs.la.gov/benefits/state"},
    {title:"Louisiana Veterans Homes", summary:"Five state veterans homes; no monthly fee for veterans rated 70–100% service-connected.", source:"https://vetaffairs.la.gov/benefits/state"}
  ],
  ME: [
    {title:"Tuition Waiver for Spouses & Dependents", summary:"A 100% waiver of tuition and mandatory fees for spouses and dependents of veterans who are 100% permanently disabled or died from service-connected causes; a Pell Grant application is required.", source:"https://www.maine.gov/veterans/benefits/education/veterans-dependents-educational-benefits"},
    {title:"Recreation Passes & Licenses", summary:"Free lifetime state park pass for eligible Maine veterans, and complimentary hunting, fishing and trapping licenses for veterans rated 50% or more.", source:"https://www.maine.gov/veterans/benefits/recreational-licenses"}
  ],
  MD: [
    {title:"100% Disabled Veteran Property Tax Exemption", summary:"Veterans rated 100% service-connected, permanent and total may be exempt from real property taxes on their home; certain surviving spouses also qualify.", source:"https://veterans.maryland.gov/benefits-services/tax-exemptions/state-property-tax-exemptions"},
    {title:"Military Retirement Income Subtraction", summary:"Military retirees can subtract part of their military retirement income before Maryland tax, with limits by age.", source:"https://veterans.maryland.gov/benefits-services/tax-exemptions/retirement-pay-and-pension-tax-deductions-and-exclusion"},
    {title:"State Scholarships", summary:"Scholarships such as the Edward T. Conroy and Douglas J.J. Peters programs help eligible veterans and family members at Maryland schools.", source:"https://veterans.maryland.gov/benefits-services/education"}
  ],
  MA: [
    {title:"Annuity for 100% Disabled Veterans", summary:"Massachusetts provides a financial annuity to 100% disabled veterans, Gold Star parents and unmarried surviving spouses of deceased veterans.", source:"https://www.mass.gov/massvets-veteran-state-financial-benefits"},
    {title:"Veterans' Bonus", summary:"Bonus payments for veterans and service members with Massachusetts as home of record who served during a wartime period or combat operation.", source:"https://www.mass.gov/massvets-veteran-state-financial-benefits"},
    {title:"Property Tax & RMV Benefits", summary:"Eligible veterans may receive a property tax exemption if their municipality has opted in, and the RMV waives certain fees for service members, veterans and their families.", source:"https://www.mass.gov/massvets-veteran-state-financial-benefits"}
  ],
  MI: [
    {title:"Disabled Veterans Exemption", summary:"Exempts from property taxes a principal residence owned and occupied by a qualifying disabled veteran or an unremarried surviving spouse. File Form 5107 with your local assessor.", source:"https://www.michigan.gov/taxes/property/exemptions/homeowner/disabled-veteran-exemption"},
    {title:"MVAA Resources & MiVeteran App", summary:"MVAA connects Michigan veterans and families with benefits, health care, education and employment resources, including the free MiVeteran app.", source:"https://www.michigan.gov/mvaa"}
  ],
  MN: [
    {title:"Market Value Exclusion for Veterans with a Disability", summary:"Reduces the taxable market value of the homestead of honorably discharged veterans rated 70% or higher; some surviving spouses and primary family caregivers also qualify. Apply with your county assessor by December 31.", source:"https://www.revenue.state.mn.us/market-value-exclusion-veterans-disability"},
    {title:"Minnesota Veterans Homes", summary:"Eight Minnesota Veterans Homes provide skilled nursing and other 24/7 care for eligible Minnesota veterans and spouses with a clinical need.", source:"https://mn.gov/mdva/assets/2026-02-13-all-homes-brochure_tcm1066-725001.pdf"}
  ],
  MS: [
    {title:"Mississippi State Veterans Homes", summary:"State veterans homes for eligible veterans discharged under other than dishonorable conditions; some spouses of residents also qualify.", source:"https://www.msva.ms.gov/homes"},
    {title:"Veteran License Plates", summary:"More than 30 military and veteran plates, now marked VETERAN or COMBAT VETERAN with your branch seal.", source:"https://www.msva.ms.gov/veterans-license-plates"}
  ],
  MO: [
    {title:"Missouri Veterans Homes", summary:"Skilled nursing care for veterans who have lived in Missouri for 180 consecutive days before applying and have a physician's documentation of need for 24-hour skilled care.", source:"https://mvc.dps.mo.gov/homes/"},
    {title:"Free Benefits Help", summary:"Missouri Veterans Commission service officers help veterans and dependents file for benefits; the state portal lists free resources and a service officer locator.", source:"https://veteranbenefits.mo.gov/"}
  ],
  MT: [
    {title:"Montana Disabled Veterans Assistance", summary:"Reduces the property tax rate on the home of a veteran rated 100% service-connected, or an unmarried surviving spouse; the reduction depends on income and marital status.", source:"https://revenue.mt.gov/property/property-tax-help/mdv"},
    {title:"Driver License Designation & Plates", summary:"The Motor Vehicle Division handles veteran designations on driver licenses, military plates and registration fee exemptions, each with its own requirements.", source:"https://montanadma.org/state-montana-veterans-benefits"}
  ],
  NE: [
    {title:"Military Retirement Exclusion", summary:"All military retirees may exclude 100% of military retirement benefits from Nebraska taxable income, to the extent included in federal AGI.", source:"https://revenue.nebraska.gov/about/frequently-asked-questions/military-retirement-benefits-exclusion"},
    {title:"Homestead Exemption", summary:"Property tax relief for qualifying homeowners, including veterans totally disabled by service-connected causes and their surviving spouses.", source:"https://veterans.nebraska.gov/taxes"},
    {title:"Tuition Waiver for Dependents", summary:"Dependents of eligible veterans can apply to waive up to 100% of tuition at University of Nebraska campuses, state colleges and community colleges.", source:"https://veterans.nebraska.gov/education"}
  ],
  NV: [
    {title:"Veterans' & Disabled Veterans' Exemptions", summary:"Nevada offers a veterans' exemption and a disabled veterans' exemption, based on the percentage of permanent service-connected disability; usable in one county at a time.", source:"https://tax.nv.gov/faqs/veterans-tax-exemptions-faqs/"},
    {title:"Veteran License Plates", summary:"Special plates for veterans, their families and active-duty members of the Nevada National Guard.", source:"https://dmv.nv.gov/platesveterans.htm"}
  ],
  NH: [
    {title:"Tax Credit for Service-Connected Total Disability", summary:"A property tax credit on the principal residence of a permanently and totally disabled service-connected veteran, double amputee or paraplegic, or un-remarried surviving spouse; towns may adopt a larger optional credit.", source:"https://www.nhveterans.nh.gov/veterans-services/nh-state-benefits-veterans"},
    {title:"Free Tuition for Children of Fallen or Disabled Members", summary:"Free tuition for children of New Hampshire service members killed in action, missing, POW, or totally disabled from service-connected causes.", source:"https://www.nhveterans.nh.gov/veterans-services/nh-state-benefits-veterans"},
    {title:"Veteran & Disabled Veteran Plates", summary:"Seventeen military and veteran plates, including a Disabled Veteran plate for totally and permanently disabled veterans.", source:"https://www.nhveterans.nh.gov/veterans-services/nh-state-benefits-veterans"}
  ],
  NJ: [
    {title:"100% Disabled Veteran Property Tax Exemption", summary:"Annual property tax exemption on the principal residence of honorably discharged veterans who were 100% permanently and totally disabled during active duty; surviving spouses and partners may also qualify.", source:"https://www.nj.gov/treasury/taxation/lpt/lpt-disabledvet.shtml"},
    {title:"Veterans Property Tax Deduction", summary:"An annual property tax deduction for eligible honorably discharged veterans and surviving spouses. Apply with your municipal tax assessor.", source:"https://www.nj.gov/treasury/taxation/lpt/lpt-veterans.shtml"}
  ],
  NM: [
    {title:"Disabled Veteran Property Tax Exemption", summary:"The principal residence of a disabled veteran, including joint property with a spouse, may be exempt from property taxation.", source:"https://www.dvs.nm.gov/benefits/"},
    {title:"Standard Veteran Property Tax Exemption", summary:"Exempts part of the taxable value of property owned by a veteran or the veteran's unmarried surviving spouse.", source:"https://www.dvs.nm.gov/benefits/"},
    {title:"Vietnam Veteran Scholarship", summary:"Pays tuition at state-funded post-secondary schools for eligible Vietnam veterans, with reimbursement for books and fees.", source:"https://www.dvs.nm.gov/benefits/"}
  ],
  NY: [
    {title:"Veterans Property Tax Exemptions", summary:"Four property tax exemptions are available to veterans, plus an optional exemption for veterans rated permanent and total. Municipalities choose which to offer; apply with your assessor.", source:"https://www.tax.ny.gov/pit/property/exemption/vetexempt.htm"},
    {title:"Veterans Tuition Award", summary:"Tuition awards at SUNY, CUNY, private colleges and approved vocational schools for New York veterans with four years of active duty or qualifying combat service.", source:"https://hesc.ny.gov/vta"}
  ],
  NC: [
    {title:"Disabled Veteran Homestead Exclusion", summary:"Excludes part of the assessed value of the home of a veteran with a 100% permanent and total service-connected disability or specially adapted housing benefits; certain never-remarried surviving spouses qualify.", source:"https://www.milvets.nc.gov/benefits-services/veterans-property-tax-relief"},
    {title:"Scholarship for Children of Wartime Veterans", summary:"A state scholarship program for eligible children of North Carolina wartime veterans.", source:"https://www.milvets.nc.gov/scholarships"},
    {title:"State Veterans Homes", summary:"Four full-service State Veterans Homes providing skilled nursing care.", source:"https://www.milvets.nc.gov/divisions/north-carolina-state-veterans-homes"}
  ],
  ND: [
    {title:"Disabled Veteran's Property Tax Credit", summary:"A property tax credit available to qualifying veterans of the U.S. Armed Forces.", source:"https://www.tax.nd.gov/disabled-veterans-property-tax-credit"},
    {title:"North Dakota Veterans Home", summary:"Skilled nursing and residential care at the North Dakota Veterans Home.", source:"https://www.ndvh.nd.gov/"}
  ],
  OH: [
    {title:"Homestead Exemption for Disabled Veterans", summary:"An enhanced homestead exemption for veterans rated 100% service-connected or paid at 100% for unemployability, and eligible surviving spouses. File with your county auditor.", source:"https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/forms/real_property/DTE_105I.pdf"},
    {title:"Ohio Veterans Homes", summary:"Two state-run homes, in Sandusky and Georgetown, care for Ohio veterans.", source:"https://dvs.ohio.gov/veterans-homes"}
  ],
  OK: [
    {title:"100% Disabled Veterans Property Tax Exemption", summary:"A real property tax exemption on the homestead of Oklahoma residents rated 100% permanently disabled from service-connected causes; file Form 998 with your county assessor.", source:"https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/ad-valorem/current/998.pdf"},
    {title:"Oklahoma Veterans Homes", summary:"State-operated long-term care homes approved by VA and licensed by the state.", source:"https://oklahoma.gov/veterans/veterans-homes.html"},
    {title:"Free or Discounted Hunting & Fishing Licenses", summary:"Oklahoma-resident veterans and surviving spouses can request free or discounted hunting and fishing licenses.", source:"https://oklahoma.gov/veterans/benefits/state-benefit-request.html"}
  ],
  OR: [
    {title:"Property Tax Exemption", summary:"Oregon offers a property tax exemption for qualifying veterans, which also applies to qualifying surviving spouses.", source:"https://www.oregon.gov/odva/benefits/pages/taxes.aspx"},
    {title:"Veteran License Plates", summary:"Oregon DMV offers specialty plates for veterans, disabled veterans and qualifying family members.", source:"https://www.oregon.gov/odva/Benefits/Pages/Licenses.aspx"},
    {title:"Long-Term Care", summary:"Skilled nursing, home care, respite care and other programs for aging or seriously disabled veterans.", source:"https://www.oregon.gov/odva/Benefits/Pages/Long-Term-Care.aspx"}
  ],
  PA: [
    {title:"Disabled Veterans' Real Estate Tax Exemption", summary:"Real estate tax exemption for veterans rated 100% permanent, TDIU, or with certain severe disabilities, and their surviving spouses; financial need is required. Apply through your county veterans affairs director.", source:"https://www.pa.gov/agencies/dmva/pennsylvania-veterans/pa-vetconnect/state-veterans-programs/financial-assistance/retx"},
    {title:"Pennsylvania Veterans Homes", summary:"Six state veterans homes offering long-term care for veterans and their spouses.", source:"https://www.pa.gov/agencies/dmva/pa-veterans-homes"}
  ],
  RI: [
    {title:"Property Tax Exemptions", summary:"State law provides local property tax exemptions for veterans and widow(er)s of veterans; amounts vary by city and town.", source:"https://vets.ri.gov/i-am-find-your-benefits/world-war-ii-korean-war-veteran/property-tax-exemptions"},
    {title:"In-State Tuition", summary:"Eligible veterans receive in-state tuition rates at URI, CCRI and RIC immediately upon establishing residence in Rhode Island.", source:"https://vets.ri.gov/i-am-find-your-benefits/world-war-ii-korean-war-veteran/state-tuition"},
    {title:"Rhode Island Veterans Home", summary:"Comprehensive 24-hour nursing care for wartime veterans who were honorably discharged and enlisted from or have lived in Rhode Island at least two years; cost is based on income.", source:"https://vets.ri.gov/find-your-benefits/ri-veterans-home"},
    {title:"Veteran Designation on License", summary:"Rhode Island licenses and IDs are available with a veteran designation.", source:"https://vets.ri.gov/i-am-find-your-benefits/world-war-ii-korean-war-veteran/ri-veteran-designation-drivers-license"}
  ],
  SC: [
    {title:"Property Tax Exemption", summary:"Disabled veterans may qualify for a property tax exemption determined by the SC Department of Revenue; apply through MyDORWAY.", source:"https://www.dor.sc.gov/property/property-tax-exemptions"},
    {title:"Tuition Assistance for Certain War Veterans' Children", summary:"A tuition waiver at South Carolina state-supported colleges and technical schools for qualified children of certain veterans.", source:"https://scdva.sc.gov/education"},
    {title:"State Veterans Homes", summary:"Six State Veteran Home facilities for South Carolina veterans separated under general or honorable conditions who need care.", source:"https://scdva.sc.gov/state-veterans-homes"}
  ],
  SD: [
    {title:"Veterans Bonus", summary:"A state bonus for veterans who were South Dakota residents at least six months before qualifying active-duty periods.", source:"https://vetaffairs.sd.gov/benefits/State/Veterans%20Bonus.aspx"},
    {title:"Michael J. Fitzmaurice State Veterans Home", summary:"Health care and residential living for South Dakota veterans and their families.", source:"https://vetaffairs.sd.gov/veteranshome/default.aspx"},
    {title:"Reduced-Fee Hunting & Fishing License", summary:"A reduced-fee small game and fishing license for South Dakota residents who meet disability or former-POW conditions.", source:"https://vetaffairs.sd.gov/benefits/State/Hunting%20and%20Fishing%20Licenses.aspx"},
    {title:"Veteran License Plates", summary:"Special distinctive plates for South Dakota-resident veterans.", source:"https://vetaffairs.sd.gov/benefits/State/special%20License%20plates.aspx"}
  ],
  TN: [
    {title:"Property Tax Relief for Disabled Veterans", summary:"State-funded property tax relief on the home of veterans with qualifying service-connected disabilities, including permanent and total ratings. Apply through your county trustee.", source:"https://www.tn.gov/veteran/veteran-benefits/tn-state-benefits/homeowners/property-tax-relief-for-disabled-veterans.html"},
    {title:"In-State Tuition", summary:"Veterans and others using VA education benefits at a Tennessee public college are not charged out-of-state tuition or fees when they meet the conditions in state law.", source:"https://www.tn.gov/veteran/veteran-education/scholarships/veterans/instate-tuition.html"},
    {title:"Tennessee State Veterans Homes", summary:"State veterans homes operated by the Tennessee State Veterans Home Board.", source:"https://www.tn.gov/veteran/veteran-benefits/tn-state-benefits/state-veterans-homes.html"}
  ],
  TX: [
    {title:"Hazlewood Act", summary:"Up to 150 hours of tuition exemption, including most fees, at Texas public institutions for qualified veterans, spouses and dependent children.", source:"https://tvc.texas.gov/education/hazlewood/"},
    {title:"Property Tax Exemptions", summary:"Local taxing units offer partial and total exemptions, including for disabled veterans. Apply with your county appraisal district.", source:"https://comptroller.texas.gov/taxes/property-tax/exemptions/"},
    {title:"Veterans Land Board", summary:"Home and land loans, long-term nursing care in Texas State Veterans Homes, and state veterans cemeteries.", source:"https://www.glo.texas.gov/veterans"}
  ],
  UT: [
    {title:"Veterans with a Disability Exemption", summary:"Property tax exemption for veterans with a service-connected disability of at least 10%, their unmarried surviving spouses or minor orphans.", source:"https://tax.utah.gov/forms-pubs/pub-36/"},
    {title:"Utah State Veterans Homes", summary:"Four veteran nursing homes for long-term care; no cost for veterans rated 70% or higher service-connected.", source:"https://veterans.utah.gov/veterans-homes/"}
  ],
  VT: [
    {title:"Property Tax Exemption for Disabled Veterans", summary:"Exemption on the home of veterans rated 50% or higher, permanent medical military retirees and eligible surviving spouses; towns may raise it above the state minimum.", source:"https://veterans.vermont.gov/office-veterans-affairs/programs-administered-office-veterans-affairs/property-tax-exemption"},
    {title:"Education Benefits", summary:"State and federal education benefits for Vermont veterans and families.", source:"https://veterans.vermont.gov/benefits-and-services/transition-assistance/education-benefits"},
    {title:"Vermont Veterans Home & Long-Term Care", summary:"Long-term care options for Vermont veterans.", source:"https://veterans.vermont.gov/benefits-and-services/healthcare-options/long-term-care"}
  ],
  VA: [
    {title:"Real Property Tax Exemption", summary:"Virginia's constitution provides a property tax exemption for certain disabled veterans and their surviving spouses, and for surviving spouses of members who died in the line of duty.", source:"https://www.dvs.virginia.gov/benefits-services/tax-exemptions"},
    {title:"Military Benefits Subtraction", summary:"Subtract eligible military retirement income and certain survivor benefits from Virginia taxable income, up to an annual limit.", source:"https://www.dvs.virginia.gov/benefits-services/tax-exemptions"},
    {title:"Virginia Military Survivors & Dependents Education Program", summary:"Education benefits for spouses and children of qualifying veterans with VA disability ratings or who died from service.", source:"https://www.dvs.virginia.gov/benefits-services/education"},
    {title:"Veterans Care Centers", summary:"Affordable long-term skilled nursing, memory care and short-term rehab for Virginia veterans.", source:"https://www.dvs.virginia.gov/healthcare/veteran-skilled-nursing-facilities-state-veterans-homes"}
  ],
  WA: [
    {title:"Property Tax Exemptions & Deferrals", summary:"Income-based property tax exemptions and deferrals may be available to veterans compensated at the 80% service-connected rate. Contact your county assessor.", source:"https://dva.wa.gov/veterans-service-members-and-their-families/veterans-benefits/housing-resources/property-tax-relief"},
    {title:"Tuition Waivers", summary:"State colleges may waive tuition for eligible veterans and must waive undergraduate tuition and fees for eligible dependents of 100% disabled or deceased veterans.", source:"https://dva.wa.gov/veterans-service-members-and-their-families/veterans-benefits/education-and-training"},
    {title:"Free Disabled Veteran Plate", summary:"A free Disabled Veteran license plate and parking permit for qualifying veterans.", source:"https://dva.wa.gov/license-plates"},
    {title:"Washington State Veterans Homes", summary:"Medicare- and Medicaid-certified homes; VA may pay nursing care for veterans rated 70–100%.", source:"https://dva.wa.gov/veterans-service-members-and-their-families/veterans-homes/washington-veterans-home-port-orchard"}
  ],
  WV: [
    {title:"Disabled Veteran Real Property Tax Credit", summary:"A property tax credit for honorably discharged disabled veteran homeowners with a 90–100% combined rating. Contact your county assessor.", source:"https://veterans.wv.gov/benefits-assistance/benefits/state-benefits"},
    {title:"Disabled Veteran & Veteran Plates", summary:"Plates without fee for veterans with a 100% permanent and total rating or VA auto grant; veteran plates for other honorably discharged veterans.", source:"https://veterans.wv.gov/benefits-assistance/benefits/state-benefits"}
  ],
  WI: [
    {title:"Veterans & Surviving Spouses Property Tax Credit", summary:"A refundable credit for property taxes on a primary Wisconsin residence for veterans rated 100% or IU, and eligible unremarried surviving spouses.", source:"https://dva.wi.gov/services/housing-and-financial-services/property-tax-credit/"},
    {title:"Wisconsin GI Bill", summary:"Full tuition and fee remission at UW System and Wisconsin Technical College System schools for eligible veterans and their dependents.", source:"https://dva.wi.gov/benefits/education/wi-gi-bill/"},
    {title:"Wisconsin Veterans Homes", summary:"Three homes, in Chippewa Falls, King and Union Grove, providing 24-hour skilled nursing care to veterans, spouses and Gold Star parents.", source:"https://dva.wi.gov/services/wisconsin-veterans-homes/"}
  ],
  WY: [
    {title:"Veterans Property Tax Exemption", summary:"Lowers the assessed value of a primary residence for qualifying veterans who have lived in Wyoming three or more years, including disabled veterans and certain wartime or expeditionary-medal veterans; may apply to vehicle fees instead.", source:"https://www.wyomilitary.wyo.gov/resources/veteran/benefits-resources-military-records/"},
    {title:"Driver License Veteran Designation", summary:"Add a veteran designation to your Wyoming license after submitting separation papers and a verification form to the Veterans Commission.", source:"https://www.wyomilitary.wyo.gov/resources/veteran/benefits-resources-military-records/"}
  ],
  AS: [],
  GU: [],
  MP: [],
  PR: [],
  VI: []
};

/* ---------- On-device profile (localStorage only) ---------- */
const PROFILE_KEY = "atu-profile";
function loadProfile(){ try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") || {}; } catch { return {}; } }
function saveProfile(p){ try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); return true; } catch { return false; } }
function clearProfile(){ try { localStorage.removeItem(PROFILE_KEY); } catch {} }

if (typeof module !== "undefined") module.exports = { SOURCES, VA_RATES_2027, vaComp, combineValues, roundVA, combinedRating, shiftDate, daysBetween, bddWindow, GI_2026, rateOfPursuit, giMHA, rankBenefits, FEDERAL_BENEFITS, STATE_BENEFITS, STATE_INFO, STATE_VERIFIED };
