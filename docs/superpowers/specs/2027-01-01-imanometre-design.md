# İmanometre: tasarım

Durum: 2027-01-01'de onaylandı.

## Amaç
Tek kullanıcının iPhone'unda ibadet ve alışkanlıklarını puanla takip etmesi; günlük, haftalık, aylık ve yıllık durumunu hedefe göre ayrı ayrı görmesi.

Kapsam dışı: App Store, hesap/giriş, sunucu, çoklu kullanıcı, cihazlar arası eşitleme, bildirim, namaz vakti hesabı.

## Yaklaşımlar
- **PWA (seçilen):** ana ekrana eklenir, çevrimdışı çalışır, ücretsizdir. Veri cihazda kaldığı için yedek gerekir.
- Native uygulama: ücretsiz Apple hesabıyla 7 günde bir yeniden yükleme ve Mac ister.
- Kestirmeler/Excel: istenen ekranlar için yetersiz.

## Puanlar
| Kalem | Puan |
|---|---|
| Vakit namazı rekatı (farz, sünnet, vitir) | 1 |
| Namaz sonu tesbihat | 2 |
| Nafile namaz rekatı (teravih dahil) | 5 |
| Ramazan orucu / nafile oruç | 3 / 5 |
| Sadaka | 5 |
| Kur'an sayfası | 1 |
| 5 sayfa kitap | 1 |
| Hadis | 1 |
| 2 sayfa meal | 1 |
| 10 dk sosyal medya | -1 |
| Toplu zikir/sohbet | 20 |
| Yardım etkinliği | 50 |
| Ezberlenen sure | 50 |

Cemaat, o vaktin sünnet ve tesbihat dahil tüm puanını 3 ile çarpar.

Kitap, meal ve sosyal medya girişleri ham miktar olarak saklanır. Bölme, dönem toplamı üzerinden aşağı yuvarlanır; böylece iki ayrı günde okunan 3 + 2 sayfa haftalık görünümde 1 puan eder.

## Vakitler
- Sabah: 2 sünnet, 2 farz
- Öğle: 4 sünnet, 4 farz, 2 son sünnet
- İkindi: 4 sünnet, 4 farz
- Akşam: 3 farz, 2 sünnet
- Yatsı: 4 sünnet, 4 farz, 2 son sünnet, 3 vitir

Her vakitte ayrıca tesbihat ve cemaat seçimi bulunur. Parçalar tek tek veya "hepsi" ile seçilir; "hepsi" cemaati seçmez.

Hazır nafileler: teheccüd, işrak, duha, evvabin, teravih (varsayılan 20 rekat), tahiyyetül mescid, hacet, istihare, tövbe. Rekat sayısı ayarlanır.

## Hedef
Yıllık hedef başlangıçta **25.000** puandır ve Ayarlar'dan değiştirilebilir. Başlangıç kalem hedefleri (24.795): vakitler ve tesbihat 18.250; cemaat ek puanı 2.080 (104 namaz); teravih 1.500 (15 gece); Kur'an 1.208 (2 hatim x 604); haftalık 2 rekat nafile 520; kitap 400 (2000 sayfa); sadaka 260 (52); zikir/sohbet 240 (12); yardım 100 (2); ezber 100 (2); Ramazan orucu 87 (29); nafile oruç 50 (10). Kalan 205 puan serbesttir (hadis, meal, ek nafile).

Dönem hedefi: yıllık hedef x dönemdeki gün sayısı / yıldaki gün sayısı. Hafta pazartesi başlar.

## Özelleştirme
Kullanıcının 2027-01-01'de eklediği istek: alışkanlık ve puan ekleme, silme, hedefi güncelleme.
- **Ekleme:** ad, birim, kaç birimde kaç puan (eksi olabilir), isteğe bağlı yıllık hedef puanı. Yeni alışkanlık Bugün'de sayaç olarak çıkar.
- **Düzenleme:** eklenen alışkanlıklar ile hazır sayaçların puanı değiştirilebilir. Yeni puan geçmiş kayıtlara da uygulanır; ekran bunu söyler.
- **Silme:** eklenen alışkanlıklar, hazır sayaçlar ve hazır nafileler silinebilir. Silinen kalem Bugün'den kalkar, geçmiş puanı korunur, "Silinenler"den geri alınabilir. Beş vakit ve oruç sabittir.
- **Hedef:** yıllık toplam ve her kalemin hedefi ayrı değiştirilir. Kalem değişikliği toplamı kendiliğinden değiştirmez; ekran kalemlerin toplamını yanında gösterir. Hedefler bütün yıllar için ortaktır.

## Ekranlar
- **Bugün:** günün puanı ve hedefi, vakitler, nafileler, oruç, sayaçlar; geçmiş güne geçiş.
- **Durum:** gün, hafta, ay, yıl sekmeleri; puan, hedefe oran, kalem dağılımı, önceki döneme geçiş. Yıl sekmesinde kalem hedeflerine göre ilerleme.
- **Ayarlar:** alışkanlıklar, hedefler, yedek indirme ve yükleme.

## Veri ve yayın
Kayıtlar yalnızca telefonda durur. Yedek, JSON dosyasıdır; yükleme geçersiz dosyayı reddeder ve mevcut kaydın üzerine yazmadan önce onay ister. Uygulama statik dosyalardan oluşur ve herkese açık GitHub Pages'te yayınlanır; kişisel kayıtlar depoya girmez.

## Yapanın kararları
Bağımlılıksız HTML/CSS/JS, puan hesabı arayüzden ayrı ve Node testleriyle sınanır. Türkçe arayüz, açık/koyu tema.
