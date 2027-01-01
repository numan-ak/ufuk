// Bildirim sunucusu, Cloudflare Workers sürümü.
// Her abonenin kendi nesnesi ve kendi alarmı var: alarm sıradaki bildirim anında uyanır, gönderir, yenisini kurar.
import { DurableObject } from 'cloudflare:workers';
import { siradaki, gerekli } from '../public/js/hatirlat.js';
import { dogrula, kildiEkle, icerik, deneme } from './ortak.js';
import { anahtarUret, it } from './itme.js';

const GEC = 5 * 60000;
let anahtar;
const anahtarAl = async env => (anahtar ||= await env.ANAHTAR.getByName('tek').al());

/** Gönderen anahtarı bir kez üretilir ve saklanır. Değişirse bütün abonelikler geçersiz kalır. */
export class Anahtar extends DurableObject {
  al() {
    return this.ctx.blockConcurrencyWhile(async () => {
      let a = await this.ctx.storage.get('a');
      if (!a) await this.ctx.storage.put('a', a = await anahtarUret());
      return a;
    });
  }
}

export class Abone extends DurableObject {
  async kur(a, sonra) {
    a.siradaki = siradaki(a.yer, a.tercih, sonra);
    await this.ctx.storage.put('a', a);
    if (a.siradaki) await this.ctx.storage.setAlarm(a.siradaki.an);
    else await this.ctx.storage.deleteAlarm();
  }
  async sil() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async gonder(a, x) {
    const k = await anahtarAl(this.env);
    let durum = await it(a.abonelik, x, this.env.VAPID_SUBJECT, k);
    if (!durum || durum >= 500) { await new Promise(t => setTimeout(t, 5000)); durum = await it(a.abonelik, x, this.env.VAPID_SUBJECT, k); }
    const oldu = durum >= 200 && durum < 300, hata = oldu ? 0 : (await this.ctx.storage.get('hata') || 0) + 1;
    // Adres silinmişse ya da art arda yirmi kez reddedilmişse kayıt tutulmaz.
    if (durum === 404 || durum === 410 || hata >= 20) await this.sil();
    else { await this.ctx.storage.put('hata', hata); if (!oldu) console.error('Bildirim gönderilemedi:', durum); }
    return durum >= 200 && durum < 300;
  }
  async alarm() {
    const a = await this.ctx.storage.get('a'), b = a?.siradaki, simdi = Date.now();
    if (!b) return;
    if (simdi < b.an) return this.ctx.storage.setAlarm(b.an);
    // Önce sıradakini kur: gönderirken bir şey ters giderse aynı bildirim ikinci kez gitmesin.
    const gec = simdi - b.an >= GEC;
    await this.kur(a, gec ? simdi : b.an);
    if (!gec) await Promise.all(b.liste.filter(x => gerekli(x, a.kildi)).map(x => this.gonder(a, icerik(x, a.tercih.dil))));
  }
  async abone(a) {
    a.kildi = (await this.ctx.storage.get('a'))?.kildi;
    await this.kur(a, Date.now());
    return a.siradaki?.an ?? null;
  }
  async kildi(g) {
    const a = await this.ctx.storage.get('a');
    if (!a) return 404;
    const k = kildiEkle(a.kildi, g);
    if (!k) return 400;
    a.kildi = k;
    await this.ctx.storage.put('a', a);
    return 200;
  }
  async deneme() {
    const a = await this.ctx.storage.get('a');
    return a ? (await this.gonder(a, deneme(a.tercih.dil)) ? 200 : 502) : 404;
  }
}

async function govde(req) {
  if (+req.headers.get('Content-Length') > 5000) return null;
  const s = await req.text();
  return s.length > 5000 ? null : JSON.parse(s);
}

export default {
  async fetch(req, env) {
    const yol = new URL(req.url).pathname, koken = req.headers.get('Origin');
    const izinli = koken && env.IZINLI_KOKEN.split(',').includes(koken);
    const cors = izinli ? { 'Access-Control-Allow-Origin': koken, Vary: 'Origin' } : {};
    const json = (kod, v) => Response.json(v, { status: kod, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors } });
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: izinli ? 204 : 403, headers: izinli ? { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } : {} });
    }
    if (yol === '/saglik') return json(200, { durum: 'iyi' });
    if (yol === '/api/anahtar') return json(200, { anahtar: (await anahtarAl(env)).acik });
    if (!['/api/abone', '/api/ayril', '/api/kildi', '/api/deneme'].includes(yol)) return json(404, { hata: 'yok' });
    if (req.method !== 'POST') return json(405, { hata: 'yontem' });
    if (!(await env.SINIR.limit({ key: req.headers.get('CF-Connecting-IP') || 'yok' })).success) return json(429, { hata: 'cok' });
    const g = await govde(req).catch(() => null);
    if (yol === '/api/abone') {
      const a = dogrula(g);
      return a ? json(200, { siradaki: await env.ABONE.getByName(a.abonelik.endpoint).abone(a) }) : json(400, { hata: 'gecersiz' });
    }
    if (typeof g?.endpoint !== 'string' || g.endpoint.length > 1000) return json(400, { hata: 'gecersiz' });
    const n = env.ABONE.getByName(g.endpoint);
    if (yol === '/api/ayril') { await n.sil(); return json(200, { tamam: true }); }
    const kod = yol === '/api/kildi' ? await n.kildi(g) : await n.deneme();
    return json(kod, { tamam: kod === 200 });
  }
};
