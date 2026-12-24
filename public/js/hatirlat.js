// Hangi bildirim ne zaman gidecek: vakitler ve sünnetler tek sırada.
import { gunVakitleri, hicri, saat, gunBasi, parcalar, GUN } from './vakit.js';
import { sunnetBildirimleri } from './sunnet.js';

/*
  vakit: girince haber verilecek vakitler
  once: her vaktin çıkmasından kaç dakika önce uyarılsın (0 kapalı). İkindinin girmesi öğlenin çıkması demektir,
        bu yüzden tek uyarı hem kalan namazı hem yaklaşan vakti hatırlatır.
*/
export const VARSAYILAN = { vakit: ['ogle', 'ikindi', 'aksam', 'yatsi'], once: 30, sunnet: ['kusluk', 'uyku', 'cuma', 'sahur', 'iftar', 'bayram', 'gunun'] };
export const ONCE = [0, 10, 15, 20, 30, 45, 60];
export const NAMAZ = [['imsak', 'Sabah'], ['ogle', 'Öğle'], ['ikindi', 'İkindi'], ['aksam', 'Akşam'], ['yatsi', 'Yatsı']];
const AD = Object.fromEntries(NAMAZ);
const ONCEKI = { gunes: 'imsak', ikindi: 'ogle', aksam: 'ikindi', yatsi: 'aksam' };

export const gunAdi = (ms, tz) => { const p = parcalar(ms, tz); return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`; };

function vakitBildirimleri(yer, tercih, ms) {
  const liste = [], secili = tercih.vakit || [], once = tercih.once || 0;
  const ramazan = hicri(ms, yer.tz).ay === 9, gun = gunAdi(ms, yer.tz);
  for (const v of gunVakitleri(yer, ms)) {
    const s = saat(v.an, yer.tz), iftar = ramazan && v.id === 'aksam';
    if (secili.includes(v.id) && AD[v.id]) {
      liste.push({
        an: v.an, id: 'vakit', sekme: 'vakit', namaz: v.id, gun, ezan: true,
        baslik: iftar ? 'İftar vakti' : v.id === 'imsak' ? 'Sabah namazı vakti girdi' : `${AD[v.id]} vakti girdi`,
        metin: iftar ? `Saat ${s}. Allah kabul etsin.` : v.id === 'imsak' && ramazan ? `Saat ${s}. Oruç başladı.` : `Saat ${s}.`
      });
    }
    if (once && v.id !== 'imsak') {
      const o = ONCEKI[v.id];
      liste.push({
        an: v.an - once * 60000, id: 'vakit', sekme: 'vakit', uyari: true, ...(o && { namaz: o, gun }),
        baslik: v.id === 'gunes' ? `Güneşin doğmasına ${once} dakika` : `${iftar ? 'İftara' : v.yonelme} ${once} dakika`,
        metin: o ? `${AD[o]} namazını kılmadıysan vakti ${s} itibarıyla çıkıyor.` : `Öğle vakti ${s}.`
      });
    }
  }
  return liste;
}

/** `sonra` anından sonraki ilk an ve o ana düşen bildirimler. Yakında bir şey yoksa boş listeyle yeniden bakılacak an döner. */
export function siradaki(yer, tercih, sonra) {
  const sunnet = tercih.sunnet || [];
  if (!tercih.vakit?.length && !tercih.once && !sunnet.length) return null;
  const ogle = gunBasi(sonra, yer.tz) + GUN / 2, hepsi = [];
  for (let d = 0, bulundu = -1; d < 8 && (bulundu < 0 || d <= bulundu + 1); d++) {
    const ms = ogle + d * GUN;
    hepsi.push(...[...vakitBildirimleri(yer, tercih, ms), ...sunnetBildirimleri(yer, sunnet, ms)].filter(b => b.an > sonra));
    if (hepsi.length && bulundu < 0) bulundu = d;
  }
  if (!hepsi.length) return { an: sonra + 6 * GUN, liste: [] };
  const an = Math.min(...hepsi.map(b => b.an));
  return { an, liste: hepsi.filter(b => b.an === an) };
}

/** Kılındı diye işaretlenen namaz için "vakti çıkıyor" uyarısı gereksizdir. */
export const gerekli = (b, kildi) => !(b.uyari && b.namaz && kildi?.[b.gun]?.includes(b.namaz));
