// Dokunuş sesleri: tahta tane, yumuşak tını ve çan. ses/ton klasöründe kayıt varsa o çalar (bu depoda yoktur, yayında eklenir).
// Kayıt yoksa ya da inmemişse gerçek cisimlerin titreşim kipleri hesaplanır: dosya gerekmez, internetsiz çalar.
// kip: [frekans, güç, sönme süresi (sn)]
const SES = {
  // Tesbih: tane ipte kısacık kayar, öncekine değer ve hafifçe seker. Sesi çekirdek gibi serttir, hemen söner.
  boncuk: { sure: .2, tepe: .5, vur: .0006, giris: .0004, oda: .05, kay: .034, temas: [[.036, 1], [.049, .3], [.058, .1]], kip: [[1380, .5, .0085], [2460, 1, .006], [3890, .6, .0038], [5650, .28, .0022], [640, .2, .012]] },
  // İmame: otuz üçün sonunda art arda toplanan birkaç tane, sonuncusu daha iri
  imame: { sure: .5, tepe: .5, vur: .0007, giris: .0004, oda: .07, kay: .05, temas: [[.052, .45], [.088, .38], [.117, .5], [.16, 1], [.174, .3]], kip: [[1040, .7, .012], [1830, 1, .0085], [2940, .5, .005], [4300, .2, .003], [470, .32, .018]] },
  tahta: { sure: .2, tepe: .4, vur: .0014, giris: .001, oda: .12, temas: [[0, 1]], kip: [[415, 1, .042], [955, .5, .02], [1690, .16, .01]] },
  // Kalimba gibi: birbirine çok yakın iki temel ses ağır ağır dalgalanır, üst kipler çabuk söner.
  tini: { sure: 2.6, tepe: .34, vur: .0016, giris: .003, oda: .34, kip: [[522.7, 1, .5], [523.9, .7, .62], [1046.9, .34, .3], [1571, .13, .17], [2095, .07, .1], [3290, .05, .035]] },
  // Tunç çan: gövde, vuruş sesi, küçük üçlü yerine beşli (hüzünlü değil açık duyulsun), sekizli ve parıltı
  can: { sure: 4.6, tepe: .4, vur: .0012, giris: .006, oda: .42, kip: [[196.2, .3, 1.5], [391.6, 1, 1.15], [392.7, .75, 1.3], [587.9, .32, .8], [784.6, .42, .6], [1177, .17, .36], [1571, .1, .22], [2361, .05, .1]] }
};
export const SESLER = Object.keys(SES);

/** Sesi örnek örnek hesaplar, en yüksek değeri `tepe` olur. kanal 0 sol, 1 sağ: yankı iki kulakta ayrı dağılır. */
export function uret(ad, hiz, kanal = 0) {
  const s = SES[ad], n = Math.ceil(s.sure * hiz), x = new Float32Array(n);
  let tohum = 7; const gurultu = () => (tohum = (tohum * 16807) % 2147483647) / 1073741824 - 1;
  for (const [an, guc] of s.temas || [[0, 1]]) {
    const b = Math.round(an * hiz);
    for (const [f, g, son] of s.kip) for (let i = b; i < n; i++) { const t = (i - b) / hiz; if (t > son * 9) break; x[i] += guc * g * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / son); }
    let y = 0; for (let i = b, son = Math.min(n, b + Math.round(s.vur * 6 * hiz)); i < son; i++) { y += .3 * (gurultu() - y); x[i] += guc * .32 * y * Math.exp(-(i - b) / (s.vur * hiz)); }
  }
  if (s.kay) { let a = 0, b = 0; for (let i = 0, m = Math.round(s.kay * hiz); i < m; i++) { const g = gurultu(); a += .34 * (g - a); b += .07 * (a - b); x[i] += .1 * (a - b) * Math.sin(Math.PI * i / m) ** 2; } } // ipte kayma
  if (s.giris) { const g = Math.round(s.giris * hiz); for (let i = 0; i < g; i++) x[i] *= Math.sin(Math.PI / 2 * i / g) ** 2; }
  oda(x, hiz, s.oda, kanal);
  const sus = Math.min(n, Math.round((s.sure > 1 ? .25 : .03) * hiz)); for (let i = 0; i < sus; i++) x[n - 1 - i] *= (i / sus) ** 2; // sonda çıt olmasın
  let tepe = 0; for (const v of x) tepe = Math.max(tepe, Math.abs(v));
  for (let i = 0; i < n; i++) x[i] *= s.tepe / tepe;
  return x;
}
/** Küçük taş bir mekânın yankısı: süzülmüş dört gecikme döngüsü ve iki dağıtıcı. Gecikmeler kanala göre kayar. */
function oda(x, hiz, guc, kanal) {
  const n = x.length, top = new Float32Array(n), kay = kanal ? 1.037 : 1;
  for (const [g, geri] of [[.0297, .8], [.0371, .78], [.0411, .76], [.0437, .74]]) {
    const u = Math.round(g * kay * hiz), h = new Float32Array(u); let lp = 0;
    for (let i = 0, j = 0; i < n; i++, j = j + 1 === u ? 0 : j + 1) { const c = h[j]; lp += .38 * (c - lp); h[j] = x[i] + lp * geri; top[i] += c * .25; }
  }
  for (const g of [.005, .0017]) {
    const u = Math.round(g * kay * hiz), h = new Float32Array(u);
    for (let i = 0, j = 0; i < n; i++, j = j + 1 === u ? 0 : j + 1) { const c = h[j], v = top[i] + .6 * c; h[j] = v; top[i] = c - .6 * v; }
  }
  for (let i = 0; i < n; i++) x[i] += guc * top[i];
}

