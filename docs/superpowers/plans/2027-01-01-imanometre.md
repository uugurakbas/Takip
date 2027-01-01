# İmanometre Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iPhone ana ekranından çalışan, ibadetleri puanlayan alışkanlıkları ve hedefi (başlangıçta 25.000) düzenlenebilen, gün/hafta/ay/yıl durumunu gösteren çevrimdışı PWA.

**Architecture:** Saf hesap modülleri (katalog, puan, dönem) arayüzden ayrıdır ve Node ile test edilir. Durum tek bir JSON nesnesi olarak localStorage'da tutulur. Arayüz bu modülleri çağıran ES modülleridir; service worker dosyaları önbelleğe alır.

**Tech Stack:** HTML, CSS, JavaScript ES modülleri, `node --test` (Node 22), GitHub Pages.

**Spec:** `docs/superpowers/specs/2027-01-01-imanometre-design.md`

## Global Constraints

- Çalışma zamanı bağımlılığı ve derleme adımı yok. `package.json` yalnızca `"type": "module"` ve `"test": "node --test"` içerir.
- Varsayılan yıllık hedef tam 25000, varsayılan kalem hedefleri toplamı 24795; ikisi de kullanıcı tarafından değiştirilebilir.
- Arayüz metinleri Türkçe; sayılar `tr-TR` biçiminde.
- Tüm URL'ler göreli (`./`), çünkü Pages alt yolda yayınlar.
- Tarih anahtarı yerel saatle `YYYY-MM-DD`; hafta pazartesi başlar.
- Kişisel kayıt veya yedek depoya girmez: `.gitignore` içinde `imanometre-yedek-*.json`.
- Dokunma hedefleri en az 44px, giriş yazısı en az 16px (iOS yakınlaştırmasın), güvenli alan boşlukları, açık/koyu tema.

## Review Focus

1. Gece 00:00-03:00 arası kayıt: UTC yüzünden önceki güne yazılmamalı (Task 2).
2. Uygulama arka planda kalıp ertesi gün açılırsa "Bugün" yeni güne geçmeli (Task 4).
3. Bozuk kayıt veya yedek: uygulama çökmemeli, mevcut veri ezilmemeli (Task 3).
4. Boş, negatif veya ondalıklı sayaç girişi: 0 veya aşağı yuvarlanmış tam sayı olmalı (Task 3).
5. Depolama yazma hatası: kullanıcı kaydedildi sanmamalı, uyarı görmeli (Task 3, 4).

## Veri modeli

```js
// State
{ version: 1, days: { "2027-01-01": Day }, config: Config }
// Config (kullanıcının değişiklikleri; varsayılanlar katalogda)
{ yearTarget: 25000,
  goalTargets: { kuran: 1500 },                 // kalem hedefi, puan
  counterPoints: { hadis: { points: 2, per: 1 } },
  custom: [{ id: "ozel-1", name: "Dua", unit: "adet", step: 1, points: 2, per: 1 }],
  hidden: ["hacet"] }
// Day (tüm alanlar isteğe bağlı)
{ prayers: { ogle: { parts: ["ilkSunnet","farz","sonSunnet"], tesbihat: true, cemaat: false } },
  nafile: { teheccud: 2 },            // rekat
  oruc: "ramazan" | "nafile" | null,
  counts: { kuran: 5, sosyal: 30 } }  // ham miktar: sayfa, adet, dakika
```

---

### Task 1: Depo, katalog ve puan hesabı

**Files:** Create `.gitignore`, `package.json`, `js/catalog.js`, `js/score.js`; Test `tests/score.test.js`

**Interfaces (Produces):**
- `catalog.js`: `YEAR_TARGET = 25000`; `PRAYERS: {id, name, parts: {id, name, rakats}[]}[]`; `NAFILE: {id, name, defaultRakats}[]`; `COUNTERS: {id, name, unit, step, points, per}[]`; `GOALS: {id, name, target: number|null}[]`
- `score.js`: `scoreDays(days: Day[]) -> { total: number, items: Record<goalId, number> }`

