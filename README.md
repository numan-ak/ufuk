<img src="docs/logo.svg" width="88" alt="Ufuk logosu">

# Ufuk

Namaz vakitlerini gökyüzünden okuyan web uygulaması. Ücretsiz, reklamsız, üyeliksiz.

**Aç ve kullan:** https://numanak.com/ufuk/ (tarayıcı menüsünden ana ekrana eklenebilir)

> A free prayer-times web app that reads the day from the sky: the sun's real path, Quran, qibla, dhikr and sunnah in one place. No ads, no account. Turkish and English, installable, with Android and iOS builds.

![Ufuk ekranları](docs/ekranlar.jpg)

![Paylaşılabilir durum görselleri](docs/durum.jpg)

## Neler var

* **Vakit:** Güneşin o günkü yolu denizin üstünde doğuştan batışa çizilir, gökyüzü gerçek güneş yüksekliğine göre renk değiştirir, güneş sürüklenerek gün gezilir. Altı vakit hep görünür, kılınan vakte dokununca yıldızı yanar. "Namaz takibi ve bildirimler" açılınca vakitler sade bir listede, kıldım ve bildirim düğmeleriyle görünür. Dört tema: Gökyüzü, Kandil, Ebru, Çini. Kandil, Ramazan ve bayram gecelerinde gökyüzüne mahya asılır.
* **Ezan dalgası:** Ezanın 81 ili doğudan batıya dolaşmasını canlı gösterir.
* **İki dil:** Türkçe ve İngilizce. Dil tarayıcıdan seçilir, menüden değişir. Bildirimler, paylaşım kartları, meal, okunuş ve tefsir seçilen dilde gelir.
* **Dünyanın her yeri:** Şehir arama ve on iki hesap yöntemi. İngilizcede o ülkede yaygın olan yöntem kendiliğinden seçilir.
* **Kur'an:** Mushaf gibi kesintisiz sayfa ya da ayet ayet mealli okuma, gece ve kâğıt zemini. Arapça metin uygulamanın içinde. Ayetlerin altında okunuş ve meal ayrı ayrı açılır. Ayete dokununca okunuş, seçilen meal, seçilen tefsir ve kıraat gelir. Cüz listesi, gerçek sayfa numaraları, kaldığın yer.
* **Zikir ve kıble:** Sayının çevresinde dönen halka tesbih, kendi zikrini ve hedefini ekleme ve silme, ekranı karartıp titreşimle çekme. Manyetik sapması düzeltilmiş pusula, pusula yoksa güneşe göre tarif.
* **Namazı kaçırmama:** Vakit çıkmadan 30 dakika önce uyarır (süre değişir). "Kıldım" denen namaz için uyarmaz.
* **Takip:** Son yedi günün namazları, kaza borcu, Ramazan imsakiyesi ve oruç işaretleme. Kılınan namazlar birer yıldızdır, biriktikçe gökada olur.
* **Widget'lar (telefon uygulamaları):** Sıradaki vakit ve kalan süre, günün altı vakti, bir de Bugün: kıldığın namazlar, günün sünneti ve ağacın. iPhone'da kilit ekranı widget'ı ve canlı geri sayım da var.
* **Sünnet:** Günün akışına göre 18 sünnet ve her an yapılabilen 8 sünnet, hadis kaynağıyla ve hatırlatıcısıyla. Yapılan her sünnet bir yapraktır, tohumdan asırlık zeytine büyüyen ağaç yalnızca cihazda durur.
* **Hatim:** Süre seçilir, günlük sayfa hedefi hesaplanır, kaçırılan gün kalan günlere dağılır. Sayfa sonundaki düğmeyle işaretlenir.
* **Mealde arama ve kayıtlı ayetler:** Meal ilk aramada bir kez iner, sonra internetsiz de aranır.
* **Cuma:** Vakit, cuma sünnetleri, hatırlatıcıları, Kehf suresi ve salavat tek yerde.
* **Durum hazırla:** Ayet, sünnet, cuma, kandil ve bayram için paylaşılabilir görsel, hazır resimlerle ya da kendi fotoğrafınla. Cihazda çizilir, ayet hiçbir zaman kesilmez. Bağlantı olarak gönderilince WhatsApp'ta resimli kart çıkar, dokunan aynı ayeti ya da günü açar (`sayfalar.mjs`).
* **Karşılama:** Tarayıcıda ilk açana cihazına göre kurulum yolunu gösterir: iPhone ve Android'de ana ekran, Mac'te Dock, Windows'ta tek tıkla yükleme.
* **Yedek:** Kayıtlar cihazda durur, Menü'den dosyaya yedeklenip başka telefonda geri yüklenir.
* **Yakındaki camiler, 30 günlük takvim, dini günler, sade koyu görünüm, büyük yazı, gece kendiliğinden kısılan düğmeler.**

## Bilgisayarda çalıştırma

Windows'ta `start.bat` dosyasına çift tıkla. Ya da `npm install` ve `npm start`. Adres: http://localhost:3000. Node.js 20 ya da üstü gerekir. Testler: `npm test`

## Telefon uygulamaları

Aynı web dosyaları telefon uygulamasının içine konur, internetsiz de açılır.

* **Android (`android/`):** Android Studio ile aç. Uygulama kapalıyken de ezanın tamamı okunur.
* **iPhone (`ios/`):** Mac'te Xcode 26 ile `ios/Ufuk.xcodeproj` dosyasını aç, Ufuk ve UfukWidget hedeflerinin Signing & Capabilities bölümünde kendi ekibini seç, telefonu bağla ve çalıştır. iOS bildirim sesini 30 saniyeyle sınırladığı için ezanın başı okunur, bildirime dokununca tamamı çalar. iOS 26'da istenirse alarm özelliğiyle sessizde de okunur.

