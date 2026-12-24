# Ufuk

Namaz vakitlerini gökyüzünden okuyan web uygulaması. Ücretsiz, reklamsız, üyeliksiz.

![Ufuk ekranları](docs/ekranlar.jpg)

## Neler var

* **Vakit:** Gökyüzü o anki gerçek güneş yüksekliğine göre renk değiştirir, güneş sürüklenerek gün gezilir. Kandil, Ramazan ve bayram gecelerinde gökyüzüne mahya asılır.
* **Ezan dalgası:** Ezanın 81 ili doğudan batıya dolaşmasını canlı gösterir.
* **Kur'an:** Arapça metin uygulamanın içinde. Üç Türkçe meal, kısa tefsir, ayet ayet kıraat, kaldığın yer.
* **Zikir ve kıble:** Titreşimli tesbih. Manyetik sapması düzeltilmiş pusula, pusula yoksa güneşe göre tarif.
* **Namazı kaçırmama:** Vakit çıkmadan 30 dakika önce uyarır (süre değişir). "Kıldım" denen namaz için uyarmaz.
* **Takip:** Günlük namazlar, kaza borcu, Ramazan imsakiyesi ve oruç işaretleme.
* **Sünnetler:** Vaktine göre 18 sünnet, hadis kaynağıyla ve hatırlatıcısıyla.
* **Yakındaki camiler, 30 günlük takvim, dini günler, sade koyu görünüm, büyük yazı.**

## Bilgisayarda çalıştırma

Windows'ta `start.bat` dosyasına çift tıkla. Ya da `npm install` ve `npm start`. Adres: http://localhost:3000. Node.js 20 ya da üstü gerekir. Testler: `npm test`

## Yayınlama

**1. GitHub Pages (uygulama).** Depo adı `ufuk`, dal adı `main` olsun. Settings, Pages, Source kısmında "GitHub Actions" seç. Her gönderimde testler çalışır ve `public` klasörü yayınlanır.

**2. Bildirim sunucusu (Railway).** Aynı depoyu Railway'e bağla, bir Volume ekle (yol `/data`) ve değişkenleri gir:

| Değişken | Değer |
|---|---|
| `DATA_DIR` | `/data` |
| `IZINLI_KOKEN` | `https://numan-ak.github.io` |
| `VAPID_SUBJECT` | `mailto:` ile başlayan e-posta adresin |

**3. İkisini bağla.** Railway'in verdiği adresi `public/js/ayar.js` içindeki `SUNUCU` satırına yaz ve gönder.

Sunucu olmadan da her şey çalışır, yalnızca uygulama kapalıyken bildirim gelmez. Sunucu uyku moduna geçmemeli ve tek kopya çalışmalı. iPhone'da bildirim için uygulama ana ekrana eklenmeli.

## Sesler

`public/ses` klasörüne konan dosyalar kendiliğinden kullanılır: `ezan.mp3`, `ezan-sabah.mp3`, `ney.mp3`, `deniz.mp3`. Yoksa uygulama kendi ürettiği sesi çalar. Web uygulaması kapalıyken ezan çalamaz, telefonun bildirim sesi duyulur.

## Vakit hesabı

Diyanet yöntemi cihazda hesaplanır. İstanbul için resmî takvimin 15 günündeki 90 vakit test edildi: 52'si aynı, 37'si 1 dakika, 1'i 2 dakika farklı. Hicri aylar ve dini günler 2027 sonuna kadar resmî takvimden alındı, `public/js/vakit.js` içindeki iki liste her yıl yenilenmeli.

## Kişisel veri

Namaz takibi, kaza borcu ve zikirler yalnızca cihazda durur. Bildirim açılırsa sunucuda bildirim adresi, yaklaşık 1 km hassasiyetle konum, seçimler ve o gün kılındı diye işaretlenen vakitler tutulur, kapatınca silinir. Cami araması konumu OpenStreetMap sunucusuna gönderir.

## Kaynaklar

| Ne | Kaynak |
|---|---|
| Kur'an metni | The Noble Quran Encyclopedia, [quran-json](https://github.com/risan/quran-json) (CC BY 4.0). Açık tenvin işaretleri Unicode karşılıklarına çevrildi |
| Mealler | [QuranEnc.com](https://quranenc.com), değiştirilmeden, istenince alınır |
| Kısa tefsir | Muhtasar tefsir, [tafsir_api](https://github.com/spa5k/tafsir_api), istenince alınır |
| Geniş tefsir | Diyanet Kur'an Yolu sayfasına bağlantı |
| Kıraat | Mişari Raşid el Afasi, [Islamic Network](https://alquran.cloud) |
| Camiler | © OpenStreetMap katkıda bulunanlar |
| Kod | adhan (MIT), geomagnetism (Apache 2.0), web-push (MPL 2.0) |
| Yazı tipleri | Familjen Grotesk, Amiri, Amiri Quran (SIL OFL 1.1) |

Uygulama kodu MIT lisanslıdır.
