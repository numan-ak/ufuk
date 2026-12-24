// Ufuk sunucusu: dosyaları sunar, hatırlatıcı bildirimlerini zamanında gönderir.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as webpush from 'web-push';
import { SECILEBILIR } from './public/js/sunnet.js';
import { siradaki, gerekli, NAMAZ, ONCE } from './public/js/hatirlat.js';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const VERI = process.env.DATA_DIR || path.join(path.dirname(KOK), 'data');
const PORT = +process.env.PORT || 3000;
fs.mkdirSync(VERI, { recursive: true });

/* Bildirim anahtarları: ortam değişkeninden, yoksa ilk açılışta üretilip saklanır. */
const anahtarDosyasi = path.join(VERI, 'vapid.json');
let anahtar;
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  anahtar = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
} else if (fs.existsSync(anahtarDosyasi)) {
  anahtar = JSON.parse(fs.readFileSync(anahtarDosyasi, 'utf8'));
} else {
  anahtar = webpush.generateVAPIDKeys();
  fs.writeFileSync(anahtarDosyasi, JSON.stringify(anahtar), { mode: 0o600 });
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:ufuk@example.com', anahtar.publicKey, anahtar.privateKey);

/* Abonelikler */
const aboneDosyasi = path.join(VERI, 'aboneler.json');
const aboneler = new Map();
if (fs.existsSync(aboneDosyasi)) {
  try {
    for (const a of JSON.parse(fs.readFileSync(aboneDosyasi, 'utf8'))) aboneler.set(a.id, a);
  } catch (e) {
    fs.renameSync(aboneDosyasi, `${aboneDosyasi}.bozuk.${Date.now()}`);
    console.error('Abone dosyası okunamadı, kenara alındı:', e.message);
  }
}
for (const a of aboneler.values()) planla(a, Date.now());

let kayitBekliyor = null;
function kaydet() {
  if (kayitBekliyor) return;
  kayitBekliyor = setTimeout(kaydetSimdi, 500);
}
function kaydetSimdi() {
  clearTimeout(kayitBekliyor);
  kayitBekliyor = null;
  const veri = [...aboneler.values()].map(({ id, abonelik, yer, tercih, kildi }) => ({ id, abonelik, yer, tercih, kildi }));
  fs.writeFileSync(aboneDosyasi + '.tmp', JSON.stringify(veri), { mode: 0o600 });
  fs.renameSync(aboneDosyasi + '.tmp', aboneDosyasi);
}
function planla(a, sonra) { a.siradaki = siradaki(a.yer, a.tercih, sonra); }

async function gonder(a, icerik, omur = 600) {
  try {
    await webpush.sendNotification(a.abonelik, JSON.stringify(icerik), { TTL: omur, urgency: 'high', timeout: 10000 });
    return true;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { aboneler.delete(a.id); kaydet(); }
    else console.error('Bildirim gönderilemedi:', e.statusCode || e.message);
    return false;
  }
}

function tik() {
  const simdi = Date.now();
  for (const a of aboneler.values()) {
    const b = a.siradaki;
    if (!b || simdi < b.an) continue;
    planla(a, b.an);
    // Sunucu uyuduysa eski bildirimi gönderme, sıradakine geç.
    if (simdi - b.an < 5 * 60000) {
      for (const x of b.liste) {
        if (gerekli(x, a.kildi)) gonder(a, { baslik: x.baslik, metin: x.metin, etiket: x.id, sekme: x.sekme, namaz: x.namaz, gun: x.gun, ezan: x.ezan, an: x.an });
      }
    } else planla(a, simdi);
  }
}
setInterval(tik, 5000);

/* Doğrulama */
const ITME = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/];
const NAMAZLAR = new Set(NAMAZ.map(n => n[0]));
const sayi = (x, s) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= s;
function dogrula(g) {
  const s = g?.abonelik, y = g?.yer;
  if (typeof s?.endpoint !== 'string' || s.endpoint.length > 1000 ||
    typeof s?.keys?.p256dh !== 'string' || s.keys.p256dh.length > 200 ||
    typeof s?.keys?.auth !== 'string' || s.keys.auth.length > 100) return null;
  let u;
  try { u = new URL(s.endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || !ITME.some(r => r.test(u.hostname))) return null;
  if (!sayi(y?.lat, 66) || !sayi(y?.lng, 180) || typeof y?.tz !== 'string' || y.tz.length > 50) return null;
  try { new Intl.DateTimeFormat('tr', { timeZone: y.tz }); } catch { return null; }
  const temiz = (l, izinli) => (Array.isArray(l) ? [...new Set(l)].filter(x => izinli.has(x)) : []);
  const t = g.tercih || {};
  const tercih = { vakit: temiz(t.vakit, NAMAZLAR), once: ONCE.includes(t.once) ? t.once : 0, sunnet: temiz(t.sunnet, SECILEBILIR) };
  return {
    id: kimlik(s.endpoint),
    abonelik: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } },
    yer: { lat: Math.round(y.lat * 100) / 100, lng: Math.round(y.lng * 100) / 100, tz: y.tz },
    tercih
  };
}
const kimlik = e => crypto.createHash('sha256').update(e).digest('hex').slice(0, 32);

