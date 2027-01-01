import { PRAYERS } from './catalog.js';
import { counters, defaultConfig, goals } from './config.js';

const TESBIHAT = 2, NAFILE_REKAT = 5, CEMAAT = 3, RAMAZAN = 3, NAFILE_ORUC = 5;

export function prayerPoints(prayer, entry) {
  if (!entry) return { base: 0, extra: 0 };
  const rakats = prayer.parts.reduce((sum, p) => sum + (entry.parts?.includes(p.id) ? p.rakats : 0), 0);
  const base = rakats + (entry.tesbihat ? TESBIHAT : 0);
  return { base, extra: entry.cemaat ? base * (CEMAAT - 1) : 0 };
}

// Bölmeli sayaçlar dönem toplamı üzerinden yuvarlanır: 3 + 2 sayfa kitap 1 puandır.
export function scoreDays(days, config = defaultConfig()) {
  const items = Object.fromEntries(goals(config).map(g => [g.id, 0]));
  const amounts = {};
  for (const day of days) {
    if (!day) continue;
    for (const prayer of PRAYERS) {
      const { base, extra } = prayerPoints(prayer, day.prayers?.[prayer.id]);
      items.vakit += base;
      items.cemaat += extra;
    }
    for (const [id, rakats] of Object.entries(day.nafile ?? {})) items[id === 'teravih' ? 'teravih' : 'nafile'] += rakats * NAFILE_REKAT;
    if (day.oruc === 'ramazan') items.ramazan += RAMAZAN;
    if (day.oruc === 'nafile') items.nafileOruc += NAFILE_ORUC;
    for (const [id, n] of Object.entries(day.counts ?? {})) amounts[id] = (amounts[id] ?? 0) + n;
  }
  for (const c of counters(config)) items[c.id] = c.points * Math.floor((amounts[c.id] ?? 0) / c.per) || 0;
  return { total: Object.values(items).reduce((a, b) => a + b, 0), items };
}
