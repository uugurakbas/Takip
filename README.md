# İmanometre

İbadet ve alışkanlıkları puanla takip eden, iPhone ana ekranından çalışan kişisel web uygulaması.

## iPhone'a kurma
1. Uygulama adresini Safari'de aç.
2. Paylaş düğmesi > **Ana Ekrana Ekle**.
3. Bundan sonra hep ana ekrandaki simgeden aç. Safari sekmesindeki kayıtlar ile simgedekiler ayrıdır.

## Yedek
Kayıtlar yalnızca telefonda durur; uygulama silinirse gider. Ayarlar > **Yedek al** ile dosyayı iCloud Drive'a kaydet, gerektiğinde **Yedek yükle** ile geri getir. Yedek dosyasını bu depoya koyma.

## Geliştirme
`npm test` testleri çalıştırır (Node 22). Yerelde açmak için klasörü herhangi bir statik sunucuyla yayınla, örneğin `python -m http.server 8123`.
Yeni dosya eklenince `sw.js` içindeki `ASSETS` listesine de yazılır. Uygulama dosyası değişince `npm test` yeni `VERSION` değerini söyler; telefon yeni sürümü uygulama tamamen kapatılıp açılınca kullanır.
