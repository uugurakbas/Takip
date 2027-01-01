import { addHabit, counters, goals, nafile, removeHabit, restoreHabit, setGoal, setYearTarget, updateHabit } from './config.js';
import { h, num } from './dom.js';
import { dateKey } from './period.js';
import { parseBackup } from './store.js';

const field = (label, props) => h('label', { class: 'field' }, h('span', {}, label), h('input', props));
// value özniteliği kullanılır; yazılmakta olan değer yenilemede silinmez.
const input = (type, name, value, extra = {}) => {
  const el = { type, name, ...extra };
  if (type === 'number') Object.assign(el, { step: 1, required: extra.required ?? true });
  const node = field(extra.label, { ...el, label: null });
  if (value !== undefined) node.querySelector('input').setAttribute('value', value);
  return node;
};
const read = form => {
  const d = Object.fromEntries(new FormData(form));
  for (const k of ['points', 'per']) d[k] = d[k] === '' ? NaN : Number(d[k]);
  return d;
};

export function render(ctx) {
  const { store, notify } = ctx;
  const config = store.getConfig();
  const list = counters(config), prayers = nafile(config), goalList = goals(config);

  // Doğrulama hatasını gösterir; başarıda true döner.
  const change = (fn, message) => {
    try {
      const ok = store.updateConfig(fn);
      ctx.save(ok);
      if (ok && message) notify(message);
      return ok;
    } catch (e) { notify(e.message); return false; }
  };
  const remove = item => {
    if (confirm(`"${item.name}" silinsin mi? Geçmiş puanların kalır, Silinenler'den geri alabilirsin.`)) change(c => removeHabit(c, item.id), 'Silindi');
  };
  const goalInput = (label, value, set, key, required = false) => h('label', { class: 'row', 'data-key': key }, h('span', { class: 'row-name' }, label), (() => {
    const el = h('input', { type: 'number', inputmode: 'numeric', min: 1, step: 1, placeholder: 'Yok', 'data-live': true, value: value === null ? '' : String(value),
      onchange: e => {
        const raw = e.target.value, bad = e.target.validity.badInput || (required && raw === '');
        if (bad || !change(c => set(c, raw === '' ? null : Number(raw)), 'Hedef güncellendi')) { if (bad) notify('Geçerli bir sayı yaz.'); e.target.value = value ?? ''; }
      } });
    return el;
  })());

  const addForm = h('details', { class: 'editor add', 'data-key': 'add' }, h('summary', {}, 'Yeni alışkanlık ekle'),
    h('form', { onsubmit: e => {
      e.preventDefault();
      const form = e.target, data = read(form);
      if (change(c => addHabit(c, { ...data, target: data.target === '' ? null : Number(data.target) }), 'Eklendi, Bugün ekranında')) {
        form.reset();
        form.closest('details').open = false;
      }
    } },
      input('text', 'name', undefined, { label: 'Ad', required: true, maxlength: 40 }),
      input('text', 'unit', 'adet', { label: 'Birim', required: true, maxlength: 20 }),
      input('number', 'per', 1, { label: 'Kaç birimde', min: 1, inputmode: 'numeric' }),
      input('number', 'points', 1, { label: 'Kaç puan (eksi olabilir)' }),
      input('number', 'target', undefined, { label: 'Yıllık hedef puanı (isteğe bağlı)', min: 1, inputmode: 'numeric', required: false }),
      h('button', { class: 'primary' }, 'Ekle')));

  const editor = c => h('details', { class: 'editor', 'data-key': c.id },
    h('summary', {}, h('span', {}, c.name), h('span', { class: 'muted' }, `${num(c.per)} ${c.unit} = ${num(c.points)} puan`)),
    h('form', { onsubmit: e => {
      e.preventDefault();
      const form = e.target;
      if (change(cfg => updateHabit(cfg, c.id, read(form)), 'Kaydedildi')) form.closest('details').open = false;
    } },
      c.id.startsWith('ozel-') && [input('text', 'name', c.name, { label: 'Ad', required: true, maxlength: 40 }), input('text', 'unit', c.unit, { label: 'Birim', required: true, maxlength: 20 })],
      input('number', 'per', c.per, { label: `Kaç ${c.unit}`, min: 1, inputmode: 'numeric' }),
      input('number', 'points', c.points, { label: 'Kaç puan (eksi olabilir)' }),
      h('p', { class: 'muted' }, 'Yeni puan geçmiş kayıtlara da uygulanır.'),
      h('div', { class: 'actions' }, h('button', { class: 'primary' }, 'Kaydet'),
        h('button', { type: 'button', class: 'danger', onclick: () => remove(c) }, 'Sil'))));

  const send = async (text, name) => {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const backup = () => send(store.exportText(), `imanometre-yedek-${dateKey(new Date())}.json`);
  const damaged = store.damagedTexts();
  const restore = async e => {
    const el = e.target, file = el.files[0];
    if (!file) return;
    try {
      const next = parseBackup(await file.text());
      if (confirm(`Yedekte ${Object.keys(next.days).length} gün var. Mevcut kayıtların yerine geçecek. Devam edilsin mi?`)) {
        const ok = store.replaceAll(next);
        ctx.save(ok);
        if (ok) { ctx.reload(); notify('Yedek yüklendi'); }
      }
    } catch (err) { notify(err.message); }
    el.value = '';
  };

  const deleted = [...list, ...prayers].filter(x => x.hidden);
  const sum = goalList.filter(g => !g.hidden).reduce((s, g) => s + (g.target ?? 0), 0);

  return [
    h('h1', {}, 'Ayarlar'),
    h('section', {}, h('h2', {}, 'Alışkanlıklar'), addForm, list.filter(c => !c.hidden).map(editor)),
    h('section', {}, h('h2', {}, 'Nafile namazlar'), prayers.filter(n => !n.hidden).map(n => h('div', { class: 'row', 'data-key': n.id },
      h('span', { class: 'row-name' }, n.name), h('button', { type: 'button', class: 'danger', 'aria-label': `${n.name} sil`, onclick: () => remove(n) }, 'Sil')))),
    h('section', { hidden: deleted.length === 0 }, h('h2', {}, 'Silinenler'), deleted.map(x => h('div', { class: 'row', 'data-key': x.id },
      h('span', { class: 'row-name' }, x.name), h('button', { type: 'button', 'aria-label': `${x.name} geri al`, onclick: () => change(c => restoreHabit(c, x.id), 'Geri alındı') }, 'Geri al')))),
    h('section', { class: 'goals' }, h('h2', {}, 'Hedefler'),
      goalInput('Yıllık toplam hedef', config.yearTarget, setYearTarget, 'year', true),
      h('p', { class: 'muted', 'data-key': 'sum' }, `Kalemlerin toplamı ${num(sum)} puan. Kalemleri değiştirmek yıllık hedefi değiştirmez.`),
      goalList.filter(g => !g.hidden).map(g => goalInput(g.name, g.target, (c, v) => setGoal(c, g.id, v), g.id))),
    h('section', {}, h('h2', {}, 'Yedek'),
      h('p', { class: 'muted' }, 'Kayıtların yalnız bu telefonda durur. Uygulamayı silersen gider, arada bir yedek al.'),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'primary', onclick: backup }, 'Yedek al'),
        h('label', { class: 'file' }, 'Yedek yükle', h('input', { type: 'file', accept: '.json,application/json', onchange: restore }))),
      damaged.length > 0 && h('div', {},
        h('p', { class: 'muted' }, 'Açılamayan eski bir kayıt saklandı. Dosyayı alıp onarılması için kullanabilirsin.'),
        damaged.map((text, i) => h('button', { type: 'button', onclick: () => send(text, `imanometre-yedek-bozuk-${i + 1}.json`) }, 'Bozuk kaydı al')))),
  ];
}
