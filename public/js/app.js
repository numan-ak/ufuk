import { VAKITLER, gunVakitleri, saat, gunes, hicri, gelecekGunler, parcalar, gunBasi, GUN } from './vakit.js';
import { SUNNETLER, HER_AN, simdikiler, gunBilgisi, gununSunneti } from './sunnet.js';
import { VARSAYILAN, NAMAZ, ONCE, siradaki, gerekli, gunAdi } from './hatirlat.js';
import { SUNUCU } from './ayar.js';
import { dahaKur } from './daha.js';
import { kuranKur } from './kuran.js';
import { dalgaKur, dalgaCumlesi } from './dalga.js';
import { denizKur } from './deniz.js';
import { ILLER } from './iller.js';
import { sahneKur } from './sahne.js';
import { kibleKur } from './kible.js';
import { zikirKur } from './zikir.js';

const $ = id => document.getElementById(id);
const el = (ad, ozellik = {}, ...cocuk) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...cocuk); return e; };
const oku = (k, v) => { try { return { ...v, ...JSON.parse(localStorage.getItem('ufuk.' + k)) }; } catch { return { ...v }; } };
const yaz = (k, v) => { try { localStorage.setItem('ufuk.' + k, JSON.stringify(v)); } catch { /* gizli pencere */ } };
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SIFIR = ILLER.find(i => i.ad === 'İstanbul');

let yer = oku('yer', SIFIR);
if (!Number.isFinite(yer.lat) || !Number.isFinite(yer.lng) || !yer.tz) yer = SIFIR;
const tercih = oku('tercih2', structuredClone(VARSAYILAN));
const gorunum = oku('gorunum', { arka: 'gok', yazi: '', ezan: true, ekran: false, goruldu: false });
let mahyaDk = 0, bakis = null, bakisSon = 0, sekme = 'vakit', bugun = null, notHedef = 'takvim';

let iletiSayac;
function ileti(m, sure = 3500) { $('ileti').textContent = m; $('ileti').classList.add('acik'); clearTimeout(iletiSayac); iletiSayac = setTimeout(() => $('ileti').classList.remove('acik'), sure); }

const sahne = sahneKur($('sahne'), { sakin });
const kible = kibleKur({ al: () => ({ yer, simdi: Date.now() }), isik: v => { sahne.s.isikHedef = v; sahne.yenile(); } });
const zikir = zikirKur({ oku, yaz, ileti, sakin });
const daha = dahaKur({ $, el, oku, yaz, ileti, al: () => ({ yer }), kildiDegisti(gun, namaz) { vakitYaz(); if (abonelikVar) kayit.pushManager.getSubscription().then(ab => ab && api('kildi', { endpoint: ab.endpoint, gun, namaz })).catch(() => {}); } });

/* Günün verileri */
function gunuKur() {
  const s = Date.now();
  bugun = { bas: gunBasi(s, yer.tz), v: gunVakitleri(yer, s), yarin: gunVakitleri(yer, s + GUN), h: hicri(s, yer.tz) };
  for (const v of bugun.v) v.yukseklik = gunes(v.an, yer.lat, yer.lng).yukseklik;
  Object.assign(sahne.s, { yer, vakitler: bugun.v });
  $('yer-ad').textContent = yer.ad;
  $('tarih-hicri').textContent = `${bugun.h.gun} ${bugun.h.ad} ${bugun.h.yil}`;
  $('tarih-miladi').textContent = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' }).format(s);
  $('vakitler').replaceChildren(...bugun.v.map(v => {
    const b = el('button', { type: 'button' }, v.ad, el('time', { textContent: saat(v.an, yer.tz) }));
    b.dataset.id = v.id;
    b.onclick = () => bak(v.an, 5000);
    return el('li', {}, b);
  }));
}

const sureYaz = ms => {
  const sn = Math.max(0, Math.ceil(ms / 1000));
  if (sn < 60) return `${sn} saniye`;
  const dk = Math.ceil(sn / 60), s = Math.floor(dk / 60), d = dk % 60;
  return [s && `${s} saat`, d && `${d} dakika`].filter(Boolean).join(' ');
};
function vakitIci(an) {
  const v = [...bugun.v].reverse().find(x => x.an <= an);
  return { imsak: 'sabah namazı vakti', gunes: 'sabah ile öğle arası', ogle: 'öğle vakti', ikindi: 'ikindi vakti', aksam: 'akşam vakti', yatsi: 'yatsı vakti' }[v?.id] || 'yatsı vakti';
}
const buyuk = s => s[0].toLocaleUpperCase('tr') + s.slice(1);

