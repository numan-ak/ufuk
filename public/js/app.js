import { A, IOS, SITE, dosyaKaydet, konumAcik } from './android.js';
import { EN, YEREL, T, cogul, gunAd, tebrikEn, dilDegis } from './dil.js';
import { sayfaCevir } from './sayfaen.js';
import { AYET_EN } from './ayeten.js';
import { VAKITLER, YONTEMLER, yontemBul, gunVakitleri, saat, gunes, hicri, gelecekGunler, DINI_GUNLER, parcalar, gunBasi, namazAni, GUN } from './vakit.js';
import { SUNNETLER, simdikiler, gunBilgisi, gununSunneti } from './sunnet.js';
import { sunnetKur } from './sunnetsayfa.js';
import { VARSAYILAN, NAMAZ, ONCE, siradaki, plan, gerekli, gunAdi } from './hatirlat.js';
import { SUNUCU } from './ayar.js';
import { dahaKur, gununAyeti } from './daha.js';
import { kuranKur } from './kuran.js';
import { dalgaKur, dalgaCumlesi } from './dalga.js';
import { cal, tonAc } from './ton.js';
import { ortamKur, ORTAM, SURELER } from './ortam.js';
import { ILLER, SEHIRLER } from './iller.js';
import { sahneKur } from './sahne.js';
import { kibleKur } from './kible.js';
import { durumKur, tebrik, kisaAd } from './durum.js';
import { kurKur } from './kur.js';
import { zikirKur } from './zikir.js';
import { agacCiz } from './buyume.js';

if (EN) sayfaCevir();
document.documentElement.classList.remove('cevriliyor');
const $ = id => document.getElementById(id);
const el = (ad, ozellik = {}, ...cocuk) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...cocuk); return e; };
const oku = (k, v) => { try { return { ...v, ...JSON.parse(localStorage.getItem('ufuk.' + k)) }; } catch { return { ...v }; } };
const yaz = (k, v) => { try { localStorage.setItem('ufuk.' + k, JSON.stringify(v)); } catch { /* gizli pencere ya da dolu depo */ if (window.ufukHazir) ileti(T('Kaydedilemedi. Cihazda yer kalmamış olabilir.', 'Could not save. Your device may be out of storage.')); } };
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Türkçede yöntem Diyanet'tir. İngilizcede o ülkede yaygın olan seçilir, ikisi de yer penceresinden değişir.
const yontemli = y => { if (!EN) return y; const m = yontemBul(y.tz); return { ...y, yontem: m.yontem, ...(m.hanefi && { hanefi: true }) }; };
const cihazTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
const SIFIR = yontemli(EN ? SEHIRLER.find(s => s.tz === cihazTz) || SEHIRLER[0] : ILLER.find(i => i.ad === 'İstanbul'));

let yer = oku('yer', SIFIR);
if (!Number.isFinite(yer.lat) || !Number.isFinite(yer.lng) || !yer.tz) yer = SIFIR;
const tercih = oku('tercih2', structuredClone(VARSAYILAN));
tercih.dil = EN ? 'en' : 'tr';
const gorunum = oku('gorunum', { arka: 'gok', yazi: '', ezanlar: NAMAZ.map(n => n[0]), boy: 'tam', nobet: false, ekran: false, goruldu: false, liste: false });
if (gorunum.ezan === false) gorunum.ezanlar = [];
delete gorunum.ezan;
let mahyaDk = 0, bakis = null, bakisSon = 0, sekme = 'vakit', bugun = null, notHedef = 'takvim';

let iletiSayac;
// Açık pencere sayfanın üstünde durur, ileti onun içine taşınmazsa görünmez.
function ileti(m, sure = 3500) { ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append($('ileti')); $('ileti').textContent = m; $('ileti').classList.add('acik'); clearTimeout(iletiSayac); iletiSayac = setTimeout(() => $('ileti').classList.remove('acik'), sure); }

const sahne = sahneKur($('sahne'), { sakin });
const kible = kibleKur({ al: () => ({ yer, simdi: Date.now() }), oku, yaz, isik: v => { sahne.s.isikHedef = v; sahne.yenile(); } });
const zikir = zikirKur({ oku, yaz, ileti, sakin });
const daha = dahaKur({ ayetDurum: () => durum.ac('ayet'), ayetAc(no, n) { git('kuran'); kuran.ayetGoster(no, n); }, $, el, oku, yaz, ileti, al: () => ({ yer }), kildiDegisti(gun, namaz) { vakitYaz(); bugunVer(); if (A) esitle(); else if (abonelikVar) kayit.pushManager.getSubscription().then(ab => ab && api('kildi', { endpoint: ab.endpoint, gun, namaz })).catch(() => {}); } });

