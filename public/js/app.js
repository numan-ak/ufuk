import { VAKITLER, gunVakitleri, saat, gunes, hicri, gelecekGunler, DINI_GUNLER, parcalar, gunBasi, namazAni, GUN } from './vakit.js';
import { SUNNETLER, simdikiler, gunBilgisi, gununSunneti } from './sunnet.js';
import { sunnetKur } from './sunnetsayfa.js';
import { VARSAYILAN, NAMAZ, ONCE, siradaki, gerekli, gunAdi } from './hatirlat.js';
import { SUNUCU } from './ayar.js';
import { dahaKur, gununAyeti } from './daha.js';
import { kuranKur } from './kuran.js';
import { dalgaKur, dalgaCumlesi } from './dalga.js';
import { ortamKur, ORTAM, SURELER } from './ortam.js';
import { ILLER } from './iller.js';
import { sahneKur } from './sahne.js';
import { kibleKur } from './kible.js';
import { durumKur, tebrik, kisaAd } from './durum.js';
import { kurKur } from './kur.js';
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
const gorunum = oku('gorunum', { arka: 'gok', yazi: '', ezanlar: NAMAZ.map(n => n[0]), boy: 'tam', nobet: false, ekran: false, goruldu: false, liste: false });
if (gorunum.ezan === false) gorunum.ezanlar = [];
delete gorunum.ezan;
let mahyaDk = 0, bakis = null, bakisSon = 0, sekme = 'vakit', bugun = null, notHedef = 'takvim';

let iletiSayac;
function ileti(m, sure = 3500) { $('ileti').textContent = m; $('ileti').classList.add('acik'); clearTimeout(iletiSayac); iletiSayac = setTimeout(() => $('ileti').classList.remove('acik'), sure); }

const sahne = sahneKur($('sahne'), { sakin });
const kible = kibleKur({ al: () => ({ yer, simdi: Date.now() }), oku, yaz, isik: v => { sahne.s.isikHedef = v; sahne.yenile(); } });
const zikir = zikirKur({ oku, yaz, ileti, sakin });
const daha = dahaKur({ ayetDurum: () => durum.ac('ayet'), ayetAc(no, n) { git('kuran'); kuran.ayetGoster(no, n); }, $, el, oku, yaz, ileti, al: () => ({ yer }), kildiDegisti(gun, namaz) { vakitYaz(); if (abonelikVar) kayit.pushManager.getSubscription().then(ab => ab && api('kildi', { endpoint: ab.endpoint, gun, namaz })).catch(() => {}); } });

/* Günün verileri */
function gunuKur() {
  const s = Date.now(), orta = gunBasi(namazAni(yer, s), yer.tz) + GUN / 2;
  bugun = { gun: gunBasi(s, yer.tz), v: gunVakitleri(yer, orta), yarin: gunVakitleri(yer, orta + GUN), h: hicri(s, yer.tz) };
  for (const v of bugun.v) v.yukseklik = gunes(v.an, yer.lat, yer.lng).yukseklik;
  Object.assign(sahne.s, { yer, vakitler: bugun.v });
  $('yer-ad').textContent = yer.ad;
  $('tarih-hicri').textContent = `${bugun.h.gun} ${bugun.h.ad} ${bugun.h.yil}`;
  $('tarih-miladi').textContent = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' }).format(s);
  $('vakitler').replaceChildren(...bugun.v.map(v => {
    const ad = NAMAZ.find(n => n[0] === v.id)?.[1], li = el('li', {}, el('button', { type: 'button', className: 'vkt' }, el('span', { textContent: v.ad }), el('time', { textContent: saat(v.an, yer.tz) })));
    li.dataset.id = v.id;
    li.firstChild.onclick = () => bak(v.an, 5000);
    if (!ad) return li;
    const zil = el('button', { type: 'button', className: 'zil', innerHTML: '<svg class="ik" aria-hidden="true"><use/></svg>' });
    zil.onclick = () => {
      const ac = !tercih.vakit.includes(v.id);
      tercih.vakit = tercih.vakit.filter(x => x !== v.id); if (ac) tercih.vakit.push(v.id);
      tercihKaydet(); satirDurum();
      if (ac && !abonelikVar) hatirlatAc(); else ileti(ac ? `${ad} vakti girince haber verilecek.` : `${ad} vaktinde bildirim gelmeyecek.`);
    };
    const kil = el('button', { type: 'button', className: 'kil', innerHTML: '<svg class="ik" aria-hidden="true"><use href="#i-tik"/></svg><span>Kıldım</span>' });
    kil.setAttribute('aria-label', `${ad} namazını kıldım`);
    kil.onclick = () => { const evet = !daha.kilinan().includes(v.id); daha.isaretle(v.id, evet); satirDurum(); if (evet) { navigator.vibrate?.(20); ileti('Allah kabul etsin.'); } };
    li.append(zil, kil);
    return li;
  }));
  $('ozet').replaceChildren(...bugun.v.map(v => {
    const b = el('button', { type: 'button' }, el('span', { textContent: v.ad }), el('time', { textContent: saat(v.an, yer.tz) })), li = el('li', {}, b);
    li.dataset.id = v.id; b.onclick = () => bak(v.an, 4000);
    return li;
  }));
  satirDurum();
}

/* Vakit listesi: kapalıyken altı saat yan yana, açılınca kıldım ve bildirim düğmeleriyle günün göğü. Geniş ekranda hep açık. */
let listeDurum = false; // Her açılışta kapalı başlar, güneşin yolu görünsün.
const listeAcik = () => listeDurum || innerWidth >= 900;
function listeUygula() {
  const a = listeAcik();
  $('gun').toggleAttribute('data-acik', a); $('vakitler').hidden = !a; $('gunes').hidden = $('serit').hidden = !a; $('ozet').hidden = a;
  $('liste-ac').setAttribute('aria-expanded', a); $('liste-ac').setAttribute('aria-label', a ? 'Günün vakitlerini küçült' : 'Namaz takibi ve bildirimleri aç'); $('liste-ac').firstChild.textContent = a ? 'Günün vakitleri' : 'Takip';
}
$('liste-ac').onclick = () => { listeDurum = !listeDurum; listeUygula(); vakitYaz(); yerles(); };
$('kildim').onclick = () => { const id = $('kildim').dataset.id, evet = !daha.kilinan().includes(id); daha.isaretle(id, evet); satirDurum(); if (evet) navigator.vibrate?.(20); };

