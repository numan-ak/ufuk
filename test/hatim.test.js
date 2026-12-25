import test from 'node:test';
import assert from 'node:assert/strict';
import { hatimKur, hatimDurum, hatimIsaretle, bul, parca, SON_SAYFA } from '../public/js/hatim.js';

test('hatim: günlük hedef, geri kalınca kalan günlere yayılır', () => {
  const h = hatimKur(0, 30, '2026-12-25');
  assert.equal(h.bit, '2027-01-23');
  assert.deepEqual(hatimDurum(h, '2026-12-25'), { kalanGun: 30, okunan: 0, kalan: 604, hedef: 21 });
  hatimIsaretle(h, 10);
  assert.deepEqual(hatimDurum(h, '2026-12-25'), { kalanGun: 30, okunan: 10, kalan: 594, hedef: 21 });
  assert.equal(hatimDurum(h, '2027-01-13').hedef, 54);
  assert.equal(hatimDurum(h, '2027-01-24').kalanGun, 0);
});
test('hatim: işareti geri alma ve bitirme', () => {
  const h = hatimKur(40, 60, '2026-12-25');
  hatimIsaretle(h, 41); assert.equal(h.sayfa, 41);
  hatimIsaretle(h, 41); assert.equal(h.sayfa, 40);
  hatimIsaretle(h, 30); assert.equal(h.sayfa, 29);
  assert.equal(hatimDurum(h, '2026-12-25').okunan, 0);
  hatimIsaretle(h, SON_SAYFA); assert.equal(hatimDurum(h, '2026-12-25').kalan, 0);
});
test('arama: Türkçe harf, sözcük başı, birden çok kelime', () => {
  const m = 'Ey iman edenler! Sabır ve namaz ile Allah’tan yardım isteyin. Şüphesiz Allah sabredenlerle beraberdir.';
  assert.deepEqual(bul(m, 'sabir'), [17, 22]);
  assert.ok(bul(m, 'SABIR namaz')); assert.ok(bul(m, 'İman')); assert.ok(bul(m, 'suphesiz'));
  assert.equal(bul(m, 'maz'), null); assert.equal(bul(m, 'sabır oruç'), null); assert.equal(bul(m, '!!'), null);
  assert.equal(parca(m, bul(m, 'sabr'))[1], 'sabredenlerle');
});
import { okunusTr, okunusEn } from '../public/js/kuran.js';
test('okunuş: durak ayraçları ve yazım kalıntıları temizlenir', () => {
  assert.equal(okunusTr('Kul huvallâhu ehad(ehadun)'), 'Kul huvallâhu ehad');
  assert.equal(okunusTr('fîh(fîhi), huden lil muttekîn(muttekîne)'), 'fîh, huden lil muttekîn');
  assert.equal(okunusEn('Alrrahmani alrraheemi'), 'Ar-rahmani ar-raheemi');
  assert.equal(okunusEn('Alhamdu lillahi rabbi alAAalameena'), 'Alhamdu lillahi rabbi al’alameena');
  assert.equal(okunusEn('Qul huwa Allahu ahadun'), 'Qul huwa Allahu ahadun');
});
