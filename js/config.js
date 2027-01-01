import { COUNTERS, GOALS, NAFILE, YEAR_TARGET } from './catalog.js';

const MAX = 1_000_000;
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (list, id) => list.some(x => x.id === id);

export const defaultConfig = () => ({
  yearTarget: YEAR_TARGET, goalTargets: {}, counterPoints: {}, custom: [], hidden: [], nextId: 1,
});

export const counters = config => [...COUNTERS, ...config.custom].map(c => {
  const merged = { ...c, ...config.counterPoints[c.id] };
  return { ...merged, step: merged.per, hidden: config.hidden.includes(c.id) };
});

export const nafile = config => NAFILE.map(n => ({ ...n, hidden: config.hidden.includes(n.id) }));

export const goals = config =>
  [...GOALS, ...config.custom.map(c => ({ id: c.id, name: c.name, target: null }))].map(g => ({
    ...g,
    target: g.id in config.goalTargets ? config.goalTargets[g.id] : g.target,
    hidden: config.hidden.includes(g.id),
  }));

function checkInt(value, label, { min = 1 } = {}) {
  if (!Number.isInteger(value) || value < min || value > MAX) throw new Error(`${label} geçerli bir tam sayı olmalı.`);
  return value;
}
function checkPoints(value) {
  checkInt(value, 'Puan', { min: -MAX });
  if (value === 0) throw new Error('Puan sıfır olamaz.');
  return value;
}
function checkText(value, label, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > max) throw new Error(`${label} 1-${max} karakter olmalı.`);
  return text;
}
const checkFields = ({ name, unit, points, per }) => ({
  name: checkText(name, 'Ad', 40), unit: checkText(unit, 'Birim', 20),
  points: checkPoints(points), per: checkInt(per, 'Birim miktarı'),
});

export function addHabit(config, { target = null, ...fields }) {
  const clean = checkFields(fields);
  if (target !== null) checkInt(target, 'Hedef');
  const id = `ozel-${config.nextId++}`;
  config.custom.push({ id, ...clean });
  if (target !== null) config.goalTargets[id] = target;
  return id;
}

export function updateHabit(config, id, fields) {
  const current = counters(config).find(c => c.id === id);
  if (!current) throw new Error('Bu alışkanlık düzenlenemez.');
  const { name, unit, points, per } = checkFields({ ...current, ...fields });
  const custom = config.custom.find(c => c.id === id);
  if (custom) Object.assign(custom, { name, unit, points, per });
  else config.counterPoints[id] = { points, per };
}

const removable = (config, id) => has(COUNTERS, id) || has(NAFILE, id) || has(config.custom, id);

export function removeHabit(config, id) {
  if (!removable(config, id)) throw new Error('Bu kalem silinemez.');
  if (!config.hidden.includes(id)) config.hidden.push(id);
}

export function restoreHabit(config, id) {
  config.hidden = config.hidden.filter(x => x !== id);
}

export function setGoal(config, id, target) {
  if (!has(goals(config), id)) throw new Error('Kalem bulunamadı.');
  config.goalTargets[id] = target === null ? null : checkInt(target, 'Hedef');
}

export function setYearTarget(config, target) {
  config.yearTarget = checkInt(target, 'Yıllık hedef');
}

// Yedekten gelen ayarları doğrular; geçersizse hata atar.
export function normalizeConfig(raw) {
  const config = defaultConfig();
  if (raw === undefined) return config;
  if (!isObject(raw)) throw new Error('Ayarlar geçersiz.');
  const { custom = [], counterPoints = {}, goalTargets = {}, hidden = [], yearTarget = YEAR_TARGET, nextId = 1 } = raw;
  if (!Array.isArray(custom) || !Array.isArray(hidden) || !isObject(counterPoints) || !isObject(goalTargets)) throw new Error('Ayarlar geçersiz.');
  setYearTarget(config, yearTarget);
  config.nextId = checkInt(nextId, 'Sıra numarası');
  for (const c of custom) {
    const match = /^ozel-([1-9]\d{0,5})$/.exec(c?.id);
    if (!match || has(config.custom, c.id)) throw new Error('Alışkanlık kimliği geçersiz.');
    config.custom.push({ id: c.id, ...checkFields(c) });
    config.nextId = Math.max(config.nextId, Number(match[1]) + 1);
  }
  for (const c of COUNTERS) if (Object.hasOwn(counterPoints, c.id)) updateHabit(config, c.id, { points: counterPoints[c.id]?.points, per: counterPoints[c.id]?.per });
  for (const g of goals(config)) if (Object.hasOwn(goalTargets, g.id)) setGoal(config, g.id, goalTargets[g.id]);
  for (const id of hidden) if (removable(config, id)) removeHabit(config, id);
  return config;
}
