/* data.js (and quest/js/journey-model.js) stay the single data source. They load as classic
 * scripts before this bundle and define globals; nothing is copied into the bundle. */
/* global SOURCES, STATE_INFO, STATE_BENEFITS, FEDERAL_BENEFITS, LIMB_PAIRS, PROFILE_KEY */
export const D = {
  get SOURCES() { return SOURCES; },
  get STATE_INFO() { return STATE_INFO; },
  get STATE_BENEFITS() { return STATE_BENEFITS; },
  get FEDERAL_BENEFITS() { return FEDERAL_BENEFITS; },
  get LIMB_PAIRS() { return LIMB_PAIRS; },
  get PROFILE_KEY() { return PROFILE_KEY; },
  vaComp: (...a) => vaComp(...a),
  combinedRating: (...a) => combinedRating(...a),
  shiftDate: (...a) => shiftDate(...a),
  daysBetween: (...a) => daysBetween(...a),
  todayIso: (...a) => todayIso(...a),
  fmtDate: (...a) => fmtDate(...a),
  bddWindow: (...a) => bddWindow(...a),
  giMHA: (...a) => giMHA(...a),
  rankBenefits: (...a) => rankBenefits(...a),
  loadProfile: () => loadProfile(),
  saveProfile: p => saveProfile(p),
  clearProfile: () => clearProfile()
};
/* global vaComp, combinedRating, shiftDate, daysBetween, todayIso, fmtDate, bddWindow, giMHA, rankBenefits, loadProfile, saveProfile, clearProfile */
export const M = () => globalThis.ATUJourneyModel;