function vakitYaz() {
  const simdi = Date.now();
  if (simdi >= bugun.bas + GUN || simdi < bugun.bas) gunuKur();
  const ramazan = bugun.h.ay === 9;
  let suanki = [...bugun.v].reverse().find(v => v.an <= simdi)?.id || 'yatsi';
  if (bakis != null) {
    const an = bugun.bas + bakis, y = gunes(an, yer.lat, yer.lng).yukseklik;
    const tam = bugun.v.find(v => Math.abs(v.an - an) < 90000);
    $('hedef').textContent = tam ? tam.ad : '';
    $('kalan').textContent = saat(tam ? tam.an : an, yer.tz);
    const d = Math.round(Math.abs(y));
    $('durum').textContent = `${tam ? '' : buyuk(vakitIci(an)) + '. '}${d === 0 ? 'Güneş tam ufukta.' : `Güneş ufkun ${d}° ${y > 0 ? 'üstünde' : 'altında'}.`}`;
    suanki = tam?.id || [...bugun.v].reverse().find(v => v.an <= an)?.id || 'yatsi';
    const dk = Math.round(bakis / 60000);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', `${saat(an, yer.tz)}, ${$('durum').textContent}`);
  } else {
    const s = bugun.v.find(v => v.an > simdi) || bugun.yarin[0];
    $('hedef').textContent = ramazan && s.id === 'aksam' ? 'İftara' : s.yonelme;
    $('kalan').textContent = sureYaz(s.an - simdi);
    $('durum').textContent = `Saat ${saat(s.an, yer.tz)}. ${vakitIci(simdi) === 'sabah ile öğle arası' ? 'Sabah namazı vakti çıktı.' : `Şu an ${vakitIci(simdi)}.`}`;
    const dk = Math.round((simdi - bugun.bas) / 60000);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', saat(simdi, yer.tz));
  }
  // İçinde bulunulan vaktin namazı için "Kıldım" düğmesi
  const namaz = bakis == null && NAMAZ.find(n => n[0] === ([...bugun.v].reverse().find(v => v.an <= simdi)?.id)), k = $('kildim');
  k.hidden = !namaz;
  if (namaz) {
    const evet = daha.kilinan().includes(namaz[0]);
    k.dataset.id = namaz[0]; k.setAttribute('aria-pressed', evet);
    k.textContent = evet ? `${namaz[1]} kılındı` : `${namaz[1]} namazını kıldım`;
  }
  for (const b of $('vakitler').querySelectorAll('button')) b.toggleAttribute('aria-current', b.dataset.id === suanki);
  if (mahyaDk !== Math.floor(simdi / 60000) || bakis != null) { mahyaDk = Math.floor(simdi / 60000); sahne.s.mahya = mahyaBul(bakis != null ? bugun.bas + bakis : simdi); }
  Object.assign(sahne.s, { an: bakis != null ? bugun.bas + bakis : simdi, simdi, secili: suanki });
}

function notYaz() {
  const simdi = Date.now(), n = $('not');
  if (!gorunum.goruldu && !abonelikVar) {
    notHedef = 'hatirlat';
    n.replaceChildren(el('b', { textContent: 'Hatırlatıcıları aç' }), ', namazı kaçırma');
    return;
  }
  const d = dalgaCumlesi(simdi, yer);
  if (d?.suruyor && d.il && d.kalan > 90000) {
    notHedef = 'dalga';
    n.replaceChildren(el('b', { textContent: `${d.w.ad} ezanı şu an ${d.il} ilinde` }), `, sana ${Math.round(d.kalan / 60000)} dakika var`);
    return;
  }
  const acik = simdikiler(yer, simdi).find(x => x.s.grup !== 'oruc' && x.bitis - simdi > 60000 && x.bitis - x.bas < 7 * 3600000);
  if (acik) {
    notHedef = 'sunnet';
    n.replaceChildren(el('b', { textContent: acik.s.ad }), `, saat ${saat(acik.bitis, yer.tz)} olana kadar`);
    return;
  }
  notHedef = 'takvim';
  const g = gelecekGunler(simdi, yer.tz)[0];
  if (g) n.replaceChildren(el('b', { textContent: g.ad }), g.kalan ? ` ${g.kalan} gün sonra` : ' bugün'); else n.replaceChildren();
}

