// Dil, sayfa çizilmeden seçilir: önce kişinin seçimi, yoksa tarayıcının dili. Modüller sonucu <html lang> üstünden okur (js/dil.js).
(function () {
  var k = null, h = document.documentElement, turkce = (navigator.languages || [navigator.language || '']).some(function (d) { return /^tr\b/i.test(d); });
  try {
    var q = new URLSearchParams(location.search).get('dil');
    if (q === 'tr' || q === 'en') localStorage.setItem('ufuk.dil', q);
    k = localStorage.getItem('ufuk.dil');
    // Dil seçeneğinden önceki kullanıcılar Türkçe kullanıyordu, ekranları kendiliğinden değişmesin.
    var yer = localStorage.getItem('ufuk.yer');
    if (!k && yer) k = 'tr';
    // 3.9.1 ve öncesinde kendiliğinden seçilen İngilizce saklanmıyor, ikinci açılış Türkçeye dönüyordu. Yöntemi İngilizce açılışta seçilmiş olanlar bir kez geri alınır.
    if (k === 'tr' && !q && !turkce && !localStorage.getItem('ufuk.dilson') && /"yontem"/.test(yer || '')) k = 'en';
    if (k !== 'tr' && k !== 'en') k = turkce ? 'tr' : 'en';
    localStorage.setItem('ufuk.dil', k); localStorage.setItem('ufuk.dilson', '1');
  } catch (e) { /* gizli pencere */ }
  if (k !== 'tr' && k !== 'en') k = turkce ? 'tr' : 'en';
  if (k !== 'en') return;
  h.lang = 'en'; h.className = 'cevriliyor';
  setTimeout(function () { h.className = ''; }, 4000);
  document.title = 'Ufuk: prayer times, Quran, qibla, dhikr';
  document.querySelector('link[rel=manifest]').href = 'manifest.en.webmanifest';
})();
