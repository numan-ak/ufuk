// Gökyüzü: renkler güneşin o anki gerçek yüksekliğinden hesaplanır.
import { T } from './dil.js';
import { TEMA } from './temalar.js';
import { SILUET } from './durum.js';
import { gunes, ayEvresi, gunBasi, GUN } from './vakit.js';

// yükseklik, gök üstü, gök ortası, ufuk, deniz üstü, deniz altı
const RENK = [
  [-24, '050818', '0b1233', '1a2450', '0a1130', '060a1e'],
  [-17, '080d2a', '141c4a', '33346b', '0f1638', '080c24'],
  [-10, '0e1540', '35306f', 'a06a86', '1a1c48', '080c24'],
  [-5, '1a2358', '63507f', 'f0956c', '2a2654', '0d1030'],
  [-0.8, '27457f', '8d7196', 'f3a66c', '2d3560', '131a40'],
  [5, '2a5793', '54779f', 'f6cc93', '27466f', '122447'],
  [15, '1f5c9c', '3a78aa', 'b9d3df', '1c4f7c', '0f2c50'],
  [40, '165296', '2b70ab', '98c6e2', '16517f', '0c2d52'],
  [90, '11498c', '2569a9', '8dbfe0', '124d7c', '0a2b50']
].map(([a, ...r]) => [a, ...r.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)))]);
const css = c => `rgb(${c.map(Math.round).join(',')})`;
function renkler(y) {
  let i = RENK.findIndex(r => r[0] >= y);
  if (i < 0) i = RENK.length - 1;
  if (i === 0) return RENK[0].slice(1);
  const a = RENK[i - 1], b = RENK[i], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((c, k) => c.map((v, j) => v + (b[k + 1][j] - v) * t));
}
const YILDIZ = Array.from({ length: 150 }, (_, i) => {
  const r = n => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  return [r(1), r(2) ** 1.3, .4 + r(3) ** 3 * 1.3, r(4)];
});
// Alçak açıları açan eğri: kışın bile gün yayı okunur kalır.
const egri = y => { const f = (a, k, p) => ((a + k) ** p - k ** p) / ((75 + k) ** p - k ** p); return y >= 0 ? f(y, 5, .72) : -f(-y, 7, .55); };

/* Mahya: kandil, Ramazan ve bayram gecelerinde minareler arasına gerilen ışıklı yazı */
// Her harf 7 satır, her satır 5 kandil (ikili sayı). Usta işi gibi eşit aralıklı dursun diye yazı tipinden örneklenmez.
const HARF = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17],
  I: [4, 4, 4, 4, 4, 4, 4], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  J: [7, 2, 2, 2, 2, 18, 12], Q: [14, 17, 17, 17, 21, 18, 13], W: [17, 17, 17, 21, 21, 27, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], '’': [4, 4, 0, 0, 0, 0, 0]
};
const EK = { İ: ['I', [[2, -2]]], Ü: ['U', [[1, -2], [3, -2]]], Ö: ['O', [[1, -2], [3, -2]]], Ğ: ['G', [[1, -2], [2, -1.6], [3, -2]]], Ç: ['C', [[2, 7], [2, 8]]], Ş: ['S', [[2, 7], [2, 8]]] };
const DAR = { I: 1, İ: 1, '’': 1, ' ': 3 };
const mahyaBellek = new Map();
function mahyaNokta(yazi, W) {
  const k = yazi + W;
  if (mahyaBellek.has(k)) return mahyaBellek.get(k);
  const satirlar = yazi.split('|'), genis = t => [...t].reduce((a, h) => a + (DAR[h] || 5) + 1.4, -1.4);
  const a = Math.min(W < 760 ? 5 : 7.5, (W - 36) / Math.max(...satirlar.map(genis))), n = [];
  satirlar.forEach((t, i) => {
    let X = -genis(t) / 2;
    const Y0 = 2 + i * 12;
    for (const h of t) {
      const [g, ek] = EK[h] || [h, []], dar = DAR[h];
      if (HARF[g]) HARF[g].forEach((b, y) => { for (let x = 0; x < 5; x++) if (b >> (4 - x) & 1) n.push([(X + (dar ? 0 : x) + .5) * a, (Y0 + y) * a]); });
      for (const [x, y] of ek) n.push([(X + (dar ? 0 : x) + .5) * a, (Y0 + y) * a]);
      X += (dar || 5) + 1.4;
    }
  });
  const r = { n, boy: ((satirlar.length - 1) * 12 + 11) * a, r: a * .31 };
  mahyaBellek.set(k, r);
  return r;
}

