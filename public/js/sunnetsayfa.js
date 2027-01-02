// Sünnet bölümü: günün akışı ve yapılan her sünnetle yaprak açan zeytin dalı.
import { YEREL, T } from './dil.js';
import { SUNNETLER, HER_AN, gunBilgisi, gununSunneti } from './sunnet.js';
import { saat, namazAni, gunBasi, GUN } from './vakit.js';
import { gunAdi } from './hatirlat.js';

const GRUP = { cuma: T('Cuma günü', 'Fridays'), oruc: T('Nafile oruçlar', 'Voluntary fasts'), ozel: T('Ramazan ve bayram', 'Ramadan and Eid'), gunluk: T('Her gün', 'Every day') };
const YAPRAK = '<svg class="yap" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C4 10 9.500 4.500 20 4c.3 10.500-5.500 15.700-13.500 14.500M5 20.500C7.500 14.500 11 11 15 9"/></svg>'.replace(/(\.\d)00/g, '$1');
const kimlik = s => s.id || 'h-' + (s.tr || s.ad);

/** O günün (imsaktan imsağa) penceresi olan sünnetleri, başlangıç sırasıyla. */
export function gununAkisi(yer, simdi) {
  const orta = gunBasi(namazAni(yer, simdi), yer.tz) + GUN / 2, g = [-2, -1, 0, 1, 2].map(k => gunBilgisi(yer, orta + k * GUN));
  const bas = g[2].v.imsak, son = g[3].v.imsak, l = [];
  for (const s of SUNNETLER) {
    for (const k of [1, 2, 3]) {
      if (s.gun && !s.gun(g[k], g[k + 1])) continue;
      const [a, b] = s.pencere(g[k], g[k - 1], g[k + 1]);
      if (b > bas && a < son) { l.push({ s, bas: Math.max(a, bas), bitis: b, dunden: a < bas }); break; }
    }
  }
  return l.sort((x, y) => x.bas - y.bas || x.bitis - y.bitis);
}

/* Dal: yerleri sabit on dört yaprak. */
const DAL = Array.from({ length: 14 }, (_, i) => {
  const t = .1 + i * .064, x = 14 + t * 330, y = 112 - 66 * Math.sin(t * 1.9) + 14 * t, ust = i % 2 === 0;
  return { x, y, aci: (ust ? -58 : 34) + t * 22, boy: 56 - 16 * t + (i * 7 % 6) };
});
function dalCiz(kutu, n, yeni) {
  let p = ''; for (let t = 0; t <= 1.001; t += .05) p += `${p ? 'L' : 'M'}${(14 + t * 330).toFixed(1)} ${(112 - 66 * Math.sin(t * 1.9) + 14 * t).toFixed(1)}`;
  const yaprak = b => `M0 0C${b * .25} ${-b * .2} ${b * .7} ${-b * .19} ${b} 0C${b * .7} ${b * .15} ${b * .25} ${b * .15} 0 0Z`;
  kutu.innerHTML = `<svg viewBox="6 0 352 128" role="img" aria-label="${T(`Zeytin dalı, ${n} yaprak`, `Olive branch, ${n} leaves`)}"><path class="dal" d="${p}"/>${DAL.map((d, i) => {
    const var_ = i < n, son = i === n - 1 && yeni;
    return `<g transform="translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) rotate(${d.aci.toFixed(0)})">${var_
      ? `<g class="${son ? 'acan' : ''}"><path class="yp${i % 3 ? '' : ' acik'}" d="${yaprak(d.boy)}"/><path class="damar" d="M2 0H${(d.boy * .8).toFixed(0)}"/></g>`
      : '<circle class="tomurcuk" cx="5" r="2.4"/>'}</g>${var_ && i % 5 === 4 ? `<g class="${son ? 'acan' : ''}"><path class="sap" d="M${d.x} ${d.y}q3 6 2 11"/><ellipse class="zeytin" cx="${d.x + 2}" cy="${d.y + 18}" rx="6" ry="8"/></g>` : ''}`;
  }).join('')}</svg>`;
}

export function sunnetKur({ $, el, oku, yaz, al, git, durum: durumYap, hatirlatici, hatirlaticiAcik }) {
  const d = oku('sunnet', { gunler: {} });
  let acikSatir = '';
  const bugun = () => gunAdi(namazAni(al().yer, Date.now()), al().yer.tz);
  const yapilan = () => d.gunler[bugun()] || [];
  function isaretle(id) {
    const l = new Set(yapilan()), evet = !l.has(id);
    evet ? l.add(id) : l.delete(id);
    d.gunler[bugun()] = [...l];
    for (const k of Object.keys(d.gunler).sort().slice(0, -30)) delete d.gunler[k];
    yaz('sunnet', d);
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

  function ac(yeni) {
    const { yer } = al(), simdi = Date.now(), akis = gununAkisi(yer, simdi), n = yapilan().length;
    const st = a => saat(a, yer.tz);
    const simdiki = akis.filter(x => x.bas <= simdi && simdi < x.bitis).sort((a, b) => (a.bitis - a.bas) - (b.bitis - b.bas)), sonra = akis.filter(x => x.bas > simdi), gecen = akis.filter(x => x.bitis <= simdi);
    dalCiz($('dal'), Math.min(14, n), yeni);
    const orta = gunBasi(namazAni(yer, simdi), yer.tz) + GUN / 2, gunler = [6, 5, 4, 3, 2, 1, 0].map(i => [orta - i * GUN, (d.gunler[gunAdi(orta - i * GUN, yer.tz)] || []).length]), hafta = gunler.reduce((a, g) => a + g[1], 0);
    // Son yedi gün: her gün bir daire, yaprak arttıkça dolar.
    $('dal-hafta').hidden = !hafta;
    $('dal-hafta').replaceChildren(...gunler.map(([g, k], i) => { const x = el('span', {}, el('i', { textContent: k || '' }), el('small', { textContent: new Intl.DateTimeFormat(YEREL, { timeZone: yer.tz, weekday: 'short' }).format(g) })); x.style.setProperty('--d', Math.min(1, k / 6)); if (i === 6) x.dataset.bugun = ''; return x; }));
    $('dal').parentElement.toggleAttribute('data-bos', !n);
    $('dal-yazi').textContent = n ? T(`Bugün ${n} yaprak`, `${n} ${n === 1 ? 'leaf' : 'leaves'} today`) : T('Dalın bugün boş', 'Your branch is bare today');
    $('dal-alt').textContent = n ? (hafta > n ? T(`Son yedi günde ${hafta}. Yalnızca sen görürsün.`, `${hafta} in the last seven days. Only you can see this.`) : T('Yaptığın her sünnet bir yaprak. Yalnızca sen görürsün.', 'Every sunnah you do is a leaf. Only you can see this.')) : T('Bir sünnet yap, yaprağına dokun. Az da olsa devamlısı makbul.', 'Do a sunnah and tap its leaf. Small but constant is best.');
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
  return { ac: () => ac(false), sayi: () => yapilan().length };
}
