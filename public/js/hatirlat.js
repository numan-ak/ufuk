// Hangi bildirim ne zaman gidecek: vakitler ve sünnetler tek sırada.
import { gunVakitleri, hicri, saat, gunBasi, parcalar, GUN } from './vakit.js';
import { EN, NAMAZ_EN } from './dil.js';
import { sunnetBildirimleri } from './sunnet.js';

/*
  vakit: girince haber verilecek vakitler
  once: her vaktin çıkmasından kaç dakika önce uyarılsın (0 kapalı). İkindinin girmesi öğlenin çıkması demektir,
        bu yüzden tek uyarı hem kalan namazı hem yaklaşan vakti hatırlatır.
*/
export const VARSAYILAN = { vakit: ['ogle', 'ikindi', 'aksam', 'yatsi'], once: 30, sunnet: ['kusluk', 'uyku', 'cuma', 'sahur', 'iftar', 'bayram', 'gunun'] };
export const ONCE = [0, 10, 15, 20, 30, 45, 60];
export const NAMAZ = [['imsak', 'Sabah'], ['ogle', 'Öğle'], ['ikindi', 'İkindi'], ['aksam', 'Akşam'], ['yatsi', 'Yatsı']].map(([id, ad]) => [id, EN ? NAMAZ_EN[id] : ad]);
const ADLAR = { tr: { imsak: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı' }, en: NAMAZ_EN };
const ONCEKI = { gunes: 'imsak', ikindi: 'ogle', aksam: 'ikindi', yatsi: 'aksam' };

export const gunAdi = (ms, tz) => { const p = parcalar(ms, tz); return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`; };

function vakitBildirimleri(yer, tercih, ms) {
  const liste = [], secili = tercih.vakit || [], once = tercih.once || 0;
  const en = tercih.dil === 'en', AD = ADLAR[en ? 'en' : 'tr'], vakitli = new Set(NAMAZ.map(x => x[0]));
  const ramazan = hicri(ms, yer.tz).ay === 9, gun = gunAdi(ms, yer.tz);
  const vakitler = gunVakitleri(yer, ms);
  for (const v of vakitler) {
    const s = saat(v.an, yer.tz), iftar = ramazan && v.id === 'aksam';
    if (secili.includes(v.id) && vakitli.has(v.id)) {
      liste.push({
        an: v.an, id: 'vakit', sekme: 'vakit', namaz: v.id, gun, ezan: true,
        ...(en ? { baslik: iftar ? 'Time for iftar' : `${AD[v.id]} time has begun`, metin: iftar ? `${s}. May Allah accept your fast.` : v.id === 'imsak' && ramazan ? `${s}. The fast has begun.` : `It is ${s}.` } : {
        baslik: iftar ? 'İftar vakti' : v.id === 'imsak' ? 'Sabah namazı vakti girdi' : `${AD[v.id]} vakti girdi`,
        metin: iftar ? `Saat ${s}. Allah kabul etsin.` : v.id === 'imsak' && ramazan ? `Saat ${s}. Oruç başladı.` : `Saat ${s}.` })
      });
    }
    if (once && v.id !== 'imsak') {
      // Vakit seçilen süreden kısaysa (ekvatorda ve kuzeyde akşam, kuzeyde sabah) uyarı o vakit girmeden gitmesin: yarısında verilir.
      const o = ONCEKI[v.id], sure = o ? (v.an - vakitler.find(x => x.id === o).an) / 60000 : Infinity, kala = once + 10 <= sure ? once : Math.min(once, Math.floor(sure / 10) * 5);
      if (kala <= 0) continue;
      liste.push({
        an: v.an - kala * 60000, id: 'vakit', sekme: 'vakit', uyari: true, ...(o && { namaz: o, gun }),
        ...(en ? { baslik: `${kala} minutes to ${iftar ? 'iftar' : v.id === 'gunes' ? 'sunrise' : AD[v.id]}`, metin: o ? `If you have not prayed ${AD[o]}, its time ends at ${s}.` : `Dhuhr begins at ${s}.` } : {
        baslik: v.id === 'gunes' ? `Güneşin doğmasına ${kala} dakika` : `${iftar ? 'İftara' : v.yonelme} ${kala} dakika`,
        metin: o ? `${AD[o]} namazını kılmadıysan vakti ${s} itibarıyla çıkıyor.` : `Öğle vakti ${s}.` })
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
  for (let d = -1, bulundu = null; d < 8 && (bulundu === null || d <= bulundu + 1); d++) { // gece yarısını geçenler dünden sarkar
    const ms = ogle + d * GUN;
    hepsi.push(...[...vakitBildirimleri(yer, tercih, ms), ...sunnetBildirimleri(yer, sunnet, ms, tercih.dil)].filter(b => b.an > sonra));
    if (hepsi.length && bulundu === null) bulundu = d;
  }
  if (!hepsi.length) return { an: sonra + 6 * GUN, liste: [] };
  const an = Math.min(...hepsi.map(b => b.an));
  return { an, liste: hepsi.filter(b => b.an === an) };
}

/** Android uygulaması için: bugünden başlayarak `gunSayisi` günün bildirimleri, sıralı. Telefon bunları kendi alarmıyla verir. */
export function plan(yer, tercih, bas, gunSayisi) {
  const sunnet = tercih.sunnet || [], ogle = gunBasi(bas, yer.tz) + GUN / 2, l = [];
  if (!tercih.vakit?.length && !tercih.once && !sunnet.length) return l;
  // Yatsı ve gece sünnetleri ertesi güne sarkabilir: dünden başlanır, saat değişen günlerde kaymasın diye gün ortası alınır.
  for (let d = -1; d < gunSayisi; d++) { const ms = ogle + d * GUN; l.push(...vakitBildirimleri(yer, tercih, ms), ...sunnetBildirimleri(yer, sunnet, ms, tercih.dil)); }
  return l.filter(b => b.an > bas).sort((a, b) => a.an - b.an);
}

/** Kılındı diye işaretlenen namaz için "vakti çıkıyor" uyarısı gereksizdir. */
export const gerekli = (b, kildi) => !(b.uyari && b.namaz && kildi?.[b.gun]?.includes(b.namaz));
