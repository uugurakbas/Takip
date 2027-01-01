import { PRAYERS } from './catalog.js';
import { counters, nafile } from './config.js';
import { isComplete, toggleAll, toggleCemaat, togglePart, toggleTesbihat } from './day-actions.js';
import { bar, h, num } from './dom.js';
import { addDays, dateKey, parseKey, targetFor } from './period.js';
import { prayerPoints, scoreDays } from './score.js';
import { cleanCount } from './store.js';

const dayName = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' });
const dayDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

const chip = (label, on, onclick, cls = '') =>
  h('button', { type: 'button', class: `chip ${cls}`, 'aria-pressed': String(Boolean(on)), onclick }, label);

function stepper(name, detail, value, { dec, inc, set }) {
  return h('div', { class: 'row', 'data-key': name },
    h('div', { class: 'row-text' }, h('span', { class: 'row-name' }, name), h('span', { class: 'muted' }, detail)),
    h('div', { class: 'stepper' },
      h('button', { type: 'button', 'aria-label': `${name} azalt`, disabled: value === 0, onclick: dec }, '−'),
      h('input', { type: 'number', inputmode: 'numeric', min: 0, 'aria-label': name, 'data-live': true, value: String(value), onchange: e => set(cleanCount(e.target.value)) }),
      h('button', { type: 'button', 'aria-label': `${name} artır`, onclick: inc }, '+')));
}

export function render(ctx) {
  const { store, key, setKey } = ctx;
  const config = store.getConfig(), day = store.getDay(key), today = dateKey(new Date());
  const total = scoreDays([day], config).total, target = targetFor([key], config.yearTarget);
  const save = fn => ctx.save(store.updateDay(key, fn));
  const setIn = (group, id, next) => save(d => {
    d[group] ??= {};
    const n = cleanCount(next(d[group][id] ?? 0));
    if (n) d[group][id] = n; else delete d[group][id];
  });
  const steppers = (group, id, inc, dec) => ({
    inc: () => setIn(group, id, inc), dec: () => setIn(group, id, dec), set: n => setIn(group, id, () => n),
  });
  const label = key === today ? 'Bugün' : key === addDays(today, -1) ? 'Dün' : dayName.format(parseKey(key));

  return [
    h('header', { class: 'summary' },
      h('div', { class: 'pager' },
        h('button', { type: 'button', 'aria-label': 'Önceki gün', onclick: () => setKey(addDays(key, -1)) }, '‹'),
        h('div', {}, h('h1', {}, label), h('p', { class: 'muted' }, dayDate.format(parseKey(key)))),
        h('button', { type: 'button', 'aria-label': 'Sonraki gün', disabled: key >= today, onclick: () => setKey(addDays(key, 1)) }, '›')),
      h('p', { class: 'score' }, h('strong', {}, num(total)), h('span', { class: 'muted' }, ` / ${num(target)} puan`)),
      bar(total, target, 'Günün hedefi'),
      key !== today && h('button', { type: 'button', class: 'link', onclick: () => setKey(today) }, 'Bugüne dön')),

    h('section', { class: 'prayers' }, h('h2', {}, 'Vakit namazları'), PRAYERS.map(p => {
      const e = day.prayers?.[p.id], { base, extra } = prayerPoints(p, e);
      return h('div', { class: 'prayer', 'data-key': p.id },
        h('div', { class: 'prayer-head' },
          h('h3', {}, p.name), h('span', { class: 'points' }, base + extra ? `+${num(base + extra)}` : ''),
          chip('Hepsi', isComplete(p.id, e), () => save(d => toggleAll(d, p.id)), 'all')),
        h('div', { class: 'chips' },
          p.parts.map(x => chip(`${x.rakats} ${x.name}`, e?.parts.includes(x.id), () => save(d => togglePart(d, p.id, x.id)))),
          chip('Tesbihat', e?.tesbihat, () => save(d => toggleTesbihat(d, p.id))),
          chip('Cemaat ×3', e?.cemaat, () => save(d => toggleCemaat(d, p.id)), 'cemaat')));
    })),

    h('section', {}, h('h2', {}, 'Oruç'), h('div', { class: 'segmented', role: 'group', 'aria-label': 'Oruç' },
      [[null, 'Yok'], ['ramazan', 'Ramazan'], ['nafile', 'Nafile']].map(([v, text]) =>
        chip(text, (day.oruc ?? null) === v, () => save(d => { d.oruc = v; }))))),

    h('section', {}, h('h2', {}, 'Günün diğerleri'), counters(config).filter(c => !c.hidden).map(c =>
      stepper(c.name, `${num(c.per)} ${c.unit} = ${num(c.points)} puan`, day.counts?.[c.id] ?? 0,
        steppers('counts', c.id, n => n + c.step, n => n - c.step)))),

    h('section', {}, h('h2', {}, 'Nafile namazlar'), h('p', { class: 'muted' }, 'Her rekat 5 puan'), nafile(config).filter(n => !n.hidden).map(n =>
      stepper(n.name, 'rekat', day.nafile?.[n.id] ?? 0,
        steppers('nafile', n.id, r => (r === 0 ? n.defaultRakats : r + 2), r => r - 2)))),
  ];
}
