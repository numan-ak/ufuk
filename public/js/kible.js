import { gunes, kible, kibleSaati, farkAci, saat } from './vakit.js';

const NS = 'http://www.w3.org/2000/svg';
export function kibleKur({ al, isik }) {
  const $ = id => document.getElementById(id);
  const kutu = $('pusula');
  let cizgi = '';
  for (let a = 0; a < 360; a += 5) {
    const ana = a % 90 === 0, r = a % 30 === 0 ? 132 : 138;
    if (!ana) cizgi += `<line x1="0" y1="-146" x2="0" y2="-${r}" transform="rotate(${a})" stroke="#fff" stroke-opacity="${a % 30 ? .45 : .85}" stroke-width="1.5"/>`;
  }
  kutu.innerHTML = `<svg viewBox="-170 -176 340 346" xmlns="${NS}" role="img" aria-label="Kıble yönünü gösteren pusula">
    <circle r="150" fill="rgba(4,10,34,.42)" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
    <g id="kadran">${cizgi}
      ${[['K', 0], ['D', 90], ['G', 180], ['B', 270]].map(([h, a]) => `<g transform="rotate(${a}) translate(0 -134)"><text class="yonharf" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="19" font-weight="600">${h}</text></g>`).join('')}
      <g id="k-gunes"><circle cx="0" cy="-104" r="10" fill="#fff6df"/><circle cx="0" cy="-104" r="17" fill="#fff6df" fill-opacity=".22"/></g>
      <g id="k-kabe"><path d="M0 -22V-78" stroke="#f2b861" stroke-width="3" stroke-linecap="round"/><rect x="-15" y="-112" width="30" height="30" rx="2" fill="#0b0d14" stroke="#f2b861" stroke-width="2"/><path d="M-15 -103H15" stroke="#f2b861" stroke-width="3"/></g>
    </g>
    <path d="M0 -172 l9 16 h-18z" fill="#fff"/><circle r="5" fill="#fff"/></svg>`;
  const kadran = kutu.querySelector('#kadran');
  let yon = null, gosterilen = 0, sapma = null, sapmaYer = '', acik = false, hizali = false, dinliyor = false, zayif = false;

  async function sapmaBul(yer) {
    const k = `${yer.lat},${yer.lng}`;
    if (sapmaYer === k) return;
    sapmaYer = k; sapma = null;
    try { sapma = (await import('../vendor/sapma.js')).default(yer.lat, yer.lng); } catch { sapma = 0; }
  }
  function olay(e) {
    let m = null;
    if (typeof e.webkitCompassHeading === 'number') { m = e.webkitCompassHeading; zayif = e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25; }
    else if (e.absolute && e.alpha != null) m = 360 - e.alpha;
    if (m == null || sapma == null) return;
    const h = m + sapma + (screen.orientation?.angle || 0);
    yon = yon == null ? h : yon + farkAci(h, yon) * .25;
    yon = (yon + 360) % 360;
    if (acik) ciz();
  }
  function dinle() {
    if (dinliyor) return;
    dinliyor = true;
    addEventListener('deviceorientationabsolute', olay);
    addEventListener('deviceorientation', olay);
  }
  $('pusula-ac').onclick = async () => {
    try {
      if (await DeviceOrientationEvent.requestPermission() === 'granted') {
        dinle(); $('pusula-ac').hidden = true; ciz();
      }
      else $('kible-alt').textContent = 'Pusula izni verilmedi. Aşağıdaki güneş tarifini kullanabilirsin.';
    } catch { $('pusula-ac').hidden = true; }
  };

  function ciz() {
    const { yer, simdi } = al(), k = kible(yer.lat, yer.lng), g = gunes(simdi, yer.lat, yer.lng);
    const gunduz = g.yukseklik > 3;
    const bas = yon != null ? yon : gunduz ? g.aci : 0;
    gosterilen += farkAci(-bas, gosterilen);
    kadran.setAttribute('transform', `rotate(${gosterilen})`);
    kutu.querySelectorAll('.yonharf').forEach((h, i) => h.setAttribute('transform', `rotate(${-i * 90 - gosterilen})`));
    kutu.querySelector('#k-kabe').setAttribute('transform', `rotate(${k.aci})`);
    const kg = kutu.querySelector('#k-gunes');
    kg.setAttribute('transform', `rotate(${g.aci})`);
    kg.style.display = g.yukseklik > -1 ? '' : 'none';
    const f = Math.round(farkAci(k.aci, bas)), taraf = f > 0 ? 'sağa' : 'sola', derece = Math.abs(f);
    const mesafe = `Kâbe ${Math.round(k.km).toLocaleString('tr')} km uzakta, kuzeyden ${Math.round(k.aci)}° açıda.`;
    if (yon != null) {
      const simdiHizali = hizali ? derece <= 5 : derece <= 3;
      if (simdiHizali && !hizali) navigator.vibrate?.(60);
      hizali = simdiHizali;
      $('kible-yon').textContent = hizali ? 'Kıbleye dönüksün' : `${derece}° ${taraf} dön`;
      $('kible-alt').textContent = zayif ? 'Pusula zayıf. Telefonu havada 8 çizer gibi çevir, metalden uzak tut.' : hizali ? mesafe : `Telefonu yere paralel tut. ${mesafe}`;
    } else if (gunduz) {
      hizali = false;
      $('kible-yon').textContent = derece < 2 ? 'Yüzünü güneşe dön' : `Güneşe dön,\nsonra ${derece}° ${taraf}`;
      $('kible-alt').textContent = `${$('pusula-ac').hidden ? 'Pusula verisi yok, yönü güneşten bulduk.' : 'Pusulayı açabilir ya da yönü güneşten bulabilirsin.'} ${mesafe}`;
    } else {
      hizali = false;
      $('kible-yon').textContent = `Kuzeye dön,\nsonra ${derece}° ${taraf}`;
      $('kible-alt').textContent = mesafe;
    }
    isik(hizali ? 1 : 0);
  }
  function saatYaz() {
    const { yer, simdi } = al(), s = kibleSaati(yer, simdi);
    $('kible-saat').textContent = !s ? '' : s.ters
      ? `Saat ${saat(s.an, yer.tz)} olduğunda güneş tam arkanda kalırken kıbleye bakmış olursun.`
      : `Bugün saat ${saat(s.an, yer.tz)} olduğunda güneş tam kıble yönünde. O an güneşe dönmen yeter.`;
  }
  return {
    ac() {
      acik = true; const { yer } = al(); sapmaBul(yer);
      const izinli = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
      if (izinli && !dinliyor) $('pusula-ac').hidden = false; else dinle();
      ciz(); saatYaz();
    },
    kapat() { acik = false; isik(0); },
    yenile() { if (acik) { sapmaBul(al().yer); ciz(); saatYaz(); } }
  };
}
