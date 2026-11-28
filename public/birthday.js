// Singapore Airlines birthday cake (Economy / Premium Economy). Runs in the browser (window.Birthday)
// and in Node (require) for lib/calc.js and tests. Rules in data/birthday.json:
// an SQ-operated flight of at least 3.5 hours (short routes such as Bangkok, Bali and Kuala Lumpur
// are excluded), within 1 day of your birthday, requested at least a week ahead. One leg per direction.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Birthday = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Which flights on a row could carry a cake.
   * segments: [{ from, to, carrier, distance }]; policy: data/birthday.json.
   * Returns { eligible, legs: ["SIN–LHR"], reason }.
   */
  function cakeFor(segments, policy) {
    const sq = segments.filter((s) => s.carrier === policy.carrier);
    if (!sq.length) return { eligible: false, legs: [], reason: 'No Singapore Airlines-operated flight (cakes are SQ only)' };
    const short = (s) => policy.excluded.includes(s.to) || policy.excluded.includes(s.from) || s.distance < policy.shortMiles;
    const legs = sq.filter((s) => !short(s)).map((s) => `${s.from}–${s.to}`);
    if (legs.length) return { eligible: true, legs, reason: null };
    return { eligible: false, legs: [], reason: `${sq.map((s) => `${s.from}–${s.to}`).join(', ')} under ${policy.minFlightHours} h` };
  }

  // Days between a date (YYYY-MM-DD) and the nearest birthday (MM-DD), across New Year.
  // A 29 Feb birthday counts as 28 Feb in non-leap years.
  function daysFromBirthday(date, birthday) {
    const [y, m, d] = date.split('-').map(Number);
    const [bm, bd] = birthday.split('-').map(Number);
    const leap = (yr) => (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    const bday = (yr) => Date.UTC(yr, bm - 1, bm === 2 && bd === 29 && !leap(yr) ? 28 : bd);
    const day = Date.UTC(y, m - 1, d);
    return Math.min(...[y - 1, y, y + 1].map((yr) => Math.abs(Math.round((day - bday(yr)) / 86400000))));
  }

  /**
   * Do the trip dates fit the cake window? out/back: YYYY-MM-DD (back optional); birthday: MM-DD;
   * today: YYYY-MM-DD. Returns { out, back, late } — out/back true when within the window.
   * The return flies into Singapore: Economy/Premium Economy may not qualify even when in the window.
   */
  function checkDates({ out, back, birthday, today }, policy) {
    if (!out || !birthday) return null;
    const within = (d) => !!d && daysFromBirthday(d, birthday) <= policy.windowDays;
    const daysAhead = today ? Math.round((Date.parse(out) - Date.parse(today)) / 86400000) : Infinity;
    return { out: within(out), back: within(back), late: daysAhead < policy.minAdvanceDays };
  }

  return { cakeFor, daysFromBirthday, checkDates };
});
