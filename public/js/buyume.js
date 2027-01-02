// Emek birikince büyüyen iki resim: sünnetler zeytin ağacını, kılınan namazlar gökadayı büyütür. Sayılar cihazdan çıkmaz.
import { T } from './dil.js';

export const AGAC = [[0, T('Tohum', 'Seed')], [1, T('Filiz', 'Sprout')], [12, T('Fidan', 'Sapling')], [45, T('Genç zeytin', 'Young olive')], [120, T('Zeytin ağacı', 'Olive tree')], [300, T('Ulu zeytin', 'Great olive')], [700, T('Asırlık zeytin', 'Ancient olive')]];
export const GOKADA = [[0, T('Boş gök', 'Empty sky')], [1, T('İlk yıldız', 'First star')], [35, T('Takımyıldız', 'Constellation')], [150, T('Yıldız kümesi', 'Star cluster')], [500, T('Bulutsu', 'Nebula')], [1200, T('Gökada kolu', 'Spiral arm')], [1825, T('Gökada', 'Galaxy')]];
/** Bulunulan basamak, sıradaki ve ona ne kadar yaklaşıldığı (0..1) */
export function basamak(liste, n) {
  const i = liste.findLastIndex(b => n >= b[0]), s = liste[i + 1];
  return { ad: liste[i][1], sonra: s?.[1], kalan: s ? s[0] - n : 0, oran: s ? (n - liste[i][0]) / (s[0] - liste[i][0]) : 1 };
}
const rasgele = tohum => () => (tohum = (tohum * 48271) % 2147483647) / 2147483647;
// Android'de yazılımla çizilir: bazı telefonların çizim birimi çok parçalı tuvalde takılıyor.
export const tuvalAc = t => t.getContext('2d', /Android/.test(navigator.userAgent) ? { willReadFrequently: true } : undefined);
function hazirla(t) {
  const W = t.clientWidth || +t.dataset.en, H = t.clientHeight || +t.dataset.boy, p = t.dataset.en ? 2 : Math.min(2, devicePixelRatio || 1); // data-en: ekranda olmayan tuval (widget resmi)
  if (!W) return null;
  t.width = W * p; t.height = H * p; const c = tuvalAc(t); c.setTransform(p, 0, 0, p, 0, 0); c.clearRect(0, 0, W, H); return { c, W, H };
}

/** Ağacın iskeleti hep aynı tohumdan çıkar: sayı arttıkça aynı ağaç büyür, başka bir ağaca dönüşmez. */
let iskelet = null;
function dallar() {
  if (iskelet) return iskelet;
  const r = rasgele(20), d = [], uc = [];
  (function uzat(x, y, aci, boy, kat) {
    const X = x + Math.cos(aci) * boy, Y = y + Math.sin(aci) * boy, e = (r() - .5) * boy * .36;
    d.push({ x, y, X, Y, kx: (x + X) / 2 - Math.sin(aci) * e, ky: (y + Y) / 2 + Math.cos(aci) * e, kat });
    if (kat >= 2) for (let i = 0; i < 2 + kat; i++) { const t = .2 + r() * .8; uc.push({ x: x + (X - x) * t, y: y + (Y - y) * t, aci: aci + (i % 2 ? 1 : -1) * (.5 + r() * .7), boy: .8 + r() * .5, ton: r(), kat, sira: r() + kat * .34 }); }
    if (kat >= 6) return;
    const n = kat === 0 ? 3 : r() < .32 ? 3 : 2, yay = kat === 0 ? .62 : .5;
    for (let i = 0; i < n; i++) uzat(X, Y, aci + (i - (n - 1) / 2) * yay * 1.25 + (r() - .5) * .3 - (aci + Math.PI / 2) * .07, boy * (.68 + r() * .16), kat + 1);
  })(0, 0, -Math.PI / 2 + .05, 1, 0);
  uc.sort((a, b) => a.sira - b.sira);
  return (iskelet = { d, uc });
}
export function agacCiz(t, n, bugun, yeni = 1) {
  const a = hazirla(t); if (!a) return;
  const { c, W, H } = a, zemin = H - 27, M = W / 2;
  c.lineCap = 'round';
  let g = c.createRadialGradient(M, zemin, 0, M, zemin, Math.min(150, W * .4)); g.addColorStop(0, 'rgba(127,145,96,.34)'); g.addColorStop(1, 'rgba(127,145,96,0)');
  c.save(); c.scale(1, .16); c.translate(0, zemin / .16 - zemin); c.fillStyle = g; c.beginPath(); c.arc(M, zemin, Math.min(150, W * .4), 0, 7); c.fill(); c.restore();
  const yaprak = (x, y, aci, boy, renk) => { c.save(); c.translate(x, y); c.rotate(aci); c.fillStyle = renk; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(boy * .25, -boy * .22, boy * .7, -boy * .2, boy, 0); c.bezierCurveTo(boy * .7, boy * .16, boy * .25, boy * .16, 0, 0); c.fill(); c.restore(); };
  const TON = ['#6f8152', '#7f9160', '#93a46f', '#59683a'], TAZE = '#d3dc96';
  if (n < 1) { c.fillStyle = '#8a6a42'; c.beginPath(); c.ellipse(M, zemin - 5, 8, 5.5, -.3, 0, 7); c.fill(); return; }
  // İlk yapraklarda ince bir sürgün, on ikinci yapraktan sonra dallanan gövde
  if (n < 12) {
    const boy = 26 + n * 6.5; c.strokeStyle = '#8a9a5e'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(M, zemin); c.quadraticCurveTo(M + 7, zemin - boy * .5, M, zemin - boy); c.stroke();
    for (let i = 0; i < n; i++) { const k = (i + 1) / n, y = zemin - boy * (.25 + .75 * k), x = M + 7 * 2 * (.25 + .75 * k) * (.75 - .75 * k); yaprak(x, y, i % 2 ? -.35 : Math.PI + .35, (17 + 5 * (1 - k)) * (i === n - 1 ? yeni : 1), i >= n - bugun ? TAZE : TON[i % 3]); }
    return;
  }
  const { d, uc } = dallar(), b = Math.min(1, Math.log(n / 9) / Math.log(700 / 9)), kat = 2.3 + 3.9 * b, o = (H - 40) / 3.95 * (.42 + .58 * b);
  const K = x => M + x * o, L = y => zemin + y * o, goster = k => Math.min(1, Math.max(0, kat - k + .35));
  for (const x of d) {
    const s = goster(x.kat); if (s <= 0) continue;
    c.strokeStyle = x.kat < 2 ? '#857357' : '#96855f'; c.lineWidth = Math.max(.8, o * .2 * .6 ** x.kat * (.55 + .45 * b));
    c.beginPath(); c.moveTo(K(x.x), L(x.y)); c.quadraticCurveTo(K(x.x + (x.kx - x.x) * s), L(x.y + (x.ky - x.y) * s), K(x.x + (x.X - x.x) * s), L(x.y + (x.Y - x.y) * s)); c.stroke();
  }
  const l = uc.filter(u => goster(u.kat) > .9), say = Math.min(l.length, Math.round(n * (1 + 1.6 * b))), taze = Math.min(bugun * 2, say);
  for (let i = 0; i < say; i++) {
    const u = l[i], t_ = i >= say - taze;
    if (n >= 120 && i % 9 === 4) { c.fillStyle = '#4b5a30'; c.beginPath(); c.ellipse(K(u.x), L(u.y) + 5, 2.6, 3.7, 0, 0, 7); c.fill(); }
    yaprak(K(u.x), L(u.y), u.aci, (9 + 5 * (1 - b)) * u.boy * (i === say - 1 ? yeni : 1), t_ ? TAZE : TON[Math.floor(u.ton * 4)]);
  }
}