/** Satırlardaki zil, kıldım ve "şu anki vakit" durumu. */
let satirSimdi = '';
function satirDurum() {
  const simdi = Date.now(), l = daha.kilinan(), su = [...bugun.v].reverse().find(v => v.an <= simdi)?.id;
  for (const li of $('ozet').children) li.toggleAttribute('data-simdi', li.dataset.id === su);
  const nm = NAMAZ.find(n => n[0] === su), k = $('kildim');
  k.hidden = !nm || listeAcik();
  if (!listeAcik()) $('liste-ac').firstChild.textContent = nm ? 'Takip' : 'Namaz takibi ve bildirimler';
  if (nm) { const evet = l.includes(su); k.dataset.id = su; k.setAttribute('aria-pressed', evet); k.lastElementChild.textContent = evet ? `${nm[1]} kılındı` : `${nm[1]} namazını kıldım`; }
  for (const li of $('vakitler').children) {
    const id = li.dataset.id, v = bugun.v.find(x => x.id === id), acik = tercih.vakit.includes(id), [, zil, kil] = li.children;
    li.toggleAttribute('data-simdi', id === su);
    if (!zil) continue;
    zil.setAttribute('aria-pressed', acik); zil.setAttribute('aria-label', `${v.ad} vakti girince haber ver`);
    zil.querySelector('use').setAttribute('href', acik ? '#i-zil' : '#i-zilsiz');
    kil.disabled = v.an > simdi; kil.setAttribute('aria-pressed', l.includes(id));
  }
  if (satirSimdi !== su) { satirSimdi = su; if (sekme === 'vakit') yerles(); }
}

/* Günün göğü: listenin zemini, her satırın saatindeki güneş yüksekliğinden boyanır. */
const GOK = [[-24, 13, 20, 54], [-17, 20, 28, 74], [-10, 44, 42, 102], [-5, 104, 56, 108], [-1, 160, 68, 62], [3, 164, 88, 46], [10, 58, 104, 142], [25, 30, 96, 150], [50, 22, 84, 142]];
function gokRenk(y, kis) {
  let i = GOK.findIndex(r => r[0] >= y); if (i < 0) i = GOK.length - 1;
  const b = GOK[i], a = GOK[Math.max(0, i - 1)], t = b[0] === a[0] ? 0 : Math.max(0, (y - a[0]) / (b[0] - a[0]));
  let r = [1, 2, 3].map(k => (a[k] + (b[k] - a[k]) * t) * kis);
  if (gorunum.arka === 'sade') { const g = r[0] * .35 + r[1] * .5 + r[2] * .15; r = r.map((x, k) => (g + (x - g) * .35) * .62 + [6, 6, 7][k]); }
  return `rgb(${r.map(Math.round).join(' ')})`;
}
let serit = [];
const seritY = an => { const i = Math.max(0, serit.findLastIndex(r => r.an <= an)), r = serit[i]; return r ? r.ust + r.boy * Math.min(1, Math.max(0, (an - r.an) / (r.son - r.an))) : 0; };
const seritAn = y => { const r = serit.findLast(x => x.ust <= y) || serit[0]; return r.an + (r.son - r.an) * Math.min(.999, Math.max(0, (y - r.ust) / r.boy)); };
function seritYaz() {
  if (!listeAcik()) { serit = []; return; }
  if (!$('gun').clientHeight) return;
  const ust = $('vakitler').offsetTop + 12, h = $('vakitler').offsetHeight - 24;
  serit = [...$('vakitler').children].map((li, i) => ({ an: bugun.v[i].an, son: (bugun.v[i + 1] || bugun.yarin[0]).an, ust: li.offsetTop, boy: li.offsetHeight }));
  // Gece göz yormasın diye bütün liste kısılır.
  const y = gunes(Date.now(), yer.lat, yer.lng).yukseklik, kis = .66 + .34 * Math.min(1, Math.max(0, (y + 8) / 10));
  $('serit').style.cssText = `top:${ust}px;height:${h}px`;
  $('serit').style.background = `linear-gradient(${Array.from({ length: 49 }, (_, i) => gokRenk(gunes(seritAn(ust + h * i / 48), yer.lat, yer.lng).yukseklik, kis) + ` ${(i / .48).toFixed(1)}%`).join(',')})`;
  gunesYaz();
}
function gunesYaz() { if (!serit.length) return; $('gunes').toggleAttribute('data-gece', gunes(bakis ?? Date.now(), yer.lat, yer.lng).yukseklik < -4); $('gunes').style.transform = `translateY(${seritY(bakis ?? Date.now()).toFixed(1)}px)`; }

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
const gunDk = an => Math.round((an - gunBasi(an, yer.tz)) / 60000);
const buyuk = s => s[0].toLocaleUpperCase('tr') + s.slice(1);

/** Rakamlar büyük, birimler küçük: "5 saat 17 dakika" */
function kalanYaz(t) {
  const k = $('kalan'); if (k.dataset.t === t) return; k.dataset.t = t;
  k.replaceChildren(...t.split(/(\D+)/).filter(Boolean).map(p => (/[a-z]/.test(p) ? el('small', { textContent: p }) : p)));
}
function vakitYaz() {
  const simdi = Date.now();
  if (simdi >= bugun.yarin[0].an || simdi < bugun.v[0].an || gunBasi(simdi, yer.tz) !== bugun.gun) { gunuKur(); yerles(); }
  const ramazan = bugun.h.ay === 9;
  let suanki = [...bugun.v].reverse().find(v => v.an <= simdi)?.id || 'yatsi';
  if (bakis != null) {
    const an = bakis, y = gunes(an, yer.lat, yer.lng).yukseklik;
    const tam = bugun.v.find(v => Math.abs(v.an - an) < 90000);
    $('hedef').textContent = tam ? tam.ad : 'Saat';
    kalanYaz(saat(tam ? tam.an : an, yer.tz)); $('durum').hidden = false; $('yol').hidden = true;
    const d = Math.round(Math.abs(y));
    $('durum').textContent = `${tam ? '' : buyuk(vakitIci(an)) + '. '}${d === 0 ? 'Güneş tam ufukta.' : `Güneş ufkun ${d}° ${y > 0 ? 'üstünde' : 'altında'}.`}`;
    suanki = tam?.id || [...bugun.v].reverse().find(v => v.an <= an)?.id || 'yatsi';
    const dk = gunDk(an);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', `${saat(an, yer.tz)}, ${$('durum').textContent}`);
  } else {
    const s = bugun.v.find(v => v.an > simdi) || bugun.yarin[0];
    const bas = [...bugun.v].reverse().find(v => v.an <= simdi) || bugun.v[0];
    $('hedef').textContent = `${ramazan && s.id === 'aksam' ? 'İftara' : s.yonelme} kalan`;
    kalanYaz(sureYaz(s.an - simdi)); $('durum').hidden = true; $('yol').hidden = false;
    $('yol').style.setProperty('--d', ((simdi - bas.an) / (s.an - bas.an)).toFixed(4));
    $('yol-sol').textContent = bas.id === 'gunes' ? 'Sabah vakti çıktı' : buyuk(vakitIci(simdi)).replace(' namazı', '');
    $('yol-sag').textContent = `${ramazan && s.id === 'aksam' ? 'İftar' : s.ad} ${saat(s.an, yer.tz)}`;
    const dk = gunDk(simdi);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', saat(simdi, yer.tz));
  }
  const sn = bugun.v.find(v => v.an > simdi) || bugun.yarin[0];
  $('mini').textContent = `${ramazan && sn.id === 'aksam' ? 'İftara' : sn.yonelme} ${sureYaz(sn.an - simdi).replace(' saat', ' sa').replace(' dakika', ' dk')}`;
  if (bakis == null) satirDurum();
  document.documentElement.toggleAttribute('data-gece', gunes(simdi, yer.lat, yer.lng).yukseklik < -4);
  for (const li of [...$('vakitler').children, ...$('ozet').children]) li.toggleAttribute('data-secili', li.dataset.id === suanki);
  gunesYaz();
  if (mahyaDk !== Math.floor(simdi / 60000) || bakis != null) { mahyaDk = Math.floor(simdi / 60000); sahne.s.mahya = mahyaBul(bakis ?? simdi); }
  Object.assign(sahne.s, { an: bakis ?? simdi, simdi, secili: suanki });
}

