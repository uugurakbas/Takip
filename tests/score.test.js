import test from "node:test";
import assert from "node:assert/strict";
import { PRAYERS, GOALS } from "../js/catalog.js";
import { scoreDays } from "../js/score.js";

const full = id => ({ parts: PRAYERS.find(p => p.id === id).parts.map(x => x.id), tesbihat: true });
const fullDay = { prayers: Object.fromEntries(PRAYERS.map(p => [p.id, full(p.id)])) };
test('tam gün 50 puan', () => assert.equal(scoreDays([fullDay]).total, 50));
test('öğle yalnız farz 4', () => assert.equal(scoreDays([{ prayers: { ogle: { parts: ['farz'] } } }]).total, 4));
test('cemaat tüm vakti 3 ile çarpar', () => {
  const r = scoreDays([{ prayers: { ogle: { ...full('ogle'), cemaat: true } } }]);
  assert.equal(r.total, 36); assert.equal(r.items.vakit, 12); assert.equal(r.items.cemaat, 24);
});
test('teravih ve diğer nafile ayrı kalem', () => {
  const r = scoreDays([{ nafile: { teravih: 20, teheccud: 2 } }]);
  assert.equal(r.items.teravih, 100); assert.equal(r.items.nafile, 10);
});
test('oruçlar', () => assert.equal(scoreDays([{ oruc: 'ramazan' }, { oruc: 'nafile' }]).total, 8));
test('yuvarlama dönem toplamında', () => assert.equal(scoreDays([{ counts: { kitap: 3 } }, { counts: { kitap: 2 } }]).total, 1));
test('sosyal medya düşer, 9 dk düşmez', () => {
  assert.equal(scoreDays([{ counts: { sosyal: 30 } }]).total, -3);
  assert.equal(scoreDays([{ counts: { sosyal: 9 } }]).total, 0);
});
test('sayaç puanları', () => assert.equal(scoreDays([{ counts: { kuran: 1, meal: 2, hadis: 1, sadaka: 1, zikir: 1, yardim: 1, ezber: 1 } }]).total, 128));
test('boş gün 0', () => assert.equal(scoreDays([{}, undefined]).total, 0));
test('kalem hedefleri 24795', () => assert.equal(GOALS.reduce((s, g) => s + (g.target ?? 0), 0), 24795));
