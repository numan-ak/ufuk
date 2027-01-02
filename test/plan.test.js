import test from 'node:test';
import assert from 'node:assert/strict';
import { gunVakitleri, saat, gunBasi, GUN } from '../public/js/vakit.js';
import { plan, gunAdi } from '../public/js/hatirlat.js';
import { SUNNETLER, SECILEBILIR, gunBilgisi } from '../public/js/sunnet.js';
import { gununAkisi } from '../public/js/sunnetsayfa.js';
import { dahaKur } from '../public/js/daha.js';
import { sunnetKur } from '../public/js/sunnetsayfa.js';

const HEPSI = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];
const YERLER = {
  istanbul: { lat: 41.01, lng: 28.98, tz: 'Europe/Istanbul' }, singapur: { lat: 1.29, lng: 103.85, tz: 'Asia/Singapore' },
  berlin: { lat: 52.52, lng: 13.41, tz: 'Europe/Berlin' }, oslo: { lat: 59.91, lng: 10.75, tz: 'Europe/Oslo', yontem: 'MuslimWorldLeague' }, reykjavik: { lat: 64.15, lng: -21.94, tz: 'Atlantic/Reykjavik' }
};

test('60 günlük plan: çift ve geçmiş satır yok, hiçbir bildirim kendi vaktinden önce gitmez', () => {
  for (const [ad, yer] of Object.entries(YERLER)) for (const bas of ['2027-02-20', '2027-05-10'].map(t => Date.parse(t + 'T09:00:00Z'))) {
    const l = plan(yer, { vakit: HEPSI, once: 60, sunnet: [...SECILEBILIR], dil: 'tr' }, bas, 60), ezan = new Map(l.filter(b => b.ezan).map(b => [b.gun + b.namaz, b.an]));
    assert.equal(new Set(l.map(b => b.an + b.id + b.baslik)).size, l.length, ad + ' çift satır');
    assert.ok(l.every((b, i) => b.an > bas && (!i || b.an >= l[i - 1].an)));
    assert.ok(ezan.size >= 295 && ezan.size <= 301, ad + ezan.size);
    for (const b of l) if (b.uyari && b.namaz && ezan.has(b.gun + b.namaz)) assert.ok(b.an > ezan.get(b.gun + b.namaz), `${ad} ${b.baslik} ${new Date(b.an).toISOString()}`);
    for (const b of l) {
      const s = SUNNETLER.find(x => x.id === b.id); if (!s) continue;
      assert.ok([-1, 0].some(d => { const [o, g, y] = [d - 1, d, d + 1].map(k => gunBilgisi(yer, gunBasi(b.an, yer.tz) + GUN / 2 + k * GUN)), [a, z] = s.pencere(g, o, y); return b.an >= a && b.an < z; }), `${ad} ${b.id} ${new Date(b.an).toISOString()}`);
    }
  }
});
test('kısa vakitte uyarı yazısındaki dakika gerçek süredir, uzun vakitte seçilen süre korunur', () => {
  const bul = (yer, once) => plan(yer, { once, dil: 'tr' }, Date.parse('2027-01-10T02:00:00Z'), 1).find(b => b.namaz === 'aksam');
  assert.match(bul(YERLER.istanbul, 60).baslik, /^Yatsıya 60 dakika$/);
  const b = bul(YERLER.singapur, 60), dk = +/\d+/.exec(b.baslik)[0], yatsi = gunVakitleri(YERLER.singapur, b.an)[5].an;
  assert.ok(dk < 60); assert.equal(yatsi - b.an, dk * 60000);
});
test('saat değişen günlerde uyku hatırlatması 22:30 kalır', () => {
  for (const t of ['2027-03-27', '2027-10-30']) for (const b of plan(YERLER.berlin, { sunnet: ['uyku'], dil: 'tr' }, Date.parse(t + 'T10:00:00Z'), 3)) assert.equal(saat(b.an, 'Europe/Berlin'), '22:30');
});
test('tarih çizgisinin yanındaki adalarda vakitler istenen güne aittir', () => {
  for (const yer of [{ lat: -13.8, lng: -171.8, tz: 'Pacific/Apia' }, { lat: -21.1, lng: -175.2, tz: 'Pacific/Tongatapu' }, { lat: 21.3, lng: -157.9, tz: 'Pacific/Honolulu' }, { lat: -36.9, lng: 174.8, tz: 'Pacific/Auckland' }])
    for (const t of ['2027-01-01', '2027-06-30', '2028-02-29']) { const ms = Date.parse(t + 'T00:30:00Z'); for (const v of gunVakitleri(yer, ms)) assert.equal(gunAdi(v.an, yer.tz), gunAdi(ms, yer.tz), yer.tz + v.id); }
});
test('birkaç gün süren oruçlar bütün günlerinde akışta kalır', () => {
  const var_ = (t, id) => gununAkisi(YERLER.istanbul, Date.parse(t + 'T12:00:00+03:00')).some(x => x.s.id === id);
  assert.deepEqual(['2027-01-20', '2027-01-21', '2027-01-22', '2027-01-23', '2027-01-24'].map(t => var_(t, 'beyaz')), [true, true, true, true, false]);
  assert.deepEqual(['2027-06-14', '2027-06-15', '2027-06-16'].map(t => var_(t, 'asure')), [true, true, false]);
  assert.deepEqual(['2027-03-09', '2027-03-20', '2027-04-06', '2027-04-08'].map(t => var_(t, 'sevval')), [true, true, true, false]);
});
test('bozuk kayıt uygulamayı durdurmaz, sağlam günler kalır', () => {
  globalThis.addEventListener ??= () => {};
  const $ = () => ({}), al = () => ({ yer: YERLER.istanbul });
  for (const [d, n] of [[{ gunler: null, kaza: null, oruc: null }, 0], [{ gunler: { '2027-01-01': 'x', '2027-01-02': ['ogle', 'ikindi'] }, toplam: 'abc' }, 2], [{ gunler: {}, toplam: 412 }, 412]]) {
    const oku = (k, v) => ({ ...v, ...structuredClone(d) });
    assert.equal(dahaKur({ $, oku, al }).toplam(), n);
    assert.equal(sunnetKur({ $, oku, al }).sayi().toplam, n);
  }
});
