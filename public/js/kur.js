// Karşılama: tarayıcıda açana Ufuk'u cihazına nasıl ekleyeceğini gösterir. Uygulama olarak açılınca hiç çıkmaz.
import { EN, T, dilDegis } from './dil.js';
import { SILUET } from './durum.js';
import { A } from './android.js';

/** Cihaza ve tarayıcıya göre kurulum yolu. Saf işlevdir, testi test/kur.test.js içindedir. */
export function yolBul({ ua, dokunma = 0, istek = false }) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dokunma > 1), android = /Android/.test(ua);
  // Instagram, Facebook gibi uygulamaların içindeki tarayıcılar ana ekrana ekleyemez.
  const ic = /Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//.test(ua) || (android && /; wv\)/.test(ua));
  const firefox = /Firefox\//.test(ua), safari = /Safari\//.test(ua) && !/Chrom|CriOS|FxiOS|EdgiOS|Edg|OPR/.test(ua);
  if (ic && (ios || android)) return { yer: 'telefon', baslik: ios ? T('Önce Safari’de aç', 'Open in Safari first') : T('Önce Chrome’da aç', 'Open in Chrome first'), kopya: true, adim: [['nokta', T('Bu ekranın köşesindeki üç noktaya dokun', 'Tap the three dots in the corner of this screen')], ['disari', ios ? T('Tarayıcıda aç’ı seç ya da adresi kopyalayıp Safari’ye yapıştır', 'Choose Open in browser, or copy the address and paste it into Safari') : T('Chrome’da aç’ı seç ya da adresi kopyalayıp Chrome’a yapıştır', 'Choose Open in Chrome, or copy the address and paste it into Chrome')]] };
  if (ios) return { yer: 'telefon', baslik: T('Ana ekranına ekle', 'Add to your home screen'), adim: [['paylas', T('Paylaş düğmesine dokun', 'Tap the Share button'), safari ? T('Görünmüyorsa önce üç noktaya dokun', 'If you cannot see it, tap the three dots first') : T('Adres çubuğunun yanında ya da menüde', 'Next to the address bar or in the menu')], ['ekle', T('Ana Ekrana Ekle’yi seç', 'Choose Add to Home Screen'), T('Listede biraz aşağıda', 'A little further down the list')], ['tik', T('Ekle’ye dokun, Ufuk’u oradan aç', 'Tap Add, then open Ufuk from there'), T('Bildirimler iPhone’da ancak böyle çalışır', 'On iPhone, notifications only work this way')]] };
  if (android) return { yer: 'telefon', baslik: T('Ana ekranına ekle', 'Add to your home screen'), dugme: istek && T('Ana ekrana ekle', 'Add to home screen'), adim: [['nokta', T('Tarayıcının menüsünü aç', 'Open the browser menu'), T('Çoğunda üç nokta', 'Three dots in most browsers')], ['ekle', T('Ana ekrana ekle’yi seç', 'Choose Add to home screen'), T('Uygulamayı yükle de yazabilir', 'It may also say Install app')], ['tik', T('Onayla, Ufuk’u oradan aç', 'Confirm, then open Ufuk from there')]] };
  if (/Macintosh/.test(ua)) {
    if (safari) return { yer: 'dock', baslik: T('Dock’a ekle', 'Add to Dock'), adim: [['paylas', T('Safari’de Paylaş düğmesine tıkla', 'Click the Share button in Safari'), T('Ya da üstten Dosya menüsünü aç', 'Or open the File menu at the top')], ['ekle', T('Dock’a Ekle’yi seç', 'Choose Add to Dock'), T('macOS Sonoma ve sonrasında var', 'Available in macOS Sonoma and later')], ['tik', T('Ekle’ye tıkla, Ufuk’u Dock’tan aç', 'Click Add, then open Ufuk from the Dock')]] };
    return { yer: 'dock', baslik: T('Dock’a ekle', 'Add to Dock'), dugme: istek && T('Mac’ine yükle', 'Install on your Mac'), adim: firefox ? [['disari', T('Ufuk’u Safari ya da Chrome’da aç', 'Open Ufuk in Safari or Chrome'), T('Firefox Mac’te uygulama eklemiyor', 'Firefox cannot add apps on Mac')], ['ekle', T('Safari’de Paylaş’tan Dock’a Ekle’yi seç', 'In Safari, choose Add to Dock from Share')]] : [['indir', T('Adres çubuğunun sağındaki yükleme simgesine tıkla', 'Click the install icon at the right of the address bar')], ['tik', T('Yükle’ye bas', 'Press Install')], ['ekle', T('Açılınca Dock’taki simgeye sağ tıkla, Dock’ta Tut’u seç', 'Once open, right click its Dock icon and choose Keep in Dock')]] };
  }
  const win = /Windows/.test(ua);
  return { yer: 'gorev', baslik: win ? T('Bilgisayarına yükle', 'Install on your computer') : T('Cihazına yükle', 'Install on your device'), dugme: istek && T('Ufuk’u yükle', 'Install Ufuk'), adim: firefox ? [['disari', T('Ufuk’u Edge ya da Chrome’da aç', 'Open Ufuk in Edge or Chrome')], ['indir', T('Adres çubuğunun sağındaki yükleme simgesine tıkla', 'Click the install icon at the right of the address bar')]] : [['indir', T('Adres çubuğunun sağındaki yükleme simgesine tıkla', 'Click the install icon at the right of the address bar')], ['tik', T('Yükle’ye bas', 'Press Install')], ['ekle', win ? T('Sorunca Görev çubuğuna sabitle’yi işaretle', 'When asked, tick Pin to taskbar') : T('Uygulamalarından aç', 'Open it from your apps')]] };
}

