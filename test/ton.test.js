import test from 'node:test';
import assert from 'node:assert/strict';
import { SESLER, uret } from '../public/js/ton.js';

test('sesler: bozulmaz, sessiz biter, çıt yapmaz', () => {
  for (const ad of SESLER) {
    const x = uret(ad, 48000), tepe = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    assert.ok(x.every(Number.isFinite), ad);
    assert.ok(tepe > .1 && tepe <= .51, `${ad} ${tepe}`);
    assert.ok(Math.abs(x.at(-1)) < 1e-6, ad);
    assert.ok(x.slice(-960).every(v => Math.abs(v) < tepe * .05), ad);
  }
});
