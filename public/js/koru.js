// Tarayıcı eski ve yeni dosyaları karıştırırsa uygulama açılmaz. Açılmadıysa bütün dosyalar bir kez tazelenip sayfa yenilenir.
addEventListener('load', function () {
  if (window.UfukAndroid) return; // dosyalar uygulamanın içinde, karışamaz
  setTimeout(async function () {
    if (window.ufukHazir || !navigator.onLine) return;
    try { if (sessionStorage.getItem('ufuk.tazele')) return; sessionStorage.setItem('ufuk.tazele', '1'); } catch (e) { return; }
    var d = performance.getEntriesByType('resource').map(function (x) { return x.name; }).filter(function (x) { return x.indexOf(location.origin) === 0 && /\.(js|css)(\?|$)/.test(x); });
    await Promise.all(d.concat(location.href.split('#')[0]).map(function (x) { return fetch(x, { cache: 'reload' }).catch(function () {}); }));
    location.reload();
  }, 2500);
});
// Kurulum isteği modüllerden önce gelebilir, karşılama ekranı için saklanır (js/kur.js).
addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.ufukKur = e; });
