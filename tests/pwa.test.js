import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const assets = () => JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(read('sw.js'))[1].replaceAll("'", '"').replace(/,\s*\]/, ']'));

test('önbellekteki her dosya diskte var', () => {
  for (const a of assets()) assert.ok(a === './' || existsSync(new URL(a, root)), a);
});
test('her uygulama dosyası önbellekte', () => {
  const list = assets();
  for (const dir of ['js', 'css', 'icons']) for (const f of readdirSync(new URL(dir, root))) assert.ok(list.includes(`./${dir}/${f}`), f);
});
test('manifest ana ekrana uygun', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, './'); assert.equal(m.scope, './');
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});
// Dosyalar değişip sürüm değişmezse telefon eski sürümde kalır.
test('önbellek sürümü dosya içerikleriyle eşleşir', () => {
  const hash = createHash('sha256');
  for (const a of assets().filter(x => x !== './')) hash.update(a).update(readFileSync(new URL(a, root)).filter(b => b !== 13));
  const expected = hash.digest('hex').slice(0, 10);
  assert.equal(/const VERSION = '(\w+)'/.exec(read('sw.js'))?.[1], expected, `sw.js içinde VERSION '${expected}' olmalı`);
});