Sürüm numarası değişince `ios/Ufuk.xcodeproj/project.pbxproj` içindeki `MARKETING_VERSION` da değişir, `npm test` bunu denetler.

## Yayınlama

**1. GitHub Pages (uygulama).** Depo adı `ufuk`, dal adı `main` olsun. Settings, Pages, Source kısmında "GitHub Actions" seç. Her gönderimde testler çalışır, `damga.mjs` dosya adreslerine sürüm ekler (tarayıcı eski ve yeni dosyaları karıştırmasın diye) ve `public` klasörü yayınlanır.

**2. Bildirim sunucusu (Cloudflare Workers, ücretsiz plan).** Cloudflare panelinde Workers & Pages, Create application, GitHub yolundan bu depoyu seç. Ayarlar `wrangler.jsonc` içinde hazır, proje adı `ufuk` kalmalı. İzin verilen site adresi de aynı dosyadaki `IZINLI_KOKEN` satırında.

**3. İkisini bağla.** Cloudflare'in verdiği adresi `public/js/ayar.js` içindeki `SUNUCU` satırına yaz ve gönder.

Her abonenin kendi alarmı var, alarm sıradaki bildirimin anında uyanır. Bildirim anahtarı ilk açılışta üretilip saklanır. Sunucu olmadan da her şey çalışır, yalnızca uygulama kapalıyken bildirim gelmez. iPhone'da bildirim için uygulama ana ekrana eklenmeli.

Kendi sunucunda çalıştırmak istersen `server.js` aynı işi yapar: `DATA_DIR`, `IZINLI_KOKEN` ve `VAPID_SUBJECT` değişkenlerini gir, uyku moduna geçmesin ve tek kopya çalışsın.

## Sesler

`public/ses` klasörüne konan dosyalar kendiliğinden kullanılır: `ezan.mp3`, `ezan-sabah.mp3`, `ney.mp3`, `deniz.mp3`. Yoksa uygulama kendi ürettiği sesi çalar. Web uygulaması kapalıyken ezan çalamaz, telefonun bildirim sesi duyulur.

## Vakit hesabı

Diyanet yöntemi cihazda hesaplanır. İstanbul için resmî takvimin 15 günündeki 90 vakit test edildi: 52'si aynı, 37'si 1 dakika, 1'i 2 dakika farklı. Hicri aylar ve dini günler 2027 sonuna kadar resmî takvimden alındı, `public/js/vakit.js` içindeki iki liste her yıl yenilenmeli.

## Kişisel veri

Namaz takibi, kaza borcu ve zikirler yalnızca cihazda durur. Yalnızca web sürümünde, bildirim açılırsa sunucuda bildirim adresi ve anahtarları, yaklaşık 1 km hassasiyetle konum, saat dilimi, seçimler ve o gün kılındı diye işaretlenen vakitler tutulur, kapatınca silinir. Cami araması konumu OpenStreetMap sunucusuna gönderir. Tamamı: [gizlilik politikası](https://numanak.com/ufuk/gizlilik.html).

## Kaynaklar

| Ne | Kaynak |
|---|---|
| Kur'an metni | The Noble Quran Encyclopedia, [quran-json](https://github.com/risan/quran-json) (CC BY 4.0). Açık tenvin işaretleri Unicode karşılıklarına çevrildi |
| Mealler | [QuranEnc.com](https://quranenc.com), değiştirilmeden, istenince alınır |
| Okunuş | Türkçe: Kuran Database, [quran-api](https://github.com/fawazahmed0/quran-api). İngilizce: Tanzil.net, quran-json |
| Mushaf sayfaları, cüzler | [quran-meta](https://github.com/quran-center/quran-meta) (Hafs, 604 sayfa, MIT) |
| Tefsir | [tafsir_api](https://github.com/spa5k/tafsir_api), istenince alınır. Türkçe: Muhtasar, webde ayrıca Sadi. İngilizce: Al-Mukhtasar, webde ayrıca Al-Jalalayn, Ibn Kathir, Maarif-ul-Quran |
| Geniş tefsir | Diyanet Kur'an Yolu ve Quran.com sayfasına bağlantı |
| Kıraat | Mişari Raşid el Afasi, [Islamic Network](https://alquran.cloud) |
| Ezan | "Beautiful adhan", Adam-synagda, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg) (CC0) |
| Huzur sesleri, durum görselleri | Ufuk için bilgisayarda üretildi |
| Camiler | © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıda bulunanlar (ODbL) |
| Şehir arama | [Open-Meteo](https://open-meteo.com), GeoNames (CC BY 4.0), yalnızca ticari olmayan kullanım |
| Kod | adhan (MIT), geomagnetism (Apache 2.0), web-push (MPL 2.0) |
| Yazı tipleri | Familjen Grotesk, Amiri, Amiri Quran (SIL OFL 1.1) |

Uygulama kodu MIT lisanslıdır. Yazı tipi ve kitaplıkların lisans metinleri: `public/lisanslar.txt`.

## Yazar

**Numan AK** · [numanak.com](https://numanak.com) · [GitHub](https://github.com/numan-ak) · [LinkedIn](https://www.linkedin.com/in/numan-ak) · [hello@numanak.com](mailto:hello@numanak.com)
