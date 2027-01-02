// Ezan dalgası: güneş doğudan batıya ilerlerken ezan da 81 ili sırayla dolaşır.
import { T } from './dil.js';
import { gunVakitleri, saat, GUN } from './vakit.js';
import { ILLER } from './iller.js';
import { NAMAZ } from './hatirlat.js';

const TZ = 'Europe/Istanbul';
let bellek = null;
/** Şu an süren ya da sıradaki dalga: her ilin o vakte girdiği an. */
export function dalga(simdi) {
  const g = Math.floor((simdi + 3 * 3600000) / GUN);
  if (bellek?.g !== g) {
    const l = [];
    for (const d of [0, 1]) {
      const v = ILLER.map(i => gunVakitleri(i, simdi + d * GUN));
      for (const [id, ad] of NAMAZ) {
        const k = [0, 1, 2, 3, 4, 5].find(n => v[0][n].id === id);
        const an = v.map(x => x[k].an);
        l.push({ id, ad, an, bas: Math.min(...an), son: Math.max(...an) });
      }
    }
    bellek = { g, l };
  }
  return bellek.l.find(x => simdi < x.son + 60000);
}
const ekler = Object.fromEntries(NAMAZ);
export function dalgaCumlesi(simdi, yer) {
  const w = dalga(simdi);
  if (!w || yer.tz !== TZ) return null;
  if (simdi < w.bas) return { w, suruyor: false };
  const okunan = w.an.filter(a => a <= simdi).length;
  const sonuncu = w.an.reduce((en, a, i) => (a <= simdi && (en < 0 || a > w.an[en]) ? i : en), -1);
  const benim = gunVakitleri(yer, simdi).find(v => v.id === w.id).an;
  return { w, suruyor: true, okunan, il: ILLER[sonuncu]?.ad, kalan: benim - simdi };
}

