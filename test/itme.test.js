import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { sifrele, kimlikBasligi, anahtarUret, kodla, coz } from '../bulut/itme.js';

test('şifrelenen bildirim alıcının anahtarıyla açılır', async () => {
  const alici = crypto.createECDH('prime256v1'); alici.generateKeys();
  const auth = crypto.randomBytes(16), metin = 'Öğle vaktine 30 dakika';
  const p = Buffer.from(await sifrele(metin, { p256dh: kodla(alici.getPublicKey()), auth: kodla(auth) }));
  const tuz = p.subarray(0, 16), acik = p.subarray(21, 21 + p[20]), govde = p.subarray(21 + p[20]);
  const h = (t, i, b, n) => Buffer.from(crypto.hkdfSync('sha256', i, t, b, n));
  const ikm = h(auth, alici.computeSecret(acik), Buffer.concat([Buffer.from('WebPush: info\0'), alici.getPublicKey(), acik]), 32);
  const d = crypto.createDecipheriv('aes-128-gcm', h(tuz, ikm, 'Content-Encoding: aes128gcm\0', 16), h(tuz, ikm, 'Content-Encoding: nonce\0', 12));
  d.setAuthTag(govde.subarray(-16));
  const acilan = Buffer.concat([d.update(govde.subarray(0, -16)), d.final()]);
  assert.equal(acilan.at(-1), 2);
  assert.equal(acilan.subarray(0, -1).toString(), metin);
});

test('gönderen kimliği doğru imzalanır', async () => {
  const a = await anahtarUret();
  const b = await kimlikBasligi('https://fcm.googleapis.com/fcm/send/x', 'https://numan-ak.github.io/ufuk/', a);
  const [, t] = b.match(/^vapid t=(\S+), k=/), [x, y, z] = t.split('.');
  const { d, key_ops, ...acik } = a.gizli;
  assert.ok(crypto.verify('sha256', Buffer.from(`${x}.${y}`), { key: crypto.createPublicKey({ key: acik, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, coz(z)));
  assert.equal(JSON.parse(Buffer.from(y, 'base64url')).aud, 'https://fcm.googleapis.com');
});