/* Günün verileri */
function gunuKur() {
  const s = Date.now(), orta = gunBasi(namazAni(yer, s), yer.tz) + GUN / 2;
  bugun = { gun: gunBasi(s, yer.tz), v: gunVakitleri(yer, orta), yarin: gunVakitleri(yer, orta + GUN), h: hicri(s, yer.tz) };
  for (const v of bugun.v) v.yukseklik = gunes(v.an, yer.lat, yer.lng).yukseklik;
  Object.assign(sahne.s, { yer, vakitler: bugun.v });
  $('yer-ad').textContent = yer.ad; $('yer').setAttribute('aria-label', T(`${yer.ad}, yeri değiştir`, `${yer.ad}, change location`));
  $('tarih-hicri').textContent = `${bugun.h.gun} ${bugun.h.ad} ${bugun.h.yil}`;
  $('tarih-miladi').textContent = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' }).format(s);
  $('tarih').setAttribute('aria-label', `${$('tarih-miladi').textContent}, ${$('tarih-hicri').textContent}, ${T('takvimi aç', 'open calendar')}`);
  $('vakitler').replaceChildren(...bugun.v.map(v => {
    const ad = NAMAZ.find(n => n[0] === v.id)?.[1], li = el('li', {}, el('button', { type: 'button', className: 'vkt' }, el('i', { innerHTML: `<svg class="ik" aria-hidden="true"><use href="#i-v-${v.id}"/></svg>` }), el('span', { textContent: v.ad }), el('time', { textContent: saat(v.an, yer.tz) })));
    li.dataset.id = v.id;
    li.firstChild.onclick = () => bak(v.an, 5000);
    if (!ad) return li;
    const zil = el('button', { type: 'button', className: 'zil', innerHTML: '<svg class="ik" aria-hidden="true"><use/></svg>' });
    zil.onclick = () => {
      if (!abonelikVar && tercih.vakit.includes(v.id)) { hatirlatAc(); return; }
      const ac = !tercih.vakit.includes(v.id);
      tercih.vakit = tercih.vakit.filter(x => x !== v.id); if (ac) tercih.vakit.push(v.id);
      tercihKaydet(); satirDurum();
      if (ac && !abonelikVar) hatirlatAc(); else ileti(ac ? T(`${ad} vakti girince haber verilecek.`, `You will be notified when ${ad} begins.`) : T(`${ad} vaktinde bildirim gelmeyecek.`, `No notification for ${ad}.`));
    };
    const kil = el('button', { type: 'button', className: 'kil', innerHTML: '<svg class="ik" aria-hidden="true"><use href="#i-tik"/></svg><span>' + T('Kıldım', 'Prayed') + '</span>' });
    kil.setAttribute('aria-label', T(`${ad} namazını kıldım`, `I prayed ${ad}`));
    kil.onclick = () => { const evet = !daha.kilinan().includes(v.id); daha.isaretle(v.id, evet); satirDurum(); if (evet) { navigator.vibrate?.(20); ileti(T('Allah kabul etsin.', 'May Allah accept it.')); } };
    li.append(zil, kil);
    return li;
  }));
  $('ozet').replaceChildren(...bugun.v.map(v => {
    // Girmiş bir namaza dokununca yıldızı yanar, yeniden dokununca söner. Girmemiş vakitte göğün o saatteki hali görünür.
    const ad = NAMAZ.find(n => n[0] === v.id)?.[1], b = el('button', { type: 'button' }, el('span', { textContent: v.ad }), el('time', { textContent: saat(v.an, yer.tz) }), el('i', ad ? { innerHTML: '<svg aria-hidden="true"><use href="#i-yildiz"/></svg>' } : {})), li = el('li', {}, b);
    li.dataset.id = v.id;
    b.onclick = () => {
      if (!ad || v.an > Date.now()) return bak(v.an, 4000);
      const evet = !daha.kilinan().includes(v.id); daha.isaretle(v.id, evet); satirDurum(); notYaz();
      if (evet) { navigator.vibrate?.(20); b.lastChild.animate?.([{ transform: 'scale(.4)' }, { transform: 'scale(1.35)', offset: .6 }, { transform: 'none' }], sakin ? 0 : 420); }
    };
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
  $('liste-ac').setAttribute('aria-expanded', a); $('liste-ac').setAttribute('aria-label', a ? T('Günün vakitlerini küçült', 'Collapse prayer times') : T('Namaz takibi ve bildirimleri aç', 'Open prayer log and notifications')); $('liste-ac').firstChild.textContent = a ? T('Günün vakitleri', 'Today’s times') : T('Namaz takibi ve bildirimler', 'Prayer log and notifications');
}
$('liste-ac').onclick = () => { listeDurum = !listeDurum; listeUygula(); vakitYaz(); yerles(); };

/** Satırlardaki zil, kıldım ve "şu anki vakit" durumu. */
let satirSimdi = '', satirDk = 0;
function satirDurum() {
  const simdi = Date.now(), l = daha.kilinan(), su = [...bugun.v].reverse().find(v => v.an <= simdi)?.id;
  for (const li of $('ozet').children) {
    const id = li.dataset.id, v = bugun.v.find(x => x.id === id), ad = NAMAZ.find(n => n[0] === id)?.[1], girdi = ad && v.an <= simdi, evet = l.includes(id), b = li.firstChild;
    li.toggleAttribute('data-simdi', id === su); li.toggleAttribute('data-girdi', !!girdi); li.toggleAttribute('data-kilindi', !!ad && evet); id === su ? li.setAttribute('aria-current', 'time') : li.removeAttribute('aria-current');
    girdi ? b.setAttribute('aria-pressed', evet) : b.removeAttribute('aria-pressed');
    b.setAttribute('aria-label', girdi ? T(`${ad} namazını kıldım, ${saat(v.an, yer.tz)}`, `I prayed ${ad}, ${saat(v.an, yer.tz)}`) : `${v.ad} ${saat(v.an, yer.tz)}`);
  }
  for (const li of $('vakitler').children) {
    const id = li.dataset.id, v = bugun.v.find(x => x.id === id), acik = abonelikVar && tercih.vakit.includes(id), [, zil, kil] = li.children;
    li.toggleAttribute('data-simdi', id === su); id === su ? li.setAttribute('aria-current', 'time') : li.removeAttribute('aria-current');
    if (!zil) continue;
    zil.setAttribute('aria-pressed', acik); zil.setAttribute('aria-label', T(`${v.ad} vakti girince haber ver`, `Notify me when ${v.ad} begins`));
    zil.querySelector('use').setAttribute('href', acik ? '#i-zil' : '#i-zilsiz');
    kil.disabled = v.an > simdi; kil.setAttribute('aria-pressed', l.includes(id));
  }
  satirDk = Math.floor(simdi / 60000);
  if (satirSimdi !== su) { satirSimdi = su; sekmeTazele(); }
}

/** Vakit ya da gün değişince açık duran bölüm eski kalmasın. */
function sekmeTazele() { if (sekme === 'vakit') yerles(); else if (sekme === 'sunnet') sunnet.ac(); else if (sekme === 'daha') menuYaz(); }

/* Günün göğü: listenin zemini, her satırın saatindeki güneş yüksekliğinden boyanır. */
const GOK = [[-24, 13, 20, 54], [-17, 20, 28, 74], [-10, 44, 42, 102], [-5, 104, 56, 108], [-1, 160, 68, 62], [3, 164, 88, 46], [10, 58, 104, 142], [25, 30, 96, 150], [50, 22, 84, 142]];
function gokRenk(y, kis) {
  let i = GOK.findIndex(r => r[0] >= y); if (i < 0) i = GOK.length - 1;
  const b = GOK[i], a = GOK[Math.max(0, i - 1)], t = b[0] === a[0] ? 0 : Math.max(0, (y - a[0]) / (b[0] - a[0]));
  let r = [1, 2, 3].map(k => (a[k] + (b[k] - a[k]) * t) * kis);
  if (gorunum.arka === 'kandil') { const g = r[0] * .35 + r[1] * .5 + r[2] * .15; r = r.map((x, k) => (g + (x - g) * .35) * .62 + [6, 6, 7][k]); }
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

/** Büyük sayaç saniyeyi de gösterir: 1:14:09 */
const sayacYaz = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), i = n => String(n).padStart(2, '0'), s = Math.floor(t / 3600); return `${s ? `${s}:${i(Math.floor(t / 60) % 60)}` : Math.floor(t / 60)}:${i(t % 60)}`; };
const sureYaz = ms => {
  const sn = Math.max(0, Math.ceil(ms / 1000));
  if (sn < 60) return T(`${sn} saniye`, `${sn} sec`);
  const dk = Math.ceil(sn / 60), s = Math.floor(dk / 60), d = dk % 60;
  return [s && T(`${s} saat`, `${s} h`), d && T(`${d} dakika`, `${d} min`)].filter(Boolean).join(' ');
};
function vakitIci(an) {
  const v = [...bugun.v].reverse().find(x => x.an <= an);
  return (EN ? { imsak: 'Fajr time', gunes: 'Between Fajr and Dhuhr', ogle: 'Dhuhr time', ikindi: 'Asr time', aksam: 'Maghrib time' }[v?.id] || 'Isha time' : { imsak: 'sabah namazı vakti', gunes: 'sabah ile öğle arası', ogle: 'öğle vakti', ikindi: 'ikindi vakti', aksam: 'akşam vakti' }[v?.id] || 'yatsı vakti');
}
const gunDk = an => Math.round((an - gunBasi(an, yer.tz)) / 60000);
const buyuk = s => s[0].toLocaleUpperCase(YEREL) + s.slice(1);

/** Rakamlar büyük, birimler küçük: "5 saat 17 dakika" */
function kalanYaz(t) {
  const k = $('kalan'); if (k.dataset.t === t) return; k.dataset.t = t;
  k.replaceChildren(...t.split(/(\D+)/).filter(Boolean).map(p => (/[a-z]/.test(p) ? el('small', { textContent: p }) : p)));
}
/** saatli: saniyede iki kez gelen çağrı. Vakitler tam dakikada girer, satırlara dakikada bir bakmak yeter. */
function vakitYaz(saatli) {
  const simdi = Date.now();
  if (simdi >= bugun.yarin[0].an || simdi < bugun.v[0].an || gunBasi(simdi, yer.tz) !== bugun.gun) { gunuKur(); yerles(); sekmeTazele(); notYaz(); }
  const ramazan = bugun.h.ay === 9;
  let suanki = [...bugun.v].reverse().find(v => v.an <= simdi)?.id || 'yatsi';
  if (bakis != null) {
    const an = bakis, y = gunes(an, yer.lat, yer.lng).yukseklik;
    const tam = bugun.v.find(v => Math.abs(v.an - an) < 90000);
    $('hedef').textContent = tam ? tam.ad : T('Saat', 'Time');
    kalanYaz(saat(tam ? tam.an : an, yer.tz)); $('durum').hidden = false; $('yol').hidden = true;
    const d = Math.round(Math.abs(y));
    $('durum').textContent = `${tam ? '' : buyuk(vakitIci(an)) + '. '}${d === 0 ? T('Güneş tam ufukta.', 'The sun is right on the horizon.') : T(`Güneş ufkun ${d}° ${y > 0 ? 'üstünde' : 'altında'}.`, `The sun is ${d}° ${y > 0 ? 'above' : 'below'} the horizon.`)}`;
    suanki = tam?.id || [...bugun.v].reverse().find(v => v.an <= an)?.id || 'yatsi';
    const dk = gunDk(an);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', `${saat(an, yer.tz)}, ${$('durum').textContent}`);
  } else {
    const s = bugun.v.find(v => v.an > simdi) || bugun.yarin[0];
    const bas = [...bugun.v].reverse().find(v => v.an <= simdi) || bugun.v[0];
    $('hedef').textContent = T(`${ramazan && s.id === 'aksam' ? 'İftara' : s.yonelme} kalan`, `Time to ${ramazan && s.id === 'aksam' ? 'iftar' : s.ad}`);
    kalanYaz(sayacYaz(s.an - simdi)); $('durum').hidden = true; $('yol').hidden = false;
    $('yol').style.setProperty('--d', ((simdi - bas.an) / (s.an - bas.an)).toFixed(4));
    $('yol-sol').textContent = bas.id === 'gunes' ? T('Sabah vakti çıktı', 'Fajr has ended') : buyuk(vakitIci(simdi)).replace(' namazı', '');
    $('yol-sag').textContent = `${ramazan && s.id === 'aksam' ? T('İftar', 'Iftar') : s.ad} ${saat(s.an, yer.tz)}`;
    const dk = gunDk(simdi);
    $('gok').setAttribute('aria-valuenow', dk); $('gok').setAttribute('aria-valuetext', saat(simdi, yer.tz));
  }
  const sn = bugun.v.find(v => v.an > simdi) || bugun.yarin[0];
  $('mini').textContent = `${ramazan && sn.id === 'aksam' ? T('İftara', 'Iftar in') : EN ? `${sn.ad} in` : sn.yonelme} ${sureYaz(sn.an - simdi).replace(' saat', ' sa').replace(' dakika', ' dk')}`;
  if (bakis == null && (saatli !== true || satirDk !== Math.floor(simdi / 60000))) satirDurum();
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
    n.replaceChildren(el('b', { textContent: T('Hatırlatıcıları aç', 'Turn on reminders') }), T(', namazı kaçırma', ', never miss a prayer'));
    return;
  }
  // Yıldızların ne işe yaradığı bir gün boyunca anlatılır, ilk işaretle ya da dokunuşla biter.
  if (!gorunum.yildiz || gorunum.yildiz === gunAdi(simdi, yer.tz)) {
    if (daha.toplam()) gorunum.yildiz = 'bitti', yaz('gorunum', gorunum);
    else {
      if (!gorunum.yildiz) gorunum.yildiz = gunAdi(simdi, yer.tz), yaz('gorunum', gorunum);
      notHedef = 'yildiz';
      n.replaceChildren(el('b', { textContent: T('Kıldığın vakte dokun', 'Tap a time once you have prayed') }), T(', yıldızı yansın', ' and its star lights up'));
      return;
    }
  }
  if (daha.dunEksik()) {
    notHedef = 'takip';
    n.replaceChildren(el('b', { textContent: T('Dün işaretlemediğin namaz var', 'Some prayers from yesterday are unmarked') }), T(', bakmak için dokun', ', tap to see'));
    return;
  }
  const d = dalgaCumlesi(simdi, yer);
  if (d?.suruyor && d.il && d.kalan > 90000) {
    notHedef = 'dalga';
    n.replaceChildren(el('b', { textContent: T(`${d.w.ad} ezanı şu an ${d.il} ilinde`, `${d.w.ad} adhan is now in ${d.il}`) }), T(`, sana ${Math.round(d.kalan / 60000)} dk var`, `, ${Math.round(d.kalan / 60000)} min until yours`));
    return;
  }
  const cuma = cumaBul();
  if (cuma.i === 0 && simdi < cuma.g.v.ogle && simdi > cuma.g.v.gunes) {
    notHedef = 'cuma';
    n.replaceChildren(el('b', { textContent: T('Bugün cuma', 'It is Friday') }), T(`, vakit ${saat(cuma.g.v.ogle, yer.tz)}. Hazırlık için dokun`, `, prayer at ${saat(cuma.g.v.ogle, yer.tz)}. Tap to prepare`));
    return;
  }
  const acik = simdikiler(yer, simdi).find(x => x.s.grup !== 'oruc' && x.bitis - simdi > 60000 && x.bitis - x.bas < 7 * 3600000);
  if (acik) {
    notHedef = 'sunnet';
    n.replaceChildren(el('b', { textContent: acik.s.ad }), T(`, saat ${saat(acik.bitis, yer.tz)} olana kadar`, `, until ${saat(acik.bitis, yer.tz)}`));
    return;
  }
  notHedef = 'takvim';
  const g = gelecekGunler(simdi, yer.tz)[0];
  if (g) n.replaceChildren(el('b', { textContent: gunAd(g.ad) }), g.kalan ? T(` ${g.kalan} gün sonra`, ` in ${cogul(g.kalan, 'day')}`) : T(' bugün', ' is today')); else n.replaceChildren();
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
    s.ufukHedef = IOS ? innerHeight + 2 : document.querySelector('nav').getBoundingClientRect().top;
  }
  if (!s.ufuk) { s.ufuk = s.ufukHedef; s.egri = s.egriHedef; s.koyu = s.koyuHedef; }
  sahne.yenile();
}

