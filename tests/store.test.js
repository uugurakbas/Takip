import test from "node:test";
import assert from "node:assert/strict";
import { cleanCount, parseBackup, createStore } from "../js/store.js";
import { addHabit, setYearTarget } from "../js/config.js";

const mem = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });
test('kayıt yeniden açılışta durur', () => {
  const s = mem(); createStore(s).updateDay('2027-01-01', d => { d.oruc = 'nafile'; });
  assert.equal(createStore(s).getDay('2027-01-01').oruc, 'nafile');
});
test('sayaç temizliği', () => assert.deepEqual(['', -3, 2.7, 'abc', '12'].map(cleanCount), [0, 0, 2, 0, 12]));
test('geçersiz yedek reddedilir', () => {
  for (const t of ['x', 'null', '{}', '{"version":2,"days":{}}', '{"version":1,"days":[]}', '{"version":1,"days":{"2027-02-31":{}}}'])
    assert.throws(() => parseBackup(t), Error);
});
test('yedek gidiş dönüş', () => {
  const s = createStore(mem()); s.updateDay('2027-01-01', d => { d.counts = { kuran: 5 }; });
  assert.equal(parseBackup(s.exportText()).days['2027-01-01'].counts.kuran, 5);
});
test('özel alışkanlık ve hedef yedekte korunur', () => {
  const s = createStore(mem()); let id;
  s.updateConfig(c => { id = addHabit(c, { name: 'Dua', unit: 'adet', points: 2, per: 1 }); setYearTarget(c, 30000); });
  s.updateDay('2027-01-01', d => { d.counts = { [id]: 3 }; });
  const b = parseBackup(s.exportText());
  assert.equal(b.config.yearTarget, 30000); assert.equal(b.days['2027-01-01'].counts[id], 3);
});
test('bozuk kayıt ayrı anahtarda korunur', () => {
  const s = mem({ 'imanometre.v1': '{bozuk' });
  assert.equal(createStore(s).loadError, true); assert.equal(s.d['imanometre.v1.bozuk'], '{bozuk');
});
test('yazma hatası false döner, değişiklik geri alınır', () => {
  const s = mem(); s.setItem = () => { throw new Error('dolu'); };
  const st = createStore(s);
  assert.equal(st.updateDay('2027-01-01', d => { d.oruc = 'nafile'; }), false);
  assert.equal(st.getDay('2027-01-01').oruc ?? null, null);
});
test('bozuk ayarlı yedek reddedilir', () => {
  for (const config of [[], { yearTarget: -1 }, { custom: [{ id: 'ozel-1', name: '', unit: 'adet', points: 1, per: 1 }] }, { custom: [{ id: 'kuran', name: 'A', unit: 'adet', points: 1, per: 1 }] }])
    assert.throws(() => parseBackup(JSON.stringify({ version: 1, days: {}, config })), Error);
});
test('yedekteki bilinmeyen kalem ve hatalı sayı temizlenir', () => {
  const day = { counts: { kuran: -4, hadis: 2.9, yok: 5 }, nafile: { yok: 2, duha: 4 }, oruc: 'x', prayers: { ogle: { parts: ['farz', 'farz', 'yok'], cemaat: true }, yok: {} } };
  assert.deepEqual(parseBackup(JSON.stringify({ version: 1, days: { '2027-01-01': day } })).days['2027-01-01'],
    { prayers: { ogle: { parts: ['farz'], tesbihat: false, cemaat: true } }, nafile: { duha: 4 }, counts: { hadis: 2 }, oruc: null });
});
test('getDay kopya döner', () => {
  const s = createStore(mem()); s.getDay('2027-01-01').oruc = 'nafile';
  assert.equal(s.getDay('2027-01-01').oruc ?? null, null);
});
test('bozuk kayıt kopyalanamıyorsa üzerine yazılmaz', () => {
  const s = mem({ 'imanometre.v1': '{bozuk' }), set = s.setItem;
  s.setItem = function (k, v) { if (k.includes('.bozuk')) throw new Error('dolu'); set.call(this, k, v); };
  const st = createStore(s);
  assert.equal(st.updateDay('2027-01-01', d => { d.oruc = 'nafile'; }), false);
  assert.equal(s.d['imanometre.v1'], '{bozuk');
  assert.equal(st.replaceAll(parseBackup('{"version":1,"days":{}}')), true, 'onaylı yedek yükleme yine çalışır');
});
test('okuma hatasında normal yazma durur', () => {
  const s = mem({ 'imanometre.v1': 'eski' }); s.getItem = () => { throw new Error('okunamadı'); };
  const st = createStore(s);
  assert.equal(st.loadError, true); assert.equal(st.updateDay('2027-01-01', d => { d.oruc = 'nafile'; }), false);
  assert.equal(s.d['imanometre.v1'], 'eski');
});
test('bozuk kopya sonraki açılışta da alınabilir ve ikinci bozulma onu ezmez', () => {
  const s = mem({ 'imanometre.v1': '{ilk' });
  createStore(s).updateDay('2027-01-01', d => { d.oruc = 'nafile'; });
  assert.deepEqual(createStore(s).damagedTexts(), ['{ilk']);
  s.d['imanometre.v1'] = '{ikinci';
  assert.deepEqual(createStore(s).damagedTexts(), ['{ilk', '{ikinci']);
  assert.deepEqual(createStore(s).damagedTexts(), ['{ilk', '{ikinci']);
});
