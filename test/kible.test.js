import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { telefonYonu, bozukMu, tikArasi } from '../public/js/kible.js';
import { karartma, RESIM } from '../public/js/durum.js';
import { ORTAM } from '../public/js/ortam.js';
import { farkAci, kible } from '../public/js/vakit.js';

const yakin = (a, b, t = .5) => assert.ok(Math.abs(farkAci(a, b)) < t, `${a} yerine ${b} beklenirdi`);
test('pusula: yatık telefonda üst kenarın yönü', () => { for (const y of [0, 45, 90, 151, 270, 359]) yakin(telefonYonu(360 - y, 0, 0), y); });
test('pusula: eğik ve dik tutunca yön kaymaz', () => { for (const y of [0, 90, 151, 300]) for (const b of [10, 30, 45, 60, 75, 90, 110]) yakin(telefonYonu(360 - y, b, 0), y); });
test('pusula: yana hafif yatınca yön büyük sapmaz', () => { for (const g of [-15, 15]) yakin(telefonYonu(360 - 151, 5, g), 151, 2); });
test('pusula: metal yanında bozulma anlaşılır', () => {
  assert.equal(bozukMu([1, 2, 1, 0, 359, 1, 2, 1]), false); assert.equal(bozukMu([350, 355, 0, 5, 10, 15, 20, 25]), true); assert.equal(bozukMu([0, 90]), false);
});
test('durum: karartma beyaz yazıyı okunur yapar', () => {
  const px = v => Uint8Array.from({ length: 400 }, (_, i) => i % 4 === 3 ? 255 : v);
  assert.equal(karartma(px(20)), 0); const a = karartma(px(255)); assert.ok(a > .5 && a < .65); assert.ok(karartma(px(150)) < a);
});
test('dosyalar: her zeminin resmi, her huzur sesinin kaydı var', () => {
  for (const id in RESIM) assert.ok(fs.existsSync(`public/zemin/${id}.jpg`), id);
  for (const [id] of ORTAM) assert.ok(fs.existsSync(`public/ses/${id}.mp3`), id);
});
test('kıble: tıklar yaklaştıkça sıklaşır, bulununca susar', () => {
  assert.equal(tikArasi(90), null); assert.equal(tikArasi(2), null);
  const a = [60, 40, 20, 10, 4].map(tikArasi); for (let i = 1; i < a.length; i++) assert.ok(a[i] < a[i - 1]); assert.ok(a.at(-1) >= 110);
});
test('kıble: şehirlerin açısı küre üzerindeki yön vektörüyle aynı', () => {
  const D = Math.PI / 180, nokta = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0), v = (la, lo) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)], k = v(21.4225, 39.8262);
  for (const [la, lo, yon] of [[41.01, 28.97, 151.6], [37.88, 41.13, 184.3], [40.71, -74.01, 58.5], [35.68, 139.65, 293], [-33.87, 151.21, 277.5], [21.4133, 39.8933, 278.4]]) {
    const kuzey = [-Math.sin(la * D) * Math.cos(lo * D), -Math.sin(la * D) * Math.sin(lo * D), Math.cos(la * D)], dogu = [-Math.sin(lo * D), Math.cos(lo * D), 0];
    const aci = kible(la, lo).aci; yakin(aci, Math.atan2(nokta(k, dogu), nokta(k, kuzey)) / D, .01); yakin(aci, yon, .2);
  }
});
