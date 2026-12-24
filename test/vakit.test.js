import { gununAkisi } from '../public/js/sunnetsayfa.js';
import { taneSayisi } from '../public/js/zikir.js';
import { gunAdi } from '../public/js/hatirlat.js';
import { namazAni } from '../public/js/vakit.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunVakitleri, saat, hicri, kible, kibleSaati, gunes, GUN } from '../public/js/vakit.js';
import { SUNNETLER, SECILEBILIR, simdikiler, gunBilgisi, orucYasak } from '../public/js/sunnet.js';
import { siradaki, gerekli, VARSAYILAN } from '../public/js/hatirlat.js';
import { ILLER } from '../public/js/iller.js';

const ist = ILLER.find(i => i.ad === 'İstanbul');
// Diyanet'in yayımladığı İstanbul vakitleri (namazvakitleri.diyanet.gov.tr)
const RESMI = `2026-09-27 05:24 06:49 13:00 16:21 19:01 20:21
2026-10-03 05:31 06:55 12:58 16:14 18:51 20:10
2026-10-25 05:54 07:19 12:53 15:48 18:17 19:37
2027-01-01 06:50 08:22 13:12 15:32 17:53 19:19
2027-01-15 06:50 08:20 13:18 15:44 18:06 19:31
2027-02-08 06:35 08:01 13:23 16:09 18:36 19:57
2027-03-21 05:35 07:00 13:16 16:41 19:23 20:43
2027-04-20 04:38 06:11 13:08 16:53 19:55 21:22
2027-05-16 03:52 05:39 13:05 17:01 20:22 22:01
2027-06-21 03:24 05:25 13:11 17:11 20:47 22:38
2027-07-20 03:50 05:42 13:15 17:13 20:39 22:23
2027-08-13 04:26 06:04 13:14 17:04 20:14 21:45
2027-09-22 05:19 06:44 13:02 16:27 19:10 20:30
2027-11-15 06:16 07:44 12:54 15:29 17:53 19:16
2027-12-21 06:46 08:18 13:07 15:25 17:45 19:12`.split('\n').map(s => s.split(' '));
const dk = s => +s.slice(0, 2) * 60 + +s.slice(3);