/* İstek sınırı: adres başına dakikada 30 */
const istekler = new Map();
setInterval(() => istekler.clear(), 60000);
function cokMu(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  const n = (istekler.get(ip) || 0) + 1;
  istekler.set(ip, n);
  return n > 30;
}

function govde(req) {
  return new Promise((tamam, hata) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', p => { s += p; if (s.length > 5000) { hata(new Error('büyük')); req.destroy(); } });
    req.on('end', () => { try { tamam(JSON.parse(s)); } catch (e) { hata(e); } });
    req.on('error', hata);
  });
}

const TUR = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8'
};
const GUVENLIK = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; connect-src 'self' https://overpass-api.de https://quranenc.com https://cdn.jsdelivr.net; media-src 'self' https://cdn.islamic.network https://*.islamic.network; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'
};
// Uygulama başka adresteyse (GitHub Pages) yalnızca izin verilen adreslerden istek kabul edilir.
const KOKENLER = new Set((process.env.IZINLI_KOKEN || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean));
const json = (res, kod, v) => { res.writeHead(kod, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...GUVENLIK }); res.end(JSON.stringify(v)); };

const depo = new Map();
function dosya(yol) {
  if (depo.has(yol)) return depo.get(yol);
  const tam = path.join(KOK, yol);
  if (!tam.startsWith(KOK + path.sep) || !fs.existsSync(tam) || !fs.statSync(tam).isFile()) return null;
  const uz = path.extname(tam), ham = fs.readFileSync(tam);
  const f = { ham, tur: TUR[uz] || 'application/octet-stream', etag: `"${crypto.createHash('sha1').update(ham).digest('hex').slice(0, 16)}"`, uz };
  if (/html|js|css|svg|webmanifest|json/.test(uz)) f.gz = zlib.gzipSync(ham);
  if (process.env.NODE_ENV !== 'development') depo.set(yol, f);
  return f;
}

const sunucu = http.createServer(async (req, res) => {
  try {
    const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (KOKENLER.has(req.headers.origin)) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Vary', 'Origin');
      if (req.method === 'OPTIONS') {
        res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
        return res.end();
      }
    }
    if (yol === '/saglik') return json(res, 200, { durum: 'iyi' });
    if (yol === '/api/anahtar') return json(res, 200, { anahtar: anahtar.publicKey });
    if (yol.startsWith('/api/')) {
      if (req.method !== 'POST') return json(res, 405, { hata: 'yontem' });
      if (cokMu(req)) return json(res, 429, { hata: 'cok' });
      const g = await govde(req).catch(() => null);
      if (yol === '/api/abone') {
        const a = dogrula(g);
        if (!a) return json(res, 400, { hata: 'gecersiz' });
        if (!aboneler.has(a.id) && aboneler.size >= 50000) return json(res, 503, { hata: 'dolu' });
        a.kildi = aboneler.get(a.id)?.kildi;
        planla(a, Date.now());
        aboneler.set(a.id, a);
        kaydet();
        return json(res, 200, { siradaki: a.siradaki?.an ?? null });
      }
      const a = typeof g?.endpoint === 'string' && aboneler.get(kimlik(g.endpoint));
      if (yol === '/api/ayril') {
        if (a) { aboneler.delete(a.id); kaydet(); }
        return json(res, 200, { tamam: true });
      }
      if (yol === '/api/kildi') {
        if (!a) return json(res, 404, { hata: 'yok' });
        if (!/^\d{4}-\d\d-\d\d$/.test(g.gun) || !Array.isArray(g.namaz)) return json(res, 400, { hata: 'gecersiz' });
        const eski = g.ekle ? a.kildi?.[g.gun] || [] : [];
        a.kildi = { [g.gun]: [...new Set([...eski, ...g.namaz])].filter(x => NAMAZLAR.has(x)) };
        kaydet();
        return json(res, 200, { tamam: true });
      }
      if (yol === '/api/deneme') {
        if (!a) return json(res, 404, { hata: 'yok' });
        const oldu = await gonder(a, { baslik: 'Hatırlatıcı çalışıyor', metin: 'Vakti gelince bildirim böyle görünecek.', etiket: 'deneme' });
        return json(res, oldu ? 200 : 502, { tamam: oldu });
      }
      return json(res, 404, { hata: 'yok' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    const f = dosya(yol === '/' ? 'index.html' : yol.slice(1));
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...GUVENLIK }); return res.end('Sayfa bulunamadı'); }
    const baslik = { 'Content-Type': f.tur, ETag: f.etag, Vary: 'Accept-Encoding', ...GUVENLIK, 'Cache-Control': f.uz === '.woff2' ? 'public, max-age=31536000' : 'no-cache' };
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, baslik); return res.end(); }
    const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) baslik['Content-Encoding'] = 'gzip';
    res.writeHead(200, baslik);
    res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.ham);
  } catch (e) {
    if (!res.headersSent) res.writeHead(e instanceof URIError || e instanceof TypeError ? 400 : 500);
    res.end();
  }
});
sunucu.listen(PORT, () => console.log(`Ufuk hazır: http://localhost:${PORT}`));

for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { if (kayitBekliyor) kaydetSimdi(); process.exit(0); });
