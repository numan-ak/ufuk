// Kur'an bölümü. Arapça metin uygulamanın içindedir. Meal, tefsir ve kıraat açık kaynaklardan istenince alınır ve cihazda saklanır.
import { SON_SAYFA, hatimKur, hatimDurum, hatimIsaretle, gunEkle, bul, parca } from './hatim.js';

const MEALLER = [
  ['turkish_rwwad', 'Rowad Tercüme Merkezi', '1.0.4'],
  ['turkish_shaban', 'Şaban Pirinç', '1.1.0'],
  ['turkish_shahin', 'Ali Özek ve diğerleri', '1.0.1']
];
const ACIK = 'https://quranenc.com/api/v1/translation/sura/';
const TEFSIR = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/turkish-mokhtasar/';
const SES = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/';
const DEPO = 'ufuk-meal';

const rakam = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
async function sakla(url) {
  const c = 'caches' in window ? await caches.open(DEPO).catch(() => null) : null;
  const eski = await c?.match(url);
  if (eski) return eski.json();
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(r.status);
  if (c) c.put(url, r.clone()).catch(() => {});
  return r.json();
}
const sade = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f’'\s-]/g, '').replace(/ı/g, 'i');

// Cüz başlangıçları: sure, ayet
const CUZ = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];
const BOY = [-1, 4];

