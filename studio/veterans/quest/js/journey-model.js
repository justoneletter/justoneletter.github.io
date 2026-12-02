/* Readiness is a planning checklist, not an eligibility or claim score.
 * Points are DERIVED from unique completed actions rather than incremented.
 * Change WEIGHTS (sum = 100), calculator requirements or achievements here.
 * An explicit "not applicable / deferred" disposition counts as a reviewed task,
 * but never creates a calculation result or a completion-specific achievement.
 */
(function (root) {
  "use strict";
  const KEY = "atu-journey-v1";
  const WEIGHTS = Object.freeze({ profile:20, rating:10, compensation:10, benefits:20, sources:10, timeline:20, state:5, tools:5 });
  const TOOLS = {
    combined: ["Combined rating", "calculators.html#combined"],
    compensation: ["VA compensation", "calculators.html#va-comp"],
    bdd: ["BDD filing window", "calculators.html#bdd"],
    retirement: ["Retired pay", "calculators.html#retirement"],
    sbp: ["Survivor Benefit Plan", "calculators.html#sbp"],
    education: ["GI Bill housing allowance", "calculators.html#gi-bill"]
  };
  const CHECKLIST = ["records", "health-assessment", "sbp-election", "leave-move", "dd214-health", "navy-tap-ic", "navy-tap-presep", "navy-tap-core", "navy-tap-track", "navy-crs-itp", "navy-crs-finance", "navy-crs-ebenefits", "navy-crs-continuum", "navy-crs-gap", "navy-crs-resume", "navy-crs-tech", "navy-crs-college"];
  const MILESTONE_IDS = ["tap-early", "tap-latest", "bdd-open", "bdd-close", "capstone", "separation", "tamp-end"];
  const STATE_NAMES = {
    AL:"Alabama", AK:"Alaska", AZ:"Arizona", AR:"Arkansas", CA:"California", CO:"Colorado", CT:"Connecticut", DE:"Delaware", DC:"District of Columbia", FL:"Florida", GA:"Georgia", HI:"Hawaii", ID:"Idaho", IL:"Illinois", IN:"Indiana", IA:"Iowa", KS:"Kansas", KY:"Kentucky", LA:"Louisiana", ME:"Maine", MD:"Maryland", MA:"Massachusetts", MI:"Michigan", MN:"Minnesota", MS:"Mississippi", MO:"Missouri", MT:"Montana", NE:"Nebraska", NV:"Nevada", NH:"New Hampshire", NJ:"New Jersey", NM:"New Mexico", NY:"New York", NC:"North Carolina", ND:"North Dakota", OH:"Ohio", OK:"Oklahoma", OR:"Oregon", PA:"Pennsylvania", RI:"Rhode Island", SC:"South Carolina", SD:"South Dakota", TN:"Tennessee", TX:"Texas", UT:"Utah", VT:"Vermont", VA:"Virginia", WA:"Washington", WV:"West Virginia", WI:"Wisconsin", WY:"Wyoming", AS:"American Samoa", GU:"Guam", MP:"Northern Mariana Islands", PR:"Puerto Rico", VI:"U.S. Virgin Islands", other:"Another location / previously unspecified"
  };
  const STATES = Object.keys(STATE_NAMES);
  const statuses = ["active-separating","active-retiring","medical","guard","veteran","retiree","gray","spouse","survivor"];
  const known = value => typeof value === "string" && /^(0|10|20|30|40|50|60|70|80|90|100|tdiu)$/.test(value);
  const dateValid = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && value>="1900-01-01" && value<="2200-12-31" && !Number.isNaN(Date.parse(value)) && new Date(value+"T00:00:00Z").toISOString().slice(0,10) === value;
  const validType = type => ["retirement","separation"].includes(type);
  const disposition = value => ["done","not-applicable"].includes(value);
  const record = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const entries = value => Object.entries(record(value));
  const fresh = () => ({version:1, profileConfirmed:false, benefits:{}, sources:{}, calculators:{}, deferred:{}, stateChecks:{}, timeline:null, checklist:{}});
  function normalize(raw) {
    const input = record(raw);
    const s = fresh();
    s.profileConfirmed = input.profileConfirmed === true;
    for (const [id,v] of entries(input.benefits)) {
      if (/^[a-z0-9-]{1,100}$/.test(id) && id !== "constructor" && ["reviewed","planned"].includes(v)) s.benefits[id] = v;
    }
    for (const key of ["sources","stateChecks"]) {
      for (const [id,v] of entries(input[key])) {
        if (/^[a-zA-Z0-9-]{1,100}$/.test(id) && id !== "constructor" && v === true) s[key][id] = true;
      }
    }
    for (const [id,v] of entries(input.calculators)) {
      if (Object.hasOwn(TOOLS,id) && v && typeof v.summary === "string" && v.summary.length <= 240 && record(v.values) === v.values) {
        s.calculators[id] = {summary:v.summary, values:v.values};
      }
    }
    for (const [id,v] of entries(input.deferred)) if (Object.hasOwn(TOOLS,id) && v === true) s.deferred[id] = true;
    for (const [id,v] of entries(input.checklist)) if (CHECKLIST.includes(id) && disposition(v)) s.checklist[id] = v;
    const t = record(input.timeline);
    if (t.mode === "dated" && dateValid(t.date) && validType(t.type)) {
      s.timeline = {mode:"dated",date:t.date,type:t.type,marks:{}};
      for (const [id,v] of entries(t.marks)) if (MILESTONE_IDS.includes(id) && disposition(v)) s.timeline.marks[id] = v;
    } else if (t.mode === "checklist") s.timeline = {mode:"checklist"};
    return s;
  }
  const timelineIds = type => MILESTONE_IDS.filter(id => type === "retirement" || id !== "tap-early");
  function toolRequirements(p) {
    const ids = [];
    if (["active-separating","active-retiring","medical","guard"].includes(p.status)) ids.push("bdd");
    if (["active-retiring","retiree","gray","medical"].includes(p.status)) ids.push("retirement");
    if (["active-retiring","retiree","gray","medical"].includes(p.status) && p.hasSpouse) ids.push("sbp");
    if (["degree","vocational","family"].includes(p.education)) ids.push("education");
    return ids;
  }
  function calculate(raw, profile, ranked, catalog) {
    const s = normalize(raw), p = profile || {}, benefits = Array.isArray(catalog) ? catalog : [];
    const byId = new Map(benefits.map(b=>[b.id,b]));
    const recommended = [...new Set((ranked||[]).map(x=>x.benefit.id).filter(id=>byId.has(id)))];
    // Every ranked benefit is part of the personalized mapping step. If no match
    // exists yet, review up to five distinct catalog records of your choice.
    const reviewed = Object.keys(s.benefits).filter(id=>byId.has(id));
    const mapped = recommended.length ? recommended.filter(id=>reviewed.includes(id)) : reviewed;
    const needed = recommended.length || Math.min(5,benefits.length) || 5;
    const missingBenefit = recommended.find(id=>!reviewed.includes(id));
    // The top three recommendations have a separate source-check milestone.
    const sourceTargets = recommended.slice(0,3);
    const sourceCount = sourceTargets.length ? sourceTargets.filter(id=>s.sources[id] && s.benefits[id]).length :
      reviewed.filter(id=>s.sources[id]).length;
    const sourceNeeded = sourceTargets.length || 3;
    const missingSource = sourceTargets.find(id=>!s.sources[id] || !s.benefits[id]);
    const confirmed = s.profileConfirmed && statuses.includes(p.status);
    const rating = !!(confirmed && known(p.rating) || s.calculators.combined || s.deferred.combined);
    const comp = !!(s.calculators.compensation || s.deferred.compensation);
    const tools = toolRequirements(p);
    const assessedTools = tools.filter(id=>s.calculators[id] || s.deferred[id]);
    const toolsDone = confirmed && (tools.length ? assessedTools.length===tools.length : true);
    const state = STATES.includes(p.state) && !!s.stateChecks[p.state];
    const timeline = s.timeline;
    const datedIds = timeline?.mode === "dated" ? timelineIds(timeline.type) : [];
    const timelineCount = CHECKLIST.filter(id=>disposition(s.checklist[id])).length +
      datedIds.filter(id=>disposition(timeline.marks[id])).length;
    const timelineTotal = CHECKLIST.length + datedIds.length;
    const timelineDone = !!timeline && timelineCount===timelineTotal;
    const task = (id,title,detail,href,fraction,complete) => ({id,title,detail,href,weight:WEIGHTS[id],fraction:Math.min(1,fraction),complete:!!complete});
    const tasks = [
      task("profile","Build your profile", confirmed?"Profile saved":"Save your service status and available answers.", "index.html#onboarding", +confirmed, confirmed),
      task("benefits","Map relevant benefits", `${Math.min(mapped.length,needed)} of ${needed} reviewed or added`, "benefits.html"+(missingBenefit?"#"+missingBenefit:""), mapped.length/needed, mapped.length>=needed),
      task("sources","Check key official sources", `${Math.min(sourceCount,sourceNeeded)} of ${sourceNeeded} checked`, "benefits.html"+(missingSource?"#"+missingSource:""),sourceCount/sourceNeeded,sourceCount>=sourceNeeded),
      task("rating","Establish your rating context", known(p.rating)&&confirmed?"Rating entered":s.calculators.combined?"Estimate saved":s.deferred.combined?"Reviewed — no rating available / not applicable":"Enter your rating or use the combined-rating calculator.", "calculators.html#combined",+rating,rating),
      task("compensation","Estimate compensation",s.calculators.compensation?"Estimate saved":s.deferred.compensation?"Reviewed — deferred / not applicable":"Save an estimate or explicitly defer it.", "calculators.html#va-comp",+comp,comp),
      task("tools","Review other relevant calculators", tools.length?`${assessedTools.length} of ${tools.length} applicable tools reviewed`:confirmed?"No additional tools indicated by your answers.":"Complete your profile to identify relevant tools.",
        tools.find(id=>!assessedTools.includes(id))?TOOLS[tools.find(id=>!assessedTools.includes(id))][1]:"calculators.html", tools.length?assessedTools.length/tools.length:+toolsDone,toolsDone),
      task("timeline","Work through your transition checklist",timeline?`${timelineCount} of ${timelineTotal} milestones resolved`:"Generate your timeline or choose the post-service checklist.", "timeline.html",timeline?.mode?(5+15*timelineCount/timelineTotal)/20:0,timelineDone),
      task("state","Check your state's benefits",state?"State review recorded":"Choose and review your state's programs.",p.state?"states.html":"index.html#onboarding",+state,state)
    ];
    const result = Object.fromEntries(tasks.map(t=>[t.id,t.complete]));
    const all = tasks.every(t=>t.complete);
    // Floor until every task is resolved: 100 is reserved for actual completion.
    const score = all ? 100 : Math.min(99,tasks.reduce((sum,t)=>sum+Math.floor(t.weight*t.fraction),0));
    let rank = "Orientation";
    if (result.profile) {
      rank = "Profile Complete";
      if (result.benefits && result.sources) {
        rank = "Benefits Mapped";
        if (result.rating && result.compensation && result.tools) {
          rank = "Calculators Run";
          if (result.timeline) rank = "Timeline Locked";
        }
      }
    }
    if (all) rank="Transition Ready";
    const badges = [
      ["profile","Profile Built", "Saved your personalized profile.", confirmed],
      ["five","Five Benefits Reviewed","Reviewed or added five distinct benefits.",reviewed.length>=5],
      ["sources","Sources Checked","Confirmed the key official sources.",result.sources],
      ["rating","Rating Calculated","Saved a combined-rating estimate.",!!s.calculators.combined],
      ["comp","Compensation Estimated","Saved a compensation estimate.",!!s.calculators.compensation],
      ["bdd","BDD Window Identified","Calculated the filing window for a chosen date.",!!s.calculators.bdd || (timeline?.mode==="dated" && ["active-separating","active-retiring","guard","medical"].includes(p.status))],
      ["timeline","Timeline Reviewed","Resolved every milestone in your chosen plan.",timelineDone],
      ["state","State Benefits Checked","Recorded a review of your residence state.",state]
    ].map(([id,title,detail,earned])=>({id,title,detail,earned:!!earned}));
    return {score,rank,tasks,badges,next:tasks.find(t=>!t.complete)||null,recommended,reviewed,sourceTargets,all,tools};
  }
  const api = {KEY,WEIGHTS,TOOLS,CHECKLIST,MILESTONE_IDS,STATES,STATE_NAMES,known,dateValid,validType,timelineIds,toolRequirements,fresh,normalize,calculate};
  if (typeof module !== "undefined" && module.exports) module.exports=api;
  else root.ATUJourneyModel=api;
})(typeof window !== "undefined" ? window : globalThis);
