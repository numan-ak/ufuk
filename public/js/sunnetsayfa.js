// Sünnet bölümü: günün akışı ve yapılan her sünnetle büyüyen zeytin ağacı.
import { YEREL, T } from './dil.js';
import { SUNNETLER, HER_AN, gunBilgisi, gununSunneti } from './sunnet.js';
import { saat, namazAni, gunBasi, GUN } from './vakit.js';
import { gunAdi } from './hatirlat.js';
import { AGAC, basamak, agacCiz } from './buyume.js';

const GRUP = { cuma: T('Cuma günü', 'Fridays'), oruc: T('Nafile oruçlar', 'Voluntary fasts'), ozel: T('Ramazan ve bayram', 'Ramadan and Eid'), gunluk: T('Her gün', 'Every day') };
const YAPRAK = '<svg class="yap" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C4 10 9.500 4.500 20 4c.3 10.500-5.500 15.700-13.500 14.500M5 20.500C7.500 14.500 11 11 15 9"/></svg>'.replace(/(\.\d)00/g, '$1');
const kimlik = s => s.id || 'h-' + (s.tr || s.ad);

/** O günün (imsaktan imsağa) penceresi olan sünnetleri, başlangıç sırasıyla. */
export function gununAkisi(yer, simdi) {
  const orta = gunBasi(namazAni(yer, simdi), yer.tz) + GUN / 2, g = k => gunBilgisi(yer, orta + k * GUN);
  const bas = g(0).v.imsak, son = g(1).v.imsak, l = [];
  for (const s of SUNNETLER) {
    for (let k = -(s.uzun || 1); k <= 1; k++) { // şevval ve aydınlık günler günler önce başlamış olabilir
      if (s.gun && !s.gun(g(k), g(k + 1))) continue;
      const [a, b] = s.pencere(g(k), g(k - 1), g(k + 1));
      if (b > bas && a < son) { l.push({ s, bas: Math.max(a, bas), bitis: b, dunden: a < bas }); break; }
    }
  }
  return l.sort((x, y) => x.bas - y.bas || x.bitis - y.bitis);
}

