import test from "node:test";
import assert from "node:assert/strict";
import { dateKey, periodKeys, shiftPeriod, targetFor, rollover } from "../js/period.js";

test('gece yarısından sonra yerel gün', () => assert.equal(dateKey(new Date(2027, 0, 2, 0, 30)), '2027-01-02'));
test('hafta pazartesi başlar, yıl aşar', () => {
  const k = periodKeys('week', '2027-01-01');
  assert.equal(k[0], '2026-12-28'); assert.equal(k[6], '2027-01-03'); assert.equal(k.length, 7);
});
test('ay ve yıl uzunluğu', () => {
  assert.equal(periodKeys('month', '2027-02-10').length, 28);
  assert.equal(periodKeys('year', '2028-05-05').length, 366);
});
test('hedefler', () => {
  assert.equal(targetFor(periodKeys('day', '2027-01-01')), 68);
  assert.equal(targetFor(periodKeys('week', '2027-03-10')), 479);
  assert.equal(targetFor(periodKeys('month', '2027-01-01')), 2123);
  assert.equal(targetFor(periodKeys('year', '2027-01-01')), 25000);
  assert.equal(targetFor(periodKeys('year', '2028-01-01')), 25000);
  assert.equal(targetFor(periodKeys('year', '2027-01-01'), 30000), 30000);
});
test('31 Ocaktan sonraki ay Şubat', () => assert.equal(shiftPeriod('month', '2027-01-31', 1), '2027-02-01'));
test('uygulama ertesi gün açılınca bugün yeni güne geçer', () => {
  assert.deepEqual(rollover({ today: '2027-01-01', key: '2027-01-01', statusKey: '2027-01-01' }, '2027-01-02'),
    { today: '2027-01-02', key: '2027-01-02', statusKey: '2027-01-02' });
});
test('geçmiş gün açıksa yerinde kalır', () => {
  assert.equal(rollover({ today: '2027-01-05', key: '2027-01-03', statusKey: '2027-01-05' }, '2027-01-06').key, '2027-01-03');
});