/* Güneşi sürükleme */
let kayma = null;
function bak(an, sure = 0) {
  const hedef = Math.min(GUN - 1000, Math.max(0, an - bugun.bas)), ilk = bakis ?? Date.now() - bugun.bas;
  cancelAnimationFrame(kayma);
  const t0 = performance.now(), uz = sakin ? 1 : 700;
  const adim = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / uz)), e = 1 - (1 - k) ** 3;
    bakis = ilk + (hedef - ilk) * e; vakitYaz(); sahne.yenile();
    if (k < 1) kayma = requestAnimationFrame(adim);
  };
  kayma = requestAnimationFrame(adim);
  birak(sure + uz);
}
function birak(sure) {
  clearTimeout(bakisSon);
  bakisSon = setTimeout(() => {
    cancelAnimationFrame(kayma);
    const ilk = bakis, t0 = performance.now(), uz = sakin ? 1 : 900;
    const adim = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / uz)), e = k * k * (3 - 2 * k);
      bakis = ilk + (Date.now() - bugun.bas - ilk) * e;
      if (k >= 1) bakis = null; else kayma = requestAnimationFrame(adim);
      vakitYaz(); sahne.yenile();
    };
    kayma = requestAnimationFrame(adim);
  }, sure);
}
let sur = null;
$('gok').addEventListener('pointerdown', e => {
  cancelAnimationFrame(kayma); clearTimeout(bakisSon);
  sur = { x: e.clientX, ilk: bakis ?? Date.now() - bugun.bas };
  $('gok').setPointerCapture(e.pointerId);
});
$('gok').addEventListener('pointermove', e => {
  if (!sur || (bakis == null && Math.abs(e.clientX - sur.x) < 5)) return;
  bakis = Math.min(GUN - 1000, Math.max(0, sur.ilk + sahne.msOf(e.clientX - sur.x)));
  vakitYaz(); sahne.yenile();
});
for (const t of ['pointerup', 'pointercancel']) $('gok').addEventListener(t, () => { if (sur && bakis != null) birak(2500); sur = null; });
$('gok').addEventListener('keydown', e => {
  const y = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
  if (!y) return;
  e.preventDefault(); cancelAnimationFrame(kayma);
  bakis = Math.min(GUN - 1000, Math.max(0, (bakis ?? Date.now() - bugun.bas) + y * 60000));
  vakitYaz(); sahne.yenile(); birak(4000);
});

/* Yerleşim: ufuk çizgisi ekranın neresinde */
function yerles() {
  const s = sahne.s, H = innerHeight;
  if (sekme === 'vakit') {
    const g = $('gok').getBoundingClientRect(), dv = $('deniz').getBoundingClientRect();
    s.gokUst = g.top; s.denizAlt = dv.top;
    s.ufukHedef = g.top + g.height * .6; s.egriHedef = 1;
  } else {
    s.egriHedef = 0;
    s.ufukHedef = document.querySelector('nav').getBoundingClientRect().top;
    if (innerWidth >= 760) s.ufukHedef = H - 62;
  }
  if (!s.ufuk) { s.ufuk = s.ufukHedef; s.egri = s.egriHedef; }
  sahne.yenile();
}

/* Sekmeler */
const SEKMELER = ['vakit', 'kuran', 'zikir', 'kible', 'daha', 'sunnet'];
function git(ad, ek) {
  if (!SEKMELER.includes(ad)) return;
  if (sekme === 'kible') kible.kapat();
  if (sekme === 'zikir') zikir.kapat();
  if (sekme === 'kuran' && ad !== 'kuran') kuran.kapat();
  sekme = ad; document.body.dataset.sekme = ad;
  for (const s of SEKMELER) $(s).hidden = s !== ad;
  document.querySelectorAll('nav [data-git]').forEach((b, i) => {
    const bu = b.dataset.git === (ad === 'sunnet' ? 'daha' : ad);
    bu ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    if (bu) $('nav-gunes').style.transform = `translateX(${i * 100}%)`;
  });
  history.replaceState(null, '', ad === 'vakit' ? location.pathname : '#' + ad);
  if (ad === 'kible') kible.ac();
  if (ad === 'zikir') zikir.ac(ek);
  if (ad === 'sunnet') sunnetYaz();
  if (ad === 'kuran') kuran.ac();
  if (ad === 'daha') { daha.ac(); hatirlatOzet(); dalgaOzet(); }
  yerles();
}
document.querySelectorAll('[data-git]').forEach(b => { b.onclick = () => git(b.dataset.git); });
$('not').onclick = () => (notHedef === 'hatirlat' ? hatirlatAc() : notHedef === 'dalga' ? dalgaPencere.ac() : notHedef === 'sunnet' ? git('sunnet') : takvimAc());
$('kildim').onclick = () => { const id = $('kildim').dataset.id, evet = !daha.kilinan().includes(id); daha.isaretle(id, evet); vakitYaz(); if (evet) { navigator.vibrate?.(20); ileti('Allah kabul etsin.'); } };