Sabitler:
- Vakit kimlikleri `sabah, ogle, ikindi, aksam, yatsi`; parçalar ve rekatlar spec'teki gibi; parça kimlikleri `ilkSunnet, farz, sonSunnet, vitir` (sabahın sünneti `ilkSunnet`, akşamınki `sonSunnet`).
- Nafile kimlikleri ve varsayılan rekat: `teheccud 2, israk 2, duha 2, evvabin 6, teravih 20, tahiyyetulMescid 2, hacet 2, istihare 2, tovbe 2`.
- Sayaçlar (`points`/`per`/`step`): `kuran 1/1/1, kitap 1/5/5, meal 1/2/2, hadis 1/1/1, sadaka 5/1/1, sosyal -1/10/10, zikir 20/1/1, yardim 50/1/1, ezber 50/1/1`.
- GOALS: `vakit 18250, cemaat 2080, teravih 1500, kuran 1208, nafile 520, kitap 400, sadaka 260, zikir 240, yardim 100, ezber 100, ramazan 87, nafileOruc 50, hadis null, meal null, sosyal null`.

- [ ] **Step 1:** `imanometre` içinde kendi deposunu aç: `git init -b main`. Üst klasör de bir git deposudur; ona hiçbir şey ekleme.
- [ ] **Step 2: Başarısız testleri yaz**

```js
const full = id => ({ parts: PRAYERS.find(p => p.id === id).parts.map(x => x.id), tesbihat: true });
const fullDay = { prayers: Object.fromEntries(PRAYERS.map(p => [p.id, full(p.id)])) };
test('tam gün 50 puan', () => assert.equal(scoreDays([fullDay]).total, 50));
test('öğle yalnız farz 4', () => assert.equal(scoreDays([{ prayers: { ogle: { parts: ['farz'] } } }]).total, 4));
test('cemaat tüm vakti 3 ile çarpar', () => {
  const r = scoreDays([{ prayers: { ogle: { ...full('ogle'), cemaat: true } } }]);
  assert.equal(r.total, 36); assert.equal(r.items.vakit, 12); assert.equal(r.items.cemaat, 24);
});
test('teravih ve diğer nafile ayrı kalem', () => {
  const r = scoreDays([{ nafile: { teravih: 20, teheccud: 2 } }]);
  assert.equal(r.items.teravih, 100); assert.equal(r.items.nafile, 10);
});
test('oruçlar', () => assert.equal(scoreDays([{ oruc: 'ramazan' }, { oruc: 'nafile' }]).total, 8));
test('yuvarlama dönem toplamında', () => assert.equal(scoreDays([{ counts: { kitap: 3 } }, { counts: { kitap: 2 } }]).total, 1));
test('sosyal medya düşer, 9 dk düşmez', () => {
  assert.equal(scoreDays([{ counts: { sosyal: 30 } }]).total, -3);
  assert.equal(scoreDays([{ counts: { sosyal: 9 } }]).total, 0);
});
test('sayaç puanları', () => assert.equal(scoreDays([{ counts: { kuran: 1, meal: 2, hadis: 1, sadaka: 1, zikir: 1, yardim: 1, ezber: 1 } }]).total, 128));
test('boş gün 0', () => assert.equal(scoreDays([{}, undefined]).total, 0));
test('kalem hedefleri 24795', () => assert.equal(GOALS.reduce((s, g) => s + (g.target ?? 0), 0), 24795));
```

- [ ] **Step 3:** `node --test`; beklenen: modül bulunamadı hatası.
- [ ] **Step 4:** Modülleri uygula. Sayaç puanı `points * Math.floor(toplam / per)`; `-0` yerine `0` dön.
- [ ] **Step 5:** `node --test`; beklenen: hepsi geçer. Spec ve planla birlikte commit: `feat: add scoring engine`.

### Task 1b: Özelleştirme

**Files:** Create `js/config.js`; Modify `js/score.js`; Test `tests/config.test.js`

**Interfaces (Produces):**
- `defaultConfig() -> Config`; `counters(config) -> Counter[]` ve `goals(config) -> Goal[]` (hazır + özel, gizliler `hidden: true` ile); `nafile(config)` aynı biçimde
- `addHabit(config, {name, unit, points, per, target}) -> id`; `updateHabit(config, id, alanlar)`; `removeHabit(config, id)`; `restoreHabit(config, id)`; `setGoal(config, id, target|null)`; `setYearTarget(config, n)`. Hepsi yerinde değiştirir, geçersiz girişte Türkçe `Error` atar.
- `scoreDays(days, config = defaultConfig())`

Kurallar: ad boş olamaz; `per` ve yıllık hedef pozitif tam sayı, `points` sıfırdan farklı tam sayıdır; `step = per`. Özel kimlik `ozel-N`, bir daha kullanılmaz. Beş vakit ve oruç silinemez.

- [ ] **Step 1: Başarısız testleri yaz**