export function sahneKur(tuval, { sakin: sakinIstek }) {
  const c = tuval.getContext('2d');
  let W = 0, H = 0, d = 1;
  const s = { yer: null, an: Date.now(), simdi: Date.now(), tema: 'gok', mahya: null, vakitler: [], ufuk: 0, ufukHedef: 0, egri: 1, egriHedef: 1, gokUst: 0, denizAlt: 0, secili: null, isik: 0, isikHedef: 0, koyu: 0, koyuHedef: 0 };
  let temel = '', camiYol = null;

  function boyut() {
    d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = tuval.clientHeight || innerHeight;
    tuval.width = W * d; tuval.height = H * d;
  }
  const en = () => s.en || W;
  // Dar ekranda yalnızca imsaktan yatsıya kadar olan bölüm gösterilir, yol büyük ve okunur kalır.
  const xOf = an => (an - s.x0) / s.xBoy * en();
  const yOf = y => { const e = egri(y); return s.ufuk - e * (e >= 0 ? s.gokOda / s.tepe : s.denizOda / s.dip); };

  function ay(x, y, r, saydam) {
    const f = ayEvresi(s.an), k = Math.cos(2 * Math.PI * f), sag = f < .5;
    c.save(); c.globalAlpha = saydam; c.translate(x, y); c.rotate(-.35);
    c.fillStyle = 'rgba(255,255,255,.09)';
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    // Ay loş ve yumuşak: gece ekrana bakan gözü almasın.
    const p = c.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r * 1.05);
    p.addColorStop(0, '#d6ccb4'); p.addColorStop(.7, '#b8af9c'); p.addColorStop(1, '#8f8a82');
    c.fillStyle = p; c.beginPath();
    c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, !sag);
    c.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, sag ? k > 0 : k <= 0);
    c.fill(); c.restore();
  }

  function ciz(ms = 0) {
    if (!s.yer || !W) return;
    c.setTransform(d, 0, 0, d, 0, 0);
    const v = s.vakitler, dar = W < 900;
    s.bas = gunBasi(v.length ? v[2].an : s.an, s.yer.tz);
    s.x0 = dar && v.length ? v[0].an - 50 * 60000 : s.bas; s.xBoy = dar && v.length ? v[5].an + 50 * 60000 - s.x0 : GUN;
    const g = gunes(s.an, s.yer.lat, s.yer.lng);
    const sabit = TEMA[s.tema], sade = !!sabit;
    const [ust, orta, ufukHam, dUst, dAlt] = sade ? sabit.renk : renkler(g.yukseklik);
    const ufukR = ufukHam.map((v, i) => v + (orta[i] - v) * s.koyu * .85);
    const sakin = sakinIstek || sade;
    const u = s.ufuk;
    s.gokOda = Math.max(60, Math.min(u - s.gokUst - 24, dar ? W * .52 : 1e4));
    s.denizOda = Math.max(40, s.denizAlt - u - 14);
    if (s.yolBas !== s.bas || s.yolYer !== s.yer) {
      s.yolBas = s.bas; s.yolYer = s.yer;
      s.yol = Array.from({ length: 145 }, (_, i) => gunes(s.bas + i * 600000, s.yer.lat, s.yer.lng).yukseklik);
      s.enUst = Math.max(.1, egri(Math.max(...s.yol))); s.enAlt = Math.max(.1, ...s.vakitler.map(v => -egri(v.yukseklik)));
    }
    s.tepe = dar ? s.enUst : 1; s.dip = dar ? s.enAlt : 1;
    const yeni = css(dUst);
    if (yeni + s.tema !== temel) { temel = yeni + s.tema; document.documentElement.style.setProperty('--deniz', css(dAlt)); }

    let gr = c.createLinearGradient(0, 0, 0, u);
    gr.addColorStop(0, css(ust)); gr.addColorStop(.58, css(orta)); gr.addColorStop(1, css(ufukR));
    c.fillStyle = gr; c.fillRect(0, 0, W, u + 1);

    const gx = s.egri > .02 ? xOf(s.an >= s.bas + GUN ? s.an - GUN : s.an) : W * .5, gy = yOf(g.yukseklik), dogdu = g.yukseklik > -.8;
    const e = sabit && { W, H, u, d, dar, gx, gy, dogdu, egri: s.egri, denizAlt: s.denizAlt, yenile: basla };
    sabit?.arka(c, e);
    const gece = Math.min(1, Math.max(0, (-g.yukseklik - 6) / 10));
    if (gece > 0 && !sade) {
      c.fillStyle = '#fff';
      for (const [x, y, r, f] of YILDIZ) {
        c.globalAlpha = gece * (.35 + .5 * f) * (1 - y * .7) * (sakin ? 1 : .8 + .2 * Math.sin(ms / 2200 + f * 40));
        c.beginPath(); c.arc(x * W, y * u, r, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      // Ay, akşamdan güneşin doğuşuna kadar göğü bir uçtan öbürüne geçer.
      if (s.egri > .02 && s.ayGoster && v.length && !s.mahya) {
        const ak = v[4].an <= s.an ? v[4].an : v[4].an - GUN, t = Math.min(1, Math.max(0, (s.an - ak) / (v[1].an + (v[4].an <= s.an ? GUN : 0) - ak))), x = en() * (.1 + .8 * t), y = u - Math.sin(Math.PI * t) * s.gokOda * .78 - 16;
        const h = c.createRadialGradient(x, y, 8, x, y, 105); h.addColorStop(0, `rgba(246,227,189,${.3 * gece * s.egri})`); h.addColorStop(1, 'rgba(246,227,189,0)'); c.fillStyle = h; c.fillRect(x - 105, y - 105, 210, 210);
        ay(x, y, 21, gece * s.egri);
      } else if (s.egri > .02 && s.ayGoster) ay(dar ? W - 58 : en() * .8, dar ? (s.mahya ? u - 30 : s.gokUst + 34) : u * .3, dar ? (s.mahya ? 15 : 24) : 34, gece * s.egri);
    }
    // Mahya kandil temasında da asılır, orası zaten kandil ışığının dünyası.
    const mahyaVar = !!s.mahya && (!sade || s.tema === 'kandil');
    if (gece > 0 && mahyaVar) {
      if (s.egri > .3 && (!dar || u - s.gokUst > mahyaNokta(s.mahya, en()).boy + 44)) {
        const m = mahyaNokta(s.mahya, en()), mx = en() / 2, my = dar ? s.gokUst + 30 : u - m.boy - 46;
        const sark = X => 16 * (1 - (X / (W / 2)) ** 2) + (sakin ? 0 : Math.sin(ms / 2600 + X / 160) * 1.6);
        c.globalAlpha = gece * s.egri;
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
        for (const uc of [-8, m.boy + 4]) { c.beginPath(); for (let X = -W / 2; X <= W / 2; X += 12) { const Y = my + uc + sark(X); X === -W / 2 ? c.moveTo(mx + X, Y) : c.lineTo(mx + X, Y); } c.stroke(); }
        c.fillStyle = 'rgba(255,190,100,.2)';
        for (const [X, Y] of m.n) { c.beginPath(); c.arc(mx + X, my + Y + sark(X), m.r * 2.1, 0, 7); c.fill(); }
        c.fillStyle = '#ffe2ad';
        for (const [X, Y] of m.n) { c.beginPath(); c.arc(mx + X, my + Y + sark(X), m.r, 0, 7); c.fill(); }
      }
      c.globalAlpha = 1;
    }

    // Ufuk parıltısı
    const yakin = sade ? s.isik * .5 : Math.exp(-((g.yukseklik + 1) ** 2) / 90) * (1 - s.koyu * .7) + s.isik * .6;
    if (yakin > .02) {
      const gl = c.createRadialGradient(gx, u, 0, gx, u, Math.max(W * .6, 260));
      gl.addColorStop(0, `rgba(255,190,110,${Math.min(.6, .45 * yakin)})`); gl.addColorStop(1, `rgba(255,190,110,0)`);
      c.fillStyle = gl; c.fillRect(0, 0, W, u);
    }
    if (dogdu && s.egri > .02 && !sade) {
      c.globalAlpha = s.egri;
      const h = c.createRadialGradient(gx, gy, 0, gx, gy, 118);
      h.addColorStop(0, 'rgba(255,243,208,.62)'); h.addColorStop(.4, 'rgba(255,232,180,.24)'); h.addColorStop(1, 'rgba(255,220,160,0)');
      c.fillStyle = h; c.fillRect(gx - 118, gy - 118, 236, 236);
      c.globalAlpha = 1;
    }
    const cizgi = (alttan) => {
      c.beginPath();
      for (let i = 0; i <= 144; i++) {
        const an = s.bas + i * 600000, y = s.yol[i];
        const X = xOf(an), Y = yOf(y);
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      }
      c.strokeStyle = alttan ? `rgba(${sabit?.cizgi || '255,255,255'},${sade ? .5 : .3 - .08 * gece})` : `rgba(255,255,255,${.62 - .3 * gece})`;
      c.lineWidth = 1.5; c.setLineDash(alttan ? [2, 6] : []); c.stroke(); c.setLineDash([]);
    };
    const mahyali = mahyaVar ? gece : 0; // mahya asılıyken gündüz yayı geri çekilir
    c.globalAlpha = s.egri * (1 - mahyali); c.save(); c.beginPath(); c.rect(0, 0, W, u); c.clip();
    if (sabit) {
      if (s.egri > .02) sabit.yol(c, e, s.yol.map((y, i) => [xOf(s.bas + i * 600000), yOf(y)]));
    } else {
      // Gökyüzü temasında yol çizilmez: güneş kıyıdaki caminin arkasından geçer.
      if (dogdu) { c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(gx, gy, 21, 0, 7); c.fill(); }
      const cw = Math.min(300, en() * .6, (u - s.gokUst) * 1.6), k = cw / 600;
      if (cw > 110) { c.translate(en() - cw - 6, u - 150 * k + .5); c.scale(k, k); c.fillStyle = css(dUst); c.fill(camiYol ||= new Path2D(SILUET)); }
    }
    c.restore(); c.globalAlpha = 1;

    // Diğer bölümlerde yazı okunsun diye gök koyulaşır.
    if (s.koyu > .02 && !sade) {
      gr = c.createLinearGradient(0, 0, 0, u);
      gr.addColorStop(0, `rgba(5,11,38,${.38 * s.koyu})`); gr.addColorStop(1, `rgba(5,11,38,${.55 * s.koyu})`);
      c.fillStyle = gr; c.fillRect(0, 0, W, u);
    }

    // Deniz
    gr = c.createLinearGradient(0, u, 0, H);
    gr.addColorStop(0, css(dUst)); gr.addColorStop(.75, css(dAlt)); gr.addColorStop(1, css(dAlt));
    c.fillStyle = gr; c.fillRect(0, u, W, H - u);
    sabit?.deniz(c, e);
    // Güneşin ya da alacanın sudaki yansıması
    const yan = sade ? 0 : Math.max(dogdu ? .4 * (1 - s.koyu) : 0, Math.min(.8, yakin * .8));
    if (yan > .03) {
      const [r, gg, b] = ufukR;
      for (let i = 0; i < 15; i++) {
        const t = i / 15, Y = u + 3 + t * t * Math.min(120, s.denizOda);
        const en = (10 + 46 * t) * (sakin ? 1 : .72 + .28 * Math.sin(ms / 1100 + i * 1.9));
        c.fillStyle = `rgba(${r | 0},${gg | 0},${b | 0},${yan * (1 - t) * .75})`;
        c.fillRect(gx - en + (sakin ? 0 : Math.sin(ms / 1500 + i * 2.3) * 4 * t), Y, en * 2, 1.6);
      }
    }
    c.fillStyle = `rgba(${sabit?.cizgi || '255,255,255'},${sade ? .3 : .5 - .28 * gece})`; c.fillRect(0, u, W, 1);

    if (s.egri > .02 && sabit) {
      c.globalAlpha = s.egri;
      c.save(); c.beginPath(); c.rect(0, u + 1, W, H); c.clip(); cizgi(true);
      if (!dogdu) {
        c.strokeStyle = sabit?.vurgu || '#f2b861'; c.lineWidth = 2; c.fillStyle = c.strokeStyle + '40';
        c.beginPath(); c.arc(gx, gy, 10, 0, 7); c.fill(); c.stroke();
      }
      c.restore();
      for (const v of s.vakitler) {
        const X = xOf(v.an), Y = yOf(v.yukseklik), gecti = v.an <= s.simdi;
        // Güneş vakit noktasının üstündeyken nokta çizilmez.
        if (dogdu && Math.hypot(X - gx, Y - gy) < 24) continue;
        c.globalAlpha = s.egri * (v.yukseklik > 0 ? 1 - mahyali : 1) * (sade ? 1 : 1 - .25 * gece);
        if (sabit) { sabit.nokta(c, e, X, Y, { gecti, secili: v.id === s.secili, yukseklik: v.yukseklik }); continue; }
        c.beginPath(); c.arc(X, Y, v.id === s.secili ? 6 : 4, 0, 7);
        c.fillStyle = v.id === s.secili ? '#f2b861' : gecti ? 'rgba(255,255,255,.75)' : '#fff';
        c.fill();
      }
      if (sabit && dogdu) { c.globalAlpha = s.egri; c.save(); c.beginPath(); c.rect(0, 0, W, u); c.clip(); sabit.gunes(c, e, gx, gy); c.restore(); }
      if (dar && s.vakitler.length) {
        c.globalAlpha = s.egri * .85; c.font = '500 14px Metin, sans-serif'; c.textBaseline = 'top';
        // Güneş o noktaya yakınken yansıması yazının üstüne düşer, yazı çekilir.
        for (const [i, ad, yon, k] of [[1, T('Doğuş', 'Sunrise'), 'left', 9], [4, T('Batış', 'Sunset'), 'right', -9]]) {
          const X = xOf(s.vakitler[i].an);
          if (yan > .03 && Math.abs(X + k * 3 - gx) < 58) continue;
          c.globalAlpha = s.egri * (sade ? 1 : .85 - .25 * gece); c.textAlign = yon;
          const Y = u + (sabit?.etiket || 9), kay = sabit ? k * 1.5 : k;
          if (sabit?.levha) { const g = c.measureText(ad).width; c.fillStyle = sabit.levha; c.beginPath(); c.roundRect(X + kay - (k > 0 ? 7 : g + 7), Y - 5, g + 14, 23, 12); c.fill(); }
          c.fillStyle = sabit ? `rgb(${sabit.cizgi})` : '#fff'; c.fillText(ad, X + kay, Y);
        }
      }
      c.globalAlpha = 1;
    }
  }

  let calisiyor = false, birDaha = false, uyku = 0;
  // Yıldızlar ve su yalnızca vakit ekranında kıpırdar. Öteki bölümlerde gök durur, pil harcamaz.
  const durgun = () => sakinIstek || !!TEMA[s.tema] || s.koyuHedef === 1;
  function kare(t) {
    calisiyor = false;
    if (document.hidden) return;
    const f1 = s.ufukHedef - s.ufuk, f2 = s.egriHedef - s.egri, f3 = s.isikHedef - s.isik, f4 = s.koyuHedef - s.koyu;
    const oynuyor = Math.abs(f1) > .5 || Math.abs(f2) > .01 || Math.abs(f3) > .01 || Math.abs(f4) > .01;
    if (oynuyor || birDaha) {
      birDaha = false;
      const k = sakinIstek ? 1 : .14;
      s.ufuk += f1 * k; s.egri += f2 * k; s.isik += f3 * k; s.koyu += f4 * k;
      ciz(t);
    }
    // Kıpırtı saniyede 15 kare: arada ekran tazelenmesi istenmez, telefon uyuyabilir.
    if (oynuyor) basla(); else if (!durgun()) uyku = setTimeout(() => { birDaha = true; basla(); }, 52);
  }
  function basla() { clearTimeout(uyku); if (!calisiyor) { calisiyor = true; requestAnimationFrame(kare); } }
  addEventListener('resize', () => { boyut(); birDaha = true; basla(); });
  document.addEventListener('visibilitychange', () => { birDaha = true; basla(); });
  boyut();
  return { s, yenile() { birDaha = true; basla(); }, msOf: dx => dx / en() * (s.xBoy || GUN) };
}
