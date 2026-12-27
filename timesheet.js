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
    var daily = opts.dailyLimit || 0, weekly = opts.weeklyLimit || 0, total = 0, dailyOt = 0, holiday = 0, leave = 0;
    var leaveDay = opts.leaveMinutes != null ? Number(opts.leaveMinutes) : daily;
    var rows = days.map(function (d) {
      var type = d.type || 'work';
      if (type === 'leave') { leave += leaveDay; return { minutes: 0, overtime: 0, type: type, leave: leaveDay }; }
      if (type === 'off') return { minutes: 0, overtime: 0, type: type };
      var m = shift(d.start, d.end, d.break);
      if (type === 'holiday') { holiday += m; return { minutes: m, overtime: 0, type: type }; }
      total += m;
      var ot = daily ? Math.max(0, m - daily) : 0;
      dailyOt += ot;
      return { minutes: m, overtime: ot, type: type };
    });
    var weeklyOt = weekly ? Math.max(0, total - weekly) : 0;
    var overtime = Math.max(dailyOt, weeklyOt), regular = total - overtime;
    var rate = Number(opts.rate) || 0, mult = Number(opts.otMultiplier) || 1.25, hmult = Number(opts.holidayMultiplier) || 1.5;
    var pay = Math.round((regular / 60 * rate + overtime / 60 * rate * mult + holiday / 60 * rate * hmult + leave / 60 * rate) * 1000) / 1000;
    return { rows: rows, total: total + holiday, regular: regular, overtime: overtime, holiday: holiday, leave: leave, pay: pay };
  }
  /** "HH:MM" for a Date, rounded to the nearest `step` minutes (default 5). */
  function clock(date, step) {
    step = step || 5;
    var m = Math.round((date.getHours() * 60 + date.getMinutes()) / step) * step % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  /** Team summary rows from { name: weekResult }. */
  function team(results) {
    var rows = Object.keys(results).sort().map(function (n) { var w = results[n]; return { name: n, total: w.total, overtime: w.overtime, pay: w.pay }; });
    var sum = rows.reduce(function (a, r) { return { total: a.total + r.total, overtime: a.overtime + r.overtime, pay: Math.round((a.pay + r.pay) * 1000) / 1000 }; }, { total: 0, overtime: 0, pay: 0 });
    return { rows: rows, sum: sum };
  }
  return { parse: parse, fmt: fmt, shift: shift, week: week, clock: clock, team: team };
});
