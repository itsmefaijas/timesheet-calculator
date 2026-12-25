/* Timesheet maths in whole minutes. Browser: window.Timesheet. Node: require('./timesheet.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Timesheet = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function parse(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }
  function fmt(min) { var s = min < 0 ? '-' : ''; min = Math.abs(Math.round(min)); return s + Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0'); }
  /** minutes worked for one shift; end before start = overnight */
  function shift(start, end, breakMin) {
    var a = parse(start), b = parse(end);
    if (a === null || b === null) return 0;
    var d = b - a; if (d <= 0) d += 1440;
    return Math.max(0, d - (Number(breakMin) || 0));
  }
  /**
   * days: [{start,end,break}] ; opts: {dailyLimit (min), weeklyLimit (min), rate (per hour), otMultiplier}
   * Overtime = max(sum of daily excess, weekly excess) so hours are never counted twice.
   */
  function week(days, opts) {
    opts = opts || {};
    var daily = opts.dailyLimit || 0, weekly = opts.weeklyLimit || 0, total = 0, dailyOt = 0;
    var rows = days.map(function (d) {
      var m = shift(d.start, d.end, d.break);
      total += m;
      var ot = daily ? Math.max(0, m - daily) : 0;
      dailyOt += ot;
      return { minutes: m, overtime: ot };
    });
    var weeklyOt = weekly ? Math.max(0, total - weekly) : 0;
    var overtime = Math.max(dailyOt, weeklyOt), regular = total - overtime;
    var rate = Number(opts.rate) || 0, mult = Number(opts.otMultiplier) || 1.25;
    var pay = Math.round((regular / 60 * rate + overtime / 60 * rate * mult) * 1000) / 1000;
    return { rows: rows, total: total, regular: regular, overtime: overtime, pay: pay };
  }
  return { parse: parse, fmt: fmt, shift: shift, week: week };
});
