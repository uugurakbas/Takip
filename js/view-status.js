import { goals } from './config.js';
import { bar, h, num } from './dom.js';
import { dateKey, parseKey, periodKeys, shiftPeriod, targetFor } from './period.js';
import { scoreDays } from './score.js';

const TYPES = [['day', 'Gün'], ['week', 'Hafta'], ['month', 'Ay'], ['year', 'Yıl']];
const fmt = options => new Intl.DateTimeFormat('tr-TR', options);
const full = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const short = fmt({ day: 'numeric', month: 'short' });
const month = fmt({ month: 'long', year: 'numeric' });

function title(type, keys) {
  const first = parseKey(keys[0]);
  if (type === 'day') return full.format(first);
  if (type === 'week') return `${short.format(first)} – ${short.format(parseKey(keys.at(-1)))}`;
  return type === 'month' ? month.format(first) : String(first.getFullYear());
}

export function render(ctx) {
  const { store, status, setStatus } = ctx;
  const { type, key } = status, config = store.getConfig(), today = dateKey(new Date());
  const keys = periodKeys(type, key);
  const { total, items } = scoreDays(keys.map(store.getDay), config);
  const target = targetFor(keys, config.yearTarget), left = target - total;
  const move = n => {
    const next = shiftPeriod(type, key, n);
    setStatus({ type, key: periodKeys(type, next).includes(today) ? today : next });
  };
  const year = type === 'year';
  const shown = goals(config).filter(g => items[g.id] !== 0 || (year && !g.hidden && g.target));
  const max = Math.max(1, ...shown.map(g => Math.abs(items[g.id])));

  return [
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'Dönem' }, TYPES.map(([t, name]) =>
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(t === type), onclick: () => setStatus({ type: t, key }) }, name))),
    h('header', { class: 'summary' },
      h('div', { class: 'pager' },
        h('button', { type: 'button', 'aria-label': 'Önceki dönem', onclick: () => move(-1) }, '‹'),
        h('h1', {}, title(type, keys)),
        h('button', { type: 'button', 'aria-label': 'Sonraki dönem', disabled: keys.at(-1) >= today, onclick: () => move(1) }, '›')),
      h('p', { class: 'score' }, h('strong', {}, num(total)), h('span', { class: 'muted' }, ` / ${num(target)} puan`)),
      bar(total, target, 'Dönem hedefi'),
      h('p', { class: 'split' }, h('span', {}, `%${num(Math.floor((total / target) * 100))}`),
        h('span', {}, left > 0 ? `${num(left)} puan kaldı` : 'Hedef tamam'))),
    h('section', {}, h('h2', {}, year ? 'Kalem hedefleri' : 'Puanlar nereden geldi'),
      shown.length ? shown.map(g => {
        const v = items[g.id];
        return h('div', { class: `item${v < 0 ? ' minus' : ''}`, 'data-key': g.id },
          h('div', { class: 'split' }, h('span', {}, g.name),
            h('span', { class: 'points' }, num(v), year && g.target ? h('span', { class: 'muted' }, ` / ${num(g.target)}`) : null)),
          year ? (g.target ? bar(v, g.target, g.name) : null) : bar(Math.abs(v), max, g.name));
      }) : h('p', { class: 'muted' }, 'Bu dönemde kayıt yok. Bugün sekmesinden işaretleyince burada görünür.')),
  ];
}
