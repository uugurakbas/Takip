import { h, morphChildren } from './dom.js';
import { dateKey, rollover } from './period.js';
import { createStore } from './store.js';
import * as today from './view-today.js';
import * as status from './view-status.js';
import * as settings from './view-settings.js';

const VIEWS = { today: ['Bugün', today], status: ['Durum', status], settings: ['Ayarlar', settings] };
const main = document.querySelector('main'), nav = document.querySelector('nav'), toast = document.querySelector('#toast');

// localStorage erişimi kapalıysa bile uygulama açılır, yazmalar "Kaydedilemedi" uyarısı verir.
const storage = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const store = createStore(storage);

const now = dateKey(new Date());
let view = 'today', days = { today: now, key: now, statusKey: now }, statusType = 'day', timer;

function notify(message, { sticky = false } = {}) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.hidden = false;
  if (!sticky) timer = setTimeout(() => { toast.hidden = true; }, 3500);
}

function refresh() {
  morphChildren(main, VIEWS[view][1].render({
    store, notify,
    key: days.key,
    setKey: key => { days.key = key; refresh(); },
    status: { type: statusType, key: days.statusKey },
    setStatus: ({ type, key }) => { statusType = type; days.statusKey = key; refresh(); },
    save: ok => { refresh(); if (!ok) notify('Kaydedilemedi. Telefonda yer kalmamış olabilir.'); },
  }));
}

function show(next) {
  view = next;
  nav.replaceChildren(...Object.entries(VIEWS).map(([id, [name]]) =>
    h('button', { type: 'button', 'aria-current': id === view ? 'page' : null, onclick: () => show(id) }, name)));
  main.replaceChildren();
  refresh();
  scrollTo(0, 0);
}

document.addEventListener('visibilitychange', () => {
  const current = dateKey(new Date());
  if (document.visibilityState !== 'visible' || current === days.today) return;
  days = rollover(days, current);
  refresh();
});

show('today');
if (store.loadError) notify('Kayıtlar okunamadı. Ayarlar\'dan yedek yükleyebilirsin.', { sticky: true });
navigator.storage?.persist?.().catch(() => {});
navigator.serviceWorker?.register('./sw.js').catch(() => {});
