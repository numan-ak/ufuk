import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { it, anahtarUret, kodla } from '../bulut/itme.js';
import { dogrula } from '../bulut/ortak.js';

test('çevrimdışı: bütün modüller, kitaplıklar ve yazı tipleri listede, listedeki her dosya var', () => {
  const s = fs.readFileSync('public/sw.js', 'utf8'), l = new Set(s.match(/DOSYALAR = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1)));
  for (const k of ['js', 'vendor', 'fonts', 'tema']) for (const f of fs.readdirSync('public/' + k)) assert.ok(l.has(`${k}/${f}`), `${k}/${f}`);
  for (const f of l) assert.ok(fs.existsSync('public/' + f), f);
});
test('çevrimdışı: güncelleme eski sürümü siler, inmiş sureleri korur', async () => {
  const dene = async adlar => {
    const depo = new Map(adlar.map(a => [a, new Set(['kuran/2.json', 'kuran/18.json'])])), dinle = {};
    const caches = { keys: async () => [...depo.keys()], delete: async a => depo.delete(a), open: async a => { if (!depo.has(a)) depo.set(a, new Set()); return { delete: async y => depo.get(a).delete(y) }; } };
    vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { caches, URL, location: { href: 'https://x.test/sw.js' }, self: { registration: { scope: 'https://x.test/' }, clients: { claim: async () => {} }, addEventListener: (o, f) => { dinle[o] = f; } } });
    await new Promise((t, r) => dinle.activate({ waitUntil: p => p.then(t, r) }));
    return depo;
  };
  const yeni = await dene(['ufuk-47', 'ufuk-kuran', 'ufuk-ses', 'baska-1']);
  assert.deepEqual([...yeni.keys()], ['ufuk-kuran', 'ufuk-ses', 'baska-1']);
  assert.ok(yeni.get('ufuk-kuran').has('kuran/2.json'));
  const eski = await dene(['ufuk-29', 'ufuk-kuran']);
  assert.ok(!eski.get('ufuk-kuran').has('kuran/2.json') && eski.get('ufuk-kuran').has('kuran/18.json'));
});
test('bildirim adresi: yalnızca bilinen itme servisleri kabul edilir', () => {
  const yer = { lat: 41.01234, lng: 28.97, tz: 'Europe/Istanbul' }, g = endpoint => ({ abonelik: { endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }, yer, tercih: {} });
  for (const a of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/', 'https://fcm.googleapis.com:8443/x', 'https://fcm.googleapis.com.kotu.test/x', 'https://kotu.test/#.push.apple.com', 'https://fcm.googleapis.com@kotu.test/', 'https://xpush.apple.com/']) assert.equal(dogrula(g(a)), null, a);
  assert.equal(dogrula(g('https://web.push.apple.com/x')).yer.lat, 41.01); // konum 1 km'ye yuvarlanır
});
test('bildirim: bozuk anahtarlı abone hata fırlatmaz, reddedilmiş sayılır', async () => {
  const k = { p256dh: kodla(Buffer.concat([Buffer.from([4]), crypto.randomBytes(64)])), auth: kodla(crypto.randomBytes(16)) };
  assert.equal(await it({ endpoint: 'https://fcm.googleapis.com/x', keys: k }, {}, 'https://x.test', await anahtarUret()), 400);
});
test('sunucu: başlıklar, dosya türleri ve klasör dışı', async () => {
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'ufuk-')), kapi = 20000 + process.pid % 20000;
  const s = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: kapi, DATA_DIR: veri } });
  try {
    await new Promise((t, r) => { s.stdout.once('data', t); s.once('exit', r); });
    const al = y => fetch(`http://localhost:${kapi}${y}`);
    assert.doesNotMatch((await al('/')).headers.get('content-security-policy'), /unsafe/);
    assert.match((await al('/gizlilik.html')).headers.get('content-security-policy'), /style-src 'self' 'unsafe-inline'/);
    assert.equal((await al('/zemin/deniz.jpg')).headers.get('content-type'), 'image/jpeg');
    assert.equal((await al('/..%2fpackage.json')).status, 404);
    assert.equal((await fetch(`http://localhost:${kapi}/api/abone`, { method: 'POST', body: '{' })).status, 400);
  } finally { s.kill(); fs.rmSync(veri, { recursive: true, force: true }); }
});
