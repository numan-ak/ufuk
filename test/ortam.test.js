import test from 'node:test';
import assert from 'node:assert/strict';
import { ortamKur } from '../public/js/ortam.js';

// Tarayıcı gibi: pause olayı sonradan gelir, yarım kalan play reddedilir.
const sesler = [];
class SahteSes {
  constructor() { this.paused = true; this.ended = false; this.currentTime = 0; this.duration = 60; this.src = ''; sesler.push(this); }
  play() { this.paused = this.ended = false; return Promise.resolve(); }
  pause() { if (this.paused) return; this.paused = true; queueMicrotask(() => this.onpause?.()); }
  bit() { this.paused = this.ended = true; this.onpause?.(); this.onended?.(); }
}
globalThis.Audio = SahteSes; globalThis.location ??= { href: 'http://x/' };
const kur = () => { sesler.length = 0; return ortamKur({ hazir: () => null, sakla() {}, tik() {}, degisti() {} }); };
const bekle = () => new Promise(t => setTimeout(t, 5)), calan = () => sesler.filter(s => !s.paused).length;

test('huzur sesi: hızlı üç dokunuşta düğme ile ses aynı şeyi söyler', async () => {
  const o = kur(); o.degistir('deniz'); o.degistir('deniz'); o.degistir('deniz'); await bekle();
  assert.equal(o.acikMi('deniz'), true); assert.equal(calan(), 1); o.sus(); assert.equal(calan(), 0);
});
test('huzur sesi: kayıt bitince öteki çalar sürdürür', async () => {
  const o = kur(); await o.degistir('deniz'); sesler.find(s => !s.paused).bit(); await bekle();
  assert.equal(o.acikMi('deniz'), true); assert.equal(calan(), 1); o.sus();
});
test('huzur sesi: telefon sesi durdurursa uyku sayacı da durur', async () => {
  const o = kur(); await o.degistir('deniz'); o.sure(15); assert.ok(o.kalan > 0);
  sesler.find(s => !s.paused).pause(); await bekle(); assert.equal(o.acikMi('deniz'), false); assert.equal(o.kalan, 0);
});