/** Her namaz bir yıldız. Gökada merkezden dışa doğru dolar. Son beş vakit tek çizgiyle bağlanır. */
export function gokadaCiz(t, n, bugun) {
  n = Math.min(n, 4000); // gökada dolduktan sonra büyümez, son kılınanlar hep kenarında parlar
  const a = hazirla(t); if (!a) return;
  const { c, W, H } = a, r = rasgele(77), M = W / 2, O = H / 2, R = Math.min(W * .47, H * .98), cok = Math.max(220, Math.min(1825, n * 2.2), n); // az yıldızken yakından bakılır, çoğaldıkça uzaklaşılır
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a20'); g.addColorStop(.6, '#10173e'); g.addColorStop(1, '#0a1030'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { c.globalAlpha = .1 + r() * .22; c.fillStyle = '#fff'; c.beginPath(); c.arc(r() * W, r() * H, .4 + r() * .6, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  const dolu = Math.sqrt(Math.min(n, cok) / cok);
  if (n) for (const [b, k, renk] of [[.95, .15, '150,130,220'], [.55, .22, '240,190,130'], [.2, .5, '255,225,170']]) {
    const q = Math.max(16, R * b * (.25 + .75 * dolu)); g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, `rgba(${renk},${k * (.3 + .7 * dolu)})`); g.addColorStop(1, `rgba(${renk},0)`);
    c.save(); c.translate(M, O); c.rotate(-.32); c.scale(1, .46); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); c.restore();
  }
  const s = rasgele(1453), RENK = ['#fff', '#ffe7bf', '#cfd8ff', '#ffd9a0'];
  const yer = [];
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 1) / cok), kol = i % 3, sap = (s() + s() + s() - 1.5) * (.5 - .2 * q), aci = kol * Math.PI * 2 / 3 + q * 4.6 + sap, m = R * (q + .025) * (1 + (s() - .5) * .14), x = Math.cos(aci) * m, y = Math.sin(aci) * m * .46;
    const X = M + x * Math.cos(-.32) - y * Math.sin(-.32), Y = O + x * Math.sin(-.32) + y * Math.cos(-.32), b = .55 + s() ** 4 * 1.25; yer.push([X, Y]);
    const son = i >= n - bugun;
    c.fillStyle = son ? '#ffd58f' : RENK[Math.floor(s() * 4)]; c.globalAlpha = son ? 1 : .5 + s() * .5; c.beginPath(); c.arc(X, Y, son ? 2.5 : n < 150 ? b + .7 : b, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  const b = yer.slice(-bugun);
  if (bugun && b.length) {
    c.strokeStyle = 'rgba(255,213,143,.5)'; c.lineWidth = 1; c.beginPath(); b.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    for (const [x, y] of b) { g = c.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, 'rgba(255,213,143,.55)'); g.addColorStop(1, 'rgba(255,213,143,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
  }
}
