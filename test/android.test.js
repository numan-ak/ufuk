// Android tarafının derleme gerektirmeyen denetimi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const oku = y => readFileSync(new URL('../android/app/' + y, import.meta.url), 'utf8'), JAVA = 'src/main/java/com/numanak/ufuk/';
test('mağaza paketi iki dili de taşır, metinler eksiksiz', () => {
  assert.match(oku('build.gradle'), /language \{ enableSplit = false \}/);
  const adlar = y => [...oku(y).matchAll(/<string name="(\w+)"(?! translatable="false")/g)].map(x => x[1]).sort();
  assert.deepEqual(adlar('src/main/res/values-tr/metinler.xml'), adlar('src/main/res/values/degerler.xml'));
});
test('bildirimden açılan sekmelerin istek numaraları çakışmaz', () => {
  const h = s => Math.abs([...s].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 0) % 90), sekmeler = /const SEKMELER = \[([^\]]+)/.exec(readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8'))[1].match(/\w+/g);
  assert.equal(new Set(sekmeler.map(h)).size, sekmeler.length);
});
test('"Kıldım" ezanın bildirimini de kaldırır', () => {
  assert.match(oku(JAVA + 'AlarmAlici.java'), /case Alarmlar\.KILDI:\s+EzanServisi\.kildi\(\)/);
  assert.match(oku(JAVA + 'EzanServisi.java'), /sil \? STOP_FOREGROUND_REMOVE/);
});
