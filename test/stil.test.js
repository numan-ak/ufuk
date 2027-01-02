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
test('stil: @media bir seçicinin arkasına yazılmaz, yoksa tarayıcı bütün bloğu atar', () => {
  const s = fs.readFileSync('public/stil.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, bas] of s.matchAll(/(?:^|[{}])([^{}]*)(?=\{)/g)) assert.ok(!/\S\s*@media/.test(bas.replace(/^[^@]*;/, '')), bas.trim());
  const { ac, kapa } = { ac: s.split('{').length, kapa: s.split('}').length };
  assert.equal(ac, kapa);
});
test('stil: her kimlik ve sınıf kuralının sayfada karşılığı var', () => {
  const s = fs.readFileSync('public/stil.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), kod = ['public/index.html', ...fs.readdirSync('public/js').map(f => 'public/js/' + f)].map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const bos = new Set();
  for (const [, secici] of s.matchAll(/([^{}]+)\{/g)) for (const [, ad] of secici.replace(/\[[^\]]*\]/g, '').matchAll(/[#.]([a-zA-Z][\w-]*)/g)) if (!kod.includes(ad)) bos.add(ad);
  assert.deepEqual([...bos], []);
});
