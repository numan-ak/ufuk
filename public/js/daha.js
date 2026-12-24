// Daha bölümü: namaz ve kaza takibi, günün ayeti, Ramazan, yakındaki camiler.
import { gunVakitleri, hicri, saat, gunBasi, namazAni, GUN } from './vakit.js';
import { NAMAZ, gunAdi } from './hatirlat.js';
import { AYETLER } from './ayet.js';

const KAZA = [...NAMAZ, ['vitir', 'Vitir'], ['oruc', 'Oruç']];

export const gununAyeti = (yer, n = 0) => AYETLER[(Math.floor((gunBasi(Date.now(), yer.tz) + GUN / 2) / GUN) + n) % AYETLER.length];

export function dahaKur({ $, el, oku, yaz, al, ileti, kildiDegisti, ayetDurum, ayetAc }) {
  const takip = oku('takip', { gunler: {}, kaza: {}, oruc: {}, gecildi: '' });
  const kaydet = () => yaz('takip', takip);
  const bugun = () => gunAdi(namazAni(al().yer, Date.now()), al().yer.tz);
  const kilinan = (g = bugun()) => takip.gunler[g] || [];

  function isaretle(id, evet, g = bugun()) {
    const l = new Set(kilinan(g));
    evet ? l.add(id) : l.delete(id);
    takip.gunler[g] = [...l];
    // İki aydan eski günleri tutma.
    for (const k of Object.keys(takip.gunler).sort().slice(0, -62)) delete takip.gunler[k];
    kaydet();
    if (g === bugun()) kildiDegisti(g, takip.gunler[g]);
  }
  /** Bildirimdeki "Kıldım" düğmesinden gelenler. */
  async function bekleyenler() {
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
    const gunler = Array.from({ length: 7 }, (_, i) => orta - (6 - i) * GUN), kisa = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, weekday: 'short' }), uzun = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' });
    let hafta = 0;
    $('hafta').replaceChildren(el('div', { className: 'hs' }, el('span'), ...gunler.map((g, i) => el('b', { textContent: i === 6 ? 'Bugün' : kisa.format(g) }))),
      ...NAMAZ.map(([id, ad]) => el('div', { className: 'hs' }, el('span', { textContent: ad }), ...gunler.map((g, i) => {
        const gun = gunAdi(g, yer.tz), evet = kilinan(gun).includes(id), girdi = i < 6 || gunVakitleri(yer, g).find(x => x.id === id).an <= simdi;
        if (evet) hafta++;
        const b = el('button', { type: 'button', disabled: !girdi });
        b.setAttribute('aria-pressed', evet); b.setAttribute('aria-label', `${uzun.format(g)}, ${ad} namazını kıldım`);
        b.onclick = () => { isaretle(id, !evet, gun); yazTakip(); $('hafta').querySelector(`[aria-label="${b.getAttribute('aria-label')}"]`)?.focus(); };
        return b;
      }))));
    const dun = gunAdi(gunBasi(namazAni(yer, simdi), yer.tz) - GUN / 2, yer.tz), dl = kilinan(dun), eksik = NAMAZ.filter(([id]) => !dl.includes(id));
    const goster = dl.length && eksik.length && takip.gecildi !== dun;
    $('dun').hidden = !goster;
    if (goster) {
      const bitir = () => { takip.gecildi = dun; kaydet(); yazTakip(); };
      const kaza = el('button', { type: 'button', className: 'git', textContent: 'Kaza borcuna ekle' });
      kaza.onclick = () => { for (const [id] of eksik) takip.kaza[id] = (takip.kaza[id] || 0) + 1; bitir(); ileti('Kaza borcuna eklendi.'); };
      const kildi = el('button', { type: 'button', className: 'git', textContent: 'Kılmıştım' });
      kildi.onclick = () => { for (const [id] of eksik) isaretle(id, true, dun); bitir(); };
      $('dun').replaceChildren(el('p', { textContent: `Dün işaretlemediklerin: ${eksik.map(e => e[1]).join(', ')}` }), kaza, kildi);
    }
    const top = NAMAZ.reduce((a, [id]) => a + (takip.kaza[id] || 0), 0) + (takip.kaza.vitir || 0);
    $('kaza-ozet').textContent = [hafta ? `Son 7 günde ${hafta} namaz` : 'Kıldıkça işaretle', top && `${top.toLocaleString('tr')} kaza`].filter(Boolean).join(', ');
  }

  function ayetYaz() {
    const { yer } = al(), a = gununAyeti(yer), dugmeler = el('div', { className: 'yan' }), d = el('button', { type: 'button', className: 'yumusak', textContent: 'Durum yap' }), g = el('button', { type: 'button', className: 'yumusak', textContent: 'Kur’an’da aç' });
    d.onclick = () => ayetDurum(); g.onclick = () => ayetAc(...a.yer.split('/').map(Number)); dugmeler.append(d, g);
    $('ayet').replaceChildren(
      el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl', textContent: a.ar }),
      el('p', { textContent: a.anlam }),
      el('p', { className: 'kaynak' }, `${a.dua ? 'Dua, ' : ''}${a.sure} ${a.no}${a.bolum ? ' (ayetin bir bölümü)' : ''}. Kısa anlamıdır.`), dugmeler);
  }

  /* Kaza borcu */
  function kazaYaz() {
    $('kaza-liste').replaceChildren(...KAZA.map(([id, ad]) => {
      const g = el('input', { type: 'number', min: 0, max: 99999, inputMode: 'numeric', value: takip.kaza[id] || 0 });
      g.setAttribute('aria-label', `${ad} kaza borcu`);
      const ayarla = n => { takip.kaza[id] = Math.min(99999, Math.max(0, Math.round(n) || 0)); g.value = takip.kaza[id]; kaydet(); yazTakip(); };
      g.onchange = () => ayarla(+g.value);
      const eksi = el('button', { type: 'button', className: 'cizgili', textContent: id === 'oruc' ? 'Tuttum' : 'Kıldım' });
      eksi.onclick = () => { if (+g.value > 0) { ayarla(+g.value - 1); navigator.vibrate?.(12); } };
      return el('div', { className: 'h' }, el('span', { textContent: ad }), el('div', { className: 'yan' }, g, eksi));
    }));
  }
  $('kaza-yil').onsubmit = e => {
    e.preventDefault();
    const y = +$('yil').value;
    if (!(y > 0 && y <= 100)) return;
    for (const [id] of [...NAMAZ, ['vitir']]) takip.kaza[id] = Math.min(99999, (takip.kaza[id] || 0) + Math.round(y * 354));
    $('yil').value = ''; kaydet(); kazaYaz(); yazTakip();
    ileti(`${y.toLocaleString('tr')} yıl eklendi. Sayıları elle düzeltebilirsin.`);
  };
  $('ac-kaza').onclick = () => { yazTakip(); kazaYaz(); $('d-kaza').showModal(); navigator.storage?.persist?.(); };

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
    $('ramazan-ozet').textContent = r.kalan > 0 ? `${r.kalan} gün kaldı` : `${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. gün, ${orucSayisi(r)} oruç tuttun`;
  }
  function ramazanYaz() {
    const { yer } = al(), r = ramazan(), simdi = Date.now(), s = $('ramazan-sayac');
    const f = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'short', weekday: 'short' });
    const uzun = new Intl.DateTimeFormat('tr', { timeZone: yer.tz, day: 'numeric', month: 'long', weekday: 'long' });
    s.textContent = r.kalan > 0 ? `İlk oruç ${uzun.format(r.gunler[0])}. ${r.kalan} gün kaldı.` : `Ramazanın ${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. günü. ${orucSayisi(r)} oruç tuttun.`;
    $('imsakiye').toggleAttribute('data-gelecek', r.kalan > 0);
    $('imsakiye').querySelector('tbody').replaceChildren(...r.gunler.map((g, i) => {
      const v = gunVakitleri(yer, g), gecti = g <= r.bas;
      const k = el('input', { type: 'checkbox', checked: (takip.oruc[r.yil] || []).includes(i + 1), disabled: !gecti });
      k.setAttribute('aria-label', `${i + 1}. günün orucunu tuttum`);
      k.onchange = () => {
        const l = new Set(takip.oruc[r.yil] || []); k.checked ? l.add(i + 1) : l.delete(i + 1);
        takip.oruc = { [r.yil]: [...l] }; kaydet(); ramazanOzet();
        if (r.kalan <= 0) s.textContent = `Ramazanın ${Math.round((r.bas - r.gunler[0]) / GUN) + 1}. günü. ${orucSayisi(r)} oruç tuttun.`;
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
  const yonu = (a, b, c, d) => { const r = Math.PI / 180, x = Math.atan2(Math.sin((d - b) * r) * Math.cos(c * r), Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r)); return ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'][Math.round(((x / r + 360) % 360) / 45) % 8]; };
  async function camiBul(lat, lng) {
    for (const m of [2000, 8000]) {
      const q = `[out:json][timeout:15];nwr[amenity=place_of_worship][religion=muslim](around:${m},${lat},${lng});out tags center 200;`;
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(r.status);
      const l = (await r.json()).elements.map(e => ({ ad: e.tags?.['name:tr'] || e.tags?.name || 'Adı girilmemiş cami', lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon }))
        .filter(e => Number.isFinite(e.lat) && Number.isFinite(e.lng)).map(e => ({ ...e, km: uzaklik(lat, lng, e.lat, e.lng) })).sort((a, b) => a.km - b.km);
      if (l.length >= 3 || m === 8000) return l.slice(0, 15);
    }
  }
  $('ac-cami').onclick = () => { $('d-cami').showModal(); if (!$('cami-liste').children.length) $('cami-durum').textContent = 'Camileri bulmak için tam konumun gerekir. Konumun yalnızca bu arama için OpenStreetMap’e gönderilir.'; };
  $('cami-bul').onclick = () => {
    const d = $('cami-durum'), b = $('cami-bul');
    if (!navigator.geolocation) { d.textContent = 'Bu tarayıcı konum vermiyor.'; return; }
    b.disabled = true; d.textContent = 'Camiler aranıyor…';
    navigator.geolocation.getCurrentPosition(async p => {
      const { latitude: a, longitude: o } = p.coords;
      try {
        const l = await camiBul(+a.toFixed(4), +o.toFixed(4));
        d.textContent = l.length ? '' : 'Haritada 8 km içinde kayıtlı cami yok.';
        $('cami-liste').replaceChildren(...l.map(c => el('li', {}, el('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}&travelmode=walking`, target: '_blank', rel: 'noopener' },
          el('span', { textContent: c.ad }), el('small', { textContent: `${c.km < 1 ? Math.round(c.km * 100) * 10 + ' m' : c.km.toLocaleString('tr', { maximumFractionDigits: 1 }) + ' km'} ${yonu(a, o, c.lat, c.lng)}` })))));
        b.textContent = 'Yeniden ara';
      } catch { d.textContent = 'Cami listesi alınamadı. İnternetini kontrol edip biraz sonra yeniden dene.'; }
      b.disabled = false;
    }, e => { b.disabled = false; d.textContent = e.code === 1 ? 'Konum izni kapalı. Tarayıcı ayarından açıp yeniden dene.' : 'Konum bulunamadı. Açık alanda yeniden dene.'; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 120000 });
  };

  return { dunEksik() { yazTakip(); return !$('dun').hidden; }, ac() { yazTakip(); ayetYaz(); ramazanOzet(); }, kilinan, isaretle, bekleyenler };
}
