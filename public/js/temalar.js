// Gökyüzü dışındaki temalar. Her biri güneşi, güneşin yolunu, vakit noktalarını ve ufkun altını kendi diliyle çizer.
const TAU = Math.PI * 2;
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
const ciz = (c, p) => p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));

/* Sekiz köşeli yıldızlı kafes. boya: düz renk ya da ışık veren bir geçiş olabilir. */
function kafes(c, x0, y0, w, h, boya, B = 48, kalin = 1) {
  const r = B / 2, k = r * .707;
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = boya; c.lineWidth = kalin; c.beginPath();
  for (let y = y0 + h + r * .2; y > y0 - B; y -= B) for (let x = x0 + (w % B) / 2 - r; x < x0 + w + B; x += B) {
    c.rect(x - k, y - k, k * 2, k * 2);
    c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath();
  }
  c.stroke(); c.restore();
}

/* ---------- Kandil ---------- */
function kandilCiz(c, x, y, b, yanik) {
  c.save(); c.translate(x, y); c.scale(b, b);
  if (yanik) { const g = c.createRadialGradient(0, 20, 0, 0, 20, 34); g.addColorStop(0, `rgba(255,190,96,${.5 * yanik})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(-34, -14, 68, 68); }
  c.strokeStyle = 'rgba(226,178,104,.8)'; c.lineWidth = 1 / Math.sqrt(b);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 4); c.moveTo(0, 4); c.lineTo(-5.2, 11); c.moveTo(0, 4); c.lineTo(5.2, 11); c.stroke();
  // Cam gövde: geniş ağız, ince boyun, şişkin karın
  const g = new Path2D('M-6.500 10.500C-5 14-3.600 15.500-3.600 17.500C-8.500 19.500-8.800 26-4.500 29L-3.400 32H3.400L4.500 29C8.800 26 8.500 19.500 3.600 17.500C3.600 15.500 5 14 6.500 10.500Z');
  if (yanik) { const f = c.createRadialGradient(0, 23, 1, 0, 22, 12); f.addColorStop(0, '#fff4d2'); f.addColorStop(.45, '#ffc766'); f.addColorStop(1, '#b8691f'); c.fillStyle = f; } else c.fillStyle = 'rgba(226,178,104,.13)';
  c.fill(g); c.strokeStyle = yanik ? '#ffdf9e' : 'rgba(226,178,104,.62)'; c.stroke(g); c.restore();
}
const kandil = {
  renk: ['100d0a', '18130e', '241b12', '1d1610', '0d0b09'].map(rgb), cizgi: '240,214,170', vurgu: '#f0b45c', cami: '#0b0806', etiket: 12,
  arka(c, e) {
    // Işık nereye gelirse kafes orada belirir.
    const x = e.W / 2 + (e.gx - e.W / 2) * e.egri, y = Math.min(e.gy + 34, e.u) * e.egri + e.u * .12 * (1 - e.egri), R = Math.max(230, Math.min(e.W, 900) * .62), a = e.dogdu ? .34 : .2;
    let g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(240,160,70,${a * .55})`); g.addColorStop(1, 'rgba(240,160,70,0)'); c.fillStyle = g; c.fillRect(0, 0, e.W, e.u);
    g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,196,116,${a * (.55 + .45 * e.egri)})`); g.addColorStop(.6, `rgba(230,160,80,${a * .3})`); g.addColorStop(1, 'rgba(230,160,80,.02)');
    kafes(c, 0, 0, e.W, e.u, g, 54, 1.2);
  },
  yol(c, e, p) {
    c.strokeStyle = 'rgba(226,178,104,.35)'; c.lineWidth = 1; c.beginPath(); ciz(c, p); c.stroke();
    c.strokeStyle = 'rgba(236,190,116,.9)'; c.lineWidth = 2.6; c.lineCap = 'round'; c.setLineDash([.1, 6]); c.beginPath(); ciz(c, p); c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
  },
  gunes(c, e, x, y) { kandilCiz(c, x, y, e.dar ? 1.75 : 1.9, 1); },
  nokta(c, e, x, y, v) {
    const yan = v.gecti || v.secili;
    if (v.yukseklik > 3) { kandilCiz(c, x, y, .92, yan ? (v.secili ? 1 : .6) : 0); return; }
    if (yan) { const g = c.createRadialGradient(x, y, 0, x, y, 16); g.addColorStop(0, `rgba(255,190,96,${v.secili ? .7 : .34})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(x - 16, y - 16, 32, 32); }
    c.beginPath(); c.arc(x, y, v.secili ? 5.5 : 4, 0, TAU); c.fillStyle = yan ? (v.secili ? '#ffd080' : '#d79a4c') : '#1d1610'; c.fill(); c.strokeStyle = '#d9a55f'; c.lineWidth = 1.2; c.stroke();
  },
  deniz(c, e) {
    // Işığın taş zemindeki aksi
    const x = e.gx, a = (e.dogdu ? .3 : .16) * e.egri; if (a < .01) return;
    c.save(); c.translate(x, e.u); c.scale(1, .5); const g = c.createRadialGradient(0, 0, 0, 0, 0, 200); g.addColorStop(0, `rgba(244,170,84,${a})`); g.addColorStop(1, 'rgba(244,170,84,0)'); c.fillStyle = g; c.fillRect(-200, 0, 400, 200); c.restore();
  }
};