/* Sünnetler */
const GRUP = { gunluk: 'Her gün', cuma: 'Cuma günü', oruc: 'Nafile oruçlar', ozel: 'Ramazan ve bayram' };
function anahtar(id, ad) {
  const i = el('input', { type: 'checkbox', checked: tercih.sunnet.includes(id) });
  i.setAttribute('role', 'switch'); i.setAttribute('aria-label', `${ad} hatırlatıcısı`);
  i.onchange = () => {
    tercih.sunnet = tercih.sunnet.filter(x => x !== id);
    if (i.checked) tercih.sunnet.push(id);
    tercihKaydet();
    if (i.checked && !abonelikVar) { hatirlatAc(); }
  };
  return el('label', { className: 'anahtar' }, i);
}
function satir(s, { sure, sw = true } = {}) {
  const k = el('article', { className: 's' }, el('h4', { textContent: s.ad }));
  if (sure || s.ne_zaman) k.append(el('p', { className: 'sure', textContent: sure || s.ne_zaman }));
  k.append(el('p', { textContent: s.ne }), el('p', { className: 'kaynak', textContent: s.kaynak }));
  if (s.zikir) { const b = el('button', { type: 'button', className: 'git', textContent: 'Zikirmatikte aç' }); b.onclick = () => git('zikir', s.zikir); k.append(b); }
  if (sw && s.id) k.append(anahtar(s.id, s.ad));
  return k;
}
function sunnetYaz() {
  const simdi = Date.now(), acik = simdikiler(yer, simdi);
  const kisa = b => (b - simdi > 20 * 3600000 ? new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'long' }).format(b) + ' akşamına kadar' : `${saat(b, yer.tz)} saatine kadar`);
  const gunun = gununSunneti(gunBilgisi(yer, simdi));
  $('sunnet-simdi').replaceChildren(
    ...acik.map(({ s, bitis }) => satir(s, { sure: kisa(bitis) })),
    satir({ ...gunun, id: 'gunun' }, { sure: 'Günün sünneti' }));
  const kutu = [];
  for (const [g, ad] of Object.entries(GRUP)) kutu.push(el('h3', { textContent: ad }), ...SUNNETLER.filter(s => s.grup === g && !acik.some(a => a.s === s)).map(s => satir(s)));
  kutu.push(el('h3', { textContent: 'Günün her anında' }), ...HER_AN.filter(s => s !== gunun).map(s => satir(s)));
  $('sunnet-hepsi').replaceChildren(...kutu.filter((x, i) => !(x.tagName === 'H3' && kutu[i + 1]?.tagName !== 'ARTICLE')));
}

/* Pencereler */
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close(); } });

const sade = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
function illeriYaz() {
  const a = sade($('il-ara').value.trim());
  const l = ILLER.filter(i => sade(i.ad).includes(a));
  $('iller').replaceChildren(...(l.length ? l.map(i => {
    const b = el('button', { type: 'button', textContent: i.ad });
    if (i.ad === yer.ad) b.setAttribute('aria-current', 'true');
    b.onclick = () => yerSec(i);
    return el('li', {}, b);
  }) : [el('li', { textContent: 'Bu adla il yok. Başka yerdeysen konumunu kullan.' })]));
}
function yerSec(y) {
  yer = { ad: y.ad, lat: y.lat, lng: y.lng, tz: y.tz }; yaz('yer', yer);
  $('d-yer').close(); bakis = null; clearTimeout(bakisSon); cancelAnimationFrame(kayma);
  gunuKur(); vakitYaz(); notYaz(); kible.yenile(); if (sekme === 'sunnet') sunnetYaz(); if (sekme === 'daha') daha.ac(); yerles(); esitle(); kur();
}
$('yer').onclick = () => { $('il-ara').value = ''; $('konum-durum').textContent = ''; illeriYaz(); $('d-yer').showModal(); };
$('il-ara').oninput = illeriYaz;
$('konum').onclick = () => {
  if (!navigator.geolocation) { $('konum-durum').textContent = 'Bu tarayıcı konum vermiyor. Listeden ilini seç.'; return; }
  $('konum').disabled = true; $('konum-durum').textContent = 'Konumun bulunuyor…';
  navigator.geolocation.getCurrentPosition(p => {
    $('konum').disabled = false;
    const lat = Math.round(p.coords.latitude * 1000) / 1000, lng = Math.round(p.coords.longitude * 1000) / 1000;
    const uz = i => Math.hypot(i.lat - lat, (i.lng - lng) * Math.cos(lat * Math.PI / 180)) * 111;
    const en = ILLER.reduce((a, b) => (uz(a) < uz(b) ? a : b)), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
    const tr = tz === 'Europe/Istanbul' && uz(en) < 120;
    if (Math.abs(lat) > 65) { $('konum-durum').textContent = 'Bu enlemde güneş bazı günler doğmaz ya da batmaz, vakit hesaplanamıyor. Listeden bir il seç.'; return; }
    yerSec({ ad: tr ? (uz(en) < 12 ? en.ad : `${en.ad} yakını`) : 'Konumum', lat, lng, tz });
  }, e => {
    $('konum').disabled = false;
    $('konum-durum').textContent = e.code === 1 ? 'Konum izni kapalı. Tarayıcı ayarından açabilir ya da listeden ilini seçebilirsin.' : 'Konum bulunamadı. Listeden ilini seç.';
  }, { timeout: 12000, maximumAge: 600000 });
};

