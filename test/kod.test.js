import test from 'node:test';
import assert from 'node:assert/strict';
import { ESLint } from 'eslint';
import globals from 'globals';

/** Tanımsız ad (ör. unutulan import) yalnızca o ekran açılınca hata verir, bu yüzden yayından önce burada yakalanır. */
test('kod: tanımsız ad yok', async () => {
  const e = new ESLint({ overrideConfigFile: true, overrideConfig: [{ files: ['**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, ...globals.serviceworker } }, rules: { 'no-undef': 'error', 'no-const-assign': 'error', 'no-dupe-keys': 'error' } }] });
  const l = (await e.lintFiles(['public/js/*.js', 'public/sw.js'])).flatMap(d => d.messages.filter(m => m.severity === 2).map(m => `${d.filePath.split('/').pop()}:${m.line} ${m.message}`));
  assert.deepEqual(l, []);
});
