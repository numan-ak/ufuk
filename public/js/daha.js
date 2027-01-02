// Daha bölümü: namaz ve kaza takibi, günün ayeti, Ramazan, yakındaki camiler.
import { A, IOS, konumAcik } from './android.js';
import { EN, YEREL, T, cogul } from './dil.js';
import { AYET_EN } from './ayeten.js';
import { gunVakitleri, hicri, saat, gunBasi, namazAni, GUN } from './vakit.js';
import { NAMAZ, gunAdi } from './hatirlat.js';
import { AYETLER } from './ayet.js';
import { GOKADA, basamak, gokadaCiz } from './buyume.js';

const KAZA = [...NAMAZ, ['vitir', T('Vitir', 'Witr')], ['oruc', T('Oruç', 'Fasting')]];

export const gununAyeti = (yer, n = 0) => AYETLER[(Math.floor((gunBasi(Date.now(), yer.tz) + GUN / 2) / GUN) + n) % AYETLER.length];

export function dahaKur({ $, el, oku, yaz, al, ileti, kildiDegisti, ayetDurum, ayetAc }) {
  const takip = oku('takip', { gunler: {}, kaza: {}, oruc: {}, gecildi: '' });
  for (const k of ['gunler', 'kaza', 'oruc']) if (!takip[k] || typeof takip[k] !== 'object') takip[k] = {};
  for (const k of ['gunler', 'oruc']) for (const g in takip[k]) if (!Array.isArray(takip[k][g])) delete takip[k][g]; // bozuk kayıt uygulamayı durdurmasın
  if (!Number.isFinite(takip.toplam)) takip.toplam = Object.values(takip.gunler).reduce((a, l) => a + l.length, 0); // günler iki ayda silinir, yıldızlar kalır
  const kaydet = () => yaz('takip', takip);
  const bugun = () => gunAdi(namazAni(al().yer, Date.now()), al().yer.tz);
  const kilinan = (g = bugun()) => takip.gunler[g] || [];

  function isaretle(id, evet, g = bugun()) {
    const l = new Set(kilinan(g));
    evet ? l.add(id) : l.delete(id);
    takip.toplam = Math.max(0, takip.toplam + l.size - kilinan(g).length);
    takip.gunler[g] = [...l];
    // İki aydan eski günleri tutma.
    for (const k of Object.keys(takip.gunler).sort().slice(0, -62)) delete takip.gunler[k];
    kaydet();
    if (g === bugun()) kildiDegisti(g, takip.gunler[g]);
  }
  /** Bildirimdeki "Kıldım" düğmesinden gelenler. */
  async function bekleyenler() {
    if (A) { const l = JSON.parse(A.kildiAl()); for (const { namaz, gun } of l) isaretle(namaz, true, gun); if (l.length) yazTakip(); return; }
    if (!('caches' in window)) return;
    try {
      const c = await caches.open('ufuk-veri'), l = await (await c.match('kildi'))?.json();
      if (!l) return;
      await c.delete('kildi');
      for (const { namaz, gun } of l) isaretle(namaz, true, gun);
      yazTakip();
    } catch { /* erişilemiyor */ }
  }

  function yazTakip() {
    const { yer } = al(), simdi = Date.now(), an0 = namazAni(yer, simdi), orta = gunBasi(an0, yer.tz) + GUN / 2;
    const gunler = Array.from({ length: 7 }, (_, i) => orta - (6 - i) * GUN), kisa = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, weekday: 'short' }), uzun = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' });
    let hafta = 0;
    $('hafta').replaceChildren(el('div', { className: 'hs' }, el('span'), ...gunler.map((g, i) => el('b', { textContent: i === 6 ? T('Bugün', 'Today') : kisa.format(g) }))),
      ...NAMAZ.map(([id, ad]) => el('div', { className: 'hs' }, el('span', { textContent: ad }), ...gunler.map((g, i) => {
        const gun = gunAdi(g, yer.tz), evet = kilinan(gun).includes(id), girdi = i < 6 || gunVakitleri(yer, g).find(x => x.id === id).an <= simdi;
        if (evet) hafta++;
        const b = el('button', { type: 'button', disabled: !girdi });
        b.setAttribute('aria-pressed', evet); b.setAttribute('aria-label', T(`${uzun.format(g)}, ${ad} namazını kıldım`, `${uzun.format(g)}, I prayed ${ad}`));
        b.onclick = () => { isaretle(id, !evet, gun); yazTakip(); $('hafta').querySelector(`[aria-label="${b.getAttribute('aria-label')}"]`)?.focus(); };
        return b;
      }))));
    gokadaYaz(hafta, gunler.filter(g => kilinan(gunAdi(g, yer.tz)).length >= 5).length);
    const dun = gunAdi(gunBasi(namazAni(yer, simdi), yer.tz) - GUN / 2, yer.tz), dl = kilinan(dun), eksik = NAMAZ.filter(([id]) => !dl.includes(id));
    const goster = dl.length && eksik.length && takip.gecildi !== dun;
    $('dun').hidden = !goster;
    if (goster) {
      const bitir = () => { takip.gecildi = dun; kaydet(); yazTakip(); };
      const kaza = el('button', { type: 'button', className: 'git', textContent: T('Kaza borcuna ekle', 'Add to missed prayers') });
      kaza.onclick = () => { for (const [id] of eksik) takip.kaza[id] = Math.min(99999, (takip.kaza[id] || 0) + 1); bitir(); kazaYaz(); ileti(T('Kaza borcuna eklendi.', 'Added to missed prayers.')); };
      const kildi = el('button', { type: 'button', className: 'git', textContent: T('Kılmıştım', 'I did pray') });
      kildi.onclick = () => { for (const [id] of eksik) isaretle(id, true, dun); bitir(); };
      $('dun').replaceChildren(el('p', { textContent: T(`Dün işaretlemediklerin: ${eksik.map(e => e[1]).join(', ')}`, `Unmarked yesterday: ${eksik.map(e => e[1]).join(', ')}`) }), kaza, kildi);
    }
    const top = NAMAZ.reduce((a, [id]) => a + (takip.kaza[id] || 0), 0) + (takip.kaza.vitir || 0);
    $('kaza-ozet').textContent = [hafta ? T(`Son 7 günde ${hafta} namaz`, `${cogul(hafta, 'prayer')} in 7 days`) : T('Kıldıkça işaretle', 'Mark as you pray'), top && T(`${top.toLocaleString(YEREL)} kaza`, `${top.toLocaleString(YEREL)} missed`)].filter(Boolean).join(', ');
  }

  /** Kılınan her namaz bir yıldız. Basamaklar yarış için değil, devamlılığı görmek için. */
  function gokadaYaz(hafta, tam) {
    const b = basamak(GOKADA, takip.toplam);
    $('gokada-ad').textContent = b.ad; $('gokada-oran').style.setProperty('--d', b.oran);
    $('gokada-alt').textContent = b.sonra ? T(`${takip.toplam.toLocaleString(YEREL)} yıldız. Sıradaki: ${b.sonra}, ${b.kalan.toLocaleString(YEREL)} namaz kaldı.`, `${cogul(takip.toplam, 'star')}. Next: ${b.sonra}, ${cogul(b.kalan, 'prayer')} to go.`) : T(`${takip.toplam.toLocaleString(YEREL)} yıldız.`, `${cogul(takip.toplam, 'star')}.`);
    $('hafta-hedef').textContent = T(`Son yedi günde ${hafta} / 35 namaz${tam ? `, beş vakti tam ${tam} gün` : ''}`, `${hafta} / 35 prayers in the last seven days${tam ? `, ${cogul(tam, 'full day')}` : ''}`); $('hafta-oran').style.setProperty('--d', hafta / 35);
    if ($('d-kaza').open) gokadaCiz($('gokada'), takip.toplam, kilinan().length);
  }
  function ayetYaz() {
    const { yer } = al(), a = gununAyeti(yer), dugmeler = el('div', { className: 'yan' }), d = el('button', { type: 'button', className: 'yumusak', textContent: T('Durum yap', 'Make a status') }), g = el('button', { type: 'button', className: 'yumusak', textContent: T('Kur’an’da aç', 'Open in Quran') });
    d.onclick = () => ayetDurum(); g.onclick = () => ayetAc(...a.yer.split('/').map(Number)); dugmeler.append(d, g);
    $('ayet').replaceChildren(
      el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl', textContent: a.ar }),
      el('p', { textContent: EN ? AYET_EN[a.yer] : a.anlam }),
      el('p', { className: 'kaynak' }, EN ? `${a.dua ? 'Dua, ' : ''}Quran ${a.yer.replace('/', ':')}${a.bolum ? ' (part of the verse)' : ''}. A short meaning.` : `${a.dua ? 'Dua, ' : ''}${a.sure} ${a.no}${a.bolum ? ' (ayetin bir bölümü)' : ''}. Kısa anlamıdır.`), dugmeler);
  }

  /* Kaza borcu */
  function kazaYaz() {
    $('kaza-liste').replaceChildren(...KAZA.map(([id, ad]) => {
      const g = el('input', { type: 'number', min: 0, max: 99999, inputMode: 'numeric', placeholder: '0', value: takip.kaza[id] || '' });
      g.setAttribute('aria-label', T(`${ad} kaza borcu`, `Missed: ${ad}`));
      const ayarla = n => { takip.kaza[id] = Math.min(99999, Math.max(0, Math.round(n) || 0)); g.value = takip.kaza[id] || ''; kaydet(); yazTakip(); };
      g.onchange = () => ayarla(+g.value); g.onfocus = () => g.select();
      const arti = el('button', { type: 'button', className: 'cizgili arti', textContent: '+' }); arti.setAttribute('aria-label', T(`${ad} kaza borcuna bir ekle`, `Add one missed: ${ad}`));
      arti.onclick = () => { ayarla(+g.value + 1); navigator.vibrate?.(12); };
      const eksi = el('button', { type: 'button', className: 'cizgili', textContent: id === 'oruc' ? T('Tuttum', 'Made up') : T('Kıldım', 'Made up') });
      eksi.onclick = () => { if (+g.value > 0) { ayarla(+g.value - 1); navigator.vibrate?.(12); } };
      return el('div', { className: 'h' }, el('span', { textContent: ad }), el('div', { className: 'yan' }, g, arti, eksi));
    }));
  }
  $('kaza-yil').onsubmit = e => {
    e.preventDefault();
    const y = +$('yil').value;
    if (!(y > 0 && y <= 100)) return;
    for (const [id] of [...NAMAZ, ['vitir']]) takip.kaza[id] = Math.min(99999, (takip.kaza[id] || 0) + Math.round(y * 354));
    $('yil').value = ''; kaydet(); kazaYaz(); yazTakip();
    ileti(T(`${y.toLocaleString(YEREL)} yıl eklendi. Sayıları elle düzeltebilirsin.`, `Added ${y.toLocaleString(YEREL)} years. You can adjust the numbers by hand.`));
  };
  $('ac-kaza').onclick = () => { kazaYaz(); $('d-kaza').showModal(); yazTakip(); navigator.storage?.persist?.(); };

  /* Ramazan */
  let ramazanBellek = null;
  function ramazan() {
    const { yer } = al(), bas = gunBasi(Date.now(), yer.tz) + GUN / 2;
    if (ramazanBellek?.bas === bas && ramazanBellek.tz === yer.tz) return ramazanBellek;
    let t = bas; const h = hicri(t, yer.tz);
    if (h.ay === 9) t -= (h.gun - 1) * GUN; else while (hicri(t, yer.tz).ay !== 9) t += GUN;
    const gunler = [];
    for (let g = t; hicri(g, yer.tz).ay === 9; g += GUN) gunler.push(g);
    return (ramazanBellek = { bas, tz: yer.tz, gunler, kalan: Math.round((t - bas) / GUN), yil: hicri(t, yer.tz).yil });
  }
  const orucSayisi = r => (takip.oruc[r.yil] || []).length;
  function ramazanOzet() {
    const r = ramazan();
    $('ramazan-ozet').textContent = r.kalan > 0 ? T(`${r.kalan} gün kaldı`, `${cogul(r.kalan, 'day')} left`) : T(`${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. gün, ${orucSayisi(r)} oruç tuttun`, `Day ${Math.round((r.bas - r.gunler[0]) / GUN) + 1}, ${cogul(orucSayisi(r), 'fast')} kept`);
  }
  function ramazanYaz() {
    const { yer } = al(), r = ramazan(), simdi = Date.now(), s = $('ramazan-sayac');
    const f = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'short', weekday: 'short' });
    const uzun = new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' });
    s.textContent = r.kalan > 0 ? T(`İlk oruç ${uzun.format(r.gunler[0])}. ${r.kalan} gün kaldı.`, `The first fast is on ${uzun.format(r.gunler[0])}. ${cogul(r.kalan, 'day')} left.`) : T(`Ramazanın ${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. günü. ${orucSayisi(r)} oruç tuttun.`, `Day ${Math.round((r.bas - r.gunler[0]) / GUN) + 1} of Ramadan. ${cogul(orucSayisi(r), 'fast')} kept.`);
    $('imsakiye').toggleAttribute('data-gelecek', r.kalan > 0);
    $('imsakiye').querySelector('tbody').replaceChildren(...r.gunler.map((g, i) => {
      const v = gunVakitleri(yer, g), gecti = g <= r.bas;
      const k = el('input', { type: 'checkbox', checked: (takip.oruc[r.yil] || []).includes(i + 1), disabled: !gecti });
      k.setAttribute('aria-label', T(`${i + 1}. günün orucunu tuttum`, `I fasted on day ${i + 1}`));
      k.onchange = () => {
        const l = new Set(takip.oruc[r.yil] || []); k.checked ? l.add(i + 1) : l.delete(i + 1);
        takip.oruc = { [r.yil]: [...l] }; kaydet(); ramazanOzet();
        if (r.kalan <= 0) s.textContent = T(`Ramazanın ${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. günü. ${orucSayisi(r)} oruç tuttun.`, `Day ${Math.round((r.bas - r.gunler[0]) / GUN) + 1} of Ramadan. ${cogul(orucSayisi(r), 'fast')} kept.`);
      };
      const satir = el('tr', { className: g === r.bas ? 'bugun' : '' }, el('td', { textContent: i + 1 }), el('td', { textContent: f.format(g) }));
      for (const id of ['imsak', 'gunes', 'aksam', 'yatsi']) satir.append(el('td', { textContent: saat(v.find(x => x.id === id).an, yer.tz) }));
      satir.append(el('td', {}, el('label', {}, k)));
      return satir;
    }));
    if (simdi) $('d-ramazan').showModal();
    $('imsakiye').querySelector('.bugun')?.scrollIntoView({ block: 'center' });
  }
  $('ac-ramazan').onclick = ramazanYaz;

  /* Yakındaki camiler: OpenStreetMap */
  const uzaklik = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const yonu = (a, b, c, d) => { const r = Math.PI / 180, x = Math.atan2(Math.sin((d - b) * r) * Math.cos(c * r), Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r)); return (EN ? ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'] : ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'])[Math.round(((x / r + 360) % 360) / 45) % 8]; };
  async function camiBul(lat, lng) {
    for (const m of [2000, 8000]) {
      const q = `[out:json][timeout:15];nwr[amenity=place_of_worship][religion=muslim](around:${m},${lat},${lng});out tags center 200;`;
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(r.status);
      const l = (await r.json()).elements.map(e => ({ ad: e.tags?.[T('name:tr', 'name:en')] || e.tags?.name || T('Adı girilmemiş cami', 'Unnamed mosque'), lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon }))
        .filter(e => Number.isFinite(e.lat) && Number.isFinite(e.lng)).map(e => ({ ...e, km: uzaklik(lat, lng, e.lat, e.lng) })).sort((a, b) => a.km - b.km);
      if (l.length >= 3 || m === 8000) return l.slice(0, 15);
    }
  }
  $('ac-cami').onclick = async () => { $('d-cami').showModal(); if (!$('cami-liste').children.length && await konumAcik()) { $('cami-bul').click(); return; } if (!$('cami-liste').children.length) $('cami-durum').textContent = A && !IOS ? T('Yaklaşık konumun yalnızca bu arama için OpenStreetMap’e gönderilir. Uzaklıklar yaklaşıktır.', 'Your approximate location is sent to OpenStreetMap for this search only. Distances are approximate.') : T('Camileri bulmak için tam konumun gerekir. Konumun yalnızca bu arama için OpenStreetMap’e gönderilir.', 'Finding mosques needs your exact location. It is sent to OpenStreetMap for this search only.'); };
  $('cami-bul').onclick = () => {
    const d = $('cami-durum'), b = $('cami-bul');
    if (!navigator.geolocation) { d.textContent = T('Bu tarayıcı konum vermiyor.', 'This browser does not share your location.'); return; }
    b.disabled = true; d.textContent = T('Camiler aranıyor…', 'Searching for mosques…');
    navigator.geolocation.getCurrentPosition(async p => {
      const { latitude: a, longitude: o } = p.coords;
      try {
        const l = await camiBul(+a.toFixed(4), +o.toFixed(4));
        d.textContent = l.length ? '' : T('Haritada 8 km içinde kayıtlı cami yok.', 'No mosque on the map within 8 km.');
        $('cami-liste').replaceChildren(...l.map(c => el('li', {}, el('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}&travelmode=walking`, target: '_blank', rel: 'noopener' },
          el('span', { textContent: c.ad }), el('small', { textContent: `${A && !IOS ? '~' : ''}${c.km < 1 ? Math.round(c.km * 100) * 10 + ' m' : c.km.toLocaleString(YEREL, { maximumFractionDigits: 1 }) + ' km'} ${yonu(a, o, c.lat, c.lng)}` })))));
        b.textContent = T('Yeniden ara', 'Search again');
      } catch { d.textContent = T('Cami listesi alınamadı. İnternetini kontrol edip biraz sonra yeniden dene.', 'Could not get the list of mosques. Check your connection and try again in a moment.'); }
      b.disabled = false;
    }, e => { b.disabled = false; d.textContent = e.code === 1 ? A ? T('Konum izni kapalı. Telefon ayarlarından açıp yeniden dene.', 'Location permission is off. Turn it on in your phone settings and try again.') : T('Konum izni kapalı. Tarayıcı ayarından açıp yeniden dene.', 'Location permission is off. Turn it on in your browser settings and try again.') : T('Konum bulunamadı. Açık alanda yeniden dene.', 'Location not found. Try again in an open area.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 120000 });
  };

  return { dunEksik() { yazTakip(); return !$('dun').hidden; }, ac() { yazTakip(); ayetYaz(); ramazanOzet(); }, kilinan, isaretle, bekleyenler, toplam: () => takip.toplam };
}