function takvimAc() {
  const d = $('d-takvim'), s = bugun.bas + GUN / 2;
  d.querySelector('thead').replaceChildren(el('tr', {}, ...['Gün', ...VAKITLER.map(v => v.ad)].map(t => el('th', { scope: 'col', textContent: t }))));
  const f = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'short', weekday: 'short' });
  d.querySelector('tbody').replaceChildren(...Array.from({ length: 30 }, (_, i) => {
    const t = s + i * GUN;
    return el('tr', { className: i ? '' : 'bugun' }, el('td', { textContent: f.format(t) }), ...gunVakitleri(yer, t).map(v => el('td', { textContent: saat(v.an, yer.tz) })));
  }));
  const g = new Intl.DateTimeFormat('tr', { timeZone: 'UTC', day: 'numeric', month: 'long', weekday: 'long' });
  $('dini').replaceChildren(...gelecekGunler(Date.now(), yer.tz).map(x => el('li', {}, el('span', { textContent: x.ad }), el('span', { textContent: g.format(x.gun * GUN) }))));
  d.showModal();
}
$('tarih').onclick = takvimAc;
$('ac-takvim').onclick = takvimAc;

/* Hatırlatıcılar */
let kayit = null, abonelikVar = false, sunucuVar = true;
const destek = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iosTarayici = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
const TABAN = SUNUCU ? SUNUCU.replace(/\/$/, '') + '/' : new URL('.', location.href).href;
const api = async (yol, govde) => {
  const r = await fetch(TABAN + 'api/' + yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
const cevir = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), k => k.charCodeAt(0));
const aynisi = (a, b) => a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

async function aboneOl() {
  const { anahtar: a } = await (await fetch(TABAN + 'api/anahtar')).json(), k = cevir(a);
  let ab = await kayit.pushManager.getSubscription();
  if (ab && !aynisi(ab.options.applicationServerKey, k)) { await ab.unsubscribe(); ab = null; }
  ab ||= await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api('abone', { abonelik: ab.toJSON(), yer: { lat: yer.lat, lng: yer.lng, tz: yer.tz }, tercih });
  abonelikVar = true;
}
let esitSayac;
function esitle() { if (!abonelikVar) return; clearTimeout(esitSayac); esitSayac = setTimeout(() => aboneOl().catch(() => ileti('Hatırlatıcılar kaydedilemedi. İnternet gelince yeniden denenecek.')), 600); }
function tercihKaydet() { yaz('tercih2', tercih); esitle(); kur(); hatirlatOzet(); }
function hatirlatOzet() { $('hatirlat-ozet').textContent = abonelikVar ? `Açık, vakit çıkmadan ${tercih.once ? tercih.once + ' dakika önce' : 'uyarı yok'}` : 'Bildirimler kapalı'; }