export function sunnetKur({ $, el, oku, yaz, al, git, durum: durumYap, hatirlatici, hatirlaticiAcik, degisti }) {
  const d = oku('sunnet', { gunler: {} });
  if (!d.gunler || typeof d.gunler !== 'object') d.gunler = {};
  for (const g in d.gunler) if (!Array.isArray(d.gunler[g])) delete d.gunler[g]; // bozuk kayıt uygulamayı durdurmasın
  if (!Number.isFinite(d.toplam)) d.toplam = Object.values(d.gunler).reduce((a, l) => a + l.length, 0); // günler otuz günde silinir, ağaç küçülmesin
  let acikSatir = '', buyuyen = null;
  const bugun = () => gunAdi(namazAni(al().yer, Date.now()), al().yer.tz);
  const yapilan = () => d.gunler[bugun()] || [];
  function isaretle(id) {
    const l = new Set(yapilan()), evet = !l.has(id);
    evet ? l.add(id) : l.delete(id);
    d.toplam = Math.max(0, d.toplam + (evet ? 1 : -1));
    d.gunler[bugun()] = [...l];
    for (const k of Object.keys(d.gunler).sort().slice(0, -30)) delete d.gunler[k];
    yaz('sunnet', d); degisti?.();
    if (evet) navigator.vibrate?.(18);
    ac(evet);
  }

  const kart = (l, sinif = '') => el('div', { className: 'sn-kart ' + sinif }, ...l);
  function satir(s, { sol = '', alt = '', durum = '', isaret = true, ozet = false } = {}) {
    const id = kimlik(s), evet = yapilan().includes(id), no = 'sn-' + id.replace(/\W/g, '_') + (isaret ? '' : '-d');
    const k = el('article', { className: 'sn' + (durum ? ' ' + durum : '') });
    const bas = el('button', { type: 'button', className: 'sn-bas' }, ...(sol ? [el('time', { textContent: sol })] : []), el('span', {}, el('b', { textContent: s.ad }), ...(alt ? [el('small', { textContent: alt })] : []), ...(ozet ? [el('em', { textContent: s.ne })] : [])));
    const ic = el('div', { className: 'sn-ic', id: no, hidden: acikSatir !== no }, el('p', { textContent: s.ne }), el('p', { className: 'kaynak', textContent: s.kaynak }));
    bas.setAttribute('aria-expanded', acikSatir === no); bas.setAttribute('aria-controls', no);
    bas.onclick = () => {
      const a = ic.hidden;
      for (const x of $('sunnet').querySelectorAll('.sn-ic')) { x.hidden = true; x.parentElement.querySelector('.sn-bas').setAttribute('aria-expanded', false); }
      ic.hidden = !a; bas.setAttribute('aria-expanded', a); acikSatir = a ? no : '';
    };
    const alet = el('div', { className: 'sn-alet' });
    if (s.id) {
      const h = el('button', { type: 'button', className: 'yumusak' }), yazi = () => { const v = hatirlaticiAcik(s.id); h.setAttribute('aria-pressed', v); h.textContent = v ? T('Hatırlatma açık', 'Reminder on') : T('Hatırlat', 'Remind me'); };
      yazi(); h.onclick = () => { hatirlatici(s.id); yazi(); };
      alet.append(h);
      if (s.ne_zaman) alet.append(el('small', { textContent: s.ne_zaman }));
    }
    if (s.zikir) { const z = el('button', { type: 'button', className: 'yumusak', textContent: T('Zikirde aç', 'Open in dhikr') }); z.onclick = () => git('zikir', s.zikir); alet.append(z); }
    const p = el('button', { type: 'button', className: 'yumusak', textContent: T('Durum yap', 'Make a status') }); p.onclick = () => durumYap({ ad: T('Sünnet', 'Sunnah'), kart: { baslik: s.ad, metin: s.ne, kaynak: s.kaynak, yol: 'g/sunnet' } }); alet.append(p);
    if (alet.children.length) ic.append(alet);
    k.append(bas);
    if (isaret) {
      const b = el('button', { type: 'button', className: 'sn-tik', innerHTML: YAPRAK, disabled: durum === 'sonra' });
      b.setAttribute('aria-pressed', evet); b.setAttribute('aria-label', T(`${s.ad}, yaptım`, `${s.ad}, done`));
      b.onclick = () => isaretle(id);
      k.append(b);
    }
    k.append(ic);
    return k;
  }

  /** Yeni yaprak açılırken büyür, gerisi durur. */
  function agac(n, yeni) {
    cancelAnimationFrame(buyuyen); const t = $('dal'); t.setAttribute('aria-label', T(`Zeytin ağacı, ${d.toplam} yaprak`, `Olive tree, ${d.toplam} leaves`));
    if (!yeni || matchMedia('(prefers-reduced-motion: reduce)').matches) { agacCiz(t, d.toplam, n); return; }
    const t0 = performance.now(), kare = z => { const k = Math.min(1, Math.max(0, (z - t0) / 650)), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; agacCiz(t, d.toplam, n, e); if (k < 1) buyuyen = requestAnimationFrame(kare); };
    buyuyen = requestAnimationFrame(kare);
  }
  addEventListener('resize', () => { if (!$('sunnet').hidden) agac(yapilan().length); });
  function ac(yeni) {
    const { yer } = al(), simdi = Date.now(), akis = gununAkisi(yer, simdi), n = yapilan().length;
    const st = a => saat(a, yer.tz);
    const simdiki = akis.filter(x => x.bas <= simdi && simdi < x.bitis).sort((a, b) => (a.bitis - a.bas) - (b.bitis - b.bas)), sonra = akis.filter(x => x.bas > simdi), gecen = akis.filter(x => x.bitis <= simdi);
    agac(n, yeni);
    const orta = gunBasi(namazAni(yer, simdi), yer.tz) + GUN / 2, gunler = [6, 5, 4, 3, 2, 1, 0].map(i => [orta - i * GUN, (d.gunler[gunAdi(orta - i * GUN, yer.tz)] || []).length]), hafta = gunler.reduce((a, g) => a + g[1], 0);
    // Son yedi gün: her gün bir daire, yaprak arttıkça dolar.
    $('dal-hafta').hidden = !hafta;
    $('dal-hafta').replaceChildren(...gunler.map(([g, k], i) => { const x = el('span', {}, el('i', { textContent: k || '' }), el('small', { textContent: new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, weekday: 'short' }).format(g) })); x.style.setProperty('--d', Math.min(1, k / 6)); if (i === 6) x.dataset.bugun = ''; return x; }));
    const b = basamak(AGAC, d.toplam);
    $('dal-yazi').textContent = b.ad; $('dal-oran').style.setProperty('--d', b.oran);
    $('dal-alt').textContent = [n ? T(`Bugün ${n} yaprak.`, `${n} ${n === 1 ? 'leaf' : 'leaves'} today.`) : T('Bir sünnet yap, yaprağına dokun.', 'Do a sunnah and tap its leaf.'), b.sonra ? T(`Sıradaki: ${b.sonra}, ${b.kalan} yaprak kaldı.`, `Next: ${b.sonra}, ${b.kalan} ${b.kalan === 1 ? 'leaf' : 'leaves'} to go.`) : T(`Toplam ${d.toplam.toLocaleString(YEREL)} yaprak.`, `${d.toplam.toLocaleString(YEREL)} leaves in all.`)].join(' ');
    const kadar = b => (b - simdi > 20 * 3600000 ? T('', 'until the evening of ') + new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, day: 'numeric', month: 'long' }).format(b) + T(' akşamına kadar', '') : T(`${st(b)} saatine kadar`, `until ${st(b)}`));
    const gunun = gununSunneti(gunBilgisi(yer, orta));
    $('sunnet-simdi').replaceChildren(...[...simdiki.map(x => satir(x.s, { alt: kadar(x.bitis), durum: 'simdi', ozet: true })), satir(gunun, { alt: T('Günün sünneti', 'Sunnah of the day'), durum: 'simdi', ozet: true })].map(x => kart([x])));
    $('sunnet-sonra').replaceChildren(...(sonra.length ? [el('h3', { textContent: T('Günün devamı', 'Later today') }), kart(sonra.map(x => satir(x.s, { sol: st(x.bas), durum: 'sonra' })))] : []));
    $('sunnet-gecen').hidden = !gecen.length;
    $('sunnet-gecen').replaceChildren(el('summary', {}, el('span', { textContent: T('Vakti geçenler', 'Earlier today') }), el('small', { textContent: T(`${gecen.length} sünnet`, `${gecen.length} sunnahs`) })), kart(gecen.map(x => satir(x.s, { sol: st(x.bas), durum: 'gecti' }))));
    $('sunnet-heran').replaceChildren(el('h3', { textContent: T('Günün her anında', 'Any time of day') }), kart(HER_AN.filter(s => s !== gunun).map(s => satir(s)), 'sn-izgara'));
    const kalan = SUNNETLER.filter(s => !akis.some(x => x.s === s)), kutu = [];
    for (const [g, ad] of Object.entries(GRUP)) { const l = kalan.filter(s => s.grup === g); if (l.length) kutu.push(el('h4', { textContent: ad }), kart(l.map(s => satir(s, { alt: s.ne_zaman, isaret: false })))); }
    $('sunnet-diger').replaceChildren(el('summary', { textContent: T('Başka günlerin sünnetleri', 'Sunnahs for other days') }), ...kutu);
  }
  return { ac: () => ac(false), sayi: () => ({ bugun: yapilan().length, toplam: d.toplam }) };
}
