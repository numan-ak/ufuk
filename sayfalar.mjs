// Paylaşılan bağlantıların kart olarak görünmesi için küçük sayfalar üretir: a/2-153.html (ayetler) ve g/cuma.html (özel günler).
// İngilizceleri aynı adlarla en/ klasöründedir, en/index.html de İngilizce tanıtım kartıdır.
// WhatsApp gibi uygulamalar başlığı ve resmi buradan okur, dokunan kişi hemen Ufuk'a geçer. Yayında pages.yml çalıştırır.
import fs from 'node:fs';
import { DINI_GUNLER } from './public/js/vakit.js';
import { tebrik, kisaAd } from './public/js/durum.js';
import { tebrikEn } from './public/js/dil.js';

const TABAN = 'https://numan-ak.github.io/ufuk/';
/** Resmi olan bütün özel sayfalar: [ad, başlık, açıklama, uygulamadaki yer] */
export const OZEL = [
  ['cuma', 'Hayırlı cumalar', 'Cuma vakti, Kehf suresi ve salavat Ufuk’ta.', '?ac=cuma'],
  ['sunnet', 'Günün sünneti', 'Günün akışına göre sünnetler, kaynaklarıyla Ufuk’ta.', '#sunnet'],
  ...[...new Set(DINI_GUNLER.map(g => g.ad))].map(ad => [kisaAd(ad), tebrik(ad), 'Namaz vakitleri, Kur’an ve sünnet Ufuk’ta.', ''])
];
export const OZEL_EN = [
  ['cuma', 'Jumu’ah Mubarak', 'Friday times, Surah Al-Kahf and salawat in Ufuk.', '?ac=cuma'],
  ['sunnet', 'Sunnah of the day', 'Sunnahs through the day, with their sources, in Ufuk.', '#sunnet'],
  ...[...new Set(DINI_GUNLER.map(g => g.ad))].map(ad => [kisaAd(ad), tebrikEn(ad), 'Prayer times, Quran and sunnah in Ufuk.', ''])
];
const kacis = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const sayfa = (yol, baslik, aciklama, resim, hedef, en = false, kok = en ? '../../' : '../') => `<!doctype html><html lang="${en ? 'en' : 'tr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${kacis(baslik)}</title><meta name="robots" content="noindex"><meta property="og:type" content="website"><meta property="og:site_name" content="Ufuk"><meta property="og:locale" content="${en ? 'en_GB' : 'tr_TR'}"><meta property="og:url" content="${TABAN}${yol}"><meta property="og:title" content="${kacis(baslik)}"><meta property="og:description" content="${kacis(aciklama)}"><meta name="description" content="${kacis(aciklama)}"><meta property="og:image" content="${TABAN}${resim}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=${kok}${hedef}"><style>body{background:#0a1130;color:#fff;font:18px sans-serif;display:grid;place-items:center;min-height:90vh}a{color:#f2b861}</style></head><body><a href="${kok}${hedef}">${en ? 'Open in Ufuk' : 'Ufuk’ta aç'}</a><script>location.replace('${kok}${hedef}')</script></body></html>`;

export function uret(klasor) {
  const sureler = JSON.parse(fs.readFileSync(`${klasor}/kuran/liste.json`, 'utf8'));
  const ingilizce = JSON.parse(fs.readFileSync(`${klasor}/kuran/liste.en.json`, 'utf8'));
  for (const k of ['a', 'g', 'en/a', 'en/g']) fs.mkdirSync(`${klasor}/${k}`, { recursive: true });
  let n = 0;
  sureler.forEach(([ad, , adet], i) => { for (let a = 1; a <= adet; a++, n += 2) {
    fs.writeFileSync(`${klasor}/a/${i + 1}-${a}.html`, sayfa(`a/${i + 1}-${a}`, `${ad}, ${a}. ayet`, 'Arapçası, meali ve tefsiriyle Ufuk’ta oku.', 'kart/ayet', `?ayet=${i + 1}:${a}`));
    fs.writeFileSync(`${klasor}/en/a/${i + 1}-${a}.html`, sayfa(`en/a/${i + 1}-${a}`, `${ingilizce[i][0]} ${i + 1}:${a}`, 'Read it in Ufuk with the Arabic text, translation and tafsir.', 'kart/en/ayet', `?ayet=${i + 1}:${a}`, true));
  } });
  for (const [liste, en, on] of [[OZEL, false, ''], [OZEL_EN, true, 'en/']]) for (const [ad, baslik, aciklama, hedef] of liste) {
    if (!fs.existsSync(`${klasor}/kart/${on}${ad}.jpg`)) throw new Error(`Kart resmi eksik: ${on}${ad}`);
    fs.writeFileSync(`${klasor}/${on}g/${ad}.html`, sayfa(`${on}g/${ad}`, baslik, aciklama, `kart/${on}${ad}`, hedef, en));
  }
  fs.writeFileSync(`${klasor}/en/index.html`, sayfa('en/', 'Ufuk: read prayer times from the sky', 'Prayer times, Quran, sunnah, dhikr and qibla in one place. Free, no ads, no account.', 'paylas-en', '', true, '../').replace('<meta name="robots" content="noindex">', ''));
  return n + 2 * OZEL.length + 1;
}
if (process.argv[1]?.endsWith('sayfalar.mjs') && process.argv[2]) console.log(`${uret(process.argv[2])} sayfa`);