function bildirimDurumu() {
  const ac = $('bildirim-ac'), t = $('bildirim-durum');
  ac.hidden = false; ac.disabled = false; ac.textContent = abonelikVar ? 'Bildirimleri kapat' : 'Bildirimleri aç';
  $('bildirim-dene').hidden = !abonelikVar;
  hatirlatOzet();
  if (!sunucuVar) {
    ac.hidden = true; t.textContent = 'Uygulama kapalıyken bildirim gönderen sunucuya şu an ulaşılamıyor. Uygulama açıkken uyarılar ve ezan çalışır.';
  } else if (!destek) {
    ac.hidden = true;
    t.textContent = iosTarayici ? 'iPhone’da bildirim için önce Paylaş menüsünden Ana Ekrana Ekle’yi seç, sonra Ufuk’u oradan aç.' : 'Bu tarayıcı kapalıyken bildirim gönderemiyor. Chrome, Edge ya da Firefox’ta açmayı dene.';
  } else if (Notification.permission === 'denied') {
    ac.hidden = true; t.textContent = 'Bildirim izni kapalı. Tarayıcının site ayarlarından izin verip sayfayı yenile.';
  } else t.textContent = abonelikVar ? 'Bildirimler açık. Uygulama kapalıyken de gelir.' : 'Aşağıdan seç, sonra bildirimleri aç.';
}
$('bildirim-ac').onclick = async () => {
  const ac = $('bildirim-ac'); ac.disabled = true;
  try {
    if (abonelikVar) {
      const ab = await kayit.pushManager.getSubscription();
      if (ab) { await api('ayril', { endpoint: ab.endpoint }); await ab.unsubscribe(); }
      abonelikVar = false; ileti('Bildirimler kapatıldı.');
    } else if (await Notification.requestPermission() === 'granted') {
      kayit ||= await navigator.serviceWorker.ready;
      await aboneOl(); ileti('Bildirimler açıldı.');
    }
  } catch { ileti('Bildirim ayarı değiştirilemedi. İnternetini kontrol edip yeniden dene.'); }
  bildirimDurumu();
};
$('bildirim-dene').onclick = async () => {
  try { const ab = await kayit.pushManager.getSubscription(); await api('deneme', { endpoint: ab.endpoint }); ileti('Deneme gönderildi, birazdan gelir.'); }
  catch { ileti('Deneme gönderilemedi. Bildirimleri kapatıp yeniden aç.'); }
};
function hatirlatAc() {
  gorunum.goruldu = true; yaz('gorunum', gorunum);
  $('h-once').replaceChildren(...ONCE.map(d => el('option', { value: d, textContent: d ? `${d === 60 ? '1 saat' : d + ' dakika'} önce` : 'Kapalı' })));
  $('h-once').value = tercih.once; $('h-ezan').checked = gorunum.ezan; $('h-ekran').checked = gorunum.ekran;
  $('h-vakit').replaceChildren(...NAMAZ.map(([id, ad]) => {
    const i = el('input', { type: 'checkbox', checked: tercih.vakit.includes(id) });
    i.setAttribute('role', 'switch'); i.setAttribute('aria-label', `${ad} vakti girince haber ver`);
    i.onchange = () => { tercih.vakit = tercih.vakit.filter(x => x !== id); if (i.checked) tercih.vakit.push(id); tercihKaydet(); };
    return el('div', { className: 'h' }, el('span', { textContent: ad }), el('label', { className: 'anahtar' }, i));
  }));
  $('h-sunnet').replaceChildren(...[{ id: 'gunun', ad: 'Günün sünneti', ne_zaman: 'Her sabah küçük bir hatırlatma' }, ...SUNNETLER].map(s =>
    el('div', { className: 'h' }, el('span', { textContent: s.ad }), anahtar(s.id, s.ad))));
  [...$('h-sunnet').children].forEach((k, i) => k.firstChild.append(el('small', { textContent: i ? SUNNETLER[i - 1].ne_zaman : 'Her sabah küçük bir hatırlatma' })));
  bildirimDurumu();
  if (!$('d-hatirlat').open) $('d-hatirlat').showModal();
}
$('ac-hatirlat').onclick = hatirlatAc;
$('d-hatirlat').addEventListener('close', () => { sesSus(); if (sekme === 'sunnet') sunnetYaz(); notYaz(); });
$('h-once').onchange = e => { tercih.once = +e.target.value; tercihKaydet(); };