/* Sekmeler */
function menuYaz() {
  daha.ac(); const c = cumaBul(); $('cuma-ozet').textContent = c.i === 7 ? T('7 gün sonra', 'in 7 days') : cumaNe(c.i);
  const g = gelecekGunler(Date.now(), yer.tz)[0]; $('takvim-ozet').textContent = g ? (g.kalan ? T(`${g.ad} ${g.kalan} gün sonra`, `${gunAd(g.ad)} in ${cogul(g.kalan, 'day')}`) : T(`Bugün ${g.ad}`, `Today: ${gunAd(g.ad)}`)) : T('30 günlük vakitler', 'Times for 30 days');
  hatirlatOzet(); dalgaOzet();
}
const kurulum = kurKur({ $, el, oku, yaz, ileti });
let ilkBekle = false; // Paylaşılan bağlantıyla gelen yeni kişi önce o içeriği görür, karşılama ana ekrana geçince çıkar.
const SEKMELER = ['vakit', 'kuran', 'zikir', 'kible', 'daha', 'sunnet'];
const BASLIK = { kuran: T('Kur’an', 'Quran'), sunnet: T('Sünnet', 'Sunnah'), zikir: T('Zikir', 'Dhikr'), daha: T('Menü', 'Menu') };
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
  if (ad === 'daha') menuYaz();
  yerles();
  if (ad === 'vakit' && ilkBekle) { ilkBekle = false; kurulum.karsila(ilkAcilis); }
}
document.querySelectorAll('[data-git]').forEach(b => { b.onclick = () => git(b.dataset.git); });
$('not').onclick = () => (notHedef === 'yildiz' ? (gorunum.yildiz = 'bitti', yaz('gorunum', gorunum), notYaz()) : notHedef === 'hatirlat' ? hatirlatAc() : notHedef === 'cuma' ? cumaAc() : notHedef === 'dalga' ? dalgaPencere.ac() : notHedef === 'sunnet' ? git('sunnet') : notHedef === 'takip' ? $('ac-kaza').click() : takvimAc());

/* Sünnetler */
const sunnet = sunnetKur({ degisti: () => bugunVer(),
  $, el, oku, yaz, git, durum: x => durum.ac(x), al: () => ({ yer }), hatirlaticiAcik: id => abonelikVar && tercih.sunnet.includes(id),
  hatirlatici(id) {
    if (!abonelikVar && tercih.sunnet.includes(id)) { hatirlatAc(); return; } // seçili ama bildirimler kapalı
    const ac = !tercih.sunnet.includes(id);
    tercih.sunnet = tercih.sunnet.filter(x => x !== id); if (ac) tercih.sunnet.push(id);
    tercihKaydet(); if (ac && !abonelikVar) hatirlatAc();
  }
});
function anahtar(id, ad) {
  const i = el('input', { type: 'checkbox', checked: tercih.sunnet.includes(id) });
  i.setAttribute('role', 'switch'); i.setAttribute('aria-label', T(`${ad} hatırlatıcısı`, `Reminder: ${ad}`));
  i.onchange = () => { tercih.sunnet = tercih.sunnet.filter(x => x !== id); if (i.checked) tercih.sunnet.push(id); tercihKaydet(); };
  return el('label', { className: 'anahtar' }, i);
}

/* Pencereler */
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { if (d.contains($('ileti'))) document.body.append($('ileti')); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close(); } });

const sade = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
function illeriYaz() {
  const a = sade($('il-ara').value.trim());
  const l = (EN ? [...SEHIRLER, ...(a ? ILLER.filter(i => i.ad !== 'İstanbul') : [])] : [...ILLER, ...(a ? SEHIRLER.filter(i => i.ad !== 'Istanbul') : [])]).filter(i => sade(i.ad).includes(a)), dis = disSonuc.a === a ? disSonuc.l : null;
  $('iller').replaceChildren(...(l.length ? l.map(i => {
    const b = el('button', { type: 'button', textContent: i.ad });
    if (i.ad === yer.ad) b.setAttribute('aria-current', 'true');
    b.onclick = () => yerSec(i);
    return el('li', {}, b);
  }) : dis?.length ? [] : [el('li', { textContent: a.length < 3 ? T('Bu adla yer yok.', 'No place with that name.') : dis && disSonuc.kopuk ? T('İnternet yok. Listeden sana en yakın ili seç.', 'You are offline. Choose the city closest to you from the list.') : dis ? T('Bu adla yer bulunamadı. Konumunu kullanabilirsin.', 'No place found with that name. You can use your location.') : T('Aranıyor…', 'Searching…') })]),
  ...(dis || []).filter(d => !l.some(i => Math.hypot(i.lat - d.lat, i.lng - d.lng) < .25)).map(d => { const b = el('button', { type: 'button', className: 'dis' }, d.ad, el('small', { textContent: d.alt })); b.onclick = () => yerSec(d); return el('li', {}, b); }));
}
/* Listede olmayan şehirler internetten aranır (Open-Meteo, GeoNames verisi). */
let disSonuc = { a: '', l: [] }, disSayac;
function disAra() {
  const q = $('il-ara').value.trim(), a = sade(q);
  clearTimeout(disSayac);
  if (a.length < 3) return;
  disSayac = setTimeout(async () => {
    let l = [], kopuk = false;
    try {
      const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=${EN ? 'en' : 'tr'}&name=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000) })).json();
      l = (r.results || []).filter(x => x.timezone && Math.abs(x.latitude) <= 65).map(x => ({ ad: x.name, alt: [x.admin1 !== x.name && x.admin1, x.country].filter(Boolean).join(', '), lat: Math.round(x.latitude * 1000) / 1000, lng: Math.round(x.longitude * 1000) / 1000, tz: x.timezone }));
    } catch { kopuk = true; /* internet yok: yerleşik liste yeter */ }
    disSonuc = { a, l, kopuk };
    if (sade($('il-ara').value.trim()) === a) illeriYaz();
  }, 350);
}
function yontemYaz() {
  $('yontem').replaceChildren(...YONTEMLER.map(([id, tr, en]) => el('option', { value: id, textContent: T(tr, en) })));
  $('yontem').value = yer.yontem || 'Turkey'; $('ikindi-mezhep').value = yer.hanefi ? '1' : '';
  $('yontem-ozet').textContent = $('yontem').selectedOptions[0].textContent + (yer.hanefi ? ', ' + T('Hanefi ikindisi', 'Hanafi Asr') : '');
}
$('yontem').onchange = $('ikindi-mezhep').onchange = () => {
  const { yontem, hanefi, ...y } = yer; yer = { ...y, yontem: $('yontem').value, ...($('ikindi-mezhep').value && { hanefi: true }), elle: true };
  yaz('yer', yer); yontemYaz(); yerDegisti();
};
function yerSec(y) {
  const { ad, lat, lng, tz, oto } = y;
  // Yöntemi elle seçen kişinin seçimi, aynı ülkede yer değiştirince korunur.
  yer = { ad, lat, lng, tz, ...(oto && { oto }), ...(yer.elle && yer.tz === tz ? { yontem: yer.yontem, ...(yer.hanefi && { hanefi: true }), elle: true } : (({ yontem, hanefi }) => ({ ...(yontem && { yontem }), ...(hanefi && { hanefi }) }))(yontemli(y))) }; yaz('yer', yer);
  $('d-yer').close(); yerDegisti();
}
/* "Bugün" widget'ı: kılınanlar, günün sünneti ve ağacın resmi. Ağacı sayfa çizer ki iki telefonda da uygulamadakinin aynısı olsun. */
const YUKLEM = { imsak: 'Sabahı', ogle: 'Öğleyi', ikindi: 'İkindiyi', aksam: 'Akşamı', yatsi: 'Yatsıyı' };
let bugunSayac;
function bugunVer() {
  if (!A) return;
  clearTimeout(bugunSayac);
  bugunSayac = setTimeout(() => {
    const an = namazAni(yer, Date.now()), gun = gunAdi(an, yer.tz), orta = gunBasi(an, yer.tz) + GUN / 2, s = sunnet.sayi(), t = el('canvas'), her = f => Object.fromEntries(NAMAZ.map(n => [n[0], f(...n)]));
    t.dataset.en = 168; t.dataset.boy = 132; agacCiz(t, s.toplam, s.bugun);
    A.bugun(JSON.stringify({
      gun, kilinan: daha.kilinan(gun), baslik: T('Bugün', 'Today'), ad: her((_, ad) => ad),
      dugme: her((id, ad) => T(`${YUKLEM[id]} kıldım`, `I prayed ${ad}`)), bitti: her((_, ad) => T(`${ad} kılındı`, `${ad} prayed`)),
      sunnetBaslik: T('Günün sünneti', 'Sunnah of the day'), sunnet: Object.fromEntries(Array.from({ length: 41 }, (_, i) => [gunAdi(orta + i * GUN, yer.tz), gununSunneti(gunBilgisi(yer, orta + i * GUN)).ad])),
      agac: t.toDataURL('image/png').split(',')[1]
    }));
  }, 60);
}
/* Telefon widget'ları: 40 günün vakitleri. Bildirimler kapalıyken de gider. */
function widgetaVer() {
  bugunVer();
  if (!A) return;
  const l = [], gun = gunBasi(Date.now(), yer.tz) + GUN / 2;
  for (let g = -1; g < 40; g++) { const h = hicri(gun + g * GUN, yer.tz); for (const v of gunVakitleri(yer, gun + g * GUN)) l.push({ an: v.an, id: v.id, ad: v.ad, kalan: T(`${h.ay === 9 && v.id === 'aksam' ? 'İftara' : v.yonelme} kalan`, `Time to ${h.ay === 9 && v.id === 'aksam' ? 'iftar' : v.ad}`) }); }
  A.widget(JSON.stringify({ yer: yer.ad, tz: yer.tz, dil: EN ? 'en' : 'tr', liste: l }));
}
function yerDegisti() {
  widgetaVer();
  bakis = null; clearTimeout(bakisSon); cancelAnimationFrame(kayma);
  gunuKur(); vakitYaz(); notYaz(); kible.yenile(); if (sekme === 'sunnet') sunnet.ac(); if (sekme === 'daha') menuYaz(); yerles(); esitle(); kur();
}
$('yer').onclick = () => { $('il-ara').value = ''; $('konum-durum').textContent = ''; illeriYaz(); yontemYaz(); if (yer.oto) $('konum-durum').textContent = T('Konumun kendiliğinden güncelleniyor. Listeden bir yer seçersen sabit kalır.', 'Your location updates by itself. If you choose a place from the list, it stays fixed.'); $('d-yer').showModal(); };
$('il-ara').oninput = () => { illeriYaz(); disAra(); };
const uzaklik = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(b.lat * Math.PI / 180)) * 111;
/** Telefonun yerinden uygulamanın yerini kurar. Hesaplanamayan enlemde null. */
function yerBul({ latitude, longitude }) {
  const y = { lat: Math.round(latitude * 1000) / 1000, lng: Math.round(longitude * 1000) / 1000 };
  if (Math.abs(y.lat) > 65) return null;
  const en = ILLER.reduce((a, b) => (uzaklik(a, y) < uzaklik(b, y) ? a : b)), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul', km = uzaklik(en, y);
  return { ad: tz === 'Europe/Istanbul' && km < 120 ? (km < 12 ? en.ad : T(`${en.ad} yakını`, `Near ${en.ad}`)) : T('Konumum', 'My location'), ...y, tz, oto: true };
}
let konumAn = 0;
$('konum').onclick = () => {
  const d = $('konum-durum');
  if (!navigator.geolocation) { d.textContent = T('Bu tarayıcı konum vermiyor. Listeden ilini seç.', 'This browser does not share your location. Choose your city from the list.'); return; }
  $('konum').disabled = true; d.textContent = T('Konumun bulunuyor…', 'Finding your location…');
  navigator.geolocation.getCurrentPosition(p => {
    $('konum').disabled = false; konumAn = Date.now();
    const y = yerBul(p.coords);
    if (!y) d.textContent = T('Bu enlemde güneş bazı günler doğmaz ya da batmaz, vakit hesaplanamıyor. Listeden bir il seç.', 'At this latitude the sun does not rise or set on some days, so times cannot be calculated. Choose a city from the list.');
    // İzin penceresi açıkken listeden yer seçip pencereyi kapatan kişinin seçimi kalır.
    else if ($('d-yer').open) yerSec(y);
  }, e => {
    $('konum').disabled = false;
    d.textContent = e.code === 1 ? A ? T('Konum izni kapalı. Telefon ayarlarından açabilir ya da listeden ilini seçebilirsin.', 'Location permission is off. Turn it on in your phone settings or choose a city from the list.') : T('Konum izni kapalı. Tarayıcı ayarından açabilir ya da listeden ilini seçebilirsin.', 'Location permission is off. Turn it on in your browser settings or choose a city from the list.')
      : A ? T('Konum bulunamadı. Telefonunun konumu kapalı olabilir. Listeden ilini de seçebilirsin.', 'Could not find your location. Location may be off on your phone. You can also choose a city from the list.') : T('Konum bulunamadı. Listeden ilini seç.', 'Could not find your location. Choose a city from the list.');
  }, { timeout: 12000, maximumAge: 600000 });
};
/* Yerini konumdan alan kişi şehir değiştirince vakitler de değişir. İzin yoksa sormaz, elle seçilen yere dokunmaz. */
async function konumTazele() {
  if (!yer.oto || Date.now() - konumAn < 900000 || !await konumAcik()) return;
  konumAn = Date.now();
  navigator.geolocation.getCurrentPosition(p => {
    const y = yerBul(p.coords);
    if (!y || !yer.oto || uzaklik(y, yer) < 3 && y.tz === yer.tz) return;
    const eski = yer.ad; yerSec(y);
    if (yer.ad !== eski) ileti(T(`Yerin güncellendi: ${yer.ad}`, `Location updated: ${yer.ad}`), 5000);
  }, () => { konumAn = 0; }, { timeout: 12000, maximumAge: 600000 });
}

