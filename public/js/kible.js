import { YEREL, T } from './dil.js';
import { A } from './android.js';
import { cal, tonAc, tonAcik } from './ton.js';
import { gunes, kible, kibleSaati, farkAci, saat, GUN } from './vakit.js';

const NS = 'http://www.w3.org/2000/svg', R = Math.PI / 180;
/**
 * Yön sensörünün üç açısından telefonun baktığı yön (kuzeyden saat yönünde derece).
 * Yatık telefonda üst kenarın, dik tutulan telefonda arka yüzün gösterdiği yön alınır; arada yumuşak geçilir.
 */
export function telefonYonu(alpha, beta, gamma) {
  const [a, b, g] = [alpha * R, beta * R, (gamma || 0) * R], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const t = Math.min(1, Math.max(0, (Math.abs(sb) - .6) / .3)), w = t * t * (3 - 2 * t);
  const x = -cb * sa * (1 - w) - (ca * sg + sa * sb * cg) * w, y = cb * ca * (1 - w) - (sa * sg - ca * sb * cg) * w;
  return (Math.atan2(x, y) / R + 360) % 360;
}
/** Manyetik pusula ile dönüş sensörü aynı anda farklı dönüyorsa yakında metal ya da mıknatıs vardır. */
export function bozukMu(farklar, sinir = 18) {
  if (farklar.length < 8) return false;
  const s = farklar.map(f => farkAci(f, farklar[0])); return Math.max(...s) - Math.min(...s) > sinir;
}

/** Kıbleye kalan dereceye göre iki tık arası, milisaniye. Uzakta ya da bulununca null: tık yok. */
export function tikArasi(derece) { return derece > 60 || derece <= 3 ? null : Math.round(110 + 890 * ((derece - 3) / 57) ** .8); }