/* Ezan: ses/ezan.mp3 ve ses/ezan-sabah.mp3 dosyaları varsa çalınır, yoksa kısa bir ney ya da tını sesi */
const ses = new Audio(); ses.preload = 'none';
let tinlama = null, ezanSayac;
function can() {
  tinlama ||= new (window.AudioContext || window.webkitAudioContext)();
  tinlama.resume();
  [0, 1.1, 2.2].forEach((g, i) => [[392, .16], [784, .07], [1176, .03]].forEach(([f, s]) => {
    const o = tinlama.createOscillator(), k = tinlama.createGain(), t = tinlama.currentTime + g;
    o.frequency.value = f * (i === 1 ? 1.122 : 1);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(s, t + .02); k.gain.exponentialRampToValueAtTime(.0001, t + 2.4);
    o.connect(k).connect(tinlama.destination); o.start(t); o.stop(t + 2.5);
  }));
}
const dosyaVar = {};
async function sesCal(namaz) {
  const ad = namaz === 'imsak' ? 'ses/ezan-sabah.mp3' : 'ses/ezan.mp3';
  dosyaVar[ad] ??= await fetch(ad, { method: 'HEAD' }).then(r => r.ok, () => false);
  if (!dosyaVar[ad]) {
    dosyaVar.ney ??= await fetch('ses/ney.mp3', { method: 'HEAD' }).then(r => r.ok, () => false);
    if (dosyaVar.ney) { const n = new Audio('ses/ney.mp3'); await n.play(); } else can();
    return false;
  }
  if (!ses.src.endsWith(ad)) ses.src = ad;
  ses.currentTime = 0; await ses.play();
  return true;
}
function sesSus() { ses.pause(); $('ezan-dugme').textContent = 'Ezanı dinle'; }
ses.onended = () => { sesSus(); $('ezan-kutu').hidden = true; };
async function ezanKutu(namaz, baslik, cal) {
  $('ezan-ad').textContent = baslik; $('ezan-kutu').hidden = false; $('ezan-dugme').dataset.namaz = namaz;
  clearTimeout(ezanSayac); ezanSayac = setTimeout(() => { if (ses.paused) $('ezan-kutu').hidden = true; }, 10 * 60000);
  if (cal) try { if (await sesCal(namaz)) $('ezan-dugme').textContent = 'Durdur'; } catch { /* tarayıcı dokunma istiyor, düğme bekliyor */ }
}
$('ezan-dugme').onclick = async () => {
  if (!ses.paused) { sesSus(); return; }
  try { if (await sesCal($('ezan-dugme').dataset.namaz)) $('ezan-dugme').textContent = 'Durdur'; } catch { ileti('Ses çalınamadı.'); }
};
$('ezan-kapat').onclick = () => { sesSus(); $('ezan-kutu').hidden = true; };
$('ezan-dene').onclick = async () => {
  if (!ses.paused) { sesSus(); return; }
  try { if (!await sesCal('ogle')) ileti('Ezan kaydı henüz eklenmemiş, şimdilik bu ses çalar.'); } catch { ileti('Ses çalınamadı.'); }
};
/* Bildirime dokunup gelen kişi, vaktin ilk 10 dakikasındaysa ezanı dinleyebilsin. */
let sonEzan = 0;
function ezanBak() {
  if (!gorunum.ezan) return;
  const simdi = Date.now(), v = [...bugun.v].reverse().find(x => x.an <= simdi);
  if (v && v.an !== sonEzan && simdi - v.an < 10 * 60000 && tercih.vakit.includes(v.id)) { sonEzan = v.an; ezanKutu(v.id, `${NAMAZ.find(n => n[0] === v.id)[1]} vakti girdi`, false); }
}
/* Uygulama açıkken uyarılar sunucu olmadan da çalışır. */
let siraSayac;
function kur() {
  clearTimeout(siraSayac);
  const b = siradaki(yer, tercih, Date.now());
  if (!b) return;
  siraSayac = setTimeout(() => {
    const gec = Date.now() - b.an;
    if (gec < -500) { kur(); return; }
    if (gec < 120000) for (const x of b.liste) {
      if (x.ezan && gorunum.ezan) { sonEzan = b.an; ezanKutu(x.namaz, x.baslik, !document.hidden); }
      else if (gerekli(x, { [x.gun]: daha.kilinan(x.gun) })) ileti(`${x.baslik}. ${x.metin}`, 9000);
    }
    kur();
  }, Math.min(b.an - Date.now(), 3600000));
}
let ekranKilit = null;
async function ekranTut() {
  try {
    if (gorunum.ekran && !document.hidden) ekranKilit = await navigator.wakeLock.request('screen');
    else if (!gorunum.ekran) { await ekranKilit?.release(); ekranKilit = null; }
  } catch { if (gorunum.ekran && !document.hidden) ileti('Bu cihaz ekranı açık tutmaya izin vermiyor.'); }
}
document.addEventListener('visibilitychange', () => { if (gorunum.ekran) ekranTut(); });
for (const [id, ad, sonra] of [['h-ezan', 'ezan'], ['h-ekran', 'ekran', ekranTut]]) $(id).onchange = e => { gorunum[ad] = e.target.checked; yaz('gorunum', gorunum); sonra?.(); };