function takvimAc() {
  const d = $('d-takvim'), s = bugun.gun + GUN / 2;
  d.querySelector('thead').replaceChildren(el('tr', {}, ...[T('Gün', 'Day'), ...VAKITLER.map(v => v.ad)].map(t => el('th', { scope: 'col', textContent: t }))));
  const f = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'short', weekday: 'short' });
  d.querySelector('tbody').replaceChildren(...Array.from({ length: 30 }, (_, i) => {
    const t = s + i * GUN;
    return el('tr', { className: i ? '' : 'bugun' }, el('td', { textContent: f.format(t) }), ...gunVakitleri(yer, t).map(v => el('td', { textContent: saat(v.an, yer.tz) })));
  }));
  const g = new Intl.DateTimeFormat(YEREL, { timeZone: 'UTC', day: 'numeric', month: 'long', weekday: 'long' });
  const l = gelecekGunler(Date.now(), yer.tz).map(x => el('li', {}, el('span', {}, el('b', { textContent: gunAd(x.ad) }), el('small', { textContent: g.format(x.gun * GUN) })), el('span', { textContent: x.kalan ? T(`${x.kalan} gün`, `${cogul(x.kalan, 'day')}`) : T('Bugün', 'Today') })));
  $('dini').replaceChildren(...l.slice(0, 3)); $('dini-sonra').hidden = l.length < 4; $('dini-sonra').open = false; $('dini-sonra').lastElementChild.replaceChildren(...l.slice(3));
  d.showModal();
}
$('tarih').onclick = takvimAc;
$('ac-takvim').onclick = takvimAc;

/* Hatırlatıcılar */
let kayit = null, abonelikVar = false, sunucuVar = true;
const destek = !!A || 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iosTarayici = !A && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
const TABAN = SUNUCU ? SUNUCU.replace(/\/$/, '') + '/' : new URL('.', location.href).href;
const api = async (yol, govde) => {
  const r = await fetch(TABAN + 'api/' + yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
const cevir = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), k => k.charCodeAt(0));
const aynisi = (a, b) => a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

const izin = () => (A ? A.izin() : Notification.permission);
const izinIste = () => (A ? new Promise(t => { window.ufukIzin = t; A.izinIste(); }) : Notification.requestPermission());
/* Android: 60 günün bildirimleri telefona verilir, alarmları telefonun kendisi kurar. Her açılışta ve her değişiklikte yenilenir. */
function telefonaVer() {
  const l = plan(yer, tercih, Date.now() - 60000, 60).filter(b => gerekli(b, { [b.gun]: b.gun ? daha.kilinan(b.gun) : [] }));
  A.kur(JSON.stringify({ dil: tercih.dil, liste: l.map(b => ({
    an: b.an, b: b.baslik, m: b.metin, s: b.sekme, ...(b.namaz && { n: b.namaz, g: b.gun }), ...(b.uyari && { u: 1 }),
    ...(b.ezan && { v: 1 }), ...(b.ezan && gorunum.boy !== 'tini' && gorunum.ezanlar.includes(b.namaz) && { e: b.namaz === 'imsak' || gorunum.boy === 'tekbir' ? 1 : 2 })
  })) }));
}
async function aboneOl() {
  if (A) { telefonaVer(); yaz('alarm', { acik: true }); abonelikVar = true; return; }
  const { anahtar: a } = await (await fetch(TABAN + 'api/anahtar')).json(), k = cevir(a);
  let ab = await kayit.pushManager.getSubscription();
  if (ab && !aynisi(ab.options.applicationServerKey, k)) { await ab.unsubscribe(); ab = null; }
  ab ||= await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api('abone', { abonelik: ab.toJSON(), yer: { lat: Math.round(yer.lat * 100) / 100, lng: Math.round(yer.lng * 100) / 100, tz: yer.tz, yontem: yer.yontem, hanefi: yer.hanefi }, tercih });
  abonelikVar = true;
}
let esitSayac;
function esitle() { if (!abonelikVar) return; clearTimeout(esitSayac); esitSayac = setTimeout(() => aboneOl().catch(() => ileti(T('Hatırlatıcılar kaydedilemedi. İnternet gelince yeniden denenecek.', 'Reminders could not be saved. It will try again when you are online.'))), 600); }
function tercihKaydet() { yaz('tercih2', tercih); esitle(); kur(); hatirlatOzet(); }
function hatirlatOzet() { satirDurum(); $('hatirlat-ozet').textContent = abonelikVar ? T('Açık', 'On') : T('Kapalı', 'Off'); }