```js
test('eklenen alışkanlık puanlanır', () => {
  const c = defaultConfig(); const id = addHabit(c, { name: 'Dua', unit: 'adet', points: 2, per: 1, target: 100 });
  assert.equal(scoreDays([{ counts: { [id]: 3 } }], c).total, 6);
  assert.equal(goals(c).find(g => g.id === id).target, 100);
});
test('silinen gizlenir, geçmiş puan kalır, geri alınır', () => {
  const c = defaultConfig(); removeHabit(c, 'hadis');
  assert.equal(counters(c).find(x => x.id === 'hadis').hidden, true);
  assert.equal(scoreDays([{ counts: { hadis: 4 } }], c).total, 4);
  restoreHabit(c, 'hadis'); assert.ok(!counters(c).find(x => x.id === 'hadis').hidden);
});
test('hazır sayaç puanı değişir', () => {
  const c = defaultConfig(); updateHabit(c, 'hadis', { points: 2 });
  assert.equal(scoreDays([{ counts: { hadis: 4 } }], c).total, 8);
});
test('hedefler bağımsız değişir', () => {
  const c = defaultConfig(); setYearTarget(c, 30000); setGoal(c, 'kuran', 1500);
  assert.equal(c.yearTarget, 30000); assert.equal(goals(c).find(g => g.id === 'kuran').target, 1500);
});
test('geçersiz girişler reddedilir', () => {
  const c = defaultConfig();
  assert.throws(() => addHabit(c, { name: ' ', unit: 'adet', points: 1, per: 1 }));
  assert.throws(() => addHabit(c, { name: 'Dua', unit: 'adet', points: 1, per: 0 }));
  assert.throws(() => setYearTarget(c, 0)); assert.throws(() => removeHabit(c, 'sabah'));
});
```

- [ ] **Step 2:** `node --test`; beklenen: yeni testler başarısız. Uygula; beklenen: hepsi geçer. Commit: `feat: add custom habits and goals`.

### Task 2: Dönemler ve hedefler

**Files:** Create `js/period.js`; Test `tests/period.test.js`

**Interfaces:**
- Consumes: `YEAR_TARGET`
- Produces: `dateKey(date: Date) -> string`; `parseKey(key) -> Date` (yerel öğlen 12:00); `addDays(key, n) -> string`; `periodKeys(type: 'day'|'week'|'month'|'year', key) -> string[]`; `shiftPeriod(type, key, n) -> string` (dönemin ilk gününü döner); `targetFor(keys: string[], yearTarget = YEAR_TARGET) -> number` (her gün için `yearTarget / o yılın gün sayısı`, toplam en yakına yuvarlanır)

- [ ] **Step 1: Başarısız testleri yaz**

```js
test('gece yarısından sonra yerel gün', () => assert.equal(dateKey(new Date(2027, 0, 2, 0, 30)), '2027-01-02'));
test('hafta pazartesi başlar, yıl aşar', () => {
  const k = periodKeys('week', '2027-01-01');
  assert.equal(k[0], '2026-12-28'); assert.equal(k[6], '2027-01-03'); assert.equal(k.length, 7);
});
test('ay ve yıl uzunluğu', () => {
  assert.equal(periodKeys('month', '2027-02-10').length, 28);
  assert.equal(periodKeys('year', '2028-05-05').length, 366);
});
test('hedefler', () => {
  assert.equal(targetFor(periodKeys('day', '2027-01-01')), 68);
  assert.equal(targetFor(periodKeys('week', '2027-03-10')), 479);
  assert.equal(targetFor(periodKeys('month', '2027-01-01')), 2123);
  assert.equal(targetFor(periodKeys('year', '2027-01-01')), 25000);
  assert.equal(targetFor(periodKeys('year', '2028-01-01')), 25000);
  assert.equal(targetFor(periodKeys('year', '2027-01-01'), 30000), 30000);
});
test('31 Ocaktan sonraki ay Şubat', () => assert.equal(shiftPeriod('month', '2027-01-31', 1), '2027-02-01'));
```

- [ ] **Step 2:** `node --test`; beklenen: yeni testler başarısız.
- [ ] **Step 3:** Uygula; `toISOString` kullanma.
- [ ] **Step 4:** `TZ=Europe/Istanbul node --test` ve `TZ=America/New_York node --test`; beklenen: hepsi geçer. Commit: `feat: add periods and targets`.

### Task 3: Kayıt ve yedek

**Files:** Create `js/store.js`; Test `tests/store.test.js`