function notYaz() {
  const simdi = Date.now(), n = $('not');
  if (!gorunum.goruldu && !abonelikVar) {
    notHedef = 'hatirlat';
    n.replaceChildren(el('b', { textContent: 'Hatırlatıcıları aç' }), ', namazı kaçırma');
    return;
  }
  if (daha.dunEksik()) {
    notHedef = 'takip';
    n.replaceChildren(el('b', { textContent: 'Dün işaretlemediğin namaz var' }), ', bakmak için dokun');
    return;
  }
  const d = dalgaCumlesi(simdi, yer);
  if (d?.suruyor && d.il && d.kalan > 90000) {
    notHedef = 'dalga';
    n.replaceChildren(el('b', { textContent: `${d.w.ad} ezanı şu an ${d.il} ilinde` }), `, sana ${Math.round(d.kalan / 60000)} dk var`);
    return;
  }
  const cuma = cumaBul();
  if (cuma.i === 0 && simdi < cuma.g.v.ogle && simdi > cuma.g.v.gunes) {
    notHedef = 'cuma';
    n.replaceChildren(el('b', { textContent: 'Bugün cuma' }), `, vakit ${saat(cuma.g.v.ogle, yer.tz)}. Hazırlık için dokun`);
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

/* Güneşi sürükleme: gökte yatay, listede dikey */
let kayma = null;
const sinirla = an => Math.min(bugun.yarin[0].an - 1000, Math.max(bugun.v[0].an, an));
function bak(an, sure = 0) {
  const hedef = sinirla(an), ilk = bakis ?? Date.now();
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
      bakis = ilk + (Date.now() - ilk) * e;
      if (k >= 1) bakis = null; else kayma = requestAnimationFrame(adim);
      vakitYaz(); sahne.yenile();
    };
    kayma = requestAnimationFrame(adim);
  }, sure);
}
let sur = null;
$('gok').addEventListener('pointerdown', e => {
  cancelAnimationFrame(kayma); clearTimeout(bakisSon);
  sur = { x: e.clientX, ilk: bakis ?? Date.now() };
  $('gok').setPointerCapture(e.pointerId);
});
$('gok').addEventListener('pointermove', e => {
  if (!sur || (bakis == null && Math.abs(e.clientX - sur.x) < 5)) return;
  bakis = sinirla(sur.ilk + sahne.msOf(e.clientX - sur.x));
  vakitYaz(); sahne.yenile();
});
for (const t of ['pointerup', 'pointercancel']) $('gok').addEventListener(t, () => { if (sur && bakis != null) birak(2500); sur = null; });
$('gok').addEventListener('keydown', e => {
  const y = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
  if (!y) return;
  e.preventDefault(); cancelAnimationFrame(kayma);
  bakis = sinirla((bakis ?? Date.now()) + y * 60000);
  vakitYaz(); sahne.yenile(); birak(4000);
});

let cek = null, cekti = false;
$('gun').addEventListener('pointerdown', e => { if (e.button === 0 && listeAcik() && !e.target.closest('#eylem')) { cek = { y: e.clientY, id: e.pointerId, ust: $('gun').getBoundingClientRect().top }; cekti = false; } });
$('gun').addEventListener('pointermove', e => {
  if (!cek || e.pointerId !== cek.id) return;
  if (!cekti) { if (Math.abs(e.clientY - cek.y) < 10) return; cekti = true; $('gun').setPointerCapture(e.pointerId); cancelAnimationFrame(kayma); clearTimeout(bakisSon); }
  bakis = sinirla(seritAn(Math.max(0, e.clientY - cek.ust))); vakitYaz(); sahne.yenile();
});
for (const t of ['pointerup', 'pointercancel']) $('gun').addEventListener(t, () => { if (cekti) birak(2500); cek = null; });
$('gun').addEventListener('click', e => { if (cekti) { e.stopPropagation(); e.preventDefault(); cekti = false; } }, true);

// Kapalı listeyi yukarı, açık listenin başlığını aşağı kaydırmak da düğme gibi çalışır.
let kaydi = null;
$('gun').addEventListener('touchstart', e => { kaydi = !listeAcik() || e.target.closest('#eylem') ? e.touches[0].clientY : null; }, { passive: true });
$('gun').addEventListener('touchend', e => {
  if (kaydi == null || innerWidth >= 900) return;
  const f = e.changedTouches[0].clientY - kaydi; kaydi = null;
  if (listeAcik() ? f > 36 : f < -36) { e.preventDefault(); $('liste-ac').click(); }
});

/* Yerleşim: ufuk çizgisi ekranın neresinde */
function yerles() {
  const s = sahne.s;
  if ($('gun').hasAttribute('data-acik') !== listeAcik()) listeUygula();
  if (sekme === 'vakit') {
    const g = $('gok').getBoundingClientRect(), genis = innerWidth >= 900;
    s.gokUst = g.top; s.denizAlt = g.bottom; s.en = genis ? g.width : 0; s.dar = !genis;
    // Güneşin yolu ya bütünüyle görünür ya da hiç çizilmez.
    const tam = g.height > 150;
    s.ufukHedef = tam ? g.top + g.height * (genis ? .62 : .66) : g.bottom; s.egriHedef = tam ? 1 : 0; s.koyuHedef = tam ? 0 : .8; s.ayGoster = g.height > 60;
    seritYaz();
  } else {
    s.egriHedef = 0; s.koyuHedef = 1;
    s.ufukHedef = document.querySelector('nav').getBoundingClientRect().top;
  }
  if (!s.ufuk) { s.ufuk = s.ufukHedef; s.egri = s.egriHedef; s.koyu = s.koyuHedef; }
  sahne.yenile();
}