export function kurKur({ $, el, oku, yaz, ileti }) {
  const uygulama = () => !!A || matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  const chromium = 'BeforeInstallPromptEvent' in window;
  let adimlar = false, sonra = null, bitti = false;
  const simge = ad => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-k-' + ad); s.append(u); return s; };
  function goster() {
    // Chromium'da tek dokunuşla kurulabilir: düğme baştan durur, istek hiç gelmezse adımlara döner.
    const y = yolBul({ ua: navigator.userAgent, dokunma: navigator.maxTouchPoints, istek: chromium && !adimlar });
    const k = $('d-karsila'); k.dataset.yer = y.yer; k.toggleAttribute('data-bitti', bitti);
    $('karsila-b').textContent = bitti ? T('Ufuk eklendi', 'Ufuk added') : y.baslik;
    $('karsila-metin').textContent = bitti ? T('Bundan sonra Ufuk’u simgesinden aç. Bu sekmeyi kapatabilirsin.', 'From now on, open Ufuk from its icon. You can close this tab.') : T('Tam ekran açılır, internetsiz çalışır, vakit girince haber verir. Ücretsiz, reklamsız, üyeliksiz.', 'Opens full screen, works offline and lets you know when a prayer begins. Free, no ads, no account.');
    $('karsila-kur').hidden = bitti || !y.dugme; $('karsila-kur').textContent = y.dugme || '';
    $('karsila-kopya').hidden = !y.kopya;
    $('karsila-adim').hidden = bitti || !!y.dugme;
    $('karsila-adim').replaceChildren(...y.adim.map(([ik, ad, alt]) => el('li', {}, simge(ik), el('span', {}, el('b', { textContent: ad }), ...(alt ? [el('small', { textContent: alt })] : [])))));
    return y;
  }
  $('karsila-dil').textContent = EN ? 'Türkçe' : 'English'; $('karsila-dil').lang = EN ? 'tr' : 'en'; $('karsila-dil').onclick = () => dilDegis(EN ? 'tr' : 'en');
  $('karsila-siluet').setAttribute('d', SILUET);
  $('karsila-kur').onclick = async () => {
    const i = window.ufukKur;
    if (!i) { adimlar = true; goster(); $('karsila-adim').scrollIntoView({ block: 'nearest' }); return; }
    window.ufukKur = null; i.prompt();
    if ((await i.userChoice).outcome !== 'accepted') { adimlar = true; goster(); }
  };
  $('karsila-kopya').onclick = async () => { const a = new URL('.', location.href).href; try { await navigator.clipboard.writeText(a); ileti(T('Adres kopyalandı.', 'Address copied.')); } catch { ileti(a, 9000); } };
  $('karsila-gec').onclick = () => $('d-karsila').close();
  $('d-karsila').addEventListener('close', () => { yaz('karsila', { g: 1 }); const s = sonra; sonra = null; s?.(); });
  addEventListener('appinstalled', () => { window.ufukKur = null; bitti = true; $('kur').hidden = true; if ($('d-karsila').open) goster(); else ileti(T('Ufuk eklendi. Bundan sonra simgesinden açabilirsin.', 'Ufuk added. You can now open it from its icon.'), 5000); });
  $('kur').hidden = uygulama();
  $('kur').querySelector('span').textContent = goster().baslik.replace('Ana ekranına', 'Ana ekrana').replace('Bilgisayarına', 'Bilgisayara').replace('Cihazına', 'Cihaza').replace(' your ', ' ');
  const ac = () => { goster(); $('d-karsila').showModal(); };
  $('kur').onclick = () => { adimlar = false; ac(); };
  return {
    /** İlk açılış: tarayıcıdaysa ve daha önce geçilmediyse karşılar, sonra devam eder. */
    karsila(devam) { if (uygulama() || oku('karsila', {}).g) return devam(); sonra = devam; ac(); }
  };
}
