// Paylaşılan bağlantıların kart olarak görünmesi için küçük sayfalar üretir: a/2-153.html (ayetler) ve g/cuma.html (özel günler).
// WhatsApp gibi uygulamalar başlığı ve resmi buradan okur, dokunan kişi hemen Ufuk'a geçer. Yayında pages.yml çalıştırır.
import fs from 'node:fs';
import { DINI_GUNLER } from './public/js/vakit.js';
import { tebrik, kisaAd } from './public/js/durum.js';

const TABAN = 'https://numan-ak.github.io/ufuk/';
/** Resmi olan bütün özel sayfalar: [ad, başlık, açıklama, uygulamadaki yer] */
export const OZEL = [
  ['cuma', 'Hayırlı cumalar', 'Cuma vakti, Kehf suresi ve salavat Ufuk’ta.', '?ac=cuma'],
  ['sunnet', 'Günün sünneti', 'Günün akışına göre sünnetler, kaynaklarıyla Ufuk’ta.', '#sunnet'],
  ...[...new Set(DINI_GUNLER.map(g => g.ad))].map(ad => [kisaAd(ad), tebrik(ad), 'Namaz vakitleri, Kur’an ve sünnet Ufuk’ta.', ''])
];
const kacis = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const sayfa = (yol, baslik, aciklama, resim, hedef) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${kacis(baslik)}</title><meta name="robots" content="noindex"><meta property="og:type" content="website"><meta property="og:site_name" content="Ufuk"><meta property="og:locale" content="tr_TR"><meta property="og:url" content="${TABAN}${yol}"><meta property="og:title" content="${kacis(baslik)}"><meta property="og:description" content="${kacis(aciklama)}"><meta name="description" content="${kacis(aciklama)}"><meta property="og:image" content="${TABAN}kart/${resim}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=../${hedef}"><style>body{background:#0a1130;color:#fff;font:18px sans-serif;display:grid;place-items:center;min-height:90vh}a{color:#f2b861}</style></head><body><a href="../${hedef}">Ufuk’ta aç</a><script>location.replace('../${hedef}')</script></body></html>`;

export function uret(klasor) {
  const sureler = JSON.parse(fs.readFileSync(`${klasor}/kuran/liste.json`, 'utf8'));
  for (const k of ['a', 'g']) fs.mkdirSync(`${klasor}/${k}`, { recursive: true });
  let n = 0;
  sureler.forEach(([ad, , adet], i) => { for (let a = 1; a <= adet; a++, n++) fs.writeFileSync(`${klasor}/a/${i + 1}-${a}.html`, sayfa(`a/${i + 1}-${a}`, `${ad}, ${a}. ayet`, 'Arapçası, meali ve tefsiriyle Ufuk’ta oku.', 'ayet', `?ayet=${i + 1}:${a}`)); });
  for (const [ad, baslik, aciklama, hedef] of OZEL) {
    if (!fs.existsSync(`${klasor}/kart/${ad}.jpg`)) throw new Error(`Kart resmi eksik: ${ad}`);
    fs.writeFileSync(`${klasor}/g/${ad}.html`, sayfa(`g/${ad}`, baslik, aciklama, ad, hedef));
  }
  return n + OZEL.length;
}
if (process.argv[1]?.endsWith('sayfalar.mjs') && process.argv[2]) console.log(`${uret(process.argv[2])} sayfa`);
