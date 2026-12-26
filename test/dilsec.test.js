import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const kod = fs.readFileSync('public/js/dilsec.js', 'utf8');
function ac(depo, languages, search = '') {
  const h = { lang: 'tr', className: '' };
  vm.runInNewContext(kod, { document: { documentElement: h, title: '', querySelector: () => ({}) }, navigator: { languages }, location: { search }, URLSearchParams, setTimeout() {}, localStorage: { getItem: k => depo[k] ?? null, setItem(k, v) { depo[k] = v; } } });
  return h.lang;
}
test('dil seçimi: kendiliğinden seçilen dil sonraki açılışta değişmez', () => {
  for (const [l, d] of [['en-US', 'en'], ['de-DE', 'en'], ['tr-TR', 'tr']]) { const s = {}; assert.equal(ac(s, [l]), d); s['ufuk.yer'] = '{"ad":"X"}'; assert.equal(ac(s, [l]), d); assert.equal(ac(s, [l]), d); }
});
test('dil seçimi: kişinin seçimi ve eski kullanıcı korunur, yanlış dönenler geri alınır', () => {
  assert.equal(ac({ 'ufuk.dil': 'tr', 'ufuk.dilson': '1', 'ufuk.yer': '{"yontem":"Turkey"}' }, ['en-US']), 'tr');
  assert.equal(ac({ 'ufuk.yer': '{"ad":"İstanbul"}' }, ['en-US']), 'tr');
  assert.equal(ac({ 'ufuk.dil': 'tr', 'ufuk.yer': '{"yontem":"NorthAmerica"}' }, ['en-US']), 'en');
  assert.equal(ac({ 'ufuk.dil': 'tr', 'ufuk.yer': '{"yontem":"Turkey"}' }, ['tr-TR']), 'tr');
  assert.equal(ac({}, ['tr-TR'], '?dil=en'), 'en');
});
