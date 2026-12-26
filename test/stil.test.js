import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('stil: hiçbir değişken kendi kendini göstermez', () => {
  const s = fs.readFileSync('public/stil.css', 'utf8');
  for (const [, ad, deger] of s.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) assert.ok(!deger.includes(`var(${ad})`) && !deger.includes(`var(${ad},`), `${ad}: ${deger}`);
});