/* Sekmeler */
const kurulum = kurKur({ $, el, oku, yaz, ileti });
let ilkBekle = false; // Paylaşılan bağlantıyla gelen yeni kişi önce o içeriği görür, karşılama ana ekrana geçince çıkar.
const SEKMELER = ['vakit', 'kuran', 'zikir', 'kible', 'daha', 'sunnet'];
const BASLIK = { kuran: 'Kur’an', sunnet: 'Sünnet', zikir: 'Zikir', daha: 'Menü' };
function git(ad, ek) {
  if (!SEKMELER.includes(ad)) return;
  if (sekme === 'kible') kible.kapat();
  if (sekme === 'zikir') zikir.kapat();
  if (sekme === 'kuran' && ad !== 'kuran') kuran.kapat();
  sekme = ad; document.body.dataset.sekme = ad;
  for (const s of SEKMELER) $(s).hidden = s !== ad;
  document.querySelectorAll('nav [data-git]').forEach(b => {
    const bu = b.dataset.git === ad;
    bu ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  });
  $('yer').hidden = ad !== 'vakit' && ad !== 'kible'; $('tarih').hidden = ad !== 'vakit'; $('mini').hidden = ad === 'vakit';
  $('bolum').hidden = !BASLIK[ad]; $('bolum').textContent = BASLIK[ad] || '';
  history.replaceState(null, '', ad === 'vakit' ? location.pathname : '#' + ad);
  if (ad === 'kible') kible.ac();
  if (ad === 'zikir') zikir.ac(ek);
  if (ad === 'sunnet') sunnet.ac();
  if (ad === 'kuran') kuran.ac();
  if (ad === 'daha') { daha.ac(); const c = cumaBul(); $('cuma-ozet').textContent = c.i === 7 ? '7 gün sonra' : cumaNe(c.i); const g = gelecekGunler(Date.now(), yer.tz)[0]; $('takvim-ozet').textContent = g ? (g.kalan ? `${g.ad} ${g.kalan} gün sonra` : `Bugün ${g.ad}`) : '30 günlük vakitler'; hatirlatOzet(); dalgaOzet(); }
  yerles();
  if (ad === 'vakit' && ilkBekle) { ilkBekle = false; kurulum.karsila(ilkAcilis); }
}
document.querySelectorAll('[data-git]').forEach(b => { b.onclick = () => git(b.dataset.git); });
$('not').onclick = () => (notHedef === 'hatirlat' ? hatirlatAc() : notHedef === 'cuma' ? cumaAc() : notHedef === 'dalga' ? dalgaPencere.ac() : notHedef === 'sunnet' ? git('sunnet') : notHedef === 'takip' ? $('ac-kaza').click() : takvimAc());

/* Sünnetler */
const sunnet = sunnetKur({
  $, el, oku, yaz, git, durum: x => durum.ac(x), al: () => ({ yer }), hatirlaticiAcik: id => tercih.sunnet.includes(id),
  hatirlatici(id) {
    const ac = !tercih.sunnet.includes(id);
    tercih.sunnet = tercih.sunnet.filter(x => x !== id); if (ac) tercih.sunnet.push(id);
    tercihKaydet(); if (ac && !abonelikVar) hatirlatAc();
  }
});
function anahtar(id, ad) {
  const i = el('input', { type: 'checkbox', checked: tercih.sunnet.includes(id) });
  i.setAttribute('role', 'switch'); i.setAttribute('aria-label', `${ad} hatırlatıcısı`);
  i.onchange = () => { tercih.sunnet = tercih.sunnet.filter(x => x !== id); if (i.checked) tercih.sunnet.push(id); tercihKaydet(); };
  return el('label', { className: 'anahtar' }, i);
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
  gunuKur(); vakitYaz(); notYaz(); kible.yenile(); if (sekme === 'sunnet') sunnet.ac(); if (sekme === 'daha') daha.ac(); yerles(); esitle(); kur();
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
  const d = $('d-takvim'), s = bugun.gun + GUN / 2;
  d.querySelector('thead').replaceChildren(el('tr', {}, ...['Gün', ...VAKITLER.map(v => v.ad)].map(t => el('th', { scope: 'col', textContent: t }))));
  const f = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'short', weekday: 'short' });
  d.querySelector('tbody').replaceChildren(...Array.from({ length: 30 }, (_, i) => {
    const t = s + i * GUN;
    return el('tr', { className: i ? '' : 'bugun' }, el('td', { textContent: f.format(t) }), ...gunVakitleri(yer, t).map(v => el('td', { textContent: saat(v.an, yer.tz) })));
  }));
  const g = new Intl.DateTimeFormat('tr', { timeZone: 'UTC', day: 'numeric', month: 'long', weekday: 'long' });
  const l = gelecekGunler(Date.now(), yer.tz).map(x => el('li', {}, el('span', {}, el('b', { textContent: x.ad }), el('small', { textContent: g.format(x.gun * GUN) })), el('span', { textContent: x.kalan ? `${x.kalan} gün` : 'Bugün' })));
  $('dini').replaceChildren(...l.slice(0, 3)); $('dini-sonra').hidden = l.length < 4; $('dini-sonra').open = false; $('dini-sonra').lastElementChild.replaceChildren(...l.slice(3));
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
function tercihKaydet() { yaz('tercih2', tercih); esitle(); kur(); hatirlatOzet(); satirDurum(); }
function hatirlatOzet() { $('hatirlat-ozet').textContent = abonelikVar ? 'Açık' : 'Kapalı'; }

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
  $('h-once').value = tercih.once; $('h-boy').value = gorunum.boy; $('h-nobet').checked = gorunum.nobet; nobetNot(); $('h-ekran').checked = gorunum.ekran;
  $('h-vakit').replaceChildren(...NAMAZ.map(([id, ad]) => {
    const i = el('select', {}, ...[['ezan', 'Ezan okunsun'], ['haber', 'Yalnızca bildirim'], ['', 'Kapalı']].map(([value, textContent]) => el('option', { value, textContent })));
    i.setAttribute('aria-label', `${ad} vakti girince`); i.value = !tercih.vakit.includes(id) ? '' : gorunum.ezanlar.includes(id) ? 'ezan' : 'haber';
    i.onchange = () => {
      tercih.vakit = tercih.vakit.filter(x => x !== id); if (i.value) tercih.vakit.push(id);
      gorunum.ezanlar = gorunum.ezanlar.filter(x => x !== id); if (i.value !== 'haber') gorunum.ezanlar.push(id);
      yaz('gorunum', gorunum); tercihKaydet();
    };
    return el('div', { className: 'h' }, el('span', { textContent: ad }), i);
  }));
  $('h-sunnet').replaceChildren(...[{ id: 'gunun', ad: 'Günün sünneti', ne_zaman: 'Her sabah küçük bir hatırlatma' }, ...SUNNETLER].map(s =>
    el('div', { className: 'h' }, el('span', { textContent: s.ad }), anahtar(s.id, s.ad))));
  [...$('h-sunnet').children].forEach((k, i) => k.firstChild.append(el('small', { textContent: i ? SUNNETLER[i - 1].ne_zaman : 'Her sabah küçük bir hatırlatma' })));
  bildirimDurumu();
  if (!$('d-hatirlat').open) $('d-hatirlat').showModal();
}
$('ac-hatirlat').onclick = hatirlatAc;
$('d-hatirlat').addEventListener('close', () => { sesSus(); if (sekme === 'sunnet') sunnet.ac(); notYaz(); });
$('h-once').onchange = e => { tercih.once = +e.target.value; tercihKaydet(); };

