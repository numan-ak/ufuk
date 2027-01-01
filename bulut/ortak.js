// İki sunucunun (server.js ve bulut/index.js) paylaştığı doğrulama.
import { SECILEBILIR } from '../public/js/sunnet.js';
import { YONTEMLER } from '../public/js/vakit.js';
import { NAMAZ, ONCE } from '../public/js/hatirlat.js';

const ITME = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/];
export const NAMAZLAR = new Set(NAMAZ.map(n => n[0]));
const sayi = (x, s) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= s;

export function dogrula(g) {
  const s = g?.abonelik, y = g?.yer;
  if (typeof s?.endpoint !== 'string' || s.endpoint.length > 1000 ||
    typeof s?.keys?.p256dh !== 'string' || !/^[\w-]{87}=?$/.test(s.keys.p256dh) ||
    typeof s?.keys?.auth !== 'string' || !/^[\w-]{22}(==)?$/.test(s.keys.auth)) return null;
  let u;
  try { u = new URL(s.endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || !ITME.some(r => r.test(u.hostname))) return null;
  if (!sayi(y?.lat, 66) || !sayi(y?.lng, 180) || typeof y?.tz !== 'string' || y.tz.length > 50) return null;
  try { new Intl.DateTimeFormat('tr', { timeZone: y.tz }); } catch { return null; }
  const temiz = (l, izinli) => (Array.isArray(l) ? [...new Set(l)].filter(x => izinli.has(x)) : []);
  const t = g.tercih || {};
  return {
    abonelik: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } },
    yer: { lat: Math.round(y.lat * 100) / 100, lng: Math.round(y.lng * 100) / 100, tz: y.tz, ...(YONTEMLER.some(m => m[0] === y.yontem) && { yontem: y.yontem }), ...(y.hanefi === true && { hanefi: true }) },
    tercih: { vakit: temiz(t.vakit, NAMAZLAR), once: ONCE.includes(t.once) ? t.once : 0, sunnet: temiz(t.sunnet, SECILEBILIR), ...(t.dil === 'en' && { dil: 'en' }) }
  };
}

/** Kılındı isteğini var olan kayda ekler. İstek bozuksa null döner. */
export function kildiEkle(kildi, g) {
  if (!/^\d{4}-\d\d-\d\d$/.test(g?.gun) || !Array.isArray(g.namaz)) return null;
  const eski = g.ekle ? kildi?.[g.gun] || [] : [];
  return { [g.gun]: [...new Set([...eski, ...g.namaz])].filter(x => NAMAZLAR.has(x)) };
}

export const icerik = (x, dil) => ({ ...(dil === 'en' && { dil }), baslik: x.baslik, metin: x.metin, etiket: x.id, sekme: x.sekme, namaz: x.namaz, gun: x.gun, ezan: x.ezan, an: x.an });
export const deneme = dil => (dil === 'en' ? { dil, baslik: 'Reminders are working', metin: 'This is how a notification will look when the time comes.', etiket: 'deneme' } : DENEME);
const DENEME = { baslik: 'Hatırlatıcı çalışıyor', metin: 'Vakti gelince bildirim böyle görünecek.', etiket: 'deneme' };
