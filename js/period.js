import { YEAR_TARGET } from './catalog.js';

const pad = n => String(n).padStart(2, '0');

export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Öğlen saati, yaz saati geçişlerinde gün kaymasını önler.
export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

function bounds(type, key, shift = 0) {
  const d = parseKey(key), y = d.getFullYear(), m = d.getMonth();
  const at = (...a) => dateKey(new Date(...a, 12));
  if (type === 'day') return [addDays(key, shift), addDays(key, shift + 1)];
  if (type === 'week') {
    const monday = addDays(key, -((d.getDay() + 6) % 7) + shift * 7);
    return [monday, addDays(monday, 7)];
  }
  if (type === 'month') return [at(y, m + shift, 1), at(y, m + shift + 1, 1)];
  return [at(y + shift, 0, 1), at(y + shift + 1, 0, 1)];
}

export function periodKeys(type, key) {
  const [start, end] = bounds(type, key), keys = [];
  for (let k = start; k < end; k = addDays(k, 1)) keys.push(k);
  return keys;
}

export const shiftPeriod = (type, key, n) => bounds(type, key, n)[0];

const daysInYear = y => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);

export const targetFor = (keys, yearTarget = YEAR_TARGET) =>
  Math.round(keys.reduce((sum, k) => sum + yearTarget / daysInYear(Number(k.slice(0, 4))), 0));

// Uygulama açıkken gün değiştiyse, "bugün"e bakan ekranları yeni güne taşır.
export const rollover = ({ today, key, statusKey }, now) => ({
  today: now,
  key: key === today ? now : key,
  statusKey: statusKey === today ? now : statusKey,
});