let ctx = null, cikis = null, uyku = null; const hazir = {};
// Uygulama arkadayken açık kalan ses yolu telefonu uyutmaz, pil yer. Son sesin bitmesi beklenip kapatılır, dönünce açılır.
function uyut() { clearTimeout(uyku); if (ctx && document.hidden) uyku = setTimeout(() => { if (document.hidden) ctx.suspend().catch(() => {}); }, 8000); else if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', uyut);
// Üst üste binen notalar hoparlörü bozmasın: bütün sesler ortak bir sınırlayıcıdan geçer.
function cikisKur() {
  const s = ctx.createDynamicsCompressor(), k = ctx.createGain();
  s.threshold.value = -9; s.knee.value = 6; s.ratio.value = 12; s.attack.value = .002; s.release.value = .18; k.gain.value = .68;
  s.connect(k).connect(ctx.destination); return s;
}
const kayit = {}; let istendi = false;
/** liste.json: { "tane": ["tane1.wav", "tane2.wav"], "can": ["can.m4a"] }. Birden çok kayıt varsa her dokunuşta biri seçilir. */
async function kayitAl() {
  if (istendi) return; istendi = true;
  try {
    const r = await fetch('ses/ton/liste.json'); if (!r.ok) return;
    for (const [ad, l] of Object.entries(await r.json())) {
      if (!SES[ad]) continue;
      const x = await Promise.all(l.map(async f => { const y = await fetch('ses/ton/' + f); if (!y.ok) throw 0; return ctx.decodeAudioData(await y.arrayBuffer()); })).catch(() => null);
      if (x?.length) kayit[ad] = x;
    }
  } catch { istendi = false; /* ağ yok: sonraki dokunuşta yeniden bakılır */ }
}
/** Tarayıcı sesi ancak bir dokunuşla açar: dokunuş işleyicisinden çağrılır. */
export function tonAc() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); if (document.hidden) uyut(); kayitAl(); } catch { /* ses yok */ } return ctx; }
export const tonAcik = () => ctx?.state === 'running';
/** perde: 1 özgün ses, yon: -1 sol 1 sağ, bekle: saniye. Sesi erken kesmek için bir işlev döner. */
export function cal(ad, { guc = 1, perde = 1, yon = 0, bekle = 0 } = {}) {
  if (!ctx) return () => {};
  const k0 = kayit[ad];
  if (!k0 && !hazir[ad]) { const x = [0, 1].map(k => uret(ad, ctx.sampleRate, k)); hazir[ad] = ctx.createBuffer(2, x[0].length, ctx.sampleRate); x.forEach((v, k) => hazir[ad].getChannelData(k).set(v)); }
  cikis ||= cikisKur();
  const b = ctx.createBufferSource(), k = ctx.createGain(), t = ctx.currentTime + bekle;
  b.buffer = k0 ? k0[Math.floor(Math.random() * k0.length)] : hazir[ad]; b.playbackRate.value = perde; k.gain.value = guc; b.connect(k);
  if (yon && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = yon; k.connect(p).connect(cikis); } else k.connect(cikis);
  b.start(t);
  return () => { try { k.gain.setTargetAtTime(0, ctx.currentTime, .12); b.stop(ctx.currentTime + .7); } catch { /* bitmiş */ } };
}
/** Uzun sesler ilk çalışta ekranı bekletmesin: boş anda önceden hesaplanır. */
export function tonHazirla(...adlar) { if (ctx) for (const ad of adlar) if (!hazir[ad] && !kayit[ad]) setTimeout(() => cal(ad, { guc: 0 })(), 60); }