/*
  Ezan. Tek çalar üç iş görür: ezan okur, dinletir, nöbet tutar.
  Nöbet: duyulmayacak kadar kısık bir kayıt döner; telefon ses çalan sayfayı uyutmadığı için vakit gelince aynı çalar ezana geçer.
*/
const ses = new Audio(); ses.preload = 'none';
const TEKBIR = 16.8; // kayıtta ilk tekbirlerin bittiği an, saniye
let tinlama = null, ezanSayac, mod = '', okunan = '', yalnizTekbir = false;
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
// Kayıt bir kez indirilip cihazda saklanır: internetsiz de, beklemeden de çalar.
const sesHazir = {}, sesAdres = {};
function sesAl(ad) {
  return sesHazir[ad] ||= (async () => {
    const yol = `ses/${ad}.mp3`, c = await caches.open('ufuk-ses').catch(() => null);
    let r = await c?.match(yol);
    if (!r) {
      r = await fetch(yol);
      if (r.status === 404) return null;
      if (!r.ok) throw 0;
      await c?.put(yol, r.clone()).catch(() => {});
    }
    return sesAdres[ad] = URL.createObjectURL(await r.blob());
  })().catch(() => { delete sesHazir[ad]; return null; });
}
const ezanOkunuyor = () => mod === 'ezan' && !ses.paused;
async function sesCal(namaz) {
  if (gorunum.boy === 'tini') { can(); return false; }
  const url = sesAdres.ezan || await sesAl('ezan');
  if (!url) { can(); return false; }
  ortam.sus(); kuran.sus(); mod = 'ezan'; okunan = NAMAZ.find(n => n[0] === namaz)?.[1] || ''; yalnizTekbir = namaz === 'imsak' || gorunum.boy === 'tekbir';
  ses.loop = false; if (ses.src !== url) ses.src = url;
  ses.currentTime = 0; medyaYaz(); await ses.play();
  return true;
}
function sesSus() { if (mod === 'ezan') { mod = ''; ses.pause(); nobetTut(); } $('ezan-dugme').textContent = 'Ezanı dinle'; }
function ezanBitti() { sesSus(); $('ezan-kutu').hidden = true; }
ses.onended = ezanBitti;
ses.ontimeupdate = () => { if (mod === 'ezan') { if (yalnizTekbir && ses.currentTime >= TEKBIR) ezanBitti(); } else siraBak(); };
ses.onpause = () => { if (!ses.paused) return; if (mod === 'nobet') { mod = ''; nobetNot(); medyaYaz(); } else if (mod === 'ezan' && !ses.ended) $('ezan-dugme').textContent = 'Ezanı dinle'; };

/* Nöbet, tarayıcı izin vermezse ilk dokunuşta başlar. */
async function nobetTut() {
  if (!gorunum.nobet || mod) return;
  mod = 'nobet'; ses.loop = true; ses.src = 'ses/nobet.mp3';
  try { await ses.play(); } catch { if (mod === 'nobet') mod = ''; }
  nobetNot(); medyaYaz();
}
const siradakiEzan = () => { const s = Date.now(), v = [...bugun.v, ...bugun.yarin].find(x => x.an > s && tercih.vakit.includes(x.id) && gorunum.ezanlar.includes(x.id)); return v && { ad: NAMAZ.find(n => n[0] === v.id)[1], saat: saat(v.an, yer.tz) }; };
function nobetNot() {
  const e = siradakiEzan();
  $('nobet-not').textContent = !gorunum.nobet ? 'Telefon kilitliyken de ezan okunur' : !e ? 'Yukarıdan en az bir vakit için ezanı seç' : mod === 'nobet' ? `Nöbette. ${e.ad} ezanı ${e.saat} olunca okunacak. Ufuk’u kapatma, arkada açık kalsın` : 'Ekrana bir kez dokununca başlar';
}
$('h-nobet').onchange = e => {
  gorunum.nobet = e.target.checked; yaz('gorunum', gorunum);
  if (gorunum.nobet) { sesAl('ezan'); nobetTut(); } else if (mod === 'nobet') { mod = ''; ses.pause(); nobetNot(); medyaYaz(); } else nobetNot();
};
$('h-boy').onchange = e => { gorunum.boy = e.target.value; yaz('gorunum', gorunum); };
addEventListener('pointerup', () => nobetTut());

/* Kilit ekranındaki ses kartı */
function medyaYaz() {
  if (!('mediaSession' in navigator)) return;
  const l = ortam.calanlar, e = mod === 'nobet' && siradakiEzan();
  const baslik = mod === 'ezan' ? `${okunan} ezanı` : l.length ? `${l.join(', ')} sesi` : e ? `${e.ad} ezanı ${e.saat}` : '';
  navigator.mediaSession.metadata = baslik ? new MediaMetadata({ title: baslik, artist: mod === 'nobet' && !l.length ? 'Ufuk, ezan nöbeti' : 'Ufuk', artwork: [{ src: 'simge/192.png', sizes: '192x192', type: 'image/png' }] }) : null;
  const dur = () => { if (mod === 'ezan') ezanBitti(); else if (ortam.calanlar.length) ortam.sus(); else if (mod === 'nobet') { mod = ''; ses.pause(); nobetNot(); } };
  for (const a of ['pause', 'stop']) try { navigator.mediaSession.setActionHandler(a, baslik ? dur : null); } catch { /* desteklenmiyor */ }
}

