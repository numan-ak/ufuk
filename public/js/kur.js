// Karşılama: tarayıcıda açana Ufuk'u cihazına nasıl ekleyeceğini gösterir. Uygulama olarak açılınca hiç çıkmaz.
import { SILUET } from './durum.js';

/** Cihaza ve tarayıcıya göre kurulum yolu. Saf işlevdir, testi test/kur.test.js içindedir. */
export function yolBul({ ua, dokunma = 0, istek = false }) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dokunma > 1), android = /Android/.test(ua);
  // Instagram, Facebook gibi uygulamaların içindeki tarayıcılar ana ekrana ekleyemez.
  const ic = /Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//.test(ua) || (android && /; wv\)/.test(ua));
  const firefox = /Firefox\//.test(ua), safari = /Safari\//.test(ua) && !/Chrom|CriOS|FxiOS|EdgiOS|Edg|OPR/.test(ua);
  if (ic && (ios || android)) return { yer: 'telefon', baslik: ios ? 'Önce Safari’de aç' : 'Önce Chrome’da aç', kopya: true, adim: [['nokta', 'Bu ekranın köşesindeki üç noktaya dokun'], ['disari', ios ? 'Tarayıcıda aç’ı seç ya da adresi kopyalayıp Safari’ye yapıştır' : 'Chrome’da aç’ı seç ya da adresi kopyalayıp Chrome’a yapıştır']] };
  if (ios) return { yer: 'telefon', baslik: 'Ana ekranına ekle', adim: [['paylas', 'Paylaş düğmesine dokun', safari ? 'Görünmüyorsa önce üç noktaya dokun' : 'Adres çubuğunun yanında ya da menüde'], ['ekle', 'Ana Ekrana Ekle’yi seç', 'Listede biraz aşağıda'], ['tik', 'Ekle’ye dokun, Ufuk’u oradan aç', 'Bildirimler iPhone’da ancak böyle çalışır']] };
  if (android) return { yer: 'telefon', baslik: 'Ana ekranına ekle', dugme: istek && 'Ana ekrana ekle', adim: [['nokta', 'Tarayıcının menüsünü aç', 'Çoğunda üç nokta'], ['ekle', 'Ana ekrana ekle’yi seç', 'Uygulamayı yükle de yazabilir'], ['tik', 'Onayla, Ufuk’u oradan aç']] };
  if (/Macintosh/.test(ua)) {
    if (safari) return { yer: 'dock', baslik: 'Dock’a ekle', adim: [['paylas', 'Safari’de Paylaş düğmesine tıkla', 'Ya da üstten Dosya menüsünü aç'], ['ekle', 'Dock’a Ekle’yi seç', 'macOS Sonoma ve sonrasında var'], ['tik', 'Ekle’ye tıkla, Ufuk’u Dock’tan aç']] };
    return { yer: 'dock', baslik: 'Dock’a ekle', dugme: istek && 'Mac’ine yükle', adim: firefox ? [['disari', 'Ufuk’u Safari ya da Chrome’da aç', 'Firefox Mac’te uygulama eklemiyor'], ['ekle', 'Safari’de Paylaş’tan Dock’a Ekle’yi seç']] : [['indir', 'Adres çubuğunun sağındaki yükleme simgesine tıkla'], ['tik', 'Yükle’ye bas'], ['ekle', 'Açılınca Dock’taki simgeye sağ tıkla, Dock’ta Tut’u seç']] };
  }
  const win = /Windows/.test(ua);
  return { yer: 'gorev', baslik: win ? 'Bilgisayarına yükle' : 'Cihazına yükle', dugme: istek && 'Ufuk’u yükle', adim: firefox ? [['disari', 'Ufuk’u Edge ya da Chrome’da aç'], ['indir', 'Adres çubuğunun sağındaki yükleme simgesine tıkla']] : [['indir', 'Adres çubuğunun sağındaki yükleme simgesine tıkla'], ['tik', 'Yükle’ye bas'], ['ekle', win ? 'Sorunca Görev çubuğuna sabitle’yi işaretle' : 'Uygulamalarından aç']] };
}

export function kurKur({ $, el, oku, yaz, ileti }) {
  const uygulama = () => matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  const chromium = 'BeforeInstallPromptEvent' in window;
  let adimlar = false, sonra = null, bitti = false;
  const simge = ad => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-k-' + ad); s.append(u); return s; };
  function goster() {
    // Chromium'da tek dokunuşla kurulabilir: düğme baştan durur, istek hiç gelmezse adımlara döner.
    const y = yolBul({ ua: navigator.userAgent, dokunma: navigator.maxTouchPoints, istek: chromium && !adimlar });
    const k = $('d-karsila'); k.dataset.yer = y.yer; k.toggleAttribute('data-bitti', bitti);
    $('karsila-b').textContent = bitti ? 'Ufuk eklendi' : y.baslik;
    $('karsila-metin').textContent = bitti ? 'Bundan sonra Ufuk’u simgesinden aç. Bu sekmeyi kapatabilirsin.' : 'Tam ekran açılır, internetsiz çalışır, vakit girince haber verir. Ücretsiz, reklamsız, üyeliksiz.';
    $('karsila-kur').hidden = bitti || !y.dugme; $('karsila-kur').textContent = y.dugme || '';
    $('karsila-kopya').hidden = !y.kopya;
    $('karsila-adim').hidden = bitti || !!y.dugme;
    $('karsila-adim').replaceChildren(...y.adim.map(([ik, ad, alt]) => el('li', {}, simge(ik), el('span', {}, el('b', { textContent: ad }), ...(alt ? [el('small', { textContent: alt })] : [])))));
    return y;
  }
  $('karsila-siluet').setAttribute('d', SILUET);
  $('karsila-kur').onclick = async () => {
    const i = window.ufukKur;
    if (!i) { adimlar = true; goster(); $('karsila-adim').scrollIntoView({ block: 'nearest' }); return; }
    window.ufukKur = null; i.prompt();
    if ((await i.userChoice).outcome !== 'accepted') { adimlar = true; goster(); }
  };
  $('karsila-kopya').onclick = async () => { const a = new URL('.', location.href).href; try { await navigator.clipboard.writeText(a); ileti('Adres kopyalandı.'); } catch { ileti(a, 9000); } };
  $('karsila-gec').onclick = () => $('d-karsila').close();
  $('d-karsila').addEventListener('close', () => { yaz('karsila', { g: 1 }); const s = sonra; sonra = null; s?.(); });
  addEventListener('appinstalled', () => { window.ufukKur = null; bitti = true; $('kur').hidden = true; if ($('d-karsila').open) goster(); else ileti('Ufuk eklendi. Bundan sonra simgesinden açabilirsin.', 5000); });
  $('kur').hidden = uygulama();
  $('kur').querySelector('span').textContent = goster().baslik.replace('Ana ekranına', 'Ana ekrana').replace('Bilgisayarına', 'Bilgisayara').replace('Cihazına', 'Cihaza');
  const ac = () => { goster(); $('d-karsila').showModal(); };
  $('kur').onclick = () => { adimlar = false; ac(); };
  return {
    /** İlk açılış: tarayıcıdaysa ve daha önce geçilmediyse karşılar, sonra devam eder. */
    karsila(devam) { if (uygulama() || oku('karsila', {}).g) return devam(); sonra = devam; ac(); }
  };
}
