(function () {
  'use strict';
  var T = window.Timesheet, $ = function (id) { return document.getElementById(id); };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], KEY = 'timesheet-v1';
  var state = { days: DAYS.map(function () { return { start: '', end: '', break: 0 }; }) };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.days && s.days.length === 7) state = s; } catch (e) {}
  var settings = ['name', 'weekStart', 'rate', 'mult', 'daily', 'weekly'];
  settings.forEach(function (k) { if (state[k] != null) $(k).value = state[k]; });
  var tb = $('days');
  DAYS.forEach(function (d, i) {
    var tr = document.createElement('tr'), th = document.createElement('td'); th.textContent = d; tr.appendChild(th);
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
    return T.week(state.days, { dailyLimit: Number($('daily').value) * 60, weeklyLimit: Number($('weekly').value) * 60, rate: $('rate').value, otMultiplier: $('mult').value });
  }
  function render() {
    settings.forEach(function (k) { state[k] = $(k).value; });
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    var w = calc();
    w.rows.forEach(function (r, i) { $('w' + i).textContent = T.fmt(r.minutes); $('o' + i).textContent = r.overtime ? T.fmt(r.overtime) : ''; });
    $('tTotal').textContent = T.fmt(w.total); $('tReg').textContent = T.fmt(w.regular); $('tOt').textContent = T.fmt(w.overtime);
    $('tPay').textContent = w.pay.toLocaleString('en-US', { maximumFractionDigits: 3 });
  }
  function setDay(i, a, b, br) { state.days[i] = { start: a, end: b, break: br }; $('start' + i).value = a; $('end' + i).value = b; $('break' + i).value = br; }
  $('fill').addEventListener('click', function () { for (var i = 0; i < 7; i++) setDay(i, i < 5 ? '09:00' : '', i < 5 ? '17:00' : '', i < 5 ? 0 : 0); render(); });
  $('clear').addEventListener('click', function () { for (var i = 0; i < 7; i++) setDay(i, '', '', 0); render(); });
  function cell(v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  $('csv').addEventListener('click', function () {
    var w = calc(), lines = [['Day', 'Start', 'End', 'Break (min)', 'Worked', 'Overtime'].join(',')];
    DAYS.forEach(function (d, i) { var x = state.days[i]; lines.push([d, x.start, x.end, x.break, T.fmt(w.rows[i].minutes), T.fmt(w.rows[i].overtime)].map(cell).join(',')); });
    lines.push(['Total', '', '', '', T.fmt(w.total), T.fmt(w.overtime)].map(cell).join(','));
    lines.push(['Pay', '', '', '', w.pay, ''].map(cell).join(','));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    a.download = 'timesheet-' + ($('name').value || 'week').replace(/[^\w-]+/g, '-') + '.csv'; a.click();
  });
  settings.forEach(function (k) { $(k).addEventListener('input', render); });
  render();
})();