**Interfaces (Produces):**
- `cleanCount(value) -> number`
- `parseBackup(text: string) -> State` (geçersizse Türkçe mesajlı `Error`)
- `createStore(storage) -> { getDay(key): Day, updateDay(key, fn: (day) => void): boolean, getConfig(): Config, updateConfig(fn: (config) => void): boolean, exportText(): string, replaceAll(state): boolean, loadError: boolean }`; kayıt anahtarı `imanometre.v1`. Yazma başarısızsa bellek eski hâline döner ve `false` gelir.

`parseBackup`: `version === 1`, `days` düz nesne ve tüm anahtarlar geçerli tarih olmalı. `config` yoksa varsayılan kullanılır, varsa Task 1b kurallarıyla doğrulanır. Katalogda ve `config.custom` içinde olmayan kalem kimlikleri atılır, sayılar `cleanCount` ile temizlenir.

- [ ] **Step 1: Başarısız testleri yaz**

```js
const mem = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });
test('kayıt yeniden açılışta durur', () => {
  const s = mem(); createStore(s).updateDay('2027-01-01', d => { d.oruc = 'nafile'; });
  assert.equal(createStore(s).getDay('2027-01-01').oruc, 'nafile');
});
test('sayaç temizliği', () => assert.deepEqual(['', -3, 2.7, 'abc', '12'].map(cleanCount), [0, 0, 2, 0, 12]));
test('geçersiz yedek reddedilir', () => {
  for (const t of ['x', 'null', '{}', '{"version":2,"days":{}}', '{"version":1,"days":[]}', '{"version":1,"days":{"2027-02-31":{}}}'])
    assert.throws(() => parseBackup(t), Error);
});
test('yedek gidiş dönüş', () => {
  const s = createStore(mem()); s.updateDay('2027-01-01', d => { d.counts = { kuran: 5 }; });
  assert.equal(parseBackup(s.exportText()).days['2027-01-01'].counts.kuran, 5);
});
test('özel alışkanlık ve hedef yedekte korunur', () => {
  const s = createStore(mem()); let id;
  s.updateConfig(c => { id = addHabit(c, { name: 'Dua', unit: 'adet', points: 2, per: 1 }); setYearTarget(c, 30000); });
  s.updateDay('2027-01-01', d => { d.counts = { [id]: 3 }; });
  const b = parseBackup(s.exportText());
  assert.equal(b.config.yearTarget, 30000); assert.equal(b.days['2027-01-01'].counts[id], 3);
});
test('bozuk kayıt ayrı anahtarda korunur', () => {
  const s = mem({ 'imanometre.v1': '{bozuk' });
  assert.equal(createStore(s).loadError, true); assert.equal(s.d['imanometre.v1.bozuk'], '{bozuk');
});
test('yazma hatası false döner, değişiklik geri alınır', () => {
  const s = mem(); s.setItem = () => { throw new Error('dolu'); };
  const st = createStore(s);
  assert.equal(st.updateDay('2027-01-01', d => { d.oruc = 'nafile'; }), false);
  assert.equal(st.getDay('2027-01-01').oruc ?? null, null);
});
```

- [ ] **Step 2:** `node --test`; beklenen: yeni testler başarısız.
- [ ] **Step 3:** Uygula; `getDay` kopya döner.
- [ ] **Step 4:** `node --test`; beklenen: hepsi geçer. Commit: `feat: add storage and backup`.

### Task 4: Ekranlar

**Files:** Create `index.html`, `css/app.css`, `js/app.js` (sekme ve yenileme), `js/view-today.js`, `js/view-status.js`, `js/view-settings.js`, `js/day-actions.js`; Test `tests/day-actions.test.js`

**Interfaces:**
- Consumes: Task 1-3 çıktıları
- Produces: `day-actions.js`: `togglePart(day, prayerId, partId)`, `toggleAll(day, prayerId)`, `toggleTesbihat(day, prayerId)`, `toggleCemaat(day, prayerId)`; hepsi `day`'i yerinde değiştirir. Görünümler: `render(root: HTMLElement, ctx: {store, key, setKey, refresh, notify})`

- [ ] **Step 1: Başarısız testleri yaz**

```js
test('hepsi cemaati seçmez, ikinci dokunuş temizler', () => {
  const d = {}; toggleAll(d, 'ogle');
  assert.equal(scoreDays([d]).total, 12); assert.ok(!d.prayers.ogle.cemaat);
  toggleAll(d, 'ogle'); assert.equal(scoreDays([d]).total, 0);
});
test('cemaat farzı da seçer', () => { const d = {}; toggleCemaat(d, 'ogle'); assert.equal(scoreDays([d]).total, 12); });
test('farz kalkınca cemaat kalkar', () => {
  const d = {}; toggleCemaat(d, 'ogle'); togglePart(d, 'ogle', 'farz'); assert.equal(d.prayers.ogle.cemaat, false);
});
```

