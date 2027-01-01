import { NAFILE, PRAYERS } from './catalog.js';
import { counters, defaultConfig, normalizeConfig } from './config.js';
import { dateKey, parseKey } from './period.js';

const KEY = 'imanometre.v1';
const damagedKey = i => `${KEY}.bozuk${i ? `-${i + 1}` : ''}`;
const MAX_COUNT = 100_000;
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export function cleanCount(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_COUNT) : 0;
}

function cleanCounts(raw, list) {
  const out = {};
  for (const { id } of list) {
    const n = isObject(raw) && Object.hasOwn(raw, id) ? cleanCount(raw[id]) : 0;
    if (n) out[id] = n;
  }
  return out;
}

function cleanDay(raw, config) {
  if (!isObject(raw)) throw new Error('Yedekteki bir gün geçersiz.');
  const prayers = {};
  for (const p of PRAYERS) {
    const e = raw.prayers?.[p.id];
    if (!isObject(e)) continue;
    const parts = p.parts.map(x => x.id).filter(id => Array.isArray(e.parts) && e.parts.includes(id));
    prayers[p.id] = { parts, tesbihat: e.tesbihat === true, cemaat: e.cemaat === true && parts.includes('farz') };
  }
  return {
    prayers,
    nafile: cleanCounts(raw.nafile, NAFILE),
    counts: cleanCounts(raw.counts, counters(config)),
    oruc: ['ramazan', 'nafile'].includes(raw.oruc) ? raw.oruc : null,
  };
}

export function parseBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('Dosya okunamadı.'); }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.days)) throw new Error('Bu bir İmanometre yedeği değil.');
  const config = normalizeConfig(raw.config);
  const days = {};
  for (const [key, day] of Object.entries(raw.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || dateKey(parseKey(key)) !== key) throw new Error(`Geçersiz tarih: ${key}`);
    days[key] = cleanDay(day, config);
  }
  return { version: 1, days, config };
}

export function createStore(storage) {
  let state = { version: 1, days: {}, config: defaultConfig() };
  let loadError = false, text = null, blocked = false;
  try {
    text = storage.getItem(KEY);
    if (text !== null) state = parseBackup(text);
  } catch {
    loadError = true;
    blocked = !rescue();
  }

  function damagedTexts() {
    const out = [];
    try { for (let t; (t = storage.getItem(damagedKey(out.length))) !== null;) out.push(t); } catch { /* okunamıyorsa liste eksik kalır */ }
    return out;
  }
  // Okunamayan kaydın kopyasını saklar; saklanamazsa asıl kaydın üzerine yazılmasına izin verilmez.
  function rescue() {
    if (text === null) return false;
    const kept = damagedTexts();
    if (kept.includes(text)) return true;
    try { storage.setItem(damagedKey(kept.length), text); return true; } catch { return false; }
  }

  function commit(next) {
    try { storage.setItem(KEY, JSON.stringify(next)); } catch { return false; }
    state = next;
    blocked = false;
    return true;
  }
  function change(fn) {
    const next = structuredClone(state);
    fn(next);
    if (blocked) return false;
    return commit(next);
  }

  return {
    loadError,
    damagedTexts,
    getDay: key => structuredClone(state.days[key] ?? {}),
    updateDay: (key, fn) => change(s => fn(s.days[key] ??= {})),
    getConfig: () => structuredClone(state.config),
    updateConfig: fn => change(s => fn(s.config)),
    exportText: () => JSON.stringify(state),
    replaceAll: next => commit(structuredClone(next)),
  };
}
