import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAYFA } from '../public/js/sayfaen.js';
import { SUNNETLER, HER_AN } from '../public/js/sunnet.js';
import { sunnetEn } from '../public/js/sunneten.js';
import { AYETLER } from '../public/js/ayet.js';
import { AYET_EN } from '../public/js/ayeten.js';
import { siradaki, VARSAYILAN } from '../public/js/hatirlat.js';
import { gunVakitleri, yontemBul, saat, DINI_GUNLER } from '../public/js/vakit.js';
import { ILLER, SEHIRLER } from '../public/js/iller.js';
import { gunAd, tebrikEn } from '../public/js/dil.js';

const TURKCE = /[çğıöşüÇĞİÖŞÜâîû]/;
test('dil: sayfadaki her metnin İngilizcesi var', () => {
  const s = fs.readFileSync('public/index.html', 'utf8').replace(/^[\s\S]*?<\/defs><\/svg>/, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const m = [...s.replace(/<[^>]*>/g, '\n').split('\n'), ...[...s.matchAll(/(?:aria-label|placeholder)="([^"]*)"/g)].map(x => x[1])].map(x => x.trim()).filter(x => /\p{L}{2}/u.test(x) && !/[\u0600-\u06ff]/.test(x));
  const serbest = new Set(['İstanbul', 'Ufuk', 'Aa', 'Türkçe', 'English']);
  assert.deepEqual([...new Set(m)].filter(x => !SAYFA[x] && !serbest.has(x)), []);
  for (const [k, v] of Object.entries(SAYFA)) if (k !== 'Language') assert.ok(!TURKCE.test(v.replace('Türkiye', '')), v);
});
test('dil: her sünnetin, ayetin ve dini günün İngilizcesi var', () => {
  for (const s of [...SUNNETLER, ...HER_AN]) { const e = sunnetEn(s); assert.equal(e.tr, s.ad); for (const a of ['ad', 'ne', 'kaynak']) assert.ok(e[a] && !TURKCE.test(e[a]), `${s.ad} ${a}`); }
  for (const a of AYETLER) assert.ok(AYET_EN[a.yer], a.yer);
  for (const g of DINI_GUNLER) { assert.notEqual(tebrikEn(g.ad), g.ad); assert.equal(gunAd(g.ad), g.ad); }
  const l = JSON.parse(fs.readFileSync('public/kuran/liste.en.json')); assert.equal(l.length, 114); assert.ok(l.every(x => x.length === 2 && !TURKCE.test(x.join())));
});
test('dil: İngilizce abonenin bildirimlerinde Türkçe kalmaz', () => {
  const yer = { lat: 51.5, lng: -.13, tz: 'Europe/London', yontem: 'MuslimWorldLeague' }, t = { ...VARSAYILAN, vakit: ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'], sunnet: [...SUNNETLER.map(s => s.id), 'gunun'], dil: 'en' };
  let an = Date.parse('2027-01-20T00:00:00Z'), n = 0;
  for (; n < 900; n++) { const b = siradaki(yer, t, an); for (const x of b.liste) assert.ok(!TURKCE.test(x.baslik + x.metin), x.baslik + x.metin); an = b.an; }
  assert.match(siradaki({ lat: 41, lng: 29, tz: 'Europe/Istanbul' }, { vakit: ['ogle'], once: 0 }, Date.parse('2027-01-20T00:00:00Z')).liste[0].baslik, /Öğle vakti girdi/);
});
test('yöntem: ülkeye göre seçilir, Hanefi ikindisi daha geç', () => {
  assert.equal(yontemBul('America/New_York').yontem, 'NorthAmerica'); assert.equal(yontemBul('Europe/Istanbul').yontem, 'Turkey'); assert.equal(yontemBul('Asia/Riyadh').yontem, 'UmmAlQura'); assert.equal(yontemBul('Europe/Berlin').yontem, 'MuslimWorldLeague'); assert.ok(yontemBul('Asia/Karachi').hanefi);
  const y = { lat: 40.71, lng: -74.01, tz: 'America/New_York' }, ms = Date.parse('2027-03-20T16:00:00Z'), a = gunVakitleri(y, ms), b = gunVakitleri({ ...y, yontem: 'NorthAmerica' }, ms), c = gunVakitleri({ ...y, yontem: 'NorthAmerica', hanefi: true }, ms);
  assert.ok(b[0].an > a[0].an); assert.ok(c[3].an > b[3].an + 30 * 60000); assert.equal(saat(b[4].an, y.tz).slice(0, 2), '19');
});
test('şehirler: saat dilimleri geçerli', () => { for (const s of SEHIRLER) { new Intl.DateTimeFormat('en', { timeZone: s.tz }); assert.ok(Math.abs(s.lat) < 65); } assert.equal(ILLER.length, 81); });
