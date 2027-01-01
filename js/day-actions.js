import { PRAYERS } from './catalog.js';

function entry(day, prayerId) {
  day.prayers ??= {};
  return day.prayers[prayerId] ??= { parts: [], tesbihat: false, cemaat: false };
}
const allParts = prayerId => PRAYERS.find(p => p.id === prayerId).parts.map(p => p.id);

export const isComplete = (prayerId, e) => Boolean(e?.tesbihat) && allParts(prayerId).every(id => e.parts.includes(id));

export function togglePart(day, prayerId, partId) {
  const e = entry(day, prayerId);
  e.parts = e.parts.includes(partId) ? e.parts.filter(id => id !== partId) : [...e.parts, partId];
  if (!e.parts.includes('farz')) e.cemaat = false;
}

export function toggleTesbihat(day, prayerId) {
  const e = entry(day, prayerId);
  e.tesbihat = !e.tesbihat;
}

export function toggleAll(day, prayerId) {
  const e = entry(day, prayerId);
  if (isComplete(prayerId, e)) Object.assign(e, { parts: [], tesbihat: false, cemaat: false });
  else Object.assign(e, { parts: allParts(prayerId), tesbihat: true });
}

// Cemaat yalnız farzla anlamlıdır, bu yüzden farzı da seçer.
export function toggleCemaat(day, prayerId) {
  const e = entry(day, prayerId);
  e.cemaat = !e.cemaat;
  if (e.cemaat && !e.parts.includes('farz')) e.parts = [...e.parts, 'farz'];
}