function bildirimDurumu() {
  const ac = $('bildirim-ac'), t = $('bildirim-durum');
  ac.hidden = false; ac.disabled = false; ac.textContent = abonelikVar ? T('Bildirimleri kapat', 'Turn off notifications') : T('Bildirimleri aç', 'Turn on notifications');
  $('bildirim-dene').hidden = !abonelikVar;
  hatirlatOzet();
  if (A) { $('sessiz-oner').hidden = !IOS || !abonelikVar || gorunum.boy === 'tini' || !A.alarmVar() || A.sessizde(); $('kesin').hidden = !abonelikVar || A.kesin(); $('pil').hidden = IOS || !abonelikVar; }
  if (!sunucuVar && !A) {
    ac.hidden = true; t.textContent = T('Uygulama kapalıyken bildirim gönderen sunucuya şu an ulaşılamıyor. Uygulama açıkken uyarılar ve ezan çalışır.', 'The server that sends notifications while the app is closed cannot be reached right now. Alerts and the adhan work while the app is open.');
  } else if (!destek) {
    ac.hidden = true;
    t.textContent = iosTarayici ? T('iPhone’da bildirim için önce Paylaş menüsünden Ana Ekrana Ekle’yi seç, sonra Ufuk’u oradan aç.', 'For notifications on iPhone, first choose Add to Home Screen from the Share menu, then open Ufuk from there.') : T('Bu tarayıcı kapalıyken bildirim gönderemiyor. Chrome, Edge ya da Firefox’ta açmayı dene.', 'This browser cannot deliver notifications while closed. Try Chrome, Edge or Firefox.');
  } else if (A && izin() === 'denied') {
    abonelikVar = false; ac.textContent = T('Telefon ayarlarını aç', 'Open phone settings'); $('bildirim-dene').hidden = true; hatirlatOzet();
    t.textContent = T('Bildirim izni kapalı. Telefon ayarlarından Ufuk’a izin ver.', 'Notification permission is off. Allow Ufuk in your phone settings.');
  } else if (izin() === 'denied') {
    ac.hidden = true; t.textContent = T('Bildirim izni kapalı. Tarayıcının site ayarlarından izin verip sayfayı yenile.', 'Notification permission is off. Allow it in the browser’s site settings and reload the page.');
  } else if (IOS && abonelikVar) t.textContent = T('Bildirimler açık. Vakit girince ezanın başı okunur, bildirime dokununca tamamı. Bildirimlerin sürmesi için Ufuk’u haftada bir aç.', 'Notifications are on. When a prayer begins you hear the start of the adhan, tap the notification for all of it. Open Ufuk once a week to keep them coming.');
  else if (A && abonelikVar) t.textContent = T('Bildirimler açık. Uygulama kapalıyken de ezan okunur, internet gerekmez.', 'Notifications are on. The adhan plays even when the app is closed, no internet needed.');
  else t.textContent = abonelikVar ? T('Bildirimler açık. Uygulama kapalıyken de gelir.', 'Notifications are on. They arrive even when the app is closed.') : T('Aşağıdan seç, sonra bildirimleri aç.', 'Choose below, then turn on notifications.');
}
$('bildirim-ac').onclick = async () => {
  const ac = $('bildirim-ac'); ac.disabled = true;
  try {
    if (A && izin() === 'denied') A.ayarlar();
    else if (A && abonelikVar) { clearTimeout(esitSayac); A.kapat(); yaz('alarm', { acik: false }); abonelikVar = false; ileti(T('Bildirimler kapatıldı.', 'Notifications turned off.')); }
    else if (abonelikVar) {
      clearTimeout(esitSayac);
      const ab = await kayit.pushManager.getSubscription();
      if (ab) { await api('ayril', { endpoint: ab.endpoint }); await ab.unsubscribe(); }
      abonelikVar = false; ileti(T('Bildirimler kapatıldı.', 'Notifications turned off.'));
    } else if (await izinIste() === 'granted') {
      if (!A) kayit ||= await navigator.serviceWorker.ready;
      await aboneOl(); ileti(T('Bildirimler açıldı.', 'Notifications turned on.'));
      if (A && !A.kesin()) hatirlatAc();
    }
  } catch { ileti(T('Bildirim ayarı değiştirilemedi. İnternetini kontrol edip yeniden dene.', 'Could not change the notification setting. Check your connection and try again.')); }
  bildirimDurumu();
};
$('bildirim-dene').onclick = async () => {
  if (IOS) { A.dene(); ileti(T('Ezan 10 saniye sonra başlayacak. Uygulamadan çıkıp bekle. Telefon sessizdeyse yalnızca bildirim görünür.', 'The adhan will start in 10 seconds. Leave the app and wait. If your phone is on silent you will only see a notification.'), 8000); return; }
  if (A && !A.kesin()) { A.dene(); ileti(T('Alarm izni kapalı olduğu için ezan okunmaz. Birazdan yalnızca bildirim gelecek.', 'The adhan will not play because the alarm permission is off. Only a notification will arrive shortly.'), 7000); return; }
  if (A) { ileti(A.dene() ? T('Ezan 10 saniye sonra okunacak. İstersen uygulamayı kapatıp bekle.', 'The adhan will play in 10 seconds. You can close the app and wait.') : T('Telefon sessizde. 10 saniye sonra yalnızca bildirim gelecek.', 'Your phone is on silent. Only a notification will arrive in 10 seconds.'), 7000); return; }
  try { const ab = await kayit.pushManager.getSubscription(); await api('deneme', { endpoint: ab.endpoint }); ileti(T('Deneme gönderildi, birazdan gelir.', 'Test sent, it will arrive shortly.')); }
  catch { ileti(T('Deneme gönderilemedi. Bildirimleri kapatıp yeniden aç.', 'Could not send the test. Turn notifications off and on again.')); }
};
function hatirlatAc() {
  gorunum.goruldu = true; yaz('gorunum', gorunum);
  $('h-once').replaceChildren(...ONCE.map(d => el('option', { value: d, textContent: d ? T(`${d === 60 ? '1 saat' : d + ' dakika'} önce`, `${d === 60 ? '1 hour' : d + ' minutes'} before`) : T('Kapalı', 'Off') })));
  $('h-once').value = tercih.once; $('h-boy').value = gorunum.boy; $('h-nobet').checked = gorunum.nobet; nobetNot(); $('h-ekran').checked = gorunum.ekran;
  $('h-vakit').replaceChildren(...NAMAZ.map(([id, ad]) => {
    const i = el('select', {}, ...[['ezan', T('Ezan okunsun', 'Play the adhan')], ['haber', T('Yalnızca bildirim', 'Notification only')], ['', T('Kapalı', 'Off')]].map(([value, textContent]) => el('option', { value, textContent })));
    i.setAttribute('aria-label', T(`${ad} vakti girince`, `When ${ad} begins`)); i.value = !tercih.vakit.includes(id) ? '' : gorunum.ezanlar.includes(id) ? 'ezan' : 'haber';
    i.onchange = () => {
      tercih.vakit = tercih.vakit.filter(x => x !== id); if (i.value) tercih.vakit.push(id);
      gorunum.ezanlar = gorunum.ezanlar.filter(x => x !== id); if (i.value !== 'haber') gorunum.ezanlar.push(id);
      yaz('gorunum', gorunum); tercihKaydet();
    };
    return el('div', { className: 'h' }, el('span', { textContent: ad }), i);
  }));
  if (A) $('h-sessiz').checked = A.sessizde();
  $('h-sunnet').replaceChildren(...[{ id: 'gunun', ad: T('Günün sünneti', 'Sunnah of the day'), ne_zaman: T('Her sabah küçük bir hatırlatma', 'A small reminder every morning') }, ...SUNNETLER].map(s =>
    el('div', { className: 'h' }, el('span', { textContent: s.ad }), anahtar(s.id, s.ad))));
  [...$('h-sunnet').children].forEach((k, i) => k.firstChild.append(el('small', { textContent: i ? SUNNETLER[i - 1].ne_zaman : T('Her sabah küçük bir hatırlatma', 'A small reminder every morning') })));
  bildirimDurumu(); if (!A && destek) sunucuBak().then(bildirimDurumu);
  if (!$('d-hatirlat').open) $('d-hatirlat').showModal();
}
$('ac-hatirlat').onclick = hatirlatAc;
/* Pencereler başlığından tutulup aşağı çekilerek de kapanır. */
for (const f of document.querySelectorAll('dialog form[method]:has(.kapat)')) {
  const d = f.parentElement; let y0 = null, son = 0;
  f.addEventListener('pointerdown', e => { if (e.isPrimary && !e.target.closest('button')) { y0 = e.clientY; son = 0; f.setPointerCapture(e.pointerId); } });
  f.addEventListener('pointermove', e => { if (y0 != null) { son = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${son}px)`; } });
  for (const o of ['pointerup', 'pointercancel']) f.addEventListener(o, () => { if (y0 == null) return; y0 = null; d.style.transform = ''; if (o === 'pointerup' && son > 90) d.close(); });
}
$('d-hatirlat').addEventListener('close', () => { sesSus(); if (sekme === 'sunnet') sunnet.ac(); notYaz(); });
$('h-once').onchange = e => { tercih.once = +e.target.value; tercihKaydet(); };

/*
  Ezan. Tek çalar üç iş görür: ezan okur, dinletir, nöbet tutar.
  Nöbet: duyulmayacak kadar kısık bir kayıt döner; telefon ses çalan sayfayı uyutmadığı için vakit gelince aynı çalar ezana geçer.
*/
const ses = new Audio(); ses.preload = 'none';
const TEKBIR = 16.8; // kayıtta ilk tekbirlerin bittiği an, saniye
let ezanSayac, mod = '', okunan = '', yalnizTekbir = false;
function can() {
  tonAc();
  [0, 1.1, 2.2].forEach((bekle, i) => cal('can', { bekle, perde: i === 1 ? 1.122 : 1 }));
}
// Kayıt bir kez indirilip cihazda saklanır: internetsiz de, beklemeden de çalar.
const sesHazir = {}, sesAdres = {};
function sesAl(ad) {
  return sesHazir[ad] ||= (async () => {
    if (A) return sesAdres[ad] = URL.createObjectURL(await (await fetch(`ses/${ad}.mp3`)).blob()); // uygulamanın içinde, ayrıca saklamak gerekmez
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
  A?.sus(); ortam.sus(); kuran.sus(); dalgaPencere.sus(); mod = 'ezan'; okunan = NAMAZ.find(n => n[0] === namaz)?.[1] || ''; yalnizTekbir = namaz === 'imsak' || gorunum.boy === 'tekbir';
  ses.loop = false; if (ses.src !== url) ses.src = url;
  ses.currentTime = 0; medyaYaz(); await ses.play();
  return true;
}
function sesSus() { if (mod === 'ezan') { mod = ''; ses.pause(); nobetTut(); } $('ezan-dugme').textContent = T('Ezanı dinle', 'Listen to adhan'); }
function ezanBitti() { sesSus(); $('ezan-kutu').hidden = true; }
ses.onended = ezanBitti;
ses.ontimeupdate = () => { if (mod === 'ezan') { if (yalnizTekbir && ses.currentTime >= TEKBIR) ezanBitti(); } else siraBak(); };
ses.onpause = () => { if (!ses.paused) return; if (mod === 'nobet') { mod = ''; nobetNot(); medyaYaz(); } else if (mod === 'ezan' && !ses.ended) $('ezan-dugme').textContent = T('Ezanı dinle', 'Listen to adhan'); };

/* Nöbet, tarayıcı izin vermezse ilk dokunuşta başlar. */
async function nobetTut() {
  if (A || !gorunum.nobet || mod) return; // uygulamada ezanı telefon okur
  mod = 'nobet'; ses.loop = true; ses.src = 'ses/nobet.mp3';
  try { await ses.play(); } catch { if (mod === 'nobet') mod = ''; }
  nobetNot(); medyaYaz();
}
const siradakiEzan = () => { const s = Date.now(), v = [...bugun.v, ...bugun.yarin].find(x => x.an > s && tercih.vakit.includes(x.id) && gorunum.ezanlar.includes(x.id)); return v && { ad: NAMAZ.find(n => n[0] === v.id)[1], saat: saat(v.an, yer.tz) }; };
function nobetNot() {
  const e = siradakiEzan();
  $('nobet-not').textContent = !gorunum.nobet ? T('Telefon kilitliyken de ezan okunur', 'Plays the adhan even when the phone is locked') : !e ? T('Yukarıdan en az bir vakit için ezanı seç', 'Choose the adhan for at least one prayer above') : mod === 'nobet' ? T(`Nöbette. ${e.ad} ezanı ${e.saat} olunca okunacak. Ufuk’u kapatma, arkada açık kalsın`, `On watch. The ${e.ad} adhan will play at ${e.saat}. Do not close Ufuk, leave it open in the background`) : T('Ekrana bir kez dokununca başlar', 'Starts once you tap the screen');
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
  const baslik = mod === 'ezan' ? T(`${okunan} ezanı`, `${okunan} adhan`) : l.length ? T(`${l.join(', ')} sesi`, `${l.join(', ')}`) : e ? T(`${e.ad} ezanı ${e.saat}`, `${e.ad} adhan ${e.saat}`) : '';
  navigator.mediaSession.metadata = baslik ? new MediaMetadata({ title: baslik, artist: mod === 'nobet' && !l.length ? T('Ufuk, ezan nöbeti', 'Ufuk, adhan watch') : 'Ufuk', artwork: [{ src: 'simge/192.png', sizes: '192x192', type: 'image/png' }] }) : null;
  const dur = () => { if (mod === 'ezan') ezanBitti(); else if (ortam.calanlar.length) ortam.sus(); else if (mod === 'nobet') { mod = ''; ses.pause(); nobetNot(); } };
  for (const a of ['pause', 'stop']) try { navigator.mediaSession.setActionHandler(a, baslik ? dur : null); } catch { /* desteklenmiyor */ }
}

async function ezanKutu(namaz, baslik, cal) {
  $('ezan-ad').textContent = baslik; $('ezan-kutu').hidden = false; $('ezan-dugme').dataset.namaz = namaz;
  clearTimeout(ezanSayac); ezanSayac = setTimeout(() => { if (!ezanOkunuyor()) $('ezan-kutu').hidden = true; }, 10 * 60000);
  if (cal) try { if (await sesCal(namaz)) $('ezan-dugme').textContent = T('Durdur', 'Stop'); } catch { if (mod === 'ezan') { mod = ''; nobetTut(); } /* tarayıcı dokunma istiyor, düğme bekliyor */ }
}
$('ezan-dugme').onclick = async () => {
  if (ezanOkunuyor()) { sesSus(); return; }
  try { if (await sesCal($('ezan-dugme').dataset.namaz)) $('ezan-dugme').textContent = T('Durdur', 'Stop'); } catch { ileti(T('Ses çalınamadı.', 'Could not play the sound.')); }
};
$('ezan-kapat').onclick = ezanBitti;
$('ezan-dene').onclick = async () => {
  if (ezanOkunuyor()) { sesSus(); return; }
  try { if (!await sesCal('ogle') && gorunum.boy !== 'tini') ileti(T('Ezan kaydına şu an ulaşılamıyor, onun yerine bu ses çalar.', 'The adhan recording cannot be reached right now, this sound plays instead.')); } catch { ileti(T('Ses çalınamadı.', 'Could not play the sound.')); }
};
/* Bildirime dokunup gelen kişi, vaktin ilk 10 dakikasındaysa ezanı dinleyebilsin. */
let sonEzan = 0;
function ezanBak(cal = false) {
  const simdi = Date.now(), v = [...bugun.v].reverse().find(x => x.an <= simdi);
  if (!v || simdi - v.an >= 10 * 60000 || !tercih.vakit.includes(v.id) || !gorunum.ezanlar.includes(v.id) || ezanOkunuyor() || A?.caliyor()) return;
  if (v.an !== sonEzan || cal) { sonEzan = v.an; ezanKutu(v.id, T(`${NAMAZ.find(n => n[0] === v.id)[1]} vakti girdi`, `${NAMAZ.find(n => n[0] === v.id)[1]} time has begun`), cal); }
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
    if (A && abonelikVar) continue; // telefonun kendi alarmı haber veriyor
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
  } catch { if (gorunum.ekran && !document.hidden) ileti(T('Bu cihaz ekranı açık tutmaya izin vermiyor.', 'This device does not allow keeping the screen on.')); }
}
document.addEventListener('visibilitychange', () => { if (gorunum.ekran) ekranTut(); });
for (const [id, ad, sonra] of [['h-ekran', 'ekran', ekranTut]]) $(id).onchange = e => { gorunum[ad] = e.target.checked; yaz('gorunum', gorunum); sonra?.(); };

/* Kur'an, ezan dalgası, mahya */
const kuran = kuranKur({
  $, el, oku, yaz, ileti, durum: x => durum.ac(x), bugun: () => gunAdi(Date.now(), yer.tz), sustur() { if (ezanOkunuyor()) ezanBitti(); A?.sus(); },
  // Hatim için: Ramazan'a ya da Ramazan'daysak bayrama kalan gün
  ramazan() {
    const orta = gunBasi(Date.now(), yer.tz) + GUN / 2, icinde = hicri(orta, yer.tz).ay === 9; let n = 1;
    while (n < 400 && (hicri(orta + n * GUN, yer.tz).ay === 9) === icinde) n++;
    return { gun: n, ad: icinde ? T('Ramazan bitene kadar', 'Until Ramadan ends') : T('Ramazan’a kadar', 'Until Ramadan') };
  }
});
const dalgaPencere = dalgaKur({ $, sakin, oku, yaz, al: () => ({ yer }), sustur() { ortam.sus(); if (ezanOkunuyor()) ezanBitti(); A?.sus(); } });
$('d-kaza').addEventListener('close', notYaz);
/* Cuma */
function cumaBul() {
  const orta = gunBasi(Date.now(), yer.tz) + GUN / 2;
  for (let i = 0; i < 8; i++) { const g = gunBilgisi(yer, orta + i * GUN); if (g.haftaGunu === 5 && g.v.aksam > Date.now()) return { g, i }; }
}
const cumaNe = i => (i === 0 ? T('Bugün', 'Today') : i === 1 ? T('Yarın', 'Tomorrow') : i === 7 ? T('Haftaya cuma', 'Next Friday') : T(`${i} gün sonra`, `in ${i} days`));
function cumaAc() {
  const { g, i } = cumaBul(), s = an => saat(an, yer.tz);
  $('cuma-vakit').textContent = T(`${cumaNe(i)}, vakit ${s(g.v.ogle)} saatinde girer.`, `${buyuk(cumaNe(i))}, the prayer time begins at ${s(g.v.ogle)}.`);
  const git_ = { kehf: [T('Kehf suresini aç', 'Open Surah Al-Kahf'), () => { git('kuran'); kuran.sureAc(18); }], salavat: [T('Salavat çek', 'Recite salawat'), () => git('zikir', 'salavat')] };
  $('cuma-liste').replaceChildren(...SUNNETLER.filter(x => x.grup === 'cuma').map(x => {
    const k = el('div', { className: 'cuma' }, el('div', { className: 'cuma-ust' }, el('b', { textContent: x.ad }), anahtar(x.id, x.ad)), el('p', { textContent: x.ne }), el('p', { className: 'kaynak', textContent: x.kaynak }));
    if (x.id === 'icabet') k.children[1].append(T(` ${cumaNe(i)} ${s(g.v.aksam - 3600000)} ile ${s(g.v.aksam)} arası.`, ` ${cumaNe(i)}, between ${s(g.v.aksam - 3600000)} and ${s(g.v.aksam)}.`));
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
    const soz = (n, baslik, yol) => { const a = gununAyeti(yer, n); return { baslik, ar: a.ar, metin: EN ? AYET_EN[a.yer] : a.anlam, kaynak: EN ? `Quran ${a.yer.replace('/', ':')}${a.bolum ? ' (part)' : ''}, short meaning` : `${a.sure} ${a.no}${a.bolum ? ' (bir bölümü)' : ''}, kısa anlamı`, yol: yol ?? `a/${a.yer.replace('/', '-')}` }; };
    const l = [
      { id: 'cuma', ad: T('Cuma', 'Friday'), uzak: cuma.i, cok: true, kart: n => soz(n, T('Hayırlı cumalar', 'Jumu’ah Mubarak'), 'g/cuma') },
      ...(g ? [{ id: 'ozel', ad: gunAd(g.ad), uzak: Math.max(0, g.gun - b) - .5, cok: true, kart: n => soz(n, EN ? tebrikEn(g.ad) : tebrik(g.ad), 'g/' + kisaAd(g.ad)) }] : []),
      { id: 'ayet', ad: T('Günün ayeti', 'Verse of the day'), uzak: 1.5, cok: true, kart: n => soz(n) },
      { id: 'sunnet', ad: T('Günün sünneti', 'Sunnah of the day'), uzak: 1.6, kart: () => { const s = gununSunneti(gunBilgisi(yer, gunBasi(Date.now(), yer.tz) + GUN / 2)); return { baslik: s.ad, metin: s.ne, kaynak: s.kaynak, yol: 'g/sunnet' }; } }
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
  $('ac-ortam').setAttribute('aria-pressed', l.length > 0); $('ortam-ozet').textContent = l.length > 2 ? T(`${l.length} ses çalıyor`, `${l.length} sounds playing`) : l.join(T(' ve ', ' and '));
  for (const b of $('ortam-liste').children) b.setAttribute('aria-pressed', ortam.acikMi(b.dataset.id));
  ortamSure();
}
let ortamDk = 0;
function ortamSure() {
  if (!ortam.kalan) ortamDk = 0;
  const kalan = Math.ceil(ortam.kalan / 60000);
  [...$('ortam-sure').children].forEach((b, i) => { const [dk, ad] = SURELER[i], bu = dk === ortamDk; b.setAttribute('aria-pressed', bu); const y = bu && dk ? T(`${kalan} dk`, `${kalan} min`) : ad; if (b.textContent !== y) b.textContent = y; });
}
$('ortam-liste').replaceChildren(...ORTAM.map(([id, ad]) => {
  const b = el('button', { type: 'button', innerHTML: `<svg class="ik" aria-hidden="true"><use href="#i-${id}"/></svg><b>${ad}</b>` }); b.dataset.id = id;
  b.onclick = async () => { if (!await ortam.degistir(id)) ileti(T('Ses açılamadı. İnternetini kontrol et.', 'Could not play the sound. Check your connection.')); }; return b;
}));
$('ortam-sure').replaceChildren(...SURELER.map(([dk, ad]) => { const b = el('button', { type: 'button', textContent: ad }); b.onclick = () => { ortamDk = dk; ortam.sure(dk); }; return b; }));
$('ac-ortam').onclick = () => { ortamYaz(); $('d-ortam').showModal(); };
function dalgaOzet() {
  const d = dalgaCumlesi(Date.now(), yer);
  $('dalga-ozet').textContent = d?.suruyor && d.okunan < 81 ? T(`${d.w.ad} ezanı şu an ${d.il} ilinde`, `${d.w.ad} adhan is now in ${d.il}`) : T('Ezanın Türkiye’yi dolaşmasını izle', 'Watch the adhan travel across Türkiye');
}
const RAMAZAN_MAHYA = ['SABIR', 'ŞÜKÜR', 'İYİLİK ET', 'KANAAT', 'MERHAMET', 'ORUÇ TUT|SIHHAT BUL', 'KUR’AN AYI'];
function mahyaBul(an) {
  // Gece, akşamla başlar: imsaktan önceki saatler dünün gecesidir.
  const gece = namazAni(yer, an), h = hicri(gece, yer.tz);
  // Hicri gün akşamla başladığından Ramazan geceleri bir önceki akşam başlar.
  const y = hicri(gece + GUN, yer.tz), p = parcalar(gece, yer.tz), t = Date.UTC(p.year, p.month - 1, p.day) / GUN;
  const g = gelecekGunler(gece, yer.tz).find(x => x.gun === t);
  if (EN) {
    if (g && /Kandili/.test(g.ad)) return { 'Miraç Kandili': 'ISRA|AND MIRAJ', 'Berat Kandili': 'LAYLAT AL|BARAAH', 'Mevlid Kandili': 'MAWLID', 'Regaip Kandili': 'LAYLAT AL|RAGHAIB' }[g.ad];
    if (g?.ad === 'Kadir Gecesi') return 'LAYLAT AL|QADR';
    if (y.ay === 9) return y.gun <= 3 ? 'WELCOME|RAMADAN' : y.gun >= 27 ? 'FAREWELL|RAMADAN' : ['PATIENCE', 'GRATITUDE', 'DO GOOD', 'MERCY', 'RAMADAN|MUBARAK', 'BE KIND', 'MONTH OF|THE QURAN'][y.gun % 7];
    return (h.ay === 10 && h.gun <= 3) || (y.ay === 10 && y.gun === 1) || (h.ay === 12 && h.gun >= 9 && h.gun <= 13) ? 'EID|MUBARAK' : null;
  }
  if (g && /Kandili/.test(g.ad)) return g.ad.toLocaleUpperCase('tr').replace(' ', '|');
  if (g?.ad === 'Kadir Gecesi') return 'KADİR|GECESİ';
  if (y.ay === 9) return y.gun <= 3 ? 'HOŞ GELDİN|RAMAZAN' : y.gun >= 27 ? 'ELVEDA|RAMAZAN' : RAMAZAN_MAHYA[y.gun % RAMAZAN_MAHYA.length];
  if ((h.ay === 10 && h.gun <= 3) || (y.ay === 10 && y.gun === 1) || (h.ay === 12 && h.gun >= 9 && h.gun <= 13)) return 'BAYRAMINIZ|MÜBAREK OLSUN';
  return null;
}

/* iPhone, ana ekrandan açılan uygulamada pencere boyunu bazen durum çubuğu kadar kısa bildirir ve altta boşluk kalır. Aradaki fark yerleşime eklenir. */
const ekranFarki = (ekran, pencere) => { const f = ekran.h - pencere.h; return ekran.w === pencere.w && f > 0 && f <= 70 ? f : 0; };
let fark = 0;
function farkYaz() {
  const f = navigator.standalone && innerHeight > innerWidth ? ekranFarki({ w: screen.width, h: screen.height }, { w: innerWidth, h: innerHeight }) : 0;
  if (f === fark) return;
  fark = f; document.documentElement.style.setProperty('--fark', f + 'px');
  dispatchEvent(new Event('resize')); // gök tuvali yeni boya göre yeniden çizilsin
}
farkYaz(); addEventListener('resize', farkYaz); addEventListener('pageshow', farkYaz);

/* Görünüm */
$('g-dil').value = EN ? 'en' : 'tr'; $('g-dil').onchange = e => dilDegis(e.target.value);
function gorunumUygula() {
  document.documentElement.dataset.arka = gorunum.arka; document.documentElement.dataset.yazi = gorunum.yazi;
  const acik = gorunum.arka === 'ebru' || gorunum.arka === 'cini';
  document.documentElement.toggleAttribute('data-aydin', acik);
  document.documentElement.toggleAttribute('data-ios', IOS || !!navigator.standalone);
  document.querySelector('meta[name=theme-color]').content = { gok: '#0b1030', kandil: '#100d0a', ebru: '#fdf6f3', cini: '#f7fafb' }[gorunum.arka];
  for (const b of $('g-tema').children) b.setAttribute('aria-pressed', b.dataset.tema === gorunum.arka);
  $('g-yazi').value = gorunum.yazi;
  sahne.s.tema = gorunum.arka; sahne.yenile();
}
$('g-yazi').onchange = e => { gorunum.yazi = e.target.value; yaz('gorunum', gorunum); gorunumUygula(); yerles(); };
for (const b of $('g-tema').children) b.onclick = () => { gorunum.arka = b.dataset.tema; yaz('gorunum', gorunum); gorunumUygula(); kuran.zeminSec(document.documentElement.hasAttribute('data-aydin') ? 'kagit' : 'gece'); yerles(); };

/* Başlangıç */
// Önceki sürümlerin tema adları
gorunum.arka = { sade: 'kandil', sabah: 'ebru' }[gorunum.arka] || gorunum.arka;
if (!['gok', 'kandil', 'ebru', 'cini'].includes(gorunum.arka)) gorunum.arka = 'gok';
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
setInterval(() => { if (!document.hidden && bakis == null) vakitYaz(true); }, 500);
if (gorunum.ekran) ekranTut();
daha.bekleyenler().then(() => { vakitYaz(); kur(); ezanBak(ezanla); });
if (gorunum.ezanlar.length && yer) setTimeout(() => sesAl('ezan'), 8000);
// Sunucuya yalnızca hatırlatıcılar açılınca bakılır.
const sunucuBak = () => fetch(TABAN + 'api/anahtar').then(r => { sunucuVar = r.ok; }, () => { sunucuVar = false; });
setInterval(() => { if (document.hidden) return; notYaz(); kible.yenile(); if (sekme === 'vakit') seritYaz(); sahne.yenile(); }, 30000);
// Aynı uygulama iki sekmede açıksa arkadaki, öndekinin yazdığını ezmesin.
addEventListener('storage', e => { if (!A && document.hidden && !document.querySelector('.calan') && /^ufuk\.(takip|zikir|sunnet|kuran)$/.test(e.key || '')) location.reload(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { vakitYaz(); notYaz(); if (sekme === 'sunnet') sunnet.ac(); if (sekme === 'daha') menuYaz(); daha.bekleyenler().then(vakitYaz); kur(); ezanBak(); konumTazele(); if (A) { telefonBak(); widgetaVer(); if ($('d-hatirlat').open) bildirimDurumu(); } } });
/* Android: izin telefon ayarlarından değişmiş olabilir, plan her dönüşte uzar. */
function telefonBak() {
  abonelikVar = !!oku('alarm', {}).acik && izin() === 'granted';
  if (abonelikVar) esitle();
  notYaz(); hatirlatOzet();
}
if (A) {
  document.querySelectorAll('[data-web]').forEach(x => { x.hidden = true; }); document.querySelectorAll('[data-telefon]').forEach(x => { x.hidden = false; });
  $('kesin-ac').onclick = () => A.kesinIste(); $('pil-ac').onclick = () => A.pil();
  if (IOS && !A.alarmVar()) $('sessiz-satir').hidden = true;
  $('h-sessiz').onchange = e => { A.sessizde(e.target.checked); $('sessiz-oner').hidden = e.target.checked; };
  $('sessiz-oner-ac').onclick = () => { $('h-sessiz').checked = true; $('h-sessiz').onchange({ target: $('h-sessiz') }); };
  window.ufukSessizOlmadi = () => { $('h-sessiz').checked = false; bildirimDurumu(); ileti(T('Ezanın sessizde okunması için telefonun Ayarlar bölümünden Ufuk’un alarm kurmasına izin ver.', 'To hear the adhan on silent, allow Ufuk to set alarms in the Settings app.'), 7000); };
  window.ufukGit = (s, e, dene) => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (SEKMELER.includes(s)) git(s); daha.bekleyenler().then(() => { vakitYaz(); if (dene) ezanKutu('ogle', T('Deneme ezanı', 'Test adhan'), true); else if (e) ezanBak(true); }); };
  telefonBak(); widgetaVer();
  $('izin-metin').textContent = T('Öğle, ikindi, akşam ve yatsı girince ezan okunur, vakit çıkmadan 30 dakika önce bildirim gelir. Sabah ezanı kapalıdır, Hatırlatıcılar’dan açabilirsin.', 'The adhan plays for Dhuhr, Asr, Maghrib and Isha, and you are notified 30 minutes before a prayer time ends. Fajr is off, you can turn it on in Reminders.');
  $('yedek-aciklama').textContent = T('Namaz takibin, kaza borcun, zikirlerin, sünnet yaprakların ve Kur’an’da kaldığın yer yalnızca bu telefonda durur. Telefon değiştirmeden ya da uygulamayı silmeden önce yedek al.', 'Your prayer log, missed prayers, dhikr, sunnah leaves and place in the Quran stay on this phone only. Take a backup before you change phones or delete the app.');
  // Android widget'ı tek dokunuşla ekletir, iPhone'da yolu anlatılır.
  if (!IOS) $('d-widget-b').textContent = T('Widget ekle', 'Add a widget'); $('w-android').hidden = IOS; $('w-ios').hidden = !IOS;
  $('ac-widget').hidden = !IOS && !A.widgetVar(); if (IOS) $('ac-widget').lastElementChild.textContent = T('Widget ve canlı sayaç', 'Widget and live countdown');
  if (IOS) {
    $('h-canli').checked = A.canli();
    $('h-canli').onchange = e => A.canli(e.target.checked);
    window.ufukCanliKapali = () => { $('h-canli').checked = false; ileti(T('Telefonun Ayarlar bölümünden Ufuk için Canlı Etkinlikler’i aç.', 'Turn on Live Activities for Ufuk in the Settings app.')); };
  }
  $('ac-widget').onclick = () => $('d-widget').showModal();
  $('w-vakit').onclick = () => { $('d-widget').close(); A.widgetEkle(false); }; $('w-bugun').onclick = () => { $('d-widget').close(); A.widgetEkle(true); };
}
/* İlk açılış: önce yer, sonra bildirim sorusu */
function ilkAcilis() { try {
  if (!localStorage.getItem('ufuk.yer')) {
    yaz('yer', yer); $('hosgeldin').hidden = false; $('yer').click();
    if (A) $('konum').click(); // Uygulamada konum sorulmadan aranır, izin penceresi açılır.
    $('d-yer').addEventListener('close', () => {
      $('hosgeldin').hidden = true;
      if (iosTarayici || !destek || (!A && !sunucuVar) || izin() !== 'default') return;
      $('d-izin').showModal();
    }, { once: true });
  }
} catch { /* gizli pencere */ } }
if (!ilkBekle) kurulum.karsila(ilkAcilis);
konumTazele();
$('izin-hayir').onclick = () => $('d-izin').close();
$('izin-evet').onclick = async () => {
  $('d-izin').close();
  gorunum.goruldu = true; yaz('gorunum', gorunum);
  if (!abonelikVar) await $('bildirim-ac').onclick();
  notYaz();
};

/* Ana ekrana ekleme, paylaşma, yedekleme, hakkında */
$('paylas').onclick = async () => {
  const v = { title: 'Ufuk', text: T('Namaz vakitlerini gökyüzünden okuyan, ücretsiz ve reklamsız uygulama:', 'A free, ad free app that reads prayer times from the sky:'), url: new URL(EN ? 'en/' : '.', SITE).href };
  try { if (navigator.share) await navigator.share(v); else { await navigator.clipboard.writeText(v.url); ileti(T('Adres kopyalandı.', 'Address copied.')); } }
  catch (e) { if (e.name !== 'AbortError') ileti(v.url, 8000); }
};
if (EN) $('gizlilik').href = $('gizlilik').href.replace('gizlilik.html', 'privacy.html');
$('ac-hakkinda').onclick = () => $('d-hakkinda').showModal();
const YEDEK = ['yer', 'tercih2', 'gorunum', 'takip', 'zikir', 'sunnet', 'kuran'];
$('ac-yedek').onclick = () => { $('yedek-onay').hidden = true; $('d-yedek').showModal(); };
$('yedek-al').onclick = () => {
  const veri = {}; for (const k of YEDEK) { const d = localStorage.getItem('ufuk.' + k); if (d) veri[k] = JSON.parse(d); }
  const dosya = new Blob([JSON.stringify({ ufuk: 1, tarih: new Date().toISOString(), veri }, null, 1)], { type: 'application/json' }), ad = `${T('ufuk-yedek', 'ufuk-backup')}-${gunAdi(Date.now(), yer.tz)}.json`;
  if (A) { dosyaKaydet(ad, dosya.type, dosya); return; }
  const u = URL.createObjectURL(dosya), a = el('a', { href: u, download: ad }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  ileti(T('Yedek dosyası indirildi. Güvendiğin bir yere kaydet.', 'Backup downloaded. Keep it somewhere safe.'), 5000);
};
let yedekVeri = null;
// Bozuk ya da elle değiştirilmiş bir dosya uygulamayı açılmaz hale getirmesin: yalnızca beklenen biçimdeki bölümler alınır.
const nesne = x => !!x && typeof x === 'object' && !Array.isArray(x), diziler = x => nesne(x) && Object.values(x).every(Array.isArray), sayilar = x => nesne(x) && Object.values(x).every(Number.isFinite);
const BICIM = {
  yer: d => typeof d.ad === 'string' && Number.isFinite(d.lat) && Math.abs(d.lat) <= 65 && Number.isFinite(d.lng) && (() => { try { new Intl.DateTimeFormat(YEREL, { timeZone: d.tz }); return !!d.tz; } catch { return false; } })(),
  tercih2: d => Array.isArray(d.vakit) && Array.isArray(d.sunnet) && ONCE.includes(d.once), gorunum: d => nesne(d) && ['ezanlar'].every(k => d[k] === undefined || Array.isArray(d[k])),
  takip: d => diziler(d.gunler) && sayilar(d.kaza) && diziler(d.oruc), sunnet: d => diziler(d.gunler),
  zikir: d => sayilar(d.sayilar) && [...(d.ozel === undefined ? [] : [d.ozel]), ...(d.ozeller === undefined ? [] : Array.isArray(d.ozeller) ? d.ozeller : [0])].every(o => nesne(o) && typeof o.ad === 'string' && Number.isFinite(o.hedef)),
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
    $('yedek-metin').textContent = EN ? `The backup${isNaN(t) ? ' you chose' : ' from ' + new Intl.DateTimeFormat(YEREL, { dateStyle: 'long', timeStyle: 'short' }).format(t)} will be restored. It replaces the records on this device.` : `${isNaN(t) ? 'Seçtiğin' : new Intl.DateTimeFormat(YEREL, { dateStyle: 'long', timeStyle: 'short' }).format(t) + ' tarihli'} yedek geri yüklenecek. Bu cihazdaki şimdiki kayıtların yerine geçer.`;
    $('yedek-onay').hidden = false; $('yedek-evet').focus();
  } catch { ileti(T('Bu dosya bir Ufuk yedeği değil.', 'This file is not a Ufuk backup.')); }
};
$('yedek-vazgec').onclick = () => { yedekVeri = null; $('yedek-onay').hidden = true; };
$('yedek-evet').onclick = () => {
  if (!yedekVeri) return;
  const eski = YEDEK.map(k => [k, localStorage.getItem('ufuk.' + k)]);
  try { for (const k of YEDEK) if (yedekVeri[k]) localStorage.setItem('ufuk.' + k, JSON.stringify(yedekVeri[k])); }
  catch { // yarım kalmasın: hepsi eski haline döner
    for (const [k, v] of eski) localStorage.removeItem('ufuk.' + k);
    for (const [k, v] of eski) if (v != null) localStorage.setItem('ufuk.' + k, v);
    ileti(T('Geri yüklenemedi. Cihazda yer kalmamış olabilir.', 'Could not restore. Your device may be out of storage.'), 6000); return;
  }
  location.reload();
};

/* Kur'an'ın Arapça metni ilk kullanımda sessizce iner (yaklaşık 350 KB), internetsizken bütün sureler açılır. */
async function kuranIndir() {
  if (!navigator.onLine || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return;
  try {
    const c = await caches.open('ufuk-kuran'), var_ = new Set((await c.keys()).map(r => r.url.split('/').pop()));
    for (let i = 1; i <= 114; i++) if (!var_.has(i + '.json')) await (await fetch(`kuran/${i}.json`)).arrayBuffer();
  } catch { /* sonraki açılışta kaldığı yerden sürer */ }
}
setTimeout(kuranIndir, 12000);
if (!A && 'serviceWorker' in navigator && !navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => setTimeout(kuranIndir, 5000), { once: true });

window.ufukHazir = true;
try { sessionStorage.removeItem('ufuk.tazele'); } catch { /* gizli pencere */ }
if (!A && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.sekme) git(e.data.sekme); if (e.data?.ezan) ezanBak(true); if (e.data?.kildi) daha.bekleyenler().then(vakitYaz); });
  navigator.serviceWorker.register('sw.js' + (SUNUCU ? '?api=' + encodeURIComponent(SUNUCU) : '')).then(async r => {
    kayit = r;
    if (destek && Notification.permission === 'granted' && await r.pushManager.getSubscription()) { abonelikVar = true; esitle(); notYaz(); hatirlatOzet(); }
  }).catch(() => {});
}