/* ---------- Ebru ---------- */
let ebruResim = null, ebruIstek = false;
function ebruAl(yenile) { if (ebruIstek) return; ebruIstek = true; const r = new Image(); r.onload = () => { ebruResim = r; yenile(); }; r.onerror = () => { ebruIstek = false; }; r.src = 'tema/ebru.jpg'; }
function damla(c, x, y, r, renkler) {
  renkler.forEach((k, i) => {
    const R = r * (1 - i / renkler.length); c.fillStyle = k; c.beginPath();
    for (let a = 0; a <= 40; a++) { const t = a / 40 * TAU, q = R * (1 + .045 * Math.sin(3 * t + i) + .03 * Math.sin(5 * t + 2 * i)); a ? c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q) : c.moveTo(x + q, y); }
    c.fill();
  });
}
const ebru = {
  acik: true, renk: ['fdf6f3', 'fbefeb', 'f8e4de', 'f8e9e4', 'fcf4f1'].map(rgb), cizgi: '61,23,48', vurgu: '#a31c46', cami: '#5a1f40', etiket: 14, levha: 'rgba(253,246,243,.92)',
  arka(c, e) { ebruAl(e.yenile); },
  yol(c, e, p) {
    // Fırça: ufukta ince başlar, tepede kalınlaşır, biterken kurur.
    const g = p.filter(q => q[1] <= e.u + 2), n = g.length; if (n < 3) return;
    const kal = i => 1 + 6.2 * Math.sin(Math.PI * Math.min(1, i / (n - 1) * .96 + .02)) ** 1.5 * (.93 + .07 * Math.sin(i * 1.7));
    const y1 = [], y2 = [];
    g.forEach(([x, y], i) => { const [ax, ay] = g[Math.max(0, i - 1)], [bx, by] = g[Math.min(n - 1, i + 1)], u = Math.hypot(bx - ax, by - ay) || 1, k = kal(i) / 2; y1.push([x - (by - ay) / u * k, y + (bx - ax) / u * k]); y2.unshift([x + (by - ay) / u * k, y - (bx - ax) / u * k]); });
    c.fillStyle = 'rgba(61,23,48,.86)'; c.beginPath(); ciz(c, [...y1, ...y2]); c.fill();
    c.strokeStyle = 'rgba(253,240,236,.42)'; c.lineWidth = .8; c.beginPath(); ciz(c, g.slice(Math.floor(n * .5), Math.floor(n * .92)).map(([x, y], i) => [x + 1.2, y - .6 + Math.sin(i) * .4])); c.stroke();
  },
  gunes(c, e, x, y) { damla(c, x, y, 23, ['#a31c46', '#fdf1ea', '#d9808c', '#fdf1ea', '#e0ab63', '#a31c46']); },
  nokta(c, e, x, y, v) { damla(c, x, y, v.secili ? 9 : 7, v.secili ? ['#fdf6f3', '#a31c46', '#a31c46', '#f0c6bd'] : ['#fdf6f3', v.gecti ? '#8d7185' : '#3d1730', v.gecti ? '#8d7185' : '#3d1730', '#fdf6f3']); },
  deniz(c, e) {
    if (!ebruResim) return;
    const h = 7 + (Math.min(e.dar ? 128 : 190, (e.denizAlt - e.u) * (e.dar ? .72 : .85)) - 7) * e.egri, o = Math.max(e.W / 1500, 190 / 520) * (e.dar ? 1 : 1);
    c.save(); c.beginPath(); c.rect(0, e.u, e.W, h); c.clip(); c.drawImage(ebruResim, (e.W - 1500 * o) / 2, e.u, 1500 * o, 520 * o); c.restore();
    if (e.egri > .05) { const g = c.createLinearGradient(0, e.u, 0, e.u + h); g.addColorStop(0, 'rgba(250,238,234,0)'); g.addColorStop(.45, `rgba(250,238,234,${.25 * e.egri})`); g.addColorStop(1, 'rgba(250,238,234,1)'); c.fillStyle = g; c.fillRect(0, e.u + 1, e.W, h); }
  }
};

