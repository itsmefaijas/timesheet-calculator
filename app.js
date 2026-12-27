(function () {
  'use strict';
  var T = window.Timesheet, $ = function (id) { return document.getElementById(id); };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], KEY = 'timesheet-v1';
  var state = { days: DAYS.map(function () { return { start: '', end: '', break: 0 }; }) };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.days && s.days.length === 7) state = s; } catch (e) {}
  var settings = ['name', 'weekStart', 'rate', 'mult', 'daily', 'weekly', 'hmult'];
  var TYPES = [['work', 'Work'], ['leave', 'Paid leave'], ['off', 'Day off'], ['holiday', 'Public holiday']];
  settings.forEach(function (k) { if (state[k] != null) $(k).value = state[k]; });
  var tb = $('days');
  DAYS.forEach(function (d, i) {
    var tr = document.createElement('tr'), th = document.createElement('td'); th.textContent = d; tr.appendChild(th); tr.id = 'row' + i;
    var tdT = document.createElement('td'), sel = document.createElement('select'); sel.id = 'type' + i; sel.setAttribute('aria-label', d + ' type');
    TYPES.forEach(function (t) { var o = document.createElement('option'); o.value = t[0]; o.textContent = t[1]; sel.appendChild(o); });
    sel.value = state.days[i].type || 'work';
    sel.addEventListener('change', function () { state.days[i].type = sel.value; render(); });
    tdT.appendChild(sel); tr.appendChild(tdT);
    ['start', 'end', 'break'].forEach(function (f) {
      var td = document.createElement('td'), inp = document.createElement('input');
      inp.type = f === 'break' ? 'number' : 'time'; if (f === 'break') inp.min = '0';
      inp.id = f + i; inp.setAttribute('aria-label', d + ' ' + f); inp.value = state.days[i][f] || (f === 'break' ? 0 : '');
      inp.addEventListener('input', function () { state.days[i][f] = f === 'break' ? Number(inp.value) || 0 : inp.value; render(); });
      td.appendChild(inp); tr.appendChild(td);
    });
    ['w', 'o'].forEach(function (p) { var td = document.createElement('td'); td.className = 'num'; td.id = p + i; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  function calc() {
    return T.week(state.days, { dailyLimit: Number($('daily').value) * 60, weeklyLimit: Number($('weekly').value) * 60, rate: $('rate').value, otMultiplier: $('mult').value, holidayMultiplier: $('hmult').value });
  }
  function render() {
    settings.forEach(function (k) { state[k] = $(k).value; });
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    var w = calc();
    w.rows.forEach(function (r, i) { $('w' + i).textContent = r.type === 'leave' ? 'leave' : T.fmt(r.minutes); $('o' + i).textContent = r.overtime ? T.fmt(r.overtime) : ''; $('row' + i).className = 't-' + r.type; });
    $('tHol').textContent = T.fmt(w.holiday); $('tLeave').textContent = T.fmt(w.leave);
    $('tTotal').textContent = T.fmt(w.total); $('tReg').textContent = T.fmt(w.regular); $('tOt').textContent = T.fmt(w.overtime);
    $('tPay').textContent = w.pay.toLocaleString('en-US', { maximumFractionDigits: 3 });
  }
  function setDay(i, a, b, br) { state.days[i] = { start: a, end: b, break: br, type: 'work' }; $('start' + i).value = a; $('end' + i).value = b; $('break' + i).value = br; $('type' + i).value = 'work'; }
  var TEAM = 'timesheet-team', team = {};
  try { team = JSON.parse(localStorage.getItem(TEAM) || '{}'); } catch (e) { team = {}; }
  function weekOf(st) { return T.week(st.days, { dailyLimit: Number(st.daily || 8) * 60, weeklyLimit: Number(st.weekly || 48) * 60, rate: st.rate, otMultiplier: st.mult, holidayMultiplier: st.hmult }); }
  function renderTeam() {
    var res = {}; Object.keys(team).forEach(function (n) { res[n] = weekOf(team[n]); });
    var t = T.team(res), tb = $('team'); tb.textContent = '';
    t.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      [r.name, T.fmt(r.total), T.fmt(r.overtime), r.pay.toLocaleString('en-US', { maximumFractionDigits: 3 })].forEach(function (v, k) { var td = document.createElement('td'); td.textContent = v; if (k) td.className = 'num'; tr.appendChild(td); });
      var td = document.createElement('td'), open = document.createElement('button'), del = document.createElement('button');
      open.type = del.type = 'button'; open.textContent = 'Open'; del.textContent = '×'; del.setAttribute('aria-label', 'Remove ' + r.name);
      open.onclick = function () { load(JSON.parse(JSON.stringify(team[r.name]))); };
      del.onclick = function () { delete team[r.name]; saveTeamStore(); renderTeam(); };
      td.appendChild(open); td.appendChild(del); tr.appendChild(td); tb.appendChild(tr);
    });
    $('teamSum').textContent = '';
    if (t.rows.length) { var fr = document.createElement('tr'); ['Team total', T.fmt(t.sum.total), T.fmt(t.sum.overtime), t.sum.pay.toLocaleString('en-US', { maximumFractionDigits: 3 }), ''].forEach(function (v, k) { var td = document.createElement('td'); td.textContent = v; if (k) td.className = 'num'; fr.appendChild(td); }); $('teamSum').appendChild(fr); }
    return t;
  }
  function saveTeamStore() { try { localStorage.setItem(TEAM, JSON.stringify(team)); } catch (e) {} }
  function load(st) {
    state = st; settings.forEach(function (k) { if (st[k] != null) $(k).value = st[k]; });
    for (var i = 0; i < 7; i++) { var dd = st.days[i] || {}; $('start' + i).value = dd.start || ''; $('end' + i).value = dd.end || ''; $('break' + i).value = dd.break || 0; $('type' + i).value = dd.type || 'work'; }
    render();
  }
  function today() { return new Date().getDay(); }
  $('clockIn').addEventListener('click', function () { var i = today(), v = T.clock(new Date()); state.days[i].start = v; state.days[i].type = 'work'; $('start' + i).value = v; $('type' + i).value = 'work'; render(); $('msg').textContent = 'Clocked in at ' + v + ' on ' + DAYS[i] + '.'; });
  $('clockOut').addEventListener('click', function () { var i = today(), v = T.clock(new Date()); state.days[i].end = v; $('end' + i).value = v; render(); $('msg').textContent = 'Clocked out at ' + v + ' on ' + DAYS[i] + '.'; });
  $('nextWeek').addEventListener('click', function () {
    var ws = $('weekStart').value;
    if (ws) { var p = ws.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + 7); $('weekStart').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    for (var i = 0; i < 7; i++) setDay(i, '', '', 0);
    render(); $('msg').textContent = 'New week started. The team list keeps what you saved.';
  });
  $('saveTeam').addEventListener('click', function () {
    var n = $('name').value.trim(); if (!n) { $('msg').textContent = 'Type the employee name first.'; return; }
    team[n] = JSON.parse(JSON.stringify(state)); saveTeamStore(); renderTeam(); $('msg').textContent = 'Saved ' + n + '\'s week.';
  });
  $('teamCsv').addEventListener('click', function () {
    var t = renderTeam(), lines = [['Employee', 'Hours', 'Overtime', 'Pay'].join(',')];
    t.rows.forEach(function (r) { lines.push([r.name, T.fmt(r.total), T.fmt(r.overtime), r.pay].map(cell).join(',')); });
    lines.push(['Team total', T.fmt(t.sum.total), T.fmt(t.sum.overtime), t.sum.pay].map(cell).join(','));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' })); a.download = 'team-timesheet.csv'; a.click();
  });
  $('fill').addEventListener('click', function () { for (var i = 0; i < 7; i++) setDay(i, i < 5 ? '09:00' : '', i < 5 ? '17:00' : '', i < 5 ? 0 : 0); render(); });
  $('clear').addEventListener('click', function () { for (var i = 0; i < 7; i++) setDay(i, '', '', 0); render(); });
  function cell(v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  $('csv').addEventListener('click', function () {
    var w = calc(), lines = [['Day', 'Type', 'Start', 'End', 'Break (min)', 'Worked', 'Overtime'].join(',')];
    DAYS.forEach(function (d, i) { var x = state.days[i]; lines.push([d, x.type || 'work', x.start, x.end, x.break, T.fmt(w.rows[i].minutes), T.fmt(w.rows[i].overtime)].map(cell).join(',')); });
    lines.push(['Total', '', '', '', '', T.fmt(w.total), T.fmt(w.overtime)].map(cell).join(','));
    lines.push(['Pay', '', '', '', '', w.pay, ''].map(cell).join(','));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    a.download = 'timesheet-' + ($('name').value || 'week').replace(/[^\w-]+/g, '-') + '.csv'; a.click();
  });
  settings.forEach(function (k) { $(k).addEventListener('input', render); });
  render(); renderTeam();
})();
