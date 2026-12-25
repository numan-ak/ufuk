import test from 'node:test';
import assert from 'node:assert/strict';
import { yolBul } from '../public/js/kur.js';
const IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ilk = o => yolBul(o).adim[0][1];
test('karşılama: her cihaz kendi yolunu görür', () => {
  assert.equal(yolBul({ ua: IP + ' Version/18.5 Mobile/15E148 Safari/604.1' }).adim[1][1], 'Ana Ekrana Ekle’yi seç');
  assert.match(yolBul({ ua: IP + ' Mobile/15E148 Instagram 350.0' }).baslik, /Safari/);
  assert.equal(yolBul({ ua: MAC + ' Version/18.5 Safari/605.1.15', dokunma: 5 }).yer, 'telefon');
  assert.equal(yolBul({ ua: MAC + ' Version/18.5 Safari/605.1.15' }).adim[1][1], 'Dock’a Ekle’yi seç');
  assert.equal(yolBul({ ua: MAC + ' Chrome/140.0 Safari/537.36', istek: true }).dugme, 'Mac’ine yükle');
  const A = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36';
  assert.equal(yolBul({ ua: A, istek: true }).dugme, 'Ana ekrana ekle'); assert.ok(!yolBul({ ua: A }).dugme);
  assert.match(yolBul({ ua: A.replace('; K)', '; K; wv)') + ' Instagram 350' }).baslik, /Chrome/);
  const W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
  assert.equal(yolBul({ ua: W, istek: true }).dugme, 'Ufuk’u yükle'); assert.equal(yolBul({ ua: W }).yer, 'gorev');
  assert.match(ilk({ ua: 'Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0' }), /Edge/);
});