/* Kur'an, ezan dalgası, deniz sesi, mahya */
const kuran = kuranKur({ $, el, oku, yaz, ileti });
const dalgaPencere = dalgaKur({ $, sakin, al: () => ({ yer }) });
const deniz = denizKur();
$('ac-dalga').onclick = () => dalgaPencere.ac();
$('deniz-ses').onclick = async () => { const a = await deniz.degistir(); $('deniz-ses').setAttribute('aria-pressed', a); $('deniz-ses').textContent = a ? 'Denizi sustur' : 'Denizi dinle'; };
function dalgaOzet() {
  const d = dalgaCumlesi(Date.now(), yer);
  $('dalga-ozet').textContent = d?.suruyor && d.okunan < 81 ? `${d.w.ad} ezanı şu an ${d.il} ilinde` : 'Ezanın Türkiye’yi dolaşmasını izle';
}
const RAMAZAN_MAHYA = ['SABIR', 'ŞÜKÜR', 'İYİLİK ET', 'KANAAT', 'MERHAMET', 'ORUÇ TUT|SIHHAT BUL', 'KUR’AN AYI'];
function mahyaBul(an) {
  // Gece, akşamla başlar: imsaktan önceki saatler dünün gecesidir.
  const gece = an < bugun.v[0].an ? an - GUN / 2 : an, h = hicri(gece, yer.tz);
  // Hicri gün akşamla başladığından Ramazan geceleri bir önceki akşam başlar.
  const y = hicri(gece + GUN, yer.tz), p = parcalar(gece, yer.tz), t = Date.UTC(p.year, p.month - 1, p.day) / GUN;
  const g = gelecekGunler(gece, yer.tz).find(x => x.gun === t);
  if (g && /Kandili/.test(g.ad)) return g.ad.toLocaleUpperCase('tr').replace(' ', '|');
  if (g?.ad === 'Kadir Gecesi') return 'KADİR|GECESİ';
  if (y.ay === 9) return y.gun <= 3 ? 'HOŞ GELDİN|RAMAZAN' : y.gun >= 27 ? 'ELVEDA|RAMAZAN' : RAMAZAN_MAHYA[y.gun % RAMAZAN_MAHYA.length];
  if ((h.ay === 10 && h.gun <= 3) || (y.ay === 10 && y.gun === 1) || (h.ay === 12 && h.gun >= 9 && h.gun <= 13)) return 'BAYRAMINIZ|MÜBAREK OLSUN';
  return null;
}

/* Görünüm */
function gorunumUygula() {
  document.documentElement.dataset.arka = gorunum.arka; document.documentElement.dataset.yazi = gorunum.yazi;
  $('g-gorunum').value = gorunum.arka; $('g-yazi').value = gorunum.yazi;
  sahne.s.sade = gorunum.arka === 'sade'; sahne.yenile();
}
for (const [id, ad] of [['g-gorunum', 'arka'], ['g-yazi', 'yazi']]) $(id).onchange = e => { gorunum[ad] = e.target.value; yaz('gorunum', gorunum); gorunumUygula(); yerles(); };

/* Başlangıç */
gorunumUygula(); gunuKur(); vakitYaz(); notYaz();
git(SEKMELER.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'vakit');
addEventListener('resize', yerles);
document.fonts.ready.then(yerles);
setInterval(() => { if (!document.hidden && bakis == null) vakitYaz(); }, 1000);
if (gorunum.ekran) ekranTut();
daha.bekleyenler().then(() => { vakitYaz(); kur(); ezanBak(); });
fetch(TABAN + 'api/anahtar').then(r => { sunucuVar = r.ok; }, () => { sunucuVar = false; });
setInterval(() => { if (document.hidden) return; notYaz(); kible.yenile(); if (sakin || gorunum.arka === 'sade') sahne.yenile(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { vakitYaz(); notYaz(); if (sekme === 'sunnet') sunnetYaz(); if (sekme === 'daha') daha.ac(); daha.bekleyenler().then(vakitYaz); kur(); ezanBak(); } });
try { if (!localStorage.getItem('ufuk.yer')) { yaz('yer', yer); $('yer').click(); } } catch { /* gizli pencere */ }

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.sekme) git(e.data.sekme); if (e.data?.kildi) daha.bekleyenler().then(vakitYaz); });
  navigator.serviceWorker.register('sw.js' + (SUNUCU ? '?api=' + encodeURIComponent(SUNUCU) : '')).then(async r => {
    kayit = r;
    if (destek && Notification.permission === 'granted' && await r.pushManager.getSubscription()) { abonelikVar = true; esitle(); notYaz(); hatirlatOzet(); }
  }).catch(() => {});
}