export function kuranKur({ $, el, oku, yaz, ileti, bugun, ramazan, durum }) {
  const d = oku('kuran', { meal: 'turkish_rwwad', bicim: 'sayfa', zemin: 'gece', son: null, boy: 0, liste: 'sure', kayit: [], hatim: null });
  let liste = null, sayfalar = null, acik = null, metin = [], gozcu = null, calan = null, ayetNo = 0, sira = 0, geriVar = false, arama = null;
  const ses = new Audio(), kok = $('kuran'), kutu = kok.querySelector('.kaydir');
  const kimlik = (no, n) => liste[no - 1][3] + n;
  const sayfaNo = i => sayfalar.findLastIndex(x => x <= i) + 1;
  const cuzNo = (no, n) => CUZ.findLastIndex(([a, b]) => a < no || (a === no && b <= n)) + 1;
  async function hazirla() {
    if (liste) return;
    const [l, s] = await Promise.all(['liste', 'sayfa'].map(async x => (await fetch(`kuran/${x}.json`)).json()));
    sayfalar = s; liste = l;
  }

  /* Liste */
  async function listeYaz() {
    await hazirla();
    const a = $('sure-ara').value.trim(), yer = a.match(/^(\d{1,3})(?:\s*[:/. ]\s*(\d{1,3}))?$/), cuz = d.liste === 'cuz' && !a;
    $('sure-ara').dataset.ayet = yer?.[2] || '';
    $('kaldigin').hidden = !d.son || !!a; $('kisayol').hidden = !!a; $('kuran-sec').hidden = !!a; $('hatim').hidden = !!a || d.liste !== 'hatim';
    hatimYaz();
    for (const b of $('kuran-sec').children) b.setAttribute('aria-pressed', b.dataset.liste === d.liste);
    if (d.son) {
      const [no, n] = d.son, i = kimlik(no, n), h = d.hatim?.bit && hatimDurum(d.hatim, bugun());
      $('kaldigin').replaceChildren(el('small', { textContent: 'Kaldığın yerden devam et' }), el('b', { textContent: `${liste[no - 1][0]}, ${n}. ayet` }), el('small', { textContent: `Sayfa ${sayfaNo(i)}, ${cuzNo(no, n)}. cüz${h ? `. Hatimde bugün ${h.okunan} / ${h.hedef} sayfa` : ''}` }), el('i'));
      $('kaldigin').style.setProperty('--d', i / 6236);
    }
    const satir = (no, ad, alt, ar, f) => { const b = el('button', { type: 'button', className: no ? '' : 'metinli' }, el('i', { textContent: no }), el('span', {}, el('b', { textContent: ad }), el('small', { textContent: alt })), ar ? el('span', { className: 'sure-ar', lang: 'ar', textContent: ar }) : ''); b.onclick = f; return el('li', {}, b); };
    if (cuz) { $('sureler').replaceChildren(...CUZ.map(([no, n], i) => satir(i + 1, `${i + 1}. cüz`, `${liste[no - 1][0]} ${n}. ayetten, sayfa ${sayfaNo(kimlik(no, n))}`, '', () => sureAc(no, n)))); return; }
    if (d.liste === 'hatim' && !a) { $('sureler').replaceChildren(); return; }
    if (d.liste === 'kayit' && !a) {
      $('sureler').replaceChildren(...(d.kayit.length ? d.kayit.map(([no, n]) => {
        const li = satir('', `${liste[no - 1][0]}, ${n}. ayet`, `Sayfa ${sayfaNo(kimlik(no, n))}`, '', () => sureAc(no, n).then(() => ayetAc(n)));
        mealAl(no).then(r => { li.querySelector('small').textContent = r.find(x => +x.aya === n).translation; }).catch(() => {});
        return li;
      }) : [el('li', { className: 'bos', textContent: 'Kaydettiğin ayet yok. Okurken bir ayete dokun, sonra Kaydet’e bas.' })]));
      return;
    }
    const sureler = liste.map((s, i) => ({ s, no: i + 1 })).filter(({ s, no }) => !a || (yer ? no === +yer[1] : sade(s[0]).includes(sade(a))));
    const mealde = !yer && a.length >= 3;
    if (mealde && arama?.q === a && arama.meal === d.meal) { sonucYaz(satir, sureler); return; }
    $('sureler').replaceChildren(...(sureler.length ? sureler.map(({ s, no }) => satir(no, s[0], `${s[2]} ayet, ${s[4]}`, s[1], () => sureAc(no, +$('sure-ara').dataset.ayet || 1)))
      : mealde ? [] : [el('li', { className: 'bos', textContent: 'Bu adla sure yok. Sure adı, 2:255 gibi bir yer ya da mealde geçen bir kelime yaz.' })]));
    if (mealde) {
      const b = el('button', { type: 'button', className: 'dugme mealde', textContent: `Mealde “${a}” ara` });
      b.onclick = () => mealdeAra(a, b); $('sureler').append(el('li', {}, b));
    }
  }

  /* Mealde arama: meal ilk aramada bir kez iner, sonra internetsiz de aranır. */
  async function mealdeAra(q, b) {
    const meal = d.meal, l = [], kuyruk = liste.map((_, i) => i + 1); let biten = 0;
    b.disabled = true; b.textContent = 'Aranıyor…';
    const isci = async () => {
      for (let no; (no = kuyruk.shift());) {
        for (const x of await mealAl(no)) { const y = bul(x.translation, q); if (y) l.push({ no, n: +x.aya, t: x.translation, y }); }
        if (++biten % 6 === 0 && b.isConnected) b.textContent = `Meal hazırlanıyor, ${biten} / 114`;
      }
    };
    try { await Promise.all(Array.from({ length: 6 }, isci)); } catch { kuyruk.length = 0; b.disabled = false; b.textContent = `Mealde “${q}” ara`; ileti('Meal indirilemedi. İnternetini kontrol edip yeniden dene.'); return; }
    l.sort((x, y) => x.no - y.no || x.n - y.n);
    arama = { q, meal, l };
    if ($('sure-ara').value.trim() === q) listeYaz();
  }
  function sonucYaz(satir, sureler) {
    const { l } = arama, EN = 150;
    $('sureler').replaceChildren(...sureler.map(({ s, no }) => satir(no, s[0], `${s[2]} ayet, ${s[4]}`, s[1], () => sureAc(no))),
      el('li', { className: 'bos', textContent: l.length ? `${l.length} ayette geçiyor${l.length > EN ? `, ilk ${EN} tanesi aşağıda` : ''}.` : 'Seçtiğin mealde bu kelime geçmiyor. Kökünü yazmayı dene, örneğin “sabret” yerine “sab”.' }),
      ...l.slice(0, EN).map(({ no, n, t, y }) => {
        const li = satir('', `${liste[no - 1][0]}, ${n}. ayet`, '', '', () => sureAc(no, n).then(() => ayetAc(n))), [o, k, s] = parca(t, y);
        li.querySelector('small').replaceChildren(o, el('mark', { textContent: k }), s);
        return li;
      }));
  }

  /* Hatim */
  const kalanGunler = () => { const r = ramazan(); return [[30, '30 günde'], [60, '60 günde'], [120, '4 ayda'], [365, '1 yılda'], [r.gun, r.ad]].filter(x => x[0] > 0); };
  function hatimYaz() {
    const h = d.hatim, k = $('hatim');
    if (!h?.bit) {
      const b = el('button', { type: 'button', className: 'hatim-bas' }, el('b', { textContent: h?.biten ? 'Yeni hatme başla' : 'Hatme başla' }), el('small', { textContent: h?.biten ? `Tamamladığın hatim: ${h.biten}` : 'Günde kaç sayfa okuyacağını Ufuk hesaplasın' }));
      b.onclick = hatimAyar; k.replaceChildren(b); return;
    }
    const s = hatimDurum(h, bugun()), oku_ = el('button', { type: 'button', className: 'yumusak', textContent: `${h.sayfa + 1}. sayfadan oku` }), ayar = el('button', { type: 'button', className: 'yumusak', textContent: 'Ayarla' });
    oku_.onclick = () => sayfaAc(h.sayfa + 1); ayar.onclick = hatimAyar;
    k.replaceChildren(el('div', { className: 'hatim-ust' }, el('b', { textContent: 'Hatim' }), el('span', { textContent: `${h.sayfa} / ${SON_SAYFA} sayfa` })),
      el('i', { style: `--d:${h.sayfa / SON_SAYFA}` }),
      el('p', { textContent: s.kalanGun < 1 ? 'Belirlediğin süre doldu. Ayarla’dan yeni bir süre seç.' : s.okunan >= s.hedef ? `Bugünkü ${s.hedef} sayfa tamam. ${s.kalanGun > 1 ? `Bitmesine ${s.kalanGun - 1} gün var.` : ''}` : `Bugün ${s.hedef} sayfa, ${s.okunan ? `${s.okunan} tanesini okudun` : 'henüz başlamadın'}. ${s.kalanGun > 1 ? `Son ${s.kalanGun} gün.` : 'Son gün.'}` }),
      el('div', { className: 'yan' }, oku_, ayar));
  }
  function hatimAyar() {
    const h = d.hatim;
    $('hatim-sure').replaceChildren(...kalanGunler().map(([g, ad]) => el('option', { value: g, textContent: ad })), ...(h?.bit ? [el('option', { value: 0, textContent: 'Süreyi değiştirme' })] : []));
    $('hatim-sure').value = h?.bit && hatimDurum(h, bugun()).kalanGun > 0 ? 0 : 30;
    $('hatim-sayfa').value = h?.sayfa || 0; $('hatim-birak').hidden = !h?.bit; $('hatim-kaydet').textContent = h?.bit ? 'Kaydet' : 'Hatme başla';
    hatimHesap(); $('d-hatim').showModal();
  }
  const okunanSayfa = () => Math.min(SON_SAYFA - 1, Math.max(0, Math.floor(+$('hatim-sayfa').value) || 0));
  function hatimHesap() {
    const g = +$('hatim-sure').value || hatimDurum(d.hatim, bugun()).kalanGun, bit = gunEkle(bugun(), g - 1);
    $('hatim-hesap').textContent = `Günde ${Math.ceil((SON_SAYFA - okunanSayfa()) / g)} sayfa. ${new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(bit))} günü biter.`;
  }
  $('hatim-sure').onchange = hatimHesap; $('hatim-sayfa').oninput = hatimHesap;
  $('hatim-kaydet').onclick = () => {
    const g = +$('hatim-sure').value, s = okunanSayfa();
    if (g || s !== d.hatim.sayfa) d.hatim = hatimKur(s, g || hatimDurum(d.hatim, bugun()).kalanGun, bugun(), d.hatim?.biten);
    yaz('kuran', d); hatimYaz(); $('d-hatim').close(); navigator.storage?.persist?.();
  };
  $('hatim-birak').onclick = () => {
    if (!$('hatim-birak').dataset.emin) { $('hatim-birak').dataset.emin = 1; $('hatim-birak').textContent = 'Bırakmak için bir daha dokun'; return; }
    d.hatim = d.hatim.biten ? { biten: d.hatim.biten } : null; yaz('kuran', d); hatimYaz(); $('d-hatim').close();
  };
  $('d-hatim').addEventListener('close', () => { delete $('hatim-birak').dataset.emin; $('hatim-birak').textContent = 'Hatmi bırak'; });
  function sayfaAc(p) { const i = sayfalar[Math.min(p, SON_SAYFA) - 1], no = liste.findLastIndex(s => s[3] < i) + 1; return sureAc(no, i - liste[no - 1][3]); }
  /** Hatim sürerken okunan sayfanın sonuna konan işaret. */
  function sayfaSonu(p) {
    const b = el('button', { type: 'button', className: 'okudum' });
    b.dataset.sayfa = p; sonuYaz(b);
    b.onclick = () => {
      const h = d.hatim, once = h.sayfa;
      hatimDurum(h, bugun()); hatimIsaretle(h, p); navigator.vibrate?.(15);
      if (h.sayfa >= SON_SAYFA) { d.hatim = { biten: (h.biten || 0) + 1 }; ileti('Hatmin tamamlandı. Allah kabul etsin.', 8000); kok.querySelectorAll('.okudum').forEach(x => x.remove()); }
      else {
        const s = hatimDurum(h, bugun());
        if (h.sayfa > once + 1) ileti(`${h.sayfa}. sayfaya kadar okundu sayıldı.`);
        else if (h.sayfa > once && s.okunan === s.hedef) ileti('Bugünkü sayfaların tamam.');
        kok.querySelectorAll('.okudum').forEach(sonuYaz);
      }
      yaz('kuran', d);
    };
    return b;
  }
  function sonuYaz(b) { const p = +b.dataset.sayfa, evet = p <= d.hatim.sayfa; b.setAttribute('aria-pressed', evet); b.textContent = evet ? `${p}. sayfa okundu` : `${p}. sayfayı okudum`; }
  for (const b of $('kuran-sec').children) b.onclick = () => { d.liste = b.dataset.liste; yaz('kuran', d); listeYaz(); };
  // Sık okunanlar: ad, sure, ayet
  $('kisayol').replaceChildren(...[['Yâsîn', 36], ['Mülk', 67], ['Âyetel Kürsî', 2, 255], ['Kehf', 18], ['Nebe', 78], ['İhlâs', 112]].map(([ad, no, a]) => { const b = el('button', { type: 'button', className: 'yumusak', textContent: ad }); b.onclick = () => sureAc(no, a); return b; }));

  /* Okuma görünümü */
  function gorunum() {
    const o = $('okuma');
    kok.dataset.zemin = d.zemin; o.dataset.bicim = d.bicim; o.style.setProperty('--boy', 1 + d.boy * .14);
    document.body.dataset.zemin = d.zemin;
    $('kucult').disabled = d.boy <= BOY[0]; $('buyut').disabled = d.boy >= BOY[1];
    for (const [id, ad] of [['o-bicim', 'bicim'], ['o-zemin', 'zemin']]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.d === d[ad]);
    $('meal-sec').value = d.meal;
  }
  const yerinde = f => { const a = d.son && acik === d.son[0] ? d.son[1] : 1; f(); yaz('kuran', d); gorunum(); if (acik) kaydir(a); };
  for (const [id, k] of [['kucult', -1], ['buyut', 1]]) $(id).onclick = () => yerinde(() => { d.boy = Math.min(BOY[1], Math.max(BOY[0], d.boy + k)); });
  for (const b of $('o-zemin').children) b.onclick = () => { d.zemin = b.dataset.d; yaz('kuran', d); gorunum(); };
  for (const b of $('o-bicim').children) b.onclick = () => { if (d.bicim !== b.dataset.d) yerinde(() => { d.bicim = b.dataset.d; if (acik) govdeYaz(); }); };
  $('okuma-ayar').onclick = () => $('d-okuma').showModal();
  const sec = $('meal-sec');
  sec.replaceChildren(...MEALLER.map(m => el('option', { value: m[0], textContent: m[1] })));
  sec.onchange = () => { d.meal = sec.value; yaz('kuran', d); kok.querySelectorAll('.meal').forEach(k => k.replaceChildren()); if (acik) mealYukle(acik); };

  const isaretli = (t, n) => [t + ' ', el('span', { className: 'ayet-no', textContent: `﴿${rakam(n)}﴾` }), ' '];
  function govdeYaz() {
    gozcu?.disconnect();
    const no = acik, s = liste[no - 1], ilk = s[3], hatim = !!d.hatim?.bit;
    // Bu ayetle biten sayfa varsa numarası
    const biten = n => { const p = sayfaNo(ilk + n); return hatim && (ilk + n === 6236 || sayfaNo(ilk + n + 1) !== p) ? p : 0; };
    if (d.bicim === 'sayfa') {
      // Mushaf gibi kesintisiz metin, gerçek sayfa sınırlarında ince bir ayraçla.
      const parcalar = []; let p = null, sp = 0;
      metin.forEach((t, i) => {
        const n = i + 1, yeniSp = sayfaNo(ilk + n);
        if (yeniSp !== sp) { if (sp) parcalar.push(el('p', { className: 'sayfa-no', textContent: `Sayfa ${yeniSp}, ${cuzNo(no, n)}. cüz` })); p = el('p', { className: 'mushaf', lang: 'ar', dir: 'rtl' }); parcalar.push(p); sp = yeniSp; }
        const a = el('span', { id: 'a' + n, className: 'ay', tabIndex: 0 }, ...isaretli(t, n));
        a.setAttribute('role', 'button'); a.onclick = () => ayetAc(n); a.onkeydown = e => { if (e.key === 'Enter') ayetAc(n); };
        p.append(a);
        if (biten(n)) parcalar.push(sayfaSonu(biten(n)));
      });
      $('ayetler').replaceChildren(...parcalar);
      $('meal-kaynak').textContent = 'Meal, tefsir ve dinlemek için ayete dokun.';
    } else {
      $('ayetler').replaceChildren(...metin.flatMap((t, i) => {
        const n = i + 1, a = el('article', { id: 'a' + n, className: 'ay satirli' }), b = el('button', { type: 'button', className: 'yumusak', textContent: 'Tefsir ve dinle' });
        b.onclick = () => ayetAc(n); b.setAttribute('aria-label', `${n}. ayetin tefsiri, dinleme`);
        a.append(el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl' }, ...isaretli(t, n)), el('p', { className: 'meal' }), el('div', { className: 'ay-alt' }, el('span', { textContent: `${no}:${n}` }), b));
        return biten(n) ? [a, sayfaSonu(biten(n))] : [a];
      }));
      mealYukle(no);
    }
    isaret(false);
    gozcu = new IntersectionObserver(l => {
      const g = l.filter(x => x.isIntersecting).map(x => +x.target.id.slice(1));
      if (!g.length) return;
      const n = Math.min(...g); d.son = [no, n]; yaz('kuran', d);
      yerYaz(n);
    }, { root: kutu, rootMargin: '-72px 0px -55% 0px' });
    kok.querySelectorAll('.ay').forEach(a => gozcu.observe(a));
  }
  function yerYaz(n) {
    $('okuma-yer').textContent = `Sayfa ${sayfaNo(kimlik(acik, n))}, ${cuzNo(acik, n)}. cüz`;
    $('okuma').style.setProperty('--ilerle', n / metin.length);
  }
  function kaydir(n) { if (n > 1) $('a' + Math.min(n, metin.length)).scrollIntoView(); else kutu.scrollTop = 0; }

  async function mealAl(no) { return (await sakla(ACIK + d.meal + '/' + no)).result; }
  async function mealYukle(no) {
    if (d.bicim !== 'ayet') return;
    const m = MEALLER.find(x => x[0] === d.meal), secili = d.meal, yer = d.son?.[0] === no ? d.son[1] : 1;
    try {
      const r = await mealAl(no);
      if (acik !== no || d.meal !== secili || d.bicim !== 'ayet') return;
      for (const x of r) kok.querySelector(`#a${x.aya} .meal`)?.replaceChildren(x.translation, ...(x.footnotes ? [el('small', { textContent: x.footnotes })] : []));
      $('meal-kaynak').textContent = `Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`;
      kaydir(yer);
    } catch {
      if (acik === no) $('meal-kaynak').textContent = 'Meal yüklenemedi. İnternet gelince sureyi yeniden aç. Açtığın mealler sonra internetsiz de okunur.';
    }
  }

  async function sureAc(no, ayet = 1) {
    const bu = ++sira;
    let t;
    try { await hazirla(); t = await (await fetch(`kuran/${no}.json`)).json(); } catch { ileti('Sure yüklenemedi. İnternetini kontrol et.'); return; }
    if (bu !== sira) return;
    sus(); acik = no; metin = t; d.son = [no, Math.min(ayet, t.length)]; yaz('kuran', d);
    const s = liste[no - 1];
    // Telefonun geri tuşu uygulamadan çıkmasın, sure listesine dönsün.
    if (!geriVar) { history.pushState({ okuma: true }, ''); geriVar = true; }
    $('kuran-liste').hidden = true; $('okuma').hidden = false; document.body.dataset.okuma = '';
    $('okuma-ad').textContent = s[0]; yerYaz(d.son[1]);
    $('sure-adi').textContent = `${s[0]} suresi`; $('sure-bilgi').textContent = `${s[2]} ayet, ${s[4]} döneminde indi`; $('sure-arapca').textContent = s[1];
    $('besmele').hidden = no === 1 || no === 9;
    $('onceki').hidden = no === 1; $('sonraki').hidden = no === 114;
    if (no > 1) $('onceki').textContent = liste[no - 2][0]; if (no < 114) $('sonraki').textContent = liste[no][0];
    gorunum(); govdeYaz(); kaydir(d.son[1]);
  }

  /* Ayet penceresi: meal, dinleme, tefsir */
  async function ayetAc(n) {
    const no = acik, s = liste[no - 1]; ayetNo = n;
    $('d-ayet-b').textContent = `${s[0]}, ${n}. ayet`;
    $('ayet-metin').textContent = metin[n - 1];
    $('ayet-meal').textContent = 'Meal yükleniyor…'; $('ayet-tefsir').hidden = true; $('ayet-tefsir-ac').hidden = false; $('ayet-kaynak').textContent = ''; $('ayet-durum').disabled = true;
    $('ayet-once').disabled = n === 1; $('ayet-sonra').disabled = n === metin.length;
    isaret(false); kayitYaz();
    if (!$('d-ayet').open) $('d-ayet').showModal();
    $('d-ayet').scrollTop = 0;
    const m = MEALLER.find(x => x[0] === d.meal);
    try {
      const x = (await mealAl(no)).find(r => +r.aya === n);
      if (ayetNo !== n || acik !== no) return;
      $('ayet-meal').replaceChildren(x.translation, ...(x.footnotes ? [el('small', { textContent: x.footnotes })] : []));
      $('ayet-kaynak').textContent = `Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`;
      $('ayet-durum').disabled = false;
      $('ayet-durum').onclick = () => durum({ ad: 'Ayet', kart: { ar: metin[n - 1], metin: x.translation.replace(/\[\d+\]/g, '').trim(), kaynak: `${s[0]}, ${n}. ayet. Meal: ${m[1]}`, yol: `a/${no}-${n}` } });
    } catch { if (ayetNo === n) $('ayet-meal').textContent = 'Meal yüklenemedi. İnternetini kontrol edip yeniden aç.'; }
  }
  const kayitli = () => d.kayit.findIndex(([a, b]) => a === acik && b === ayetNo);
  function kayitYaz() { const evet = kayitli() >= 0; $('ayet-kaydet').setAttribute('aria-pressed', evet); $('ayet-kaydet').textContent = evet ? 'Kaydedildi' : 'Kaydet'; }
  $('ayet-kaydet').onclick = () => { const i = kayitli(); i < 0 ? d.kayit.unshift([acik, ayetNo]) : d.kayit.splice(i, 1); yaz('kuran', d); kayitYaz(); };
  const gec = k => { const n = ayetNo + k; if (n >= 1 && n <= metin.length) { ayetAc(n); $('a' + n).scrollIntoView({ block: 'center' }); } };
  $('ayet-once').onclick = () => gec(-1); $('ayet-sonra').onclick = () => gec(1);
  $('ayet-dinle').onclick = () => (calan === ayetNo ? sus() : cal(ayetNo));
  $('ayet-tefsir-ac').onclick = async () => {
    const no = acik, n = ayetNo, s = liste[no - 1], yaziK = el('p', { textContent: 'Tefsir yükleniyor…' });
    $('ayet-tefsir-ac').hidden = true; $('ayet-tefsir').hidden = false;
    $('ayet-tefsir').replaceChildren(yaziK, el('p', { className: 'kaynak' }, 'Muhtasar tefsir. Daha genişi: ',
      el('a', { href: `https://kuran.diyanet.gov.tr/tefsir/${encodeURIComponent(s[0].replace(/ /g, '-'))}-suresi/${s[3] + n}/${n}-ayet-tefsiri`, target: '_blank', rel: 'noopener', textContent: 'Diyanet, Kur’an Yolu' })));
    try {
      const l = await sakla(`${TEFSIR}${no}.json`), t = (Array.isArray(l) ? l : l.ayahs || []).find(x => x.ayah === n);
      yaziK.textContent = t?.text || 'Bu ayet için kısa tefsir yok.';
    } catch { yaziK.textContent = 'Tefsir yüklenemedi. İnternetini kontrol edip yeniden dene.'; $('ayet-tefsir-ac').hidden = false; }
  };

  /* Kıraat */
  function isaret(kay = true) {
    kok.querySelectorAll('.ay.calan').forEach(x => x.classList.remove('calan'));
    $('calar').hidden = !calan; $('sure-dinle').hidden = !!calan;
    $('ayet-dinle').textContent = calan === ayetNo && calan ? 'Durdur' : 'Buradan dinle';
    if (!calan) return;
    $('calar-ad').textContent = `${liste[acik - 1][0]}, ${calan}. ayet okunuyor`;
    const a = $('a' + calan); a?.classList.add('calan');
    if (kay && !$('d-ayet').open) a?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function sus() { ses.pause(); calan = null; isaret(); }
  async function cal(n) {
    calan = n; isaret();
    ses.src = `${SES}${kimlik(acik, n)}.mp3`;
    try { await ses.play(); } catch (e) { if (e.name !== 'AbortError') { sus(); ileti('Kıraat yüklenemedi. İnternetini kontrol et.'); } }
  }
  ses.onended = () => { if (calan && calan < metin.length) cal(calan + 1); else sus(); };
  $('sure-dinle').onclick = () => cal(1); $('calar-dur').onclick = sus;
  $('calar-ad').onclick = () => { if (calan) $('a' + calan)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

  $('sure-ara').oninput = listeYaz;
  $('sure-ara').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('sureler').querySelector('button')?.click(); } };
  $('kaldigin').onclick = () => sureAc(...d.son);
  function listeyeDon() { sira++; sus(); acik = null; gozcu?.disconnect(); $('okuma').hidden = true; $('kuran-liste').hidden = false; delete document.body.dataset.okuma; listeYaz(); kutu.scrollTop = 0; }
  addEventListener('popstate', () => { if (!geriVar) return; geriVar = false; for (const x of ['d-ayet', 'd-okuma', 'd-hatim']) $(x).close(); if (acik) listeyeDon(); });
  $('sureler-don').onclick = () => (geriVar ? history.back() : listeyeDon());
  $('onceki').onclick = () => sureAc(acik - 1); $('sonraki').onclick = () => sureAc(acik + 1);
  gorunum();
  return {
    ac() { if (acik) document.body.dataset.okuma = ''; else listeYaz().catch(() => ileti('Sure listesi yüklenemedi.')); },
    sus, kapat() { sus(); delete document.body.dataset.okuma; }, sureAc, async ayetGoster(no, n) { await sureAc(no, n); if (acik === no) ayetAc(Math.min(n, metin.length)); }
  };
}
