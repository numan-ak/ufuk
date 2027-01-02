import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sureAdi } from '../public/js/kuran.js';
import { AYETLER } from '../public/js/ayet.js';

const oku = ad => JSON.parse(fs.readFileSync(`public/kuran/${ad}.json`, 'utf8'));
test('Kur’an metni: 114 sure, 6236 ayet, sıra ve sayılar listeyle aynı', () => {
  const l = oku('liste'), sayfa = oku('sayfa'); let t = 0;
  assert.equal(l.length, 114); assert.equal(sayfa.length, 604);
  l.forEach((s, i) => { const m = oku(i + 1); assert.equal(m.length, s[2], s[0]); assert.equal(s[3], t, s[0]); assert.ok(m.every(x => x && x === x.trim()), s[0]); t += m.length; });
  assert.equal(t, 6236);
});
test('besmele: yalnızca Fâtiha’da ayettir, başka surenin ilk ayetine karışmaz', () => {
  const yalin = s => s.normalize('NFD').replace(/[^\u0621-\u063a\u0641-\u064a\u0671]/g, ''), b = yalin(oku(1)[0]);
  for (let i = 2; i <= 114; i++) assert.ok(!yalin(oku(i)[0]).startsWith(b), String(i));
});
test('günün ayetleri uygulamadaki Kur’an metniyle harfi harfine aynı', () => {
  for (const a of AYETLER) { const [s, n] = a.yer.split('/').map(Number), t = oku(s)[n - 1]; assert.ok(t.includes(a.ar), a.yer); assert.equal(t !== a.ar, a.bolum, a.yer); }
});
test('sure arama: “suresi” ve “Surah” eklenince de bulunur', () => {
  assert.equal(sureAdi('Kehf Sûresi'), 'kehf'); assert.equal(sureAdi('bakara sure'), 'bakara'); assert.equal(sureAdi('Surah Al-Kahf'), 'alkahf'); assert.equal(sureAdi('Şûrâ'), 'sura'); assert.equal(sureAdi('sure'), 'sure');
});