async function ezanKutu(namaz, baslik, cal) {
  $('ezan-ad').textContent = baslik; $('ezan-kutu').hidden = false; $('ezan-dugme').dataset.namaz = namaz;
  clearTimeout(ezanSayac); ezanSayac = setTimeout(() => { if (!ezanOkunuyor()) $('ezan-kutu').hidden = true; }, 10 * 60000);
  if (cal) try { if (await sesCal(namaz)) $('ezan-dugme').textContent = 'Durdur'; } catch { if (mod === 'ezan') { mod = ''; nobetTut(); } /* tarayıcı dokunma istiyor, düğme bekliyor */ }
}
$('ezan-dugme').onclick = async () => {
  if (ezanOkunuyor()) { sesSus(); return; }
  try { if (await sesCal($('ezan-dugme').dataset.namaz)) $('ezan-dugme').textContent = 'Durdur'; } catch { ileti('Ses çalınamadı.'); }
};
$('ezan-kapat').onclick = ezanBitti;
$('ezan-dene').onclick = async () => {
  if (ezanOkunuyor()) { sesSus(); return; }
  try { if (!await sesCal('ogle') && gorunum.boy !== 'tini') ileti('Ezan kaydına şu an ulaşılamıyor, onun yerine bu ses çalar.'); } catch { ileti('Ses çalınamadı.'); }
};
/* Bildirime dokunup gelen kişi, vaktin ilk 10 dakikasındaysa ezanı dinleyebilsin. */
let sonEzan = 0;
function ezanBak(cal = false) {
  const simdi = Date.now(), v = [...bugun.v].reverse().find(x => x.an <= simdi);
  if (!v || simdi - v.an >= 10 * 60000 || !tercih.vakit.includes(v.id) || !gorunum.ezanlar.includes(v.id) || ezanOkunuyor()) return;
  if (v.an !== sonEzan || cal) { sonEzan = v.an; ezanKutu(v.id, `${NAMAZ.find(n => n[0] === v.id)[1]} vakti girdi`, cal); }
}
/* Uygulama açıkken uyarılar sunucu olmadan da çalışır. */
let siraSayac, bekleyen = null;
function kur() {
  clearTimeout(siraSayac);
  bekleyen = siradaki(yer, tercih, Date.now());
  if (bekleyen) siraSayac = setTimeout(() => { if (!siraBak()) kur(); }, Math.min(Math.max(0, bekleyen.an - Date.now()), 3600000));
}
/** Vakti gelen uyarıyı verir. Zamanlayıcı arkada gecikebildiği için çalan sesin kendisi de burayı yoklar. */
function siraBak() {
  const b = bekleyen, gec = b ? Date.now() - b.an : -1;
  if (gec < 0) return false;
  bekleyen = null;
  if (gec < 120000) for (const x of b.liste) {
    if (x.ezan && gorunum.ezanlar.includes(x.namaz)) { sonEzan = b.an; ezanKutu(x.namaz, x.baslik, !document.hidden || mod === 'nobet' || ortam.calanlar.length > 0); }
    else if (gerekli(x, { [x.gun]: daha.kilinan(x.gun) })) ileti(`${x.baslik}. ${x.metin}`, 9000);
  }
  gunuKur(); medyaYaz(); nobetNot(); kur();
  return true;
}
let ekranKilit = null;
async function ekranTut() {
  try {
    if (gorunum.ekran && !document.hidden) ekranKilit = await navigator.wakeLock.request('screen');
    else if (!gorunum.ekran) { await ekranKilit?.release(); ekranKilit = null; }
  } catch { if (gorunum.ekran && !document.hidden) ileti('Bu cihaz ekranı açık tutmaya izin vermiyor.'); }
}
document.addEventListener('visibilitychange', () => { if (gorunum.ekran) ekranTut(); });
for (const [id, ad, sonra] of [['h-ekran', 'ekran', ekranTut]]) $(id).onchange = e => { gorunum[ad] = e.target.checked; yaz('gorunum', gorunum); sonra?.(); };

/* Kur'an, ezan dalgası, mahya */
const kuran = kuranKur({
  $, el, oku, yaz, ileti, durum: x => durum.ac(x), bugun: () => gunAdi(Date.now(), yer.tz),
  // Hatim için: Ramazan'a ya da Ramazan'daysak bayrama kalan gün
  ramazan() {
    const orta = gunBasi(Date.now(), yer.tz) + GUN / 2, icinde = hicri(orta, yer.tz).ay === 9; let n = 1;
    while (n < 400 && (hicri(orta + n * GUN, yer.tz).ay === 9) === icinde) n++;
    return { gun: n, ad: icinde ? 'Ramazan bitene kadar' : 'Ramazan’a kadar' };
  }
});
const dalgaPencere = dalgaKur({ $, sakin, al: () => ({ yer }) });
/* Cuma */
function cumaBul() {
  const orta = gunBasi(Date.now(), yer.tz) + GUN / 2;
  for (let i = 0; i < 8; i++) { const g = gunBilgisi(yer, orta + i * GUN); if (g.haftaGunu === 5 && g.v.aksam > Date.now()) return { g, i }; }
}
const cumaNe = i => (i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : i === 7 ? 'Haftaya cuma' : `${i} gün sonra`);
function cumaAc() {
  const { g, i } = cumaBul(), s = an => saat(an, yer.tz);
  $('cuma-vakit').textContent = `${cumaNe(i)}, vakit ${s(g.v.ogle)} saatinde girer.`;
  const git_ = { kehf: ['Kehf suresini aç', () => { git('kuran'); kuran.sureAc(18); }], salavat: ['Salavat çek', () => git('zikir', 'salavat')] };
  $('cuma-liste').replaceChildren(...SUNNETLER.filter(x => x.grup === 'cuma').map(x => {
    const k = el('div', { className: 'cuma' }, el('div', { className: 'cuma-ust' }, el('b', { textContent: x.ad }), anahtar(x.id, x.ad)), el('p', { textContent: x.ne }), el('p', { className: 'kaynak', textContent: x.kaynak }));
    if (x.id === 'icabet') k.children[1].append(` ${cumaNe(i)} ${s(g.v.aksam - 3600000)} ile ${s(g.v.aksam)} arası.`);
    if (git_[x.id]) { const b = el('button', { type: 'button', className: 'yumusak', textContent: git_[x.id][0] }); b.onclick = () => { $('d-cuma').close(); git_[x.id][1](); }; k.append(b); }
    return k;
  }));
  $('d-cuma').showModal();
}
$('ac-cuma').onclick = cumaAc; $('cuma-durum').onclick = () => durum.ac('cuma');