export function kibleKur({ al, isik, oku, yaz }) {
  const $ = id => document.getElementById(id);
  const kutu = $('pusula');
  let cizgi = '';
  for (let a = 0; a < 360; a += 5) {
    const ana = a % 90 === 0, otuz = a % 30 === 0;
    cizgi += `<line x1="0" y1="-128" x2="0" y2="-${ana ? 114 : otuz ? 117 : 122}" transform="rotate(${a})" stroke="currentColor" stroke-opacity="${ana ? 1 : otuz ? .7 : .32}" stroke-width="${ana ? 2.4 : 1.4}" stroke-linecap="round"/>`;
    if (otuz && !ana) cizgi += `<text transform="rotate(${a}) translate(0 -103)" text-anchor="middle" dominant-baseline="central" fill="currentColor" fill-opacity=".55" font-size="10.5">${a}</text>`;
  }
  kutu.innerHTML = `<svg viewBox="-170 -176 340 346" xmlns="${NS}" role="img" aria-label="${T('Kıble yönünü gösteren pusula', 'Compass showing the qibla')}">
    <defs><radialGradient id="kk"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".09"/></radialGradient></defs>
    <circle class="hale vc" r="150" fill="none" stroke-width="22" stroke-opacity=".34"/>
    <circle class="cember" r="134"/><circle r="134" fill="url(#kk)"/>
    <circle r="150" fill="none" stroke="currentColor" stroke-opacity=".13" stroke-width="7"/>
    <path id="k-yay" class="vc" fill="none" stroke-width="7" stroke-linecap="round"/>
    <g id="kadran">${cizgi}
      ${[[T('K', 'N'), 0], [T('D', 'E'), 90], [T('G', 'S'), 180], [T('B', 'W'), 270]].map(([h, a]) => `<g transform="rotate(${a}) translate(0 -96)"><text class="yonharf" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-size="20" font-weight="600">${h}</text></g>`).join('')}
      <g id="k-gunes"><circle cx="0" cy="-72" r="7.5" class="gd"/><circle cx="0" cy="-72" r="14" fill-opacity=".2" class="gd"/></g>
      <g id="k-kabe"><path d="M0 -44V-130" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 7" class="vc"/><g id="k-kup" transform="translate(0 -150)"><circle r="21" class="kabe-zemin vc" stroke-width="2"/><path d="M0 -12 11 -6.5V7L0 13-11 7V-6.5Z" fill="#14161f"/><path d="M0 -12 11 -6.5 0 -1-11 -6.5Z" fill="#343846"/><path d="M-11 -2.5 0 3 11 -2.5V.5L0 6-11 .5Z" fill="#e8b454"/><path d="M4 4.2 7.5 2.4V9L4 10.8Z" fill="#e8b454"/></g></g>
    </g>
    <path class="ibre" d="M0 -126 l8 15 q-8 -4 -16 0z" fill="currentColor"/>
    <text id="k-derece" y="2" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-size="46" font-weight="500" letter-spacing="-1.5"></text></svg>`;
  const kadran = kutu.querySelector('#kadran');
  let yon = null, gosterilen = 0, sapma = null, sapmaYer = '', acik = false, hizali = false, dinliyor = false, zayif = false;
  let duzeltme = 0, duzeltmeAn = 0, gore = null, farklar = [], sonTitresim = 0, kalan = null, tikSayac = null, sonYon = 0, sonHareket = 0;
  const ayar = oku('kible', { ses: true });

  /* Yönlendirme: yaklaştıkça sıklaşan tıklar, bulununca tını. Titreşim yalnızca tarayıcı veriyorsa eklenir (iPhone vermiyor). */
  const dokunus = document.createElement('label'); dokunus.hidden = true; dokunus.setAttribute('aria-hidden', 'true'); dokunus.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(dokunus);
  // Tarayıcı sesi ancak bir dokunuşla açar: sekmeye ya da ekrana dokunmak yeter.
  function sesAc() { if (ayar.ses) tonAc(); }
  addEventListener('pointerup', () => { if (acik) sesAc(); });
  const calar = () => ayar.ses && tonAcik();
  // Yaklaştıkça hem sıklaşır hem hafifçe incelir.
  const tik = () => { if (calar()) cal('tahta', { perde: (1.32 - .42 * Math.min(1, Math.abs(kalan) / 90)) * (.985 + Math.random() * .03), guc: .85 + Math.random() * .15 }); };
  function tikla() {
    clearTimeout(tikSayac); tikSayac = null;
    const ara = acik && !hizali && !document.hidden && kalan != null ? tikArasi(kalan) : null;
    // Telefon bırakıldıysa susar, yeniden çevrilince devam eder.
    if (ara == null || Date.now() - sonHareket > 5000) return;
    tik(); navigator.vibrate?.(16); tikSayac = setTimeout(tikla, ara);
  }
  function sesYaz() { $('kible-ses').textContent = ayar.ses ? T('Ses açık', 'Sound on') : T('Ses kapalı', 'Sound off'); $('kible-ses').setAttribute('aria-pressed', ayar.ses); }
  $('kible-ses').onclick = () => { ayar.ses = !ayar.ses; yaz('kible', ayar); sesYaz(); sesAc(); };
  sesYaz();
  const tini = () => { if (calar()) { cal('tini'); cal('tini', { perde: 1.5, bekle: .13, guc: .8 }); cal('can', { perde: 1.335, bekle: .28, guc: .55 }); } };
  function bulundu() {
    if (Date.now() - sonTitresim < 1500) return;
    sonTitresim = Date.now();
    tini(); if (navigator.vibrate) navigator.vibrate([220, 80, 320]); else dokunus.click();
  }

  async function sapmaBul(yer) {
    const k = `${yer.lat},${yer.lng}`;
    if (sapmaYer === k) return;
    sapmaYer = k; sapma = null;
    try { sapma = (await import('../vendor/sapma.js')).default(yer.lat, yer.lng); } catch { sapma = 0; }
  }
  function olay(e) {
    let m = null;
    if (A && typeof e.webkitCompassHeading !== 'number') return; // uygulamada yön telefonun sensöründen gelir
    if (typeof e.webkitCompassHeading === 'number') { m = e.webkitCompassHeading; zayif = e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25; }
    else if (e.absolute && e.alpha != null) {
      m = telefonYonu(e.alpha, e.beta || 0, e.gamma || 0);
      if (gore != null) { farklar.push([Date.now(), farkAci(m, gore)]); farklar = farklar.filter(f => Date.now() - f[0] < 4000); zayif = bozukMu(farklar.map(f => f[1])); }
    } else if (e.alpha != null) gore = telefonYonu(e.alpha, e.beta || 0, e.gamma || 0);
    if (m == null || sapma == null) return;
    const h = m + sapma + (screen.orientation?.angle || 0) + (Date.now() - duzeltmeAn < 3600000 ? duzeltme : 0);
    yon = yon == null ? h : yon + farkAci(h, yon) * .25;
    yon = (yon + 720) % 360; $('pusula-ac').hidden = true;
    if (acik) ciz();
  }
  function dinle() {
    if (dinliyor) return;
    dinliyor = true;
    addEventListener('deviceorientationabsolute', olay);
    addEventListener('deviceorientation', olay);
  }
  /** Başka sekmedeyken sensör boşuna çalışıp pil yemesin. */
  function dinleme() { dinliyor = false; for (const o of ['deviceorientationabsolute', 'deviceorientation']) removeEventListener(o, olay); }
  let soruldu = false;
  $('pusula-ac').onclick = async () => {
    sesAc(); soruldu = true;
    try {
      if (await DeviceOrientationEvent.requestPermission() === 'granted') {
        $('pusula-ac').hidden = true; if (acik) { dinleme(); dinle(); ciz(); }
      }
      else $('kible-alt').textContent = T('Pusula izni verilmedi. Aşağıdaki güneş tarifini kullanabilirsin.', 'Compass permission was not given. You can use the sun directions below.');
    } catch { /* Dokunuş olmadan sorulamadı: düğme kalır */ }
  };

  /* Ayar: güneşin o anki yönü kesin bilinir, pusula ona göre denenir. */
  const gunesBak = () => { const { yer, simdi } = al(); return gunes(simdi, yer.lat, yer.lng); };
  const olur = g => g.yukseklik > 4 && g.yukseklik < 65;
  $('pusula-ayar').onclick = () => {
    const g = gunesBak(); $('ayar-sonuc').textContent = '';
    $('ayar-gunes').hidden = !olur(g); $('ayar-gece').hidden = olur(g);
    $('ayar-gece').textContent = g.yukseklik >= 65 ? T('Güneş şu an çok tepede. Birkaç saat sonra güneşle de deneyebilirsin.', 'The sun is too high right now. You can check with the sun in a few hours.') : T('Güneş varken geri gelirsen pusulanı güneşle deneyip kesin olarak düzeltebilirsin.', 'Come back while the sun is out and you can check your compass against it and correct it exactly.');
    $('d-pusula').showModal();
  };
  $('ayar-bak').onclick = () => {
    if (yon == null) { $('ayar-sonuc').textContent = T('Pusula verisi gelmiyor.', 'No compass data.'); return; }
    const f = farkAci(gunesBak().aci, yon), d = Math.round(Math.abs(f));
    if (d > 60) { $('ayar-sonuc').textContent = T(`Aradaki fark ${d}°, bu çok fazla. Telefonun üst kenarı güneşe bakmıyor olabilir, yeniden dene.`, `The difference is ${d}°, which is too much. The top edge of the phone may not be facing the sun. Try again.`); return; }
    if (d <= 4) $('ayar-sonuc').textContent = T(`Pusulan doğru gösteriyor. Fark yalnızca ${d}°.`, `Your compass is right. The difference is only ${d}°.`);
    else { duzeltme = (Date.now() - duzeltmeAn < 3600000 ? duzeltme : 0) + f; duzeltmeAn = Date.now(); yon = (yon + f + 360) % 360; $('ayar-sonuc').textContent = T(`Pusulan ${d}° şaşıyordu, düzeltildi. Düzeltme bir saat geçerli.`, `Your compass was off by ${d}°, now corrected. The correction lasts one hour.`); navigator.vibrate?.(40); }
    ciz();
  };

  function ciz() {
    const { yer, simdi } = al(), k = kible(yer.lat, yer.lng), g = gunes(simdi, yer.lat, yer.lng);
    const gunduz = g.yukseklik > 3;
    const bas = yon != null ? yon : gunduz ? g.aci : 0;
    gosterilen += farkAci(-bas, gosterilen);
    kadran.setAttribute('transform', `rotate(${gosterilen})`);
    kutu.querySelectorAll('.yonharf').forEach((h, i) => h.setAttribute('transform', `rotate(${-i * 90 - gosterilen})`));
    kutu.querySelector('#k-kabe').setAttribute('transform', `rotate(${k.aci})`);
    $('k-kup').setAttribute('transform', `translate(0 -150) rotate(${-k.aci - gosterilen})`);
    const kg = kutu.querySelector('#k-gunes');
    kg.setAttribute('transform', `rotate(${g.aci})`);
    kg.style.display = g.yukseklik > -1 ? '' : 'none';
    const f = Math.round(farkAci(k.aci, bas)), taraf = f > 0 ? T('sağa', 'right') : T('sola', 'left'), derece = Math.abs(f);
    // Ekranın üstünden kıbleye kalan yay: kapandıkça yaklaşıyorsun.
    const u = Math.abs(f) * R, yay = $('k-yay'); yay.setAttribute('d', derece > 12 ? `M0 -150A150 150 0 0 ${f > 0 ? 1 : 0} ${(150 * Math.sin(u - .16) * Math.sign(f)).toFixed(1)} ${(-150 * Math.cos(u - .16)).toFixed(1)}` : '');
    $('k-derece').textContent = `${derece}°`;
    const mesafe = T(`Kâbe ${Math.round(k.km).toLocaleString(YEREL)} km uzakta, kuzeyden ${Math.round(k.aci)}° açıda.`, `The Kaaba is ${Math.round(k.km).toLocaleString(YEREL)} km away, ${Math.round(k.aci)}° from north.`);
    $('pusula-ayar').hidden = $('kible-ses').hidden = yon == null;
    if (yon != null) {
      const simdiHizali = hizali ? derece <= 5 : derece <= 3;
      const yeni = simdiHizali && !hizali;
      hizali = simdiHizali; kalan = derece;
      if (Math.abs(farkAci(yon, sonYon)) > 1.5) { sonYon = yon; sonHareket = Date.now(); }
      if (yeni) { clearTimeout(tikSayac); tikSayac = null; bulundu(); } else if (!tikSayac) tikla();
      $('kible-yon').textContent = hizali ? T('Kıbleye dönüksün', 'You are facing the qibla') : T(`${derece}° ${taraf} dön`, `Turn ${derece}° ${taraf}`);
      $('kible-alt').textContent = zayif ? T('Pusula şaşıyor olabilir. Telefonu havada 8 çizer gibi çevir, metalden ve mıknatıslı kılıftan uzak tut.', 'The compass may be off. Move the phone in a figure of 8 and keep it away from metal and magnetic cases.') : hizali ? mesafe : T(`Telefonu yere paralel tut. ${mesafe}`, `Hold the phone flat. ${mesafe}`);
    } else if (gunduz) {
      hizali = false;
      $('kible-yon').textContent = derece < 2 ? T('Yüzünü güneşe dön', 'Face the sun') : T(`Güneşe dön,\nsonra ${derece}° ${taraf}`, `Face the sun,\nthen ${derece}° ${taraf}`);
      $('kible-alt').textContent = `${$('pusula-ac').hidden ? T('Pusula verisi yok, yönü güneşten bulduk.', 'No compass data, so we found the direction from the sun.') : T('Pusulayı açabilir ya da yönü güneşten bulabilirsin.', 'You can turn on the compass or find the direction from the sun.')} ${mesafe}`;
    } else {
      hizali = false;
      $('kible-yon').textContent = T(`Kuzeye dön,\nsonra ${derece}° ${taraf}`, `Face north,\nthen ${derece}° ${taraf}`);
      $('kible-alt').textContent = `${$('pusula-ac').hidden ? T('Pusula verisi yok.', 'No compass data.') : ''} ${mesafe}`.trim();
    }
    if (yon == null && A?.pusulaVar && !A.pusulaVar()) $('kible-alt').textContent = T(`Bu telefonda pusula sensörü yok, yön kendiliğinden bulunamaz. ${mesafe}`, `This phone has no compass sensor, so it cannot find the direction by itself. ${mesafe}`);
    kutu.classList.toggle('hizali', hizali);
    isik(hizali ? 1 : 0);
  }
  function saatYaz() {
    const { yer, simdi } = al(); let s = kibleSaati(yer, simdi);
    // O an geçtiyse yarınki söylenir.
    const yarin = s?.an < simdi && kibleSaati(yer, simdi + GUN); if (yarin) s = yarin;
    $('kible-saat').textContent = !s ? '' : s.ters
      ? T(`${yarin ? 'Yarın saat' : 'Saat'} ${saat(s.an, yer.tz)} olduğunda güneş tam arkanda kalırken kıbleye bakmış olursun.`, `${yarin ? 'Tomorrow at' : 'At'} ${saat(s.an, yer.tz)}, with the sun right behind you, you are facing the qibla.`)
      : T(`${yarin ? 'Yarın' : 'Bugün'} saat ${saat(s.an, yer.tz)} olduğunda güneş tam kıble yönünde. O an güneşe dönmen yeter.`, `${yarin ? 'Tomorrow' : 'Today'} at ${saat(s.an, yer.tz)} the sun is exactly in the direction of the qibla. Just face the sun at that moment.`);
  }
  return {
    ac() {
      acik = true; sesAc(); const { yer } = al(); sapmaBul(yer);
      const izinli = !A && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
      // Bazı Android tarayıcılarında izin işlevi var ama gerekmiyor: önce dinle, veri gelirse düğme kaybolur.
      if (izinli && yon == null) { $('pusula-ac').hidden = false; if (!soruldu) $('pusula-ac').onclick(); } // sekmeye dokunmak izin için yeter
      dinle();
      ciz(); saatYaz();
    },
    kapat() { acik = false; dinleme(); clearTimeout(tikSayac); tikSayac = null; hizali = false; isik(0); },
    yenile() { if (acik) { sapmaBul(al().yer); ciz(); saatYaz(); } }
  };
}
