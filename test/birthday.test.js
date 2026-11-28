'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('../data');
const { buildRows } = require('../lib/calc');
const B = require('../public/birthday');

const rows = buildRows(data);
const find = (routeId, cabin) => rows.find((r) => r.routeId === routeId && r.cabin === cabin);

test('birthday: short SQ routes are excluded', () => {
  for (const id of ['SQ:BKK', 'SQ:DPS', 'SQ:KUL']) {
    const r = find(id, 'economy');
    assert.ok(r, `${id} row exists`);
    assert.equal(r.birthday.eligible, false, id);
  }
});

test('birthday: long SQ routes qualify, Hong Kong included', () => {
  assert.deepEqual(find('SQ:HKG', 'economy').birthday.legs, ['SIN–HKG']);
  assert.equal(find('SQ:JFK', 'premium').birthday.eligible, true);
});

test('birthday: partner-only trips never qualify', () => {
  const r = find('TK:LHR', 'economy');
  assert.equal(r.birthday.eligible, false);
  assert.match(r.birthday.reason, /Singapore Airlines/);
});

test('birthday: on a mixed trip only the SQ flight counts', () => {
  const r = rows.find((x) => x.mixed && x.carriers[0] === 'SQ' && x.carriers.includes('LX'));
  assert.ok(r);
  assert.deepEqual(r.birthday.legs, r.segments.filter((s) => s.carrier === 'SQ').map((s) => `${s.from}–${s.to}`));
});

test('birthday: short SQ flights away from Singapore (e.g. BCN–MAD) are under 3.5 h', () => {
  const c = B.cakeFor([{ from: 'BCN', to: 'MAD', carrier: 'SQ', distance: 300 }], data.birthday);
  assert.equal(c.eligible, false);
});

test('birthday: date window wraps the year and handles 29 Feb', () => {
  assert.equal(B.daysFromBirthday('2027-01-01', '12-31'), 1);
  assert.equal(B.daysFromBirthday('2027-03-15', '03-15'), 0);
  assert.equal(B.daysFromBirthday('2027-03-01', '02-29'), 1); // 28 Feb in 2027
  const chk = B.checkDates({ out: '2027-03-14', back: '2027-03-25', birthday: '03-15', today: '2027-03-10' }, data.birthday);
  assert.deepEqual(chk, { out: true, back: false, late: true });
});