test('vakitler Diyanet ile en fazla 2 dakika, çoğunlukla 0 ya da 1 ayrışır', () => {
  let iki = 0, tam = 0;
  for (const [gun, ...beklenen] of RESMI) {
    const v = gunVakitleri(ist, Date.parse(gun + 'T09:00:00Z'));
    v.forEach((x, i) => {
      const f = Math.abs(dk(saat(x.an, ist.tz)) - dk(beklenen[i]));
      if (f === 2) iki++; if (f === 0) tam++;
      assert.ok(f <= 2, `${gun} ${x.ad}: ${saat(x.an, ist.tz)} / ${beklenen[i]}`);
    });
  }
  console.log(`tam ${tam}, iki dakika ${iki}, toplam ${RESMI.length * 6}`);
  assert.ok(iki <= 2);
});
test('hicri tarih Diyanet takvimiyle aynı', () => {
  for (const [t, g, ay, yil] of [['2027-01-01', 23, 'Recep', 1448], ['2027-02-08', 1, 'Ramazan', 1448],
    ['2027-05-16', 10, 'Zilhicce', 1448], ['2027-10-02', 2, 'Cemaziyelevvel', 1449], ['2027-12-21', 23, 'Recep', 1449]]) {
    const h = hicri(Date.parse(t + 'T09:00:00Z'), ist.tz);
    assert.deepEqual([h.gun, h.ad, h.yil], [g, ay, yil]);
  }
});
test('kıble açısı ve kıble saati tutarlı', () => {
  assert.ok(Math.abs(kible(ist.lat, ist.lng).aci - 151.6) < 0.5);
  const k = kibleSaati(ist, Date.parse('2026-12-24T09:00:00Z'));
  assert.ok(Math.abs(gunes(k.an, ist.lat, ist.lng).aci - kible(ist.lat, ist.lng).aci) < 0.5);
});
test('sıradaki bildirim gün sonunda ertesi güne geçer', () => {
  const gece = Date.parse('2026-12-24T20:00:00Z');
  const b = siradaki(ist, { vakit: ['aksam'], once: 10 }, gece);
  assert.equal(b.liste[0].namaz, 'imsak');
  assert.ok(b.liste[0].uyari);
  const o = siradaki(ist, { vakit: ['aksam'], once: 10 }, b.an);
  assert.match(o.liste[0].baslik, /Öğleye 10 dakika/);
  assert.ok(b.an > gece && b.an - gece < GUN);
  assert.equal(siradaki(ist, {}, gece), null);
  assert.deepEqual(siradaki(ist, { sunnet: ['bayram'] }, gece).liste, []);
});
test('kılınan namaz için çıkış uyarısı gönderilmez, vakit bildirimi gönderilir', () => {
  const b = siradaki(ist, VARSAYILAN, Date.parse('2026-12-24T11:30:00Z')).liste[0]; // ikindiden 30 dk önce
  assert.equal(b.namaz, 'ogle');
  assert.equal(gerekli(b, {}), true);
  assert.equal(gerekli(b, { '2026-12-24': ['ogle'] }), false);
  assert.equal(gerekli({ ...b, uyari: false }, { '2026-12-24': ['ogle'] }), true);
});
test('bir yıl boyunca sünnet bildirimleri doğru günlere düşer', () => {
  const say = {}, son = Date.parse('2027-12-20T00:00:00Z');
  let t = Date.parse('2026-12-24T00:00:00Z');
  while (t < son) {
    const b = siradaki(ist, { sunnet: [...SECILEBILIR] }, t);
    assert.ok(b.an > t);
    for (const x of b.liste) {
      (say[x.id] ||= []).push(b.an);
      const g = gunBilgisi(ist, b.an), y = gunBilgisi(ist, b.an + GUN), s = SUNNETLER.find(q => q.id === x.id);
      if (s?.grup === 'oruc') { assert.ok(!orucYasak(y), x.id); assert.ok(y.h.ay !== 9, x.id); }
      if (s?.grup === 'cuma') assert.equal(g.haftaGunu, 5);
      if (s) { const p = simdikiler(ist, b.an).some(q => q.s.id === x.id); assert.ok(p, `${x.id} penceresi dışında`); }
    }
    t = b.an;
  }
  const gun = id => say[id].map(a => new Date(a).toISOString().slice(0, 10));
  assert.deepEqual(gun('bayram'), ['2027-03-09', '2027-05-16']);
  assert.deepEqual(gun('arefe'), ['2027-05-14']);
  assert.deepEqual(gun('asure'), ['2027-06-13']);
  assert.deepEqual(gun('sevval'), ['2027-03-09']);
  assert.equal(say.sahur.length, 29);
  assert.equal(say.iftar.length, 29);
  assert.ok(say.cuma.length >= 51);
});
test('81 il var', () => assert.equal(ILLER.length, 81));

test('gece yarısından sonra imsağa kadar namaz günü dündür', () => {
  const yer = { lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' }, g = t => gunAdi(namazAni(yer, Date.parse(t)), yer.tz);
  assert.equal(g('2026-12-25T00:40:00+03:00'), '2026-12-24');
  assert.equal(g('2026-12-25T06:40:00+03:00'), '2026-12-24');
  assert.equal(g('2026-12-25T06:55:00+03:00'), '2026-12-25');
  assert.equal(g('2026-12-25T23:59:00+03:00'), '2026-12-25');
});

test('günün sünnet akışı imsaktan imsağa sıralıdır, cuma ve oruç günleri doğru girer', () => {
  const yer = { lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' }, ids = t => gununAkisi(yer, Date.parse(t)).map(x => x.s.id);
  const per = ids('2026-12-24T16:00:00+03:00'), cum = ids('2026-12-25T16:00:00+03:00');
  assert.ok(per.includes('pazartesi') && !per.includes('kehf') && per.includes('teheccud'));
  assert.ok(cum.includes('kehf') && cum.includes('icabet') && !cum.includes('pazartesi'));
  assert.deepEqual(ids('2026-12-25T02:00:00+03:00'), per);
  const l = gununAkisi(yer, Date.parse('2027-02-20T12:00:00+03:00'));
  assert.ok(l.some(x => x.s.id === 'iftar') && l.every((x, i) => !i || x.bas >= l[i - 1].bas));
});

test('halka tesbih hedefi tam turlara böler', () => {
  assert.deepEqual([33, 100, 0, 99, 10].map(taneSayisi), [33, 50, 33, 50, 10]);
});
