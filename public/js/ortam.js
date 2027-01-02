// Dinlendiren sesler. Her kayıt başta yükselip sonda kısılır; iki çalar nöbetleşe bindirilince döngünün dikişi duyulmaz.
import { T } from './dil.js';
export const ORTAM = [['deniz', T('Dalga', 'Waves')], ['yagmur', T('Yağmur', 'Rain')], ['dere', T('Dere', 'Stream')], ['ruzgar', T('Rüzgâr', 'Wind')], ['ates', T('Ateş', 'Fire')], ['gece', T('Gece', 'Night')]];
export const SURELER = [[0, T('Süresiz', 'No limit')], [15, T('15 dk', '15 min')], [30, T('30 dk', '30 min')], [60, T('1 saat', '1 hour')]];
const GEC = 5; // kayıtların başındaki ve sonundaki geçiş, saniye

/** hazir(ad): cihazda saklanan kopyanın adresi ya da null. tik(): ses çalarken saniyede birkaç kez çağrılır. */
export function ortamKur({ hazir, sakla, tik, degisti }) {
  const calar = {};
  let bitis = 0, sayac = null;
  function al(id) {
    if (calar[id]) return calar[id];
    const c = { acik: false, ikili: [new Audio(), new Audio()] };
    c.ikili.forEach((a, i) => {
      const b = c.ikili[1 - i]; a.preload = 'none';
      a.ontimeupdate = () => {
        tik(); if (bitis && Date.now() >= bitis) sus();
        if (c.acik && a.duration - a.currentTime <= GEC && b.paused) { b.currentTime = 0; b.play().catch(() => {}); }
      };
      // Telefon başka bir ses için durdurduysa düğme de kapalı görünsün.
      a.onpause = () => { if (c.acik && a.paused && !a.ended && b.paused) { c.acik = false; bittiMi(); } };
      // Uzunluğu bilinmeyen ya da arkada geciken kayıtta geçiş kaçarsa ses bitip düğme açık kalmasın.
      a.onended = () => { if (c.acik && b.paused) { b.currentTime = 0; b.play().catch(() => { if (c.acik) { kapat(c); bittiMi(); } }); } };
    });
    return calar[id] = c;
  }
  const kapat = c => { c.acik = false; c.ikili.forEach(a => a.pause()); };
  /** Çalan kalmadıysa uyku sayacı da durur, sonra açılan sesi kesmesin. */
  const bittiMi = () => { if (Object.values(calar).some(x => x.acik)) degisti(); else sus(); };
  function sus() { bitis = 0; clearTimeout(sayac); Object.values(calar).forEach(kapat); degisti(); }
  return {
    acikMi: id => !!calar[id]?.acik,
    get calanlar() { return ORTAM.filter(([id]) => calar[id]?.acik).map(x => x[1]); },
    get kalan() { return bitis ? Math.max(0, bitis - Date.now()) : 0; },
    sus,
    /** Dokunuşun içinde, beklemeden çağrılmalı: iPhone sesi ancak öyle açar. */
    async degistir(id) {
      const c = al(id), [a, b] = c.ikili;
      if (c.acik) { kapat(c); bittiMi(); return true; }
      const url = hazir(id) || `ses/${id}.mp3`;
      if (a.src !== new URL(url, location.href).href) a.src = b.src = url;
      c.acik = true; degisti();
      const p = a.play(); b.play().then(() => {}, () => {}); b.pause();
      a.currentTime = 0;
      try { await p; } catch (e) { if (c.acik && e.name !== 'AbortError') { kapat(c); bittiMi(); return false; } }
      sakla(id); return true;
    },
    sure(dk) { clearTimeout(sayac); bitis = dk ? Date.now() + dk * 60000 : 0; if (dk) sayac = setTimeout(sus, dk * 60000); degisti(); }
  };
}
