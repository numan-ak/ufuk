// Dil, sayfa çizilmeden seçilir: önce kişinin seçimi, yoksa tarayıcının dili. Modüller sonucu <html lang> üstünden okur (js/dil.js).
(function () {
  var k = null, h = document.documentElement;
  try {
    var q = new URLSearchParams(location.search).get('dil');
    if (q === 'tr' || q === 'en') localStorage.setItem('ufuk.dil', q);
    k = localStorage.getItem('ufuk.dil');
    // Dil seçeneğinden önceki kullanıcılar Türkçe kullanıyordu, ekranları kendiliğinden değişmesin.
    if (!k && localStorage.getItem('ufuk.yer')) localStorage.setItem('ufuk.dil', k = 'tr');
  } catch (e) { /* gizli pencere */ }
  if (k !== 'tr' && k !== 'en') k = (navigator.languages || [navigator.language || '']).some(function (d) { return /^tr\b/i.test(d); }) ? 'tr' : 'en';
  if (k !== 'en') return;
  h.lang = 'en'; h.className = 'cevriliyor';
  setTimeout(function () { h.className = ''; }, 4000);
  document.title = 'Ufuk: prayer times, Quran, qibla, dhikr';
  document.querySelector('link[rel=manifest]').href = 'manifest.en.webmanifest';
})();
