const HANDLERS = ['onclick', 'onchange', 'onsubmit'];
const nf = new Intl.NumberFormat('tr-TR');
export const num = n => nf.format(n);

// Metinler her zaman metin düğümü olur; kullanıcı girdisi HTML olarak yorumlanmaz.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (HANDLERS.includes(k) || k === 'value') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false).map(c => (c instanceof Node ? c : String(c))));
  return el;
}

// Var olan düğümleri koruyarak günceller: odak, açık bölümler ve süren dokunuşlar kaybolmaz.
export function morph(from, to) {
  for (const { name } of [...from.attributes]) if (!to.hasAttribute(name) && !(name === 'open' && from.tagName === 'DETAILS')) from.removeAttribute(name);
  for (const { name, value } of [...to.attributes]) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  for (const k of HANDLERS) from[k] = to[k];
  if (from.tagName === 'INPUT' && from.hasAttribute('data-live') && from.value !== to.value) from.value = to.value;
  morphChildren(from, [...to.childNodes]);
}

export function morphChildren(parent, next) {
  const key = n => n.dataset?.key;
  next.forEach((node, i) => {
    let old = parent.childNodes[i];
    if (key(node)) old = [...parent.childNodes].slice(i).find(n => key(n) === key(node));
    else if (old && key(old)) old = undefined;
    if (!old || old.nodeName !== node.nodeName) return parent.insertBefore(node, parent.childNodes[i] ?? null);
    if (old !== parent.childNodes[i]) parent.insertBefore(old, parent.childNodes[i]);
    if (node.nodeType === Node.TEXT_NODE) { if (old.data !== node.data) old.data = node.data; } else morph(old, node);
  });
  while (parent.childNodes.length > next.length) parent.lastChild.remove();
}

export const bar = (value, target, label) => {
  const pct = target > 0 ? Math.max(0, Math.min(100, (value / target) * 100)) : 0;
  return h('div', { class: 'bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct) },
    h('span', { style: `width:${pct}%` }));
};