/* Durum görselleri */
function ozelGun() {
  const p = parcalar(Date.now(), yer.tz), b = Date.UTC(p.year, p.month - 1, p.day) / GUN;
  // Bayram günleri boyunca (Ramazan 3, Kurban 4 gün) bayram mesajı öne gelir.
  return DINI_GUNLER.find(g => g.gun < b && b - g.gun < ({ 'Ramazan Bayramı': 3, 'Kurban Bayramı': 4 }[g.ad] || 0)) || DINI_GUNLER.find(g => g.gun >= b);
}
const durum = durumKur({
  $, el, oku, yaz, ileti,
  kaynaklar() {
    const p = parcalar(Date.now(), yer.tz), b = Date.UTC(p.year, p.month - 1, p.day) / GUN, g = ozelGun(), cuma = cumaBul();
    const soz = (n, baslik, yol) => { const a = gununAyeti(yer, n); return { baslik, ar: a.ar, metin: a.anlam, kaynak: `${a.sure} ${a.no}${a.bolum ? ' (bir bölümü)' : ''}, kısa anlamı`, yol: yol ?? `a/${a.yer.replace('/', '-')}` }; };
    const l = [
      { id: 'cuma', ad: 'Cuma', uzak: cuma.i, cok: true, kart: n => soz(n, 'Hayırlı cumalar', 'g/cuma') },
      ...(g ? [{ id: 'ozel', ad: g.ad, uzak: Math.max(0, g.gun - b) - .5, cok: true, kart: n => soz(n, tebrik(g.ad), 'g/' + kisaAd(g.ad)) }] : []),
      { id: 'ayet', ad: 'Günün ayeti', uzak: 1.5, cok: true, kart: n => soz(n) },
      { id: 'sunnet', ad: 'Günün sünneti', uzak: 1.6, kart: () => { const s = gununSunneti(gunBilgisi(yer, gunBasi(Date.now(), yer.tz) + GUN / 2)); return { baslik: s.ad, metin: s.ne, kaynak: s.kaynak, yol: 'g/sunnet' }; } }
    ];
    return l.sort((x, y) => x.uzak - y.uzak);
  }
});
$('ac-durum').onclick = () => durum.ac();
$('ac-dalga').onclick = () => dalgaPencere.ac();

