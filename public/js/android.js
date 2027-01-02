// Telefon uygulamalarının köprüsü (android/ ve ios/ klasörleri). Tarayıcıda A boştur ve bu dosya hiçbir şey yapmaz.
// iPhone aynı adları kullanan bir vekil verir (ios/Ufuk/Ekran.swift), ayrıca UfukIos doğrudur.
export const A = globalThis.UfukAndroid || null;
export const IOS = !!(A && globalThis.UfukIos);
/** Paylaşılan bağlantıların kökü. iPhone uygulamasında sayfanın kendi adresi dışarıda açılmaz. */
export const SITE = IOS || typeof location === 'undefined' ? 'https://numanak.com/ufuk/' : new URL('.', location.href).href;

/** Android görünümünde olmayan web özelliklerini telefonun kendisiyle tamamlar. */
if (A) {
  const kok = document.documentElement;
  kok.toggleAttribute(IOS ? 'data-ios' : 'data-android', true);
  // Durum çubuğu ve gezinme çubuğu payları
  window.ufukPay = (ust, alt) => { kok.style.setProperty('--pay-ust', ust + 'px'); kok.style.setProperty('--pay-alt', alt + 'px'); };
  A.hazir();
  new MutationObserver(() => A.cubuk(kok.hasAttribute('data-aydin'))).observe(kok, { attributes: true, attributeFilter: ['data-aydin'] });

  const veri = f => new Promise((t, r) => { const o = new FileReader(); o.onload = () => t(String(o.result).split(',')[1] || ''); o.onerror = r; o.readAsDataURL(f); });
  const koy = (ad, value) => Object.defineProperty(navigator, ad, { value, configurable: true });
  koy('canShare', () => true);
  koy('share', async v => {
    const f = v.files?.[0];
    if (f) A.paylasDosya(f.name, f.type, await veri(f));
    else A.paylas(v.title || '', [v.text, v.url].filter(Boolean).join(' '));
  });
  // Konumu telefonun kendisi bulur: sayfanın konum özelliği bazı telefonlarda yaklaşık izinle cevap vermiyor.
  {
    let bekleyen = [];
    window.ufukKonum = (lat, lng, kod) => { const l = bekleyen; bekleyen = []; for (const [ok, hata] of l) if (kod) hata?.({ code: kod }); else ok({ coords: { latitude: lat, longitude: lng } }); };
    koy('geolocation', { getCurrentPosition(ok, hata) { bekleyen.push([ok, hata]); if (bekleyen.length === 1) A.konum(); } });
  }
  {
    // Pusulayı telefonun kendisi okur, yalnızca kıble açıkken. Sayfanın yön olayı bazı telefonlarda hiç gelmiyor.
    window.DeviceOrientationEvent = undefined;
    window.ufukPusula = (yon, hata) => dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: yon, webkitCompassAccuracy: hata }));
    const bak = () => A.pusula(document.body.dataset.sekme === 'kible');
    addEventListener('DOMContentLoaded', () => { bak(); new MutationObserver(bak).observe(document.body, { attributes: true, attributeFilter: ['data-sekme'] }); });
  }
  if (IOS) {
    // Safari'nin sayfaya vermediği iki şey: titreşim ve izin istemeden çalışan pusula
    koy('vibrate', p => { A.titre(Array.isArray(p) ? 'basari' : p > 25 ? 'orta' : 'hafif'); return true; });
    // Gezinme iPhone'un kendi çubuğunda. Pencere ya da okuma açıkken çubuk çekilir.
    kok.toggleAttribute('data-yerel-cubuk', true);
    let son = '', sirada = false;
    const cubuk = () => {
      if (sirada) return; sirada = true;
      requestAnimationFrame(() => {
        sirada = false;
        const b = document.body, n = JSON.stringify({ sekme: b.dataset.sekme || 'vakit', adlar: [...document.querySelectorAll('nav [data-git]')].map(x => x.textContent.trim()), gizli: 'okuma' in b.dataset || !!document.querySelector('dialog[open]'), aydin: kok.hasAttribute('data-aydin'), ust: !document.querySelector('dialog[open]') && ('okuma' in b.dataset ? b.dataset.zemin === 'kagit' : kok.hasAttribute('data-aydin')), renk: getComputedStyle(kok).getPropertyValue('--amber').trim(),
          // Vakit sekmesini uygulama kendisi çizer: gökyüzü temasında, ezan ya da kıraat çubuğu görünmüyorken
          yerel: (b.dataset.sekme || 'vakit') === 'vakit' && kok.dataset.arka === 'gok' && ['ezan-kutu', 'calar'].every(x => document.getElementById(x).hidden) });
        if (n !== son) A.sekme(son = n);
      });
    };
    addEventListener('DOMContentLoaded', () => {
      const g = new MutationObserver(cubuk);
      g.observe(document.body, { attributes: true, attributeFilter: ['data-sekme', 'data-okuma', 'data-zemin', 'open'], subtree: true });
      for (const x of ['ezan-kutu', 'calar']) g.observe(document.getElementById(x), { attributes: true, attributeFilter: ['hidden'] });
      g.observe(kok, { attributes: true, attributeFilter: ['data-aydin', 'data-arka', 'lang'] });
      cubuk();
    });
  }
  let tutan = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { tutan = 0; A.ekranAcik(false); } });
  koy('wakeLock', { async request() {
    let acik = true; tutan++; A.ekranAcik(true);
    return { async release() { if (!acik) return; acik = false; tutan = Math.max(0, tutan - 1); if (!tutan) A.ekranAcik(false); } };
  } });

  // Kıraat ve huzur sesleri ekran kapanınca da sürsün: çalan ses varken telefon uygulamayı uyutmaz.
  const calan = new Set(), oynat = HTMLMediaElement.prototype.play;
  let sesSayac, sesVar = false;
  const sesBak = () => { clearTimeout(sesSayac); sesSayac = setTimeout(() => { const v = calan.size > 0; if (v !== sesVar) { sesVar = v; A.arkada(v); } }, calan.size ? 300 : 4000); };
  HTMLMediaElement.prototype.play = function () {
    if (!this.ufukIzle) { this.ufukIzle = true; for (const o of ['pause', 'ended', 'error']) this.addEventListener(o, () => { calan.delete(this); sesBak(); }); this.addEventListener('playing', () => { calan.add(this); sesBak(); }); }
    return oynat.call(this);
  };
  window.ufukSus = () => { for (const s of [...calan]) s.pause(); };

  // Geri düğmesi: önce en üstteki pencere, sonra okuma, sonra ilk sekme. false dönerse uygulama arkaya geçer.
  const yigin = [], ac = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () { yigin.push(this); return ac.call(this); };
  window.ufukGeri = () => {
    let d; while ((d = yigin.pop()) && !d.open);
    if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return true; }
    const l = document.getElementById('liste-ac');
    if (document.body.dataset.sekme === 'vakit' && l?.getAttribute('aria-expanded') === 'true') { l.click(); return true; }
    if (history.state?.okuma) { history.back(); return true; }
    if (document.body.dataset.sekme !== 'vakit') { document.querySelector('nav [data-git=vakit]').click(); return true; }
    return false;
  };
}
/** Konum izni önceden verilmiş mi? Kendiliğinden yenileme yalnızca o zaman çalışır, izin penceresi açmaz. */
export const konumAcik = async () => { try { return A ? A.konumIzni() : (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch { return false; } };
export const dosyaKaydet = async (ad, tur, blob) => A.kaydet(ad, tur, btoa(Array.from(new TextEncoder().encode(await blob.text()), b => String.fromCharCode(b)).join('')));