- [ ] **Step 2:** `node --test`; beklenen: başarısız. `day-actions.js`'i uygula; beklenen: geçer.
- [ ] **Step 3: Bugün ekranı.** Üstte tarih, önceki/sonraki gün (gelecek kapalı), puan/hedef ve ilerleme çubuğu. Sonra beş vakit kartı (parça düğmeleri rekatıyla, Tesbihat, Cemaat ×3, Hepsi), nafile satırları (-/+ 2 rekat; ilk artış `defaultRakats`), oruç seçimi (Yok/Ramazan/Nafile), sayaçlar (-/+ `step` ve elle giriş).
- [ ] **Step 4: Durum ekranı.** Gün/Hafta/Ay/Yıl sekmeleri, önceki/sonraki dönem, puan, hedef, yüzde, kalan puan ve kalem dağılımı. Yıl sekmesinde her kalem `puan / hedef` çubuğu; hedefsiz kalemler yalnız puan. Negatif toplamda çubuk 0'da durur.
- [ ] **Step 5: Ayarlar ekranı.** Alışkanlıklar: ekle, puanını düzenle, sil (onayla), Silinenler'den geri al; puan düzenlemede "Geçmiş kayıtlara da uygulanır" notu. Hedefler: yıllık toplam, kalem hedefleri ve kalemlerin toplamı. Bugün gizli kalemleri göstermez; Durum onları yalnız o dönemde puanları varsa gösterir. "Yedek al": `navigator.share` dosya desteği varsa paylaşım, yoksa `imanometre-yedek-YYYY-MM-DD.json` indirme. "Yedek yükle": `parseBackup`, ardından "Mevcut kayıtların yerine geçecek" onayı, sonra `replaceAll`.
- [ ] **Step 6: Uygulama kabuğu.** `visibilitychange` ile görünür olunca gün değiştiyse ve eski "bugün" açıksa yeni güne geç. `false` dönen her yazmada "Kaydedilemedi" uyarısı; `loadError` varsa açılışta uyarı. `navigator.storage.persist?.()` çağır.
- [ ] **Step 7:** Yerel sunucuda 390x844 görünümde doğrula: öğle "Hepsi" 12, cemaat 36; yenilemeden sonra durur; dün düzenlenir; dört dönem doğru toplar; alışkanlık eklenir, puanlanır, silinir, geri alınır; hedef değişince yüzdeler değişir; yedek alıp yüklenir; açık ve koyu tema okunur; konsolda hata yok. Commit: `feat: add app screens`.

### Task 5: Çevrimdışı çalışma ve yayın

**Files:** Create `manifest.webmanifest`, `sw.js`, `icons/icon-180.png`, `icons/icon-192.png`, `icons/icon-512.png`, `README.md`; Modify `index.html`, `js/app.js`; Test `tests/pwa.test.js`

- [ ] **Step 1: Başarısız testi yaz:** `sw.js` içindeki `const ASSETS = [...]` listesindeki her dosya diskte var; `js/`, `css/`, `icons/` altındaki her dosya listede; manifestte `display: "standalone"`, `start_url: "./"`, `scope: "./"`.
- [ ] **Step 2:** `node --test`; beklenen: başarısız.
- [ ] **Step 3:** Manifest, `apple-touch-icon` (180, saydamsız), simgeler ve service worker'ı ekle. `sw.js` kurulumda `ASSETS`'i sürümlü önbelleğe alır, aynı kaynaklı GET isteklerinde önce önbellek, yoksa ağ kullanır (incelemeden sonra değişti: sürümler karışmasın, sunucu hatası uygulamayı bozmasın), etkinleşince eski önbellekleri siler.
- [ ] **Step 4:** `node --test` geçer; tarayıcıda sunucu kapalıyken yeniden yükleme çalışır. README'ye kurulum ve yedek adımlarını yaz. Commit: `feat: add offline support`.
- [ ] **Step 5: Yayın (önce kullanıcıdan açık onay al).** Herkese açık `imanometre` GitHub deposu oluştur, `main`'i gönder, Pages'i `main` kök dizininden aç, canlı adresin açıldığını doğrula.
- [ ] **Step 6:** Kullanıcı iPhone'da Safari > Paylaş > Ana Ekrana Ekle yapar; kayıtlar ana ekran simgesinden açılan uygulamada tutulur. Uçak modunda açılışı ve kaydın durduğunu doğrular.
