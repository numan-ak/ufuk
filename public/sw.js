// Çevrimdışı çalışma ve bildirimler. Dosyalar değişince sürümü artır.
const SURUM = 'ufuk-48', VERI = 'ufuk-veri';
const API = new URL(location.href).searchParams.get('api') || self.registration.scope.replace(/\/$/, '');
const DOSYALAR = ['./', 'stil.css', 'manifest.webmanifest', 'js/koru.js', 'js/android.js', 'js/app.js', 'js/dilsec.js', 'js/dil.js', 'js/sayfaen.js', 'js/sunneten.js', 'js/ayeten.js', 'manifest.en.webmanifest', 'kuran/liste.en.json', 'js/ayar.js', 'js/vakit.js', 'js/sunnet.js', 'js/sunnetsayfa.js', 'js/hatirlat.js', 'js/iller.js', 'js/ayet.js', 'js/sahne.js', 'js/kible.js', 'js/zikir.js', 'js/buyume.js', 'js/daha.js', 'js/kuran.js', 'js/hatim.js', 'js/durum.js', 'js/kur.js', 'js/dalga.js', 'js/ton.js', 'js/ortam.js', 'js/temalar.js', 'tema/ebru.jpg', 'zemin/serit.jpg', 'kuran/liste.json', 'kuran/sayfa.json',
  'vendor/adhan.js', 'vendor/sapma.js', 'fonts/metin.woff2', 'fonts/metin-ext.woff2', 'fonts/arapca.woff2', 'fonts/ayet.woff2', 'simge/simge.svg', 'simge/192.png', 'simge/rozet.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// Aynı adreste başka uygulamalar olabilir: yalnızca kendi eski sürümlerini sil.
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const eski = (await caches.keys()).filter(x => /^ufuk-\d+$/.test(x) && x !== SURUM);
  // Bakara 72'deki yazım 30. sürümde düzeltildi: yalnızca daha eskiden gelenin kopyası silinir, yoksa her güncellemede Bakara internetsiz açılmazdı.
  if (eski.some(x => parseInt(x.slice(5)) < 30)) await (await caches.open('ufuk-kuran')).delete('kuran/2.json');
  await Promise.all(eski.map(x => caches.delete(x)));
  await self.clients.claim();
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.includes('/api/') || /^((a|g|en)\/|(gizlilik|privacy)\.html|lisanslar\.txt)/.test(u.href.slice(self.registration.scope.length)) || (u.pathname.endsWith('.mp3') && !u.pathname.includes('/ses/ton/'))) return;
  // Sure metinleri değişmez: bir kez inen, sürüm değişse de cihazda kalır.
  if (/\/kuran\/\d+\.json$/.test(u.pathname)) {
    e.respondWith((async () => { const c = await caches.open('ufuk-kuran'), eski = await c.match(e.request, { ignoreSearch: true }); if (eski) return eski; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; })());
    return;
  }
  // Önce ağ (en çok 3 saniye), olmazsa saklanan kopya.
  e.respondWith((async () => {
    const c = await caches.open(SURUM), anahtar = e.request.mode === 'navigate' ? './' : e.request, eski = await c.match(anahtar);
    const ag = fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache: 'no-cache' }).then(r => { if (!r.ok && eski) throw 0; if (r.ok && e.request.mode !== 'navigate') c.put(anahtar, r.clone()); return r; }); // sayfa yalnızca dosyalarıyla birlikte, kurulumda saklanır
    if (!eski) return ag;
    ag.catch(() => {});
    return Promise.race([ag, new Promise(t => setTimeout(t, 3000, eski))]).catch(() => eski);
  })());
});
self.addEventListener('push', e => {
  let b = {};
  try { b = e.data.json(); } catch { /* boş bildirim */ }
  e.waitUntil(self.registration.showNotification(b.baslik || 'Ufuk', {
    body: b.metin || '', tag: b.etiket || 'ufuk', renotify: true, icon: 'simge/192.png', badge: 'simge/rozet.png', lang: b.dil || 'tr', vibrate: [80, 60, 80],
    requireInteraction: !!b.namaz, actions: b.namaz ? [...(b.ezan ? [{ action: 'ezan', title: b.dil === 'en' ? 'Listen to adhan' : 'Ezanı dinle' }] : []), { action: 'kildi', title: b.dil === 'en' ? 'I prayed' : 'Kıldım' }] : [],
    data: { sekme: b.sekme || 'vakit', namaz: b.namaz, gun: b.gun, ezan: b.ezan, an: b.an }
  }));
});
async function kildi({ namaz, gun }) {
  const c = await caches.open(VERI), eski = await (await c.match('kildi'))?.json() || [];
  await c.put('kildi', new Response(JSON.stringify([...eski, { namaz, gun }].slice(-30))));
  for (const p of await self.clients.matchAll({ type: 'window' })) p.postMessage({ kildi: true });
  const ab = await self.registration.pushManager.getSubscription();
  if (ab) await fetch(API + '/api/kildi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: ab.endpoint, gun, namaz: [namaz], ekle: true }) }).catch(() => {});
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  if (e.action === 'kildi') { e.waitUntil(kildi(d)); return; }
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => {
    const p = l.find(x => x.url.startsWith(self.registration.scope));
    if (p) { p.postMessage({ sekme: d.sekme, ezan: d.ezan }); return p.focus(); }
    return self.clients.openWindow(self.registration.scope + (d.ezan ? '#ezan' : d.sekme && d.sekme !== 'vakit' ? '#' + d.sekme : ''));
  }));
});
