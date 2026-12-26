import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('stil: hiçbir değişken kendi kendini göstermez', () => {
  const s = fs.readFileSync('public/stil.css', 'utf8');
  for (const [, ad, deger] of s.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) assert.ok(!deger.includes(`var(${ad})`) && !deger.includes(`var(${ad},`), `${ad}: ${deger}`);
});
test('iPhone projesi aynı sürümü taşır', () => {
  const p = fs.readFileSync('ios/Ufuk.xcodeproj/project.pbxproj', 'utf8'), s = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
  assert.deepEqual([...new Set([...p.matchAll(/MARKETING_VERSION = ([\d.]+);/g)].map(m => m[1]))], [s]);
});
