import test from "node:test";
import assert from "node:assert/strict";
import { scoreDays } from "../js/score.js";
import { toggleAll, togglePart, toggleCemaat } from "../js/day-actions.js";

test('hepsi cemaati seçmez, ikinci dokunuş temizler', () => {
  const d = {}; toggleAll(d, 'ogle');
  assert.equal(scoreDays([d]).total, 12); assert.ok(!d.prayers.ogle.cemaat);
  toggleAll(d, 'ogle'); assert.equal(scoreDays([d]).total, 0);
});
test('cemaat farzı da seçer', () => { const d = {}; toggleCemaat(d, 'ogle'); assert.equal(scoreDays([d]).total, 12); });
test('farz kalkınca cemaat kalkar', () => {
  const d = {}; toggleCemaat(d, 'ogle'); togglePart(d, 'ogle', 'farz'); assert.equal(d.prayers.ogle.cemaat, false);
});