/* ---------- Çini ---------- */
const LACIVERT = '#17357e', TURKUAZ = '#1b98a0', MERCAN = '#cf3f2e', SIR = '#fbfdfd';
/** İznik rozeti: sekiz yapraklı çiçek */
function rozet(c, x, y, r, ic = MERCAN) {
  c.save(); c.translate(x, y);
  const yaprak = (n, R, w, k, don) => { c.fillStyle = k; for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU + don); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -R * .45, -w * .9, -R * .9, 0, -R); c.bezierCurveTo(w * .9, -R * .9, w, -R * .45, 0, 0); c.fill(); c.restore(); } };
  yaprak(8, r, r * .44, LACIVERT, 0); yaprak(8, r * .87, r * .33, SIR, 0); yaprak(8, r * .76, r * .24, ic, 0); yaprak(8, r * .5, r * .2, LACIVERT, TAU / 16); yaprak(8, r * .4, r * .13, TURKUAZ, TAU / 16);
  for (const [R, k] of [[.23, LACIVERT], [.17, SIR], [.1, ic]]) { c.fillStyle = k; c.beginPath(); c.arc(0, 0, r * R, 0, TAU); c.fill(); }
  c.restore();
}
function yildiz(c, x, y, r) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * .72 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
const bordurler = {};
/** Ufuktaki bordür: rozet ve lale sırası, bir kez çizilip döşenir. */
function bordur(d) {
  if (bordurler[d]) return bordurler[d];
  const B = 60, h = 34, t = document.createElement('canvas'), c = t.getContext('2d'); t.width = B * d; t.height = h * d; c.scale(d, d);
  c.fillStyle = LACIVERT; c.fillRect(0, 0, B, h); c.fillStyle = SIR; c.fillRect(0, 2, B, 1.4); c.fillRect(0, h - 3.4, B, 1.4); c.fillStyle = TURKUAZ; c.fillRect(0, 3.4, B, 1.6); c.fillRect(0, h - 5, B, 1.6);
  rozet(c, B / 2, h / 2, 11.5);
  for (const x of [0, B]) for (const y of [-1, 1]) {
    c.save(); c.translate(x, h / 2); c.scale(1, y); c.fillStyle = SIR; c.fill(new Path2D('M0 0C-9-1-10-7-6-11C-4.500-9-3-8-2-7.500L0-11.500L2-7.500C3-8 4.500-9 6-11C10-7 9-1 0 0Z')); c.fillStyle = MERCAN; c.fill(new Path2D('M0-1.500C-5-2.500-6.500-5-5.500-8C-3.500-6-1.500-5 0-8.500C1.500-5 3.500-6 5.500-8C6.500-5 5-2.500 0-1.500Z')); c.restore();
  }
  c.strokeStyle = TURKUAZ; c.lineWidth = 1.5; for (const [a, b] of [[7, 17], [B - 7, B - 17]]) { c.beginPath(); c.moveTo(a, h / 2); c.quadraticCurveTo((a + b) / 2, h / 2 - 5, b, h / 2); c.stroke(); }
  return bordurler[d] = t;
}
const cini = {
  acik: true, renk: ['f7fafb', 'f9fbfb', 'f4f9f9', 'e4f2f1', 'f6fafa'].map(rgb), cizgi: '23,53,126', vurgu: '#b0291b', cami: '#17357e', etiket: 42,
  arka(c, e) {
    // Sırlı karoların ince derzleri
    const B = 64, x0 = (e.W % B) / 2; c.strokeStyle = 'rgba(23,53,126,.055)'; c.lineWidth = 1; c.beginPath();
    for (let x = x0; x < e.W; x += B) { c.moveTo(x, 0); c.lineTo(x, e.u); } for (let y = e.u; y > 0; y -= B) { c.moveTo(0, y); c.lineTo(e.W, y); } c.stroke();
  },
  yol(c, e, p) {
    for (const [k, w, dz] of [[LACIVERT, 12.5], [SIR, 9.6], [TURKUAZ, 6.8], [SIR, 4.6, 12], [MERCAN, 2.4, 12]]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = dz ? 'round' : 'butt'; c.setLineDash(dz ? [.1, dz] : []); c.beginPath(); ciz(c, p); c.stroke(); }
    c.setLineDash([]); c.lineCap = 'butt';
  },
  gunes(c, e, x, y) { c.fillStyle = SIR; c.beginPath(); c.arc(x, y, 27, 0, TAU); c.fill(); rozet(c, x, y, 25); },
  nokta(c, e, x, y, v) {
    const r = v.secili ? 11 : 9; c.fillStyle = SIR; yildiz(c, x, y, r + 2); c.fill(); c.fillStyle = v.secili ? MERCAN : v.gecti ? TURKUAZ : LACIVERT; yildiz(c, x, y, r); c.fill(); c.fillStyle = SIR; c.beginPath(); c.arc(x, y, r * .3, 0, TAU); c.fill();
  },
  deniz(c, e) {
    const t = bordur(e.d), h = 7 + 27 * e.egri, B = 60;
    const g = c.createLinearGradient(0, e.u + h, 0, e.u + h + 190); g.addColorStop(0, `rgba(23,53,126,${.13 * e.egri})`); g.addColorStop(1, 'rgba(23,53,126,0)');
    kafes(c, 0, e.u + h, e.W, 190, g, 44);
    // Diğer sekmelerde bordürün yalnızca kenar şeridi kalır.
    c.save(); c.beginPath(); c.rect(0, e.u, e.W, h); c.clip(); const x0 = (e.W % B) / 2 - B; for (let x = x0; x < e.W; x += B) c.drawImage(t, x, e.u, B, 34); c.restore();
  }
};
export const TEMA = { kandil, ebru, cini };
