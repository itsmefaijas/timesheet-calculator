const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../timesheet.js');

test('parse and format', () => {
  assert.equal(T.parse('09:30'), 570);
  assert.equal(T.parse('24:00'), null);
  assert.equal(T.fmt(485), '8:05');
});

test('shifts incl. overnight and breaks', () => {
  assert.equal(T.shift('09:00', '17:30', 30), 480);
  assert.equal(T.shift('22:00', '06:00', 0), 480);
  assert.equal(T.shift('', '17:00', 0), 0);
});

test('daily overtime and pay', () => {
  const days = Array(6).fill({ start: '08:00', end: '18:00', break: 60 }); // 9h x 6
  const w = T.week(days, { dailyLimit: 480, rate: 2, otMultiplier: 1.25 });
  assert.equal(w.total, 3240); assert.equal(w.overtime, 360); assert.equal(w.regular, 2880);
  assert.equal(w.pay, 96 + 15);
});

test('weekly limit wins when larger', () => {
  const days = Array(7).fill({ start: '09:00', end: '17:00', break: 0 }); // 8h x 7 = 56h
  const w = T.week(days, { dailyLimit: 480, weeklyLimit: 2880 });
  assert.equal(w.overtime, 480);
});

test('leave, days off and public holidays worked', () => {
  const days = [
    { start: '09:00', end: '17:00', break: 0 },
    { type: 'leave' },
    { type: 'holiday', start: '10:00', end: '14:00', break: 0 },
    { type: 'off', start: '09:00', end: '17:00' }
  ];
  const w = T.week(days, { dailyLimit: 480, rate: 2, otMultiplier: 1.25, holidayMultiplier: 1.5 });
  assert.equal(w.regular, 480); assert.equal(w.holiday, 240); assert.equal(w.leave, 480); assert.equal(w.total, 720);
  assert.equal(w.pay, 16 + 12 + 16);
  assert.equal(w.rows[3].minutes, 0);
});

test('clock rounding and team summary', () => {
  assert.equal(T.clock(new Date(2027, 0, 1, 8, 58), 5), '09:00');
  assert.equal(T.clock(new Date(2027, 0, 1, 23, 59), 5), '00:00');
  const t = T.team({ Sara: { total: 600, overtime: 60, pay: 20.5 }, Ali: { total: 300, overtime: 0, pay: 10 } });
  assert.equal(t.rows[0].name, 'Ali'); assert.deepEqual(t.sum, { total: 900, overtime: 60, pay: 30.5 });
});
