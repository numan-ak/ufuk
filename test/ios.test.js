import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const oku = y => fs.readFileSync('ios/' + y, 'utf8');
const anahtar = s => [...s.matchAll(/^"([^"]+)"\s*=/gm)].map(x => x[1]);

test('widget uzantısı dilleri ve sürümü uygulamadan alır', () => {
  // Dil listesi olmayan uzantıda Locale.current telefonun dilini vermez, widget adları İngilizce kalır.
  for (const f of ['Ayar/Ufuk-Info.plist', 'Ayar/Widget-Info.plist']) {
    const s = oku(f);
    assert.match(s, /CFBundleLocalizations<\/key><array><string>en<\/string><string>tr<\/string>/, f);
    assert.match(s, /\$\(MARKETING_VERSION\)/, f); assert.match(s, /\$\(CURRENT_PROJECT_VERSION\)/, f);
  }
});

test('her izin açıklamasının Türkçesi ve İngilizcesi var', () => {
  const izinler = [...oku('Ayar/Ufuk-Info.plist').matchAll(/<key>(NS\w+UsageDescription)<\/key>/g)].map(x => x[1]);
  assert.ok(izinler.length >= 4);
  for (const d of ['tr', 'en']) { const l = anahtar(oku(`Ufuk/${d}.lproj/InfoPlist.strings`)); for (const i of izinler) assert.ok(l.includes(i), `${d} ${i}`); }
});

test('widget düğmesi bildirimler kurulana kadar bekler', () => {
  assert.match(oku('Ortak/Bugun.swift'), /await withCheckedContinuation \{ c in u\(namaz, gun\) \{ c\.resume\(\) \} \}/);
});

test('deneme kodu yayın derlemesine girmez', () => {
  const s = oku('Ufuk/Deneme.swift').trim();
  assert.ok(s.startsWith('#if DEBUG') && s.endsWith('#endif'));
  assert.equal(oku('Ufuk.xcodeproj/project.pbxproj').match(/SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG/g).length, 1);
});