export function dalgaKur({ $, al, sakin, oku, yaz, sustur = () => {} }) {
  const t = $('dalga-tuval'), c = t.getContext('2d');
  let kare = null, bekle = null, oyun = null, W = 0, H = 0, bos = '255,255,255', vurgu = '#f2b861', yazi = '#fff';
  // Ses: uzaktan dört müezzin, doğudan (sağ) batıya (sol) art arda tekbir getirir. Kayıt ses/dalga.mp3, canlandırma onunla aynı sürer.
  const ayar = oku('dalga', { ses: true }), SURE = 18000, ses = new Audio(); ses.preload = 'none'; ses.src = 'ses/dalga.mp3';
  let kis = null;
  const sesYaz = () => { $('dalga-ses').textContent = ayar.ses ? T('Ses açık', 'Sound on') : T('Ses kapalı', 'Sound off'); $('dalga-ses').setAttribute('aria-pressed', ayar.ses); };
  const cal = () => { sustur(); clearInterval(kis); ses.volume = 1; ses.currentTime = 0; ses.play().catch(() => { /* ses yok, harita yine oynar */ }); };
  // Ezan birden kesilmez, kısılarak susar. iPhone sesin kısılmasına izin vermez, orada yarım saniye sonra durur.
  const sus = () => { if (ses.paused) return; clearInterval(kis); let n = 12; kis = setInterval(() => { if (--n > 0) ses.volume = n / 12; else { clearInterval(kis); ses.pause(); } }, 40); };
  const x = lng => (lng - 25.6) / (45.2 - 25.6), y = lat => (42.4 - lat) / (42.4 - 35.7);
  function boyut() {
    const p = Math.min(2, devicePixelRatio || 1);
    const g = getComputedStyle(t), al_ = (a, v) => g.getPropertyValue(a).trim() || v; bos = al_('--murekkep', bos); vurgu = al_('--amber', vurgu); yazi = al_('--yazi', yazi);
    W = t.clientWidth; H = t.clientHeight; t.width = W * p; t.height = H * p; c.setTransform(p, 0, 0, p, 0, 0);
  }
  function ciz(an) {
    const { yer } = al(), w = oyun?.w || dalga(an), m = 14;
    c.clearRect(0, 0, W, H);
    ILLER.forEach((il, i) => {
      const X = m + x(il.lng) * (W - 2 * m), Y = m + y(il.lat) * (H - 2 * m), f = an - w.an[i], ben = (yer.ad.startsWith(il.ad) || (yer.ad === 'Istanbul' && il.ad === 'İstanbul') || yer.ad === `Near ${il.ad}`);
      if (f >= 0) {
        const taze = Math.max(0, 1 - f / 420000);
        if (taze > 0) { c.globalAlpha = .28 * taze; c.fillStyle = vurgu; c.beginPath(); c.arc(X, Y, 6 + 22 * (1 - taze), 0, 7); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = vurgu;
      } else c.fillStyle = `rgba(${bos},.34)`;
      c.beginPath(); c.arc(X, Y, ben ? 6 : f >= 0 ? 4.2 : 3, 0, 7); c.fill();
      if (ben) { c.strokeStyle = yazi; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 10, 0, 7); c.stroke(); }
    });
    const n = w.an.filter(a => a <= an).length, son = w.an.reduce((e, a, i) => (a <= an && (e < 0 || a > w.an[e]) ? i : e), -1);
    $('dalga-saat').textContent = saat(an, TZ);
    $('dalga-metin').textContent = n === 0
      ? T(`${ekler[w.id]} dalgası saat ${saat(w.bas, TZ)} olunca ${ILLER[w.an.indexOf(w.bas)].ad} ilinden başlayacak.`, `The ${ekler[w.id]} wave will start from ${ILLER[w.an.indexOf(w.bas)].ad} at ${saat(w.bas, TZ)} Türkiye time.`)
      : n === 81 ? T(`${ekler[w.id]} ezanı 81 ilde okundu. İlk ille son il arasında ${Math.round((w.son - w.bas) / 60000)} dakika var.`, `The ${ekler[w.id]} adhan has been called in all 81 provinces. ${Math.round((w.son - w.bas) / 60000)} minutes passed between the first and the last.`)
        : T(`${ekler[w.id]} ezanı ${ILLER[son].ad} iline ulaştı. ${n} ilde okundu.`, `The ${ekler[w.id]} adhan has reached ${ILLER[son].ad}. Called in ${n} of 81 provinces.`);
  }
  function dongu(z) {
    if (!$('d-dalga').open) { kare = null; oyun = null; sus(); return; }
    let an = Date.now();
    if (oyun) {
      oyun.t0 ??= z;
      const k = (z - oyun.t0) / (sakin ? 1 : SURE);
      an = oyun.w.bas - 120000 + k * (oyun.w.son - oyun.w.bas + 240000);
      if (k >= 1) { an = oyun.w.son + 60000; ciz(an); kare = null; const b = oyun.w; oyun = null; $('dalga-oynat').disabled = false; setTimeout(() => { if (!oyun && $('d-dalga').open) { ciz(Date.now()); basla(); } }, 5000); return b; }
    }
    ciz(an);
    if (oyun) kare = requestAnimationFrame(dongu); else bekle = setTimeout(basla, 1000);
  }
  function basla() { cancelAnimationFrame(kare); clearTimeout(bekle); kare = requestAnimationFrame(dongu); }
  $('dalga-oynat').onclick = () => { $('dalga-oynat').disabled = true; const w = dalga(Date.now()); oyun = { w }; if (ayar.ses && !sakin) cal(); basla(); };
  $('dalga-ses').onclick = () => { ayar.ses = !ayar.ses; yaz('dalga', ayar); sesYaz(); if (!ayar.ses) sus(); };
  $('d-dalga').addEventListener('close', sus); sesYaz();
  addEventListener('resize', () => { if ($('d-dalga').open) { boyut(); basla(); } });
  return { sus, ac() { $('d-dalga').showModal(); if (ayar.ses && !sakin) ses.load(); $('dalga-oynat').disabled = false; oyun = null; boyut(); basla(); } };
}
