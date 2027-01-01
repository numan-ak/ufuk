// Dokunuş sesleri: tahta tane, yumuşak tını ve çan. Kayıt yerine gerçek cisimlerin titreşim kipleri hesaplanır, dosya inmez, internetsiz çalar.
// kip: [frekans, güç, sönme süresi (sn)]
const SES = {
  // İki tanenin birbirine değmesi: kısa, tok, birkaç milisaniye arayla iki temas
  tane: { sure: .16, tepe: .5, vur: .0016, temas: [[0, 1], [.011, .38]], kip: [[540, .55, .03], [1180, 1, .019], [2050, .5, .011], [3350, .2, .006]] },
  tahta: { sure: .14, tepe: .42, vur: .002, temas: [[0, 1]], kip: [[430, 1, .034], [1010, .5, .017], [1790, .18, .009]] },
  tini: { sure: 1.5, tepe: .34, vur: .0012, giris: .004, kip: [[523.25, 1, .42], [1046.5, .2, .2], [1569.8, .07, .1], [2830, .04, .03]] },
  can: { sure: 3.4, tepe: .4, vur: .001, giris: .012, kip: [[392, 1, .95], [393.3, .6, .9], [784, .26, .55], [1062, .22, .42], [2019, .08, .2]] },
  dalga: { sure: 9.5, tepe: .16 }
};
export const SESLER = Object.keys(SES);

/** Sesi örnek örnek hesaplar. Küçük bir oda yankısı eklenir, en yüksek değeri `tepe` olur. */
export function uret(ad, hiz) {
  const s = SES[ad], n = Math.ceil(s.sure * hiz), x = new Float32Array(n);
  let tohum = 7; const gurultu = () => (tohum = (tohum * 16807) % 2147483647) / 1073741824 - 1;
  if (ad === 'dalga') { // Kıyıya gelip çekilen dalga: süzülmüş gürültü
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, zarf = Math.sin(Math.PI * t) ** 1.5, k = .03 + .11 * zarf;
      a += k * (gurultu() - a); b += k * (a - b); x[i] = b * zarf;
    }
  } else {
    for (const [an, guc] of s.temas || [[0, 1]]) {
      const b = Math.round(an * hiz);
      for (const [f, g, son] of s.kip) for (let i = b; i < n; i++) { const t = (i - b) / hiz; if (t > son * 9) break; x[i] += guc * g * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / son); }
      let y = 0; for (let i = b, son = Math.min(n, b + Math.round(s.vur * 6 * hiz)); i < son; i++) { y += .35 * (gurultu() - y); x[i] += guc * .5 * y * Math.exp(-(i - b) / (s.vur * hiz)); }
    }
    if (s.giris) { const g = Math.round(s.giris * hiz); for (let i = 0; i < g; i++) x[i] *= Math.sin(Math.PI / 2 * i / g) ** 2; }
    const kuru = x.slice(); let lp = 0;
    for (const [g, k] of [[.013, .16], [.023, .11], [.037, .07], [.053, .04]]) { const d = Math.round(g * hiz); lp = 0; for (let i = d; i < n; i++) { lp += .3 * (kuru[i - d] - lp); x[i] += k * lp; } }
  }
  const sus = Math.min(n, Math.round(.02 * hiz)); for (let i = 0; i < sus; i++) x[n - 1 - i] *= i / sus; // sonda çıt olmasın
  let tepe = 0; for (const v of x) tepe = Math.max(tepe, Math.abs(v));
  for (let i = 0; i < n; i++) x[i] *= s.tepe / tepe;
  return x;
}

let ctx = null; const hazir = {};
/** Tarayıcı sesi ancak bir dokunuşla açar: dokunuş işleyicisinden çağrılır. */
export function tonAc() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* ses yok */ } return ctx; }
export const tonAcik = () => ctx?.state === 'running';
/** perde: 1 özgün ses, yon: -1 sol 1 sağ, bekle: saniye. Sesi erken kesmek için bir işlev döner. */
export function cal(ad, { guc = 1, perde = 1, yon = 0, bekle = 0 } = {}) {
  if (!ctx) return () => {};
  if (!hazir[ad]) { const x = uret(ad, ctx.sampleRate); hazir[ad] = ctx.createBuffer(1, x.length, ctx.sampleRate); hazir[ad].getChannelData(0).set(x); }
  const b = ctx.createBufferSource(), k = ctx.createGain(), t = ctx.currentTime + bekle;
  b.buffer = hazir[ad]; b.playbackRate.value = perde; k.gain.value = guc; b.connect(k);
  if (yon && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = yon; k.connect(p).connect(ctx.destination); } else k.connect(ctx.destination);
  b.start(t);
  return () => { try { k.gain.setTargetAtTime(0, ctx.currentTime, .12); b.stop(ctx.currentTime + .7); } catch { /* bitmiş */ } };
}