/* Huzur sesleri */
const ortam = ortamKur({
  hazir: ad => sesAdres[ad], sakla: ad => sesAl(ad), tik: () => { siraBak(); ortamSure(); },
  degisti() { ortamYaz(); medyaYaz(); }
});
function ortamYaz() {
  const l = ortam.calanlar;
  $('ac-ortam').setAttribute('aria-pressed', l.length > 0); $('ortam-ozet').textContent = l.length > 2 ? `${l.length} ses çalıyor` : l.join(' ve ');
  for (const b of $('ortam-liste').children) b.setAttribute('aria-pressed', ortam.acikMi(b.dataset.id));
  ortamSure();
}
let ortamDk = 0;
function ortamSure() {
  if (!ortam.kalan) ortamDk = 0;
  const kalan = Math.ceil(ortam.kalan / 60000);
  [...$('ortam-sure').children].forEach((b, i) => { const [dk, ad] = SURELER[i], bu = dk === ortamDk; b.setAttribute('aria-pressed', bu); const y = bu && dk ? `${kalan} dk` : ad; if (b.textContent !== y) b.textContent = y; });
}
$('ortam-liste').replaceChildren(...ORTAM.map(([id, ad]) => {
  const b = el('button', { type: 'button', innerHTML: `<svg class="ik" aria-hidden="true"><use href="#i-${id}"/></svg><b>${ad}</b>` }); b.dataset.id = id;
  b.onclick = async () => { if (!await ortam.degistir(id)) ileti('Ses açılamadı. İnternetini kontrol et.'); }; return b;
}));
$('ortam-sure').replaceChildren(...SURELER.map(([dk, ad]) => { const b = el('button', { type: 'button', textContent: ad }); b.onclick = () => { ortamDk = dk; ortam.sure(dk); }; return b; }));
$('ac-ortam').onclick = () => { ortamYaz(); $('d-ortam').showModal(); };
function dalgaOzet() {
  const d = dalgaCumlesi(Date.now(), yer);
  $('dalga-ozet').textContent = d?.suruyor && d.okunan < 81 ? `${d.w.ad} ezanı şu an ${d.il} ilinde` : 'Ezanın Türkiye’yi dolaşmasını izle';
}
const RAMAZAN_MAHYA = ['SABIR', 'ŞÜKÜR', 'İYİLİK ET', 'KANAAT', 'MERHAMET', 'ORUÇ TUT|SIHHAT BUL', 'KUR’AN AYI'];
function mahyaBul(an) {
  // Gece, akşamla başlar: imsaktan önceki saatler dünün gecesidir.
  const gece = namazAni(yer, an), h = hicri(gece, yer.tz);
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
gorunumUygula(); listeUygula(); gunuKur(); vakitYaz(); notYaz();
// Paylaşılan bağlantılar: ?ayet=2:153, ?ac=cuma, #sunnet
const gelen = new URLSearchParams(location.search), gelenAyet = /^(\d{1,3}):(\d{1,3})$/.exec(gelen.get('ayet') || ''), ezanla = location.hash === '#ezan', ilkSekme = SEKMELER.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'vakit';
if (location.search) history.replaceState(null, '', location.pathname + location.hash);
git(ilkSekme);
if (gelenAyet && +gelenAyet[1] >= 1 && +gelenAyet[1] <= 114 && +gelenAyet[2] >= 1) { ilkBekle = true; git('kuran'); kuran.ayetGoster(+gelenAyet[1], +gelenAyet[2]); }
else if (gelen.get('ac') === 'cuma') { ilkBekle = true; git('daha'); cumaAc(); }
else if (ilkSekme !== 'vakit') ilkBekle = true;
addEventListener('resize', yerles);
new ResizeObserver(() => { if (sekme === 'vakit') yerles(); }).observe($('gok'));
document.fonts.ready.then(yerles);
setInterval(() => { if (!document.hidden && bakis == null) vakitYaz(); }, 1000);
if (gorunum.ekran) ekranTut();
daha.bekleyenler().then(() => { vakitYaz(); kur(); ezanBak(ezanla); });
if (gorunum.ezanlar.length && yer) setTimeout(() => sesAl('ezan'), 8000);
fetch(TABAN + 'api/anahtar').then(r => { sunucuVar = r.ok; }, () => { sunucuVar = false; });
setInterval(() => { if (document.hidden) return; notYaz(); kible.yenile(); if (sekme === 'vakit') seritYaz(); if (sakin || gorunum.arka === 'sade') sahne.yenile(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { vakitYaz(); notYaz(); if (sekme === 'sunnet') sunnet.ac(); if (sekme === 'daha') daha.ac(); daha.bekleyenler().then(vakitYaz); kur(); ezanBak(); } });
/* İlk açılış: önce yer, sonra bildirim sorusu */
function ilkAcilis() { try {
  if (!localStorage.getItem('ufuk.yer')) {
    yaz('yer', yer); $('hosgeldin').hidden = false; $('yer').click();
    $('d-yer').addEventListener('close', () => {
      $('hosgeldin').hidden = true;
      if (iosTarayici || !destek || !sunucuVar || Notification.permission !== 'default') return;
      $('d-izin').showModal();
    }, { once: true });
  }
} catch { /* gizli pencere */ } }
if (!ilkBekle) kurulum.karsila(ilkAcilis);
$('izin-hayir').onclick = () => $('d-izin').close();
$('izin-evet').onclick = async () => {
  $('d-izin').close();
  gorunum.goruldu = true; yaz('gorunum', gorunum);
  if (!abonelikVar) await $('bildirim-ac').onclick();
  notYaz();
};

/* Ana ekrana ekleme, paylaşma, yedekleme, hakkında */
$('paylas').onclick = async () => {
  const v = { title: 'Ufuk', text: 'Namaz vakitlerini gökyüzünden okuyan, ücretsiz ve reklamsız uygulama:', url: new URL('.', location.href).href };
  try { if (navigator.share) await navigator.share(v); else { await navigator.clipboard.writeText(v.url); ileti('Adres kopyalandı.'); } }
  catch (e) { if (e.name !== 'AbortError') ileti(v.url, 8000); }
};
$('ac-hakkinda').onclick = () => $('d-hakkinda').showModal();
const YEDEK = ['yer', 'tercih2', 'gorunum', 'takip', 'zikir', 'sunnet', 'kuran'];
$('ac-yedek').onclick = () => { $('yedek-onay').hidden = true; $('d-yedek').showModal(); };
$('yedek-al').onclick = () => {
  const veri = {}; for (const k of YEDEK) { const d = localStorage.getItem('ufuk.' + k); if (d) veri[k] = JSON.parse(d); }
  const u = URL.createObjectURL(new Blob([JSON.stringify({ ufuk: 1, tarih: new Date().toISOString(), veri }, null, 1)], { type: 'application/json' }));
  const a = el('a', { href: u, download: `ufuk-yedek-${gunAdi(Date.now(), yer.tz)}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  ileti('Yedek dosyası indirildi. Güvendiğin bir yere kaydet.', 5000);
};
let yedekVeri = null;
// Bozuk ya da elle değiştirilmiş bir dosya uygulamayı açılmaz hale getirmesin: yalnızca beklenen biçimdeki bölümler alınır.
const nesne = x => !!x && typeof x === 'object' && !Array.isArray(x), diziler = x => nesne(x) && Object.values(x).every(Array.isArray), sayilar = x => nesne(x) && Object.values(x).every(Number.isFinite);
const BICIM = {
  yer: d => typeof d.ad === 'string' && Number.isFinite(d.lat) && Math.abs(d.lat) <= 65 && Number.isFinite(d.lng) && (() => { try { new Intl.DateTimeFormat('tr', { timeZone: d.tz }); return !!d.tz; } catch { return false; } })(),
  tercih2: d => Array.isArray(d.vakit) && Array.isArray(d.sunnet) && ONCE.includes(d.once), gorunum: nesne,
  takip: d => diziler(d.gunler) && sayilar(d.kaza) && diziler(d.oruc), sunnet: d => diziler(d.gunler),
  zikir: d => sayilar(d.sayilar) && (!d.ozel || (typeof d.ozel.ad === 'string' && Number.isFinite(d.ozel.hedef))),
  kuran: d => (d.son == null || (Array.isArray(d.son) && d.son.length === 2 && d.son.every(Number.isInteger) && d.son[0] >= 1 && d.son[0] <= 114 && d.son[1] >= 1))
    && (d.kayit == null || (Array.isArray(d.kayit) && d.kayit.every(x => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 1 && x[0] <= 114 && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 286)))
    && (d.hatim == null || (nesne(d.hatim) && (!d.hatim.bit || (Number.isInteger(d.hatim.sayfa) && d.hatim.sayfa >= 0 && d.hatim.sayfa < 604 && Number.isFinite(Date.parse(d.hatim.bit)) && nesne(d.hatim.gun)))))
};
$('yedek-yukle').onclick = () => $('yedek-dosya').click();
$('yedek-dosya').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = f.size < 2e6 && JSON.parse(await f.text());
    if (d?.ufuk !== 1 || !nesne(d.veri)) throw 0;
    yedekVeri = Object.fromEntries(YEDEK.filter(k => nesne(d.veri[k]) && BICIM[k](d.veri[k])).map(k => [k, d.veri[k]]));
    if (!Object.keys(yedekVeri).length) throw 0;
    const t = new Date(d.tarih);
    $('yedek-metin').textContent = `${isNaN(t) ? 'Seçtiğin' : new Intl.DateTimeFormat('tr', { dateStyle: 'long', timeStyle: 'short' }).format(t) + ' tarihli'} yedek geri yüklenecek. Bu cihazdaki şimdiki kayıtların yerine geçer.`;
    $('yedek-onay').hidden = false; $('yedek-evet').focus();
  } catch { ileti('Bu dosya bir Ufuk yedeği değil.'); }
};
$('yedek-vazgec').onclick = () => { yedekVeri = null; $('yedek-onay').hidden = true; };
$('yedek-evet').onclick = () => {
  if (!yedekVeri) return;
  for (const k of YEDEK) if (yedekVeri[k]) localStorage.setItem('ufuk.' + k, JSON.stringify(yedekVeri[k]));
  location.reload();
};

window.ufukHazir = true;
try { sessionStorage.removeItem('ufuk.tazele'); } catch { /* gizli pencere */ }
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.sekme) git(e.data.sekme); if (e.data?.ezan) ezanBak(true); if (e.data?.kildi) daha.bekleyenler().then(vakitYaz); });
  navigator.serviceWorker.register('sw.js' + (SUNUCU ? '?api=' + encodeURIComponent(SUNUCU) : '')).then(async r => {
    kayit = r;
    if (destek && Notification.permission === 'granted' && await r.pushManager.getSubscription()) { abonelikVar = true; esitle(); notYaz(); hatirlatOzet(); }
  }).catch(() => {});
}
