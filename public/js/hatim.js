// Hatim hesabı ve mealde arama. Ekranla ilgisi yoktur, testleri test/hatim.test.js içindedir.
export const SON_SAYFA = 604;
const gunFarki = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const gunEkle = (g, n) => new Date(Date.parse(g) + n * 864e5).toISOString().slice(0, 10);

/** sayfa: son okunan sayfa (0 ise başlanmadı), gun: kaç günde bitecek (bugün dahil). */
export const hatimKur = (sayfa, gun, bugun, biten = 0) => ({ sayfa, bit: gunEkle(bugun, gun - 1), gun: { t: bugun, ilk: sayfa }, biten });

/** Yeni güne geçildiyse günün başlangıç sayfasını yeniler: geri kalan hedefi günlere kendiliğinden yayılır. */
export function hatimDurum(h, bugun) {
  if (h.gun.t !== bugun) h.gun = { t: bugun, ilk: h.sayfa };
  const kalanGun = gunFarki(bugun, h.bit) + 1, okunan = Math.max(0, h.sayfa - h.gun.ilk);
  return { kalanGun, okunan, kalan: SON_SAYFA - h.sayfa, hedef: kalanGun > 0 ? Math.ceil((SON_SAYFA - h.gun.ilk) / kalanGun) : 0 };
}
/** Sayfaya dokununca: okunmamışsa oraya kadar okundu sayılır, okunmuşsa geri alınır. */
export function hatimIsaretle(h, sayfa) {
  h.sayfa = sayfa <= h.sayfa ? sayfa - 1 : sayfa;
  if (h.gun.ilk > h.sayfa) h.gun.ilk = h.sayfa;
}

/** Karakter sayısını koruyarak sadeleştirir: "Sabır" ile "sabir" aynı sayılır, bulunan yer asıl metinde işaretlenebilir. */
export const duz = s => [...s].map(c => { const x = c.toLocaleLowerCase('tr').normalize('NFD')[0]; return x === 'ı' ? 'i' : x; }).join('');
/** Her kelimenin bir sözcük başında geçtiği metinlerde ilk geçen yeri verir, yoksa null. */
export function bul(metin, sorgu) {
  const m = duz(metin), k = duz(sorgu).split(/[^a-z0-9]+/).filter(Boolean);
  if (!k.length) return null;
  let ilk = null;
  for (const w of k) {
    const r = new RegExp(`(?<![a-z0-9])${w}`).exec(m);
    if (!r) return null;
    if (!ilk || r.index < ilk[0]) ilk = [r.index, r.index + w.length];
  }
  return ilk;
}
/** Bulunan yerin çevresinden kısa bir parça: [önce, bulunan, sonra]. */
export function parca(metin, [a, b], n = 60) {
  const h = [...metin]; let s = Math.max(0, a - n), e = Math.min(h.length, b + n * 1.5);
  while (s > 0 && h[s - 1] !== ' ') s--;
  while (b < h.length && /\p{L}/u.test(h[b])) b++;
  while (e < h.length && h[e] !== ' ') e++;
  return [(s ? '… ' : '') + h.slice(s, a).join(''), h.slice(a, b).join(''), h.slice(b, e).join('') + (e < h.length ? ' …' : '')];
}
