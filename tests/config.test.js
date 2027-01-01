import test from "node:test";
import assert from "node:assert/strict";
import { scoreDays } from "../js/score.js";
import { defaultConfig, addHabit, updateHabit, removeHabit, restoreHabit, setGoal, setYearTarget, counters, goals } from "../js/config.js";

test('eklenen alışkanlık puanlanır', () => {
  const c = defaultConfig(); const id = addHabit(c, { name: 'Dua', unit: 'adet', points: 2, per: 1, target: 100 });
  assert.equal(scoreDays([{ counts: { [id]: 3 } }], c).total, 6);
  assert.equal(goals(c).find(g => g.id === id).target, 100);
});
test('silinen gizlenir, geçmiş puan kalır, geri alınır', () => {
  const c = defaultConfig(); removeHabit(c, 'hadis');
  assert.equal(counters(c).find(x => x.id === 'hadis').hidden, true);
  assert.equal(scoreDays([{ counts: { hadis: 4 } }], c).total, 4);
  restoreHabit(c, 'hadis'); assert.ok(!counters(c).find(x => x.id === 'hadis').hidden);
});
test('hazır sayaç puanı değişir', () => {
  const c = defaultConfig(); updateHabit(c, 'hadis', { points: 2 });
  assert.equal(scoreDays([{ counts: { hadis: 4 } }], c).total, 8);
});
test('hedefler bağımsız değişir', () => {
  const c = defaultConfig(); setYearTarget(c, 30000); setGoal(c, 'kuran', 1500);
  assert.equal(c.yearTarget, 30000); assert.equal(goals(c).find(g => g.id === 'kuran').target, 1500);
});
test('geçersiz girişler reddedilir', () => {
  const c = defaultConfig();
  assert.throws(() => addHabit(c, { name: ' ', unit: 'adet', points: 1, per: 1 }));
  assert.throws(() => addHabit(c, { name: 'Dua', unit: 'adet', points: 1, per: 0 }));
  assert.throws(() => setYearTarget(c, 0)); assert.throws(() => removeHabit(c, 'sabah'));
});
test('özel kimlik silinse de yeniden kullanılmaz', () => {
  const c = defaultConfig(); const f = { name: 'A', unit: 'adet', points: 1, per: 1 };
  const a = addHabit(c, f); removeHabit(c, a);
  assert.notEqual(addHabit(c, f), a);
});
test('geçersiz düzenleme alışkanlığı değiştirmez', () => {
  const c = defaultConfig();
  assert.throws(() => updateHabit(c, 'hadis', { points: 0 }));
  assert.throws(() => updateHabit(c, 'yok', { points: 1 }));
  assert.equal(counters(c).find(x => x.id === 'hadis').points, 1);
});
