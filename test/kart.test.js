import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OZEL } from '../sayfalar.mjs';

test('kart: her özel günün adı temiz, resmi var', () => {
  assert.ok(OZEL.length >= 13);
  for (const [ad, baslik] of OZEL) { assert.match(ad, /^[a-z-]+$/); assert.ok(baslik); assert.ok(fs.existsSync(`public/kart/${ad}.jpg`), ad); }
  assert.ok(fs.existsSync('public/kart/ayet.jpg'));
});
