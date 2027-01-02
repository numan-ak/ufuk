// Kur'an bölümü. Arapça metin uygulamanın içindedir. Meal, tefsir ve kıraat açık kaynaklardan istenince alınır ve cihazda saklanır.
import { EN, YEREL, T } from './dil.js';
import { A } from './android.js';
import { SON_SAYFA, hatimKur, hatimDurum, hatimIsaretle, gunEkle, bul, parca } from './hatim.js';

const MEALLER = EN ? [
  ['english_saheeh', 'Saheeh International', '1.1.2'],
  ['english_rwwad', 'Rowwad Translation Center', '1.0.22'],
  ['english_hilali_khan', 'Hilali and Khan', '1.1.3']
] : [
  ['turkish_rwwad', 'Rowad Tercüme Merkezi', '1.0.4'],
  ['turkish_shaban', 'Şaban Piriş', '1.1.0'],
  ['turkish_shahin', 'Ali Özek ve diğerleri', '1.0.1']
];
const ACIK = 'https://quranenc.com/api/v1/translation/sura/';
const TEFSIR = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/';
// kimlik, ad, uzunluğu
// Android uygulamasında yalnızca Muhtasar: ötekilerin mağazada yayınlama izni belirsiz, onlara bağlantı verilir.
const TEFSIRLER = (EN ? [
  ['en-tafsir-al-mukhtasar', 'Al-Mukhtasar', 'short'], ['en-al-jalalayn', 'Al-Jalalayn', 'short'], ['en-tafisr-ibn-kathir', 'Ibn Kathir', 'long'], ['en-tafsir-maarif-ul-quran', 'Maarif-ul-Quran', 'long']
] : [['turkish-mokhtasar', 'Muhtasar', 'kısa'], ['turkish-tafsir-as-saadi-turkish', 'Sadi', 'uzun']]).slice(0, A ? 1 : 4);
// Okunuş: Türkçesi Türkçe harflerle, İngilizcesi Tanzil çevriyazısından
const OKUNUS = no => (EN ? `https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/${no}.json` : `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/tur-latinalphabet1/${no}.json`);
/** Türkçe metinde durak dışı okunuş ayraç içindedir, sade görünsün diye çıkarılır. */
export const okunusTr = s => s.replace(/\s*\([^)]*\)/g, '').replace(/´/g, '’').replace(/\s+([,.])/g, '$1').trim();
/** Tanzil yazımını okunur yapar: AAalameena → ’alameena, alrrahmani → ar-rahmani */
export const okunusEn = s => s.replace(/AA/g, '’').replace(/\b([Aa])l(sh|th|dh|[tdrzsnl])\2/g, '$1$2-$2');
const SES = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/';
const DEPO = 'ufuk-meal';

const rakam = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
async function sakla(url) {
  const c = 'caches' in window ? await caches.open(DEPO).catch(() => null) : null;
  const eski = await c?.match(url);
  if (eski) return eski.json();
  const r = await fetch(url, { signal: AbortSignal.timeout?.(20000) });
  if (!r.ok) throw new Error(r.status);
  const veri = await r.clone().json(); // bozuk cevap saklanmasın, yoksa o sure bir daha hiç açılmaz
  if (c) c.put(url, r).catch(() => {});
  return veri;
}
const sade = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f’'\s-]/g, '').replace(/ı/g, 'i');
/** Aranan sure adı: "Kehf suresi" ile "Surah Al-Kahf" yazan da bulsun. */
export const sureAdi = a => { const s = sade(a); return s.replace(/^surah|sure(si)?$/g, '') || s; };

// Cüz başlangıçları: sure, ayet
const CUZ = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];
const BOY = [-1, 4];

export function kuranKur({ $, el, oku, yaz, ileti, bugun, ramazan, durum, sustur = () => {} }) {
  const d = oku('kuran', { meal: 'turkish_rwwad', tefsir: '', okunus: false, mealli: null, zemin: 'gece', son: null, boy: 0, liste: 'sure', kayit: [], hatim: null });
  if (!MEALLER.some(m => m[0] === d.meal)) d.meal = MEALLER[0][0]; // dil değiştiyse o dilin ilk meali
  if (!TEFSIRLER.some(t => t[0] === d.tefsir)) d.tefsir = TEFSIRLER[0][0];
  d.mealli ??= d.bicim === 'ayet'; delete d.bicim;
  // Okunuş da meal de kapalıysa mushaf sayfası, biri açıksa ayet ayet görünüm
  const bicim = () => (d.okunus || d.mealli ? 'ayet' : 'sayfa');
  let liste = null, sayfalar = null, acik = null, metin = [], gozcu = null, calan = null, ayetNo = 0, sira = 0, geriVar = false, donuyor = false, arama = null;
  const ses = new Audio(), kok = $('kuran'), kutu = kok.querySelector('.kaydir');
  const kimlik = (no, n) => liste[no - 1][3] + n;
  const sayfaNo = i => sayfalar.findLastIndex(x => x <= i) + 1;
  const cuzNo = (no, n) => CUZ.findLastIndex(([a, b]) => a < no || (a === no && b <= n)) + 1;
  async function hazirla() {
    if (liste) return;
    const [l, s] = await Promise.all(['liste', 'sayfa'].map(async x => (await fetch(`kuran/${x}.json`)).json()));
    if (EN) { const e = await (await fetch('kuran/liste.en.json')).json(); l.forEach((x, i) => { x[0] = e[i][0]; x[4] = x[4] === 'Mekke' ? 'Makkah' : 'Madinah'; x[5] = e[i][1] === x[0] ? '' : e[i][1]; }); }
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
      $('kaldigin').replaceChildren(el('small', { textContent: T('Kaldığın yerden devam et', 'Continue where you left off') }), el('b', { textContent: T(`${liste[no - 1][0]}, ${n}. ayet`, `${liste[no - 1][0]} ${no}:${n}`) }), el('small', { textContent: EN ? `Page ${sayfaNo(i)}, juz ${cuzNo(no, n)}${h ? `. Khatm today: ${h.okunan} of ${h.hedef} pages` : ''}` : `Sayfa ${sayfaNo(i)}, ${cuzNo(no, n)}. cüz${h ? `. Hatimde bugün ${h.okunan} / ${h.hedef} sayfa` : ''}` }), el('i'));
      $('kaldigin').style.setProperty('--d', i / 6236);
    }
    const satir = (no, ad, alt, ar, f) => { const b = el('button', { type: 'button', className: no ? '' : 'metinli' }, el('i', { textContent: no }), el('span', {}, el('b', { textContent: ad }), el('small', { textContent: alt })), ar ? el('span', { className: 'sure-ar', lang: 'ar', textContent: ar }) : ''); b.onclick = f; return el('li', {}, b); };
    if (cuz) { $('sureler').replaceChildren(...CUZ.map(([no, n], i) => satir(i + 1, T(`${i + 1}. cüz`, `Juz ${i + 1}`), T(`${liste[no - 1][0]} ${n}. ayetten, sayfa ${sayfaNo(kimlik(no, n))}`, `From ${liste[no - 1][0]} ${no}:${n}, page ${sayfaNo(kimlik(no, n))}`), '', () => sureAc(no, n)))); return; }
    if (d.liste === 'hatim' && !a) { $('sureler').replaceChildren(); return; }
    if (d.liste === 'kayit' && !a) {
      $('sureler').replaceChildren(...(d.kayit.length ? d.kayit.map(([no, n]) => {
        const li = satir('', T(`${liste[no - 1][0]}, ${n}. ayet`, `${liste[no - 1][0]} ${no}:${n}`), T(`Sayfa ${sayfaNo(kimlik(no, n))}`, `Page ${sayfaNo(kimlik(no, n))}`), '', () => sureAc(no, n).then(() => ayetAc(n)));
        mealAl(no).then(r => { li.querySelector('small').textContent = r.find(x => +x.aya === n).translation; }).catch(() => {});
        return li;
      }) : [el('li', { className: 'bos', textContent: T('Kaydettiğin ayet yok. Okurken bir ayete dokun, sonra Kaydet’e bas.', 'No saved verses. Tap a verse while reading, then press Save.') })]));
      return;
    }
    const ad = sureAdi(a), sureler = liste.map((s, i) => ({ s, no: i + 1 })).filter(({ s, no }) => !a || (yer ? no === +yer[1] : sade(s[0]).includes(ad) || (s[5] && sade(s[5]).includes(ad))));
    const mealde = !yer && a.length >= 3;
    if (mealde && arama?.q === a && arama.meal === d.meal) { sonucYaz(satir, sureler); return; }
    $('sureler').replaceChildren(...(sureler.length ? sureler.map(({ s, no }) => satir(no, s[0], T(`${s[2]} ayet, ${s[4]}`, `${s[5] ? s[5] + ', ' : ''}${s[2]} verses`), s[1], () => sureAc(no, +$('sure-ara').dataset.ayet || 1)))
      : mealde ? [] : [el('li', { className: 'bos', textContent: T('Bu adla sure yok. Sure adı, 2:255 gibi bir yer ya da mealde geçen bir kelime yaz.', 'No surah with that name. Type a surah name, a place like 2:255, or a word from the translation.') })]));
    if (mealde) {
      const b = el('button', { type: 'button', className: 'dugme mealde', textContent: T(`Mealde “${a}” ara`, `Search “${a}” in the translation`) });
      b.onclick = () => mealdeAra(a, b); $('sureler').append(el('li', {}, b));
    }
  }

  /* Mealde arama: meal ilk aramada bir kez iner, sonra internetsiz de aranır. */
  async function mealdeAra(q, b) {
    const meal = d.meal, l = [], kuyruk = liste.map((_, i) => i + 1); let biten = 0;
    b.disabled = true; b.textContent = T('Aranıyor…', 'Searching…');
    const isci = async () => {
      for (let no; (no = kuyruk.shift());) {
        for (const x of await mealAl(no)) { const y = bul(x.translation, q); if (y) l.push({ no, n: +x.aya, t: x.translation, y }); }
        if (++biten % 6 === 0 && b.isConnected) b.textContent = T(`Meal hazırlanıyor, ${biten} / 114`, `Preparing the translation, ${biten} / 114`);
      }
    };
    try { await Promise.all(Array.from({ length: 6 }, isci)); } catch { kuyruk.length = 0; b.disabled = false; b.textContent = T(`Mealde “${q}” ara`, `Search “${q}” in the translation`); ileti(T('Meal indirilemedi. İnternetini kontrol edip yeniden dene.', 'Could not download the translation. Check your connection and try again.')); return; }
    l.sort((x, y) => x.no - y.no || x.n - y.n);
    arama = { q, meal, l };
    if ($('sure-ara').value.trim() === q) listeYaz();
  }
  function sonucYaz(satir, sureler) {
    const { l } = arama, COK = 150;
    $('sureler').replaceChildren(...sureler.map(({ s, no }) => satir(no, s[0], T(`${s[2]} ayet, ${s[4]}`, `${s[5] ? s[5] + ', ' : ''}${s[2]} verses`), s[1], () => sureAc(no))),
      el('li', { className: 'bos', textContent: l.length ? T(`${l.length} ayette geçiyor${l.length > COK ? `, ilk ${COK} tanesi aşağıda` : ''}.`, `Found in ${l.length} verses${l.length > COK ? `, the first ${COK} are below` : ''}.`) : T('Seçtiğin mealde bu kelime geçmiyor. Kökünü yazmayı dene, örneğin “sabret” yerine “sab”.', 'This word is not in the translation you chose. Try a shorter form of it.') }),
      ...l.slice(0, COK).map(({ no, n, t, y }) => {
        const li = satir('', T(`${liste[no - 1][0]}, ${n}. ayet`, `${liste[no - 1][0]} ${no}:${n}`), '', '', () => sureAc(no, n).then(() => ayetAc(n))), [o, k, s] = parca(t, y);
        li.querySelector('small').replaceChildren(o, el('mark', { textContent: k }), s);
        return li;
      }));
  }

  /* Hatim */
  const kalanGunler = () => { const r = ramazan(); return [[30, T('30 günde', 'In 30 days')], [60, T('60 günde', 'In 60 days')], [120, T('4 ayda', 'In 4 months')], [365, T('1 yılda', 'In 1 year')], [r.gun, r.ad]].filter(x => x[0] > 0); };
  function hatimYaz() {
    const h = d.hatim, k = $('hatim');
    if (!h?.bit) {
      const b = el('button', { type: 'button', className: 'hatim-bas' }, el('b', { textContent: h?.biten ? T('Yeni hatme başla', 'Start a new khatm') : T('Hatme başla', 'Start a khatm') }), el('small', { textContent: h?.biten ? T(`Tamamladığın hatim: ${h.biten}`, `Completed: ${h.biten}`) : T('Günde kaç sayfa okuyacağını Ufuk hesaplasın', 'Let Ufuk work out how many pages a day') }));
      b.onclick = hatimAyar; k.replaceChildren(b); return;
    }
    const s = hatimDurum(h, bugun()), oku_ = el('button', { type: 'button', className: 'yumusak', textContent: T(`${h.sayfa + 1}. sayfadan oku`, `Read from page ${h.sayfa + 1}`) }), ayar = el('button', { type: 'button', className: 'yumusak', textContent: T('Ayarla', 'Adjust') });
    oku_.onclick = () => sayfaAc(h.sayfa + 1); ayar.onclick = hatimAyar;
    k.replaceChildren(el('div', { className: 'hatim-ust' }, el('b', { textContent: T('Hatim', 'Khatm') }), el('span', { textContent: T(`${h.sayfa} / ${SON_SAYFA} sayfa`, `${h.sayfa} / ${SON_SAYFA} pages`) })),
      el('i', { style: `--d:${h.sayfa / SON_SAYFA}` }),
      el('p', { textContent: s.kalanGun < 1 ? T('Belirlediğin süre doldu. Ayarla’dan yeni bir süre seç.', 'The time you set has run out. Choose a new one in Adjust.') : EN ? (s.okunan >= s.hedef ? `Today’s ${s.hedef} pages are done. ${s.kalanGun > 1 ? `${s.kalanGun - 1} days to go.` : ''}` : `${s.hedef} pages today, ${s.okunan ? `${s.okunan} read` : 'not started yet'}. ${s.kalanGun > 1 ? `${s.kalanGun} days left.` : 'Last day.'}`) : s.okunan >= s.hedef ? `Bugünkü ${s.hedef} sayfa tamam. ${s.kalanGun > 1 ? `Bitmesine ${s.kalanGun - 1} gün var.` : ''}` : `Bugün ${s.hedef} sayfa, ${s.okunan ? `${s.okunan} tanesini okudun` : 'henüz başlamadın'}. ${s.kalanGun > 1 ? `Son ${s.kalanGun} gün.` : 'Son gün.'}` }),
      el('div', { className: 'yan' }, oku_, ayar));
  }
  function hatimAyar() {
    const h = d.hatim, suruyor = h?.bit && hatimDurum(h, bugun()).kalanGun > 0;
    $('hatim-sure').replaceChildren(...kalanGunler().map(([g, ad]) => el('option', { value: g, textContent: ad })), ...(suruyor ? [el('option', { value: 0, textContent: T('Süreyi değiştirme', 'Keep the same time') })] : []));
    $('hatim-sure').value = suruyor ? 0 : 30;
    $('hatim-sayfa').value = h?.sayfa || 0; $('hatim-birak').hidden = !h?.bit; $('hatim-kaydet').textContent = h?.bit ? T('Kaydet', 'Save') : T('Hatme başla', 'Start a khatm');
    hatimHesap(); $('d-hatim').showModal();
  }
  const okunanSayfa = () => Math.min(SON_SAYFA - 1, Math.max(0, Math.floor(+$('hatim-sayfa').value) || 0));
  function hatimHesap() {
    const g = +$('hatim-sure').value || hatimDurum(d.hatim, bugun()).kalanGun, bit = gunEkle(bugun(), g - 1);
    $('hatim-hesap').textContent = ((s, t) => T(`Günde ${s} sayfa. ${t} günü biter.`, `${s} pages a day. Ends on ${t}.`))(Math.ceil((SON_SAYFA - okunanSayfa()) / g), new Intl.DateTimeFormat(YEREL, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(bit)));
  }
  $('hatim-sure').onchange = hatimHesap; $('hatim-sayfa').oninput = hatimHesap;
  $('hatim-kaydet').onclick = () => {
    const g = +$('hatim-sure').value, s = okunanSayfa();
    if (g || s !== d.hatim.sayfa) d.hatim = hatimKur(s, g || hatimDurum(d.hatim, bugun()).kalanGun, bugun(), d.hatim?.biten);
    yaz('kuran', d); hatimYaz(); $('d-hatim').close(); navigator.storage?.persist?.();
  };
  $('hatim-birak').onclick = () => {
    if (!$('hatim-birak').dataset.emin) { $('hatim-birak').dataset.emin = 1; $('hatim-birak').textContent = T('Bırakmak için bir daha dokun', 'Tap again to stop'); return; }
    d.hatim = d.hatim.biten ? { biten: d.hatim.biten } : null; yaz('kuran', d); hatimYaz(); $('d-hatim').close();
  };
  $('d-hatim').addEventListener('close', () => { delete $('hatim-birak').dataset.emin; $('hatim-birak').textContent = T('Hatmi bırak', 'Stop the khatm'); });
  function sayfaAc(p) { const i = sayfalar[Math.min(p, SON_SAYFA) - 1], no = liste.findLastIndex(s => s[3] < i) + 1; return sureAc(no, i - liste[no - 1][3]); }
  /** Hatim sürerken okunan sayfanın sonuna konan işaret. */
  function sayfaSonu(p) {
    const b = el('button', { type: 'button', className: 'okudum' });
    b.dataset.sayfa = p; sonuYaz(b);
    b.onclick = () => {
      const h = d.hatim, once = h.sayfa;
      hatimDurum(h, bugun()); hatimIsaretle(h, p); navigator.vibrate?.(15);
      if (h.sayfa >= SON_SAYFA) { d.hatim = { biten: (h.biten || 0) + 1 }; ileti(T('Hatmin tamamlandı. Allah kabul etsin.', 'Your khatm is complete. May Allah accept it.'), 8000); kok.querySelectorAll('.okudum').forEach(x => x.remove()); }
      else {
        const s = hatimDurum(h, bugun());
        if (h.sayfa > once + 1) ileti(T(`${h.sayfa}. sayfaya kadar okundu sayıldı.`, `Counted as read up to page ${h.sayfa}.`));
        else if (h.sayfa > once && s.okunan === s.hedef) ileti(T('Bugünkü sayfaların tamam.', 'Today’s pages are done.'));
        kok.querySelectorAll('.okudum').forEach(sonuYaz);
      }
      yaz('kuran', d);
    };
    return b;
  }
  function sonuYaz(b) { const p = +b.dataset.sayfa, evet = p <= d.hatim.sayfa; b.setAttribute('aria-pressed', evet); b.textContent = evet ? T(`${p}. sayfa okundu`, `Page ${p} read`) : T(`${p}. sayfayı okudum`, `I read page ${p}`); }
  for (const b of $('kuran-sec').children) b.onclick = () => { d.liste = b.dataset.liste; yaz('kuran', d); listeYaz(); };
  // Sık okunanlar: ad, sure, ayet
  $('kisayol').replaceChildren(...[[T('Yâsîn', 'Ya-Sin'), 36], [T('Mülk', 'Al-Mulk'), 67], [T('Âyetel Kürsî', 'Ayat al-Kursi'), 2, 255], [T('Kehf', 'Al-Kahf'), 18], [T('Nebe', 'An-Naba'), 78], [T('İhlâs', 'Al-Ikhlas'), 112]].map(([ad, no, a]) => { const b = el('button', { type: 'button', className: 'yumusak', textContent: ad }); b.onclick = () => sureAc(no, a); return b; }));

  /* Okuma görünümü */
  function gorunum() {
    const o = $('okuma');
    kok.dataset.zemin = d.zemin; o.dataset.bicim = bicim(); o.style.setProperty('--boy', 1 + d.boy * .14);
    document.body.dataset.zemin = d.zemin;
    $('kucult').disabled = d.boy <= BOY[0]; $('buyut').disabled = d.boy >= BOY[1];
    for (const b of $('o-zemin').children) b.setAttribute('aria-pressed', b.dataset.d === d.zemin);
    for (const b of document.querySelectorAll('.goster button')) b.setAttribute('aria-pressed', b.dataset.d === 'mushaf' ? !d.okunus && !d.mealli : d[b.dataset.d]);
    $('meal-sec').value = d.meal; $('tefsir-sec').value = d.tefsir;
  }
  const yerinde = f => { const a = d.son && acik === d.son[0] ? d.son[1] : 1; f(); yaz('kuran', d); gorunum(); if (acik) kaydir(a); };
  for (const [id, k] of [['kucult', -1], ['buyut', 1]]) $(id).onclick = () => yerinde(() => { d.boy = Math.min(BOY[1], Math.max(BOY[0], d.boy + k)); });
  for (const b of $('o-zemin').children) b.onclick = () => { d.zemin = b.dataset.d; yaz('kuran', d); gorunum(); };
  for (const b of document.querySelectorAll('.goster button')) b.onclick = () => yerinde(() => {
    if (b.dataset.d === 'mushaf') d.okunus = d.mealli = false; else d[b.dataset.d] = !d[b.dataset.d];
    if (acik) govdeYaz();
  });
  const tefsirSec = () => TEFSIRLER.map(([id, ad, boy]) => el('option', { value: id, textContent: `${ad}, ${boy}` }));
  $('tefsir-sec').replaceChildren(...tefsirSec()); $('tefsir-sec').onchange = e => { d.tefsir = e.target.value; yaz('kuran', d); };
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
    if (bicim() === 'sayfa') {
      // Mushaf gibi kesintisiz metin, gerçek sayfa sınırlarında ince bir ayraçla.
      const parcalar = []; let p = null, sp = 0;
      metin.forEach((t, i) => {
        const n = i + 1, yeniSp = sayfaNo(ilk + n);
        if (yeniSp !== sp) { if (sp) parcalar.push(el('p', { className: 'sayfa-no', textContent: T(`Sayfa ${yeniSp}, ${cuzNo(no, n)}. cüz`, `Page ${yeniSp}, juz ${cuzNo(no, n)}`) })); p = el('p', { className: 'mushaf', lang: 'ar', dir: 'rtl' }); parcalar.push(p); sp = yeniSp; }
        const a = el('span', { id: 'a' + n, className: 'ay', tabIndex: 0 }, ...isaretli(t, n));
        a.setAttribute('role', 'button'); a.onclick = () => ayetAc(n); a.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ayetAc(n); } };
        p.append(a);
        if (biten(n)) parcalar.push(sayfaSonu(biten(n)));
      });
      $('ayetler').replaceChildren(...parcalar);
      $('meal-kaynak').textContent = T('Meal, tefsir ve dinlemek için ayete dokun.', 'Tap a verse for translation, tafsir and audio.');
    } else {
      $('ayetler').replaceChildren(...metin.flatMap((t, i) => {
        const n = i + 1, a = el('article', { id: 'a' + n, className: 'ay satirli' }), b = el('button', { type: 'button', className: 'yumusak', textContent: T('Tefsir ve dinle', 'Tafsir and audio') });
        b.onclick = () => ayetAc(n); b.setAttribute('aria-label', T(`${n}. ayetin tefsiri, dinleme`, `Tafsir and audio of verse ${n}`));
        a.append(el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl' }, ...isaretli(t, n)), ...(d.okunus ? [el('p', { className: 'okunus', lang: T('tr', 'ar-Latn') })] : []), ...(d.mealli ? [el('p', { className: 'meal' })] : []), el('div', { className: 'ay-alt' }, el('span', { textContent: `${no}:${n}` }), b));
        return biten(n) ? [a, sayfaSonu(biten(n))] : [a];
      }));
      mealYukle(no); okunusYukle(no);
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
    $('okuma-yer').textContent = T(`Sayfa ${sayfaNo(kimlik(acik, n))}, ${cuzNo(acik, n)}. cüz`, `Page ${sayfaNo(kimlik(acik, n))}, juz ${cuzNo(acik, n)}`);
    ilerleme.style.setProperty('--ilerle', n / metin.length); // bütün okuma kabına yazılırsa uzun surede her ayette binlerce öge yeniden hesaplanır
  }
  const ilerleme = $('okuma').querySelector('.okuma-ust i');
  function kaydir(n) { if (n > 1) $('a' + Math.min(n, metin.length)).scrollIntoView(); else kutu.scrollTop = 0; }
  /** Geç gelen meal satırları uzatırken okunan ayet ekranda olduğu yerde kalır. */
  function yerindeYaz(f) {
    const a = $('a' + (d.son?.[0] === acik ? Math.min(d.son[1], metin.length) : 1)), once = a.getBoundingClientRect().top;
    f(); kutu.scrollTop += a.getBoundingClientRect().top - once;
  }

  async function mealAl(no) { return (await sakla(ACIK + d.meal + '/' + no)).result; }
  const okunusAl = async no => { const r = await sakla(OKUNUS(no)); return EN ? r.verses.map(v => okunusEn(v.transliteration)) : r.chapter.map(v => okunusTr(v.text)); };
  async function okunusYukle(no) {
    if (!d.okunus) return;
    try {
      const l = await okunusAl(no);
      if (acik !== no) return;
      yerindeYaz(() => l.forEach((t, i) => $('a' + (i + 1))?.querySelector('.okunus')?.replaceChildren(t)));
      if (!d.mealli) $('meal-kaynak').textContent = T('Okunuş yardımcıdır, Arapça harflerin yerini tam tutmaz.', 'Transliteration is only a guide and cannot fully replace the Arabic letters.');
    } catch { if (acik === no) ileti(T('Okunuş yüklenemedi. İnternetini kontrol et.', 'Could not load the transliteration. Check your connection.')); }
  }
  async function mealYukle(no) {
    if (!d.mealli) return;
    const m = MEALLER.find(x => x[0] === d.meal), secili = d.meal;
    try {
      const r = await mealAl(no);
      if (acik !== no || d.meal !== secili || !d.mealli) return;
      yerindeYaz(() => { for (const x of r) $('a' + x.aya)?.querySelector('.meal')?.replaceChildren(x.translation, ...(x.footnotes ? [el('small', { textContent: x.footnotes })] : [])); });
      $('meal-kaynak').textContent = T(`Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`, `Translation: ${m[1]}, QuranEnc.com, version ${m[2]}.`);
    } catch {
      if (acik === no) ileti(T('Meal yüklenemedi. İnternetini kontrol et.', 'Could not load the translation. Check your connection.')), $('meal-kaynak').textContent = T('Meal yüklenemedi. İnternet gelince sureyi yeniden aç. Açtığın mealler sonra internetsiz de okunur.', 'Could not load the translation. Open the surah again when you are online. Translations you have opened can be read offline later.');
    }
  }

  async function sureAc(no, ayet = 1) {
    const bu = ++sira;
    let t;
    try { await hazirla(); t = await (await fetch(`kuran/${no}.json`)).json(); } catch { ileti(T('Sure yüklenemedi. İnternetini kontrol et.', 'Could not load the surah. Check your connection.')); return; }
    if (bu !== sira) return;
    sus(); acik = no; metin = t; d.son = [no, Math.min(ayet, t.length)]; yaz('kuran', d);
    const s = liste[no - 1];
    // Telefonun geri tuşu uygulamadan çıkmasın, sure listesine dönsün.
    if (!geriVar) { history.pushState({ okuma: true }, ''); geriVar = true; }
    $('kuran-liste').hidden = true; $('okuma').hidden = false; document.body.dataset.okuma = '';
    $('okuma-ad').textContent = s[0]; yerYaz(d.son[1]);
    $('sure-adi').textContent = T(`${s[0]} suresi`, `Surah ${s[0]}`); $('sure-bilgi').textContent = T(`${s[2]} ayet, ${s[4]} döneminde indi`, `${s[5] ? s[5] + '. ' : ''}${s[2]} verses, revealed in ${s[4]}`); $('sure-arapca').textContent = s[1];
    $('besmele').hidden = no === 1 || no === 9;
    $('onceki').hidden = no === 1; $('sonraki').hidden = no === 114;
    if (no > 1) $('onceki').textContent = liste[no - 2][0]; if (no < 114) $('sonraki').textContent = liste[no][0];
    gorunum(); govdeYaz(); kaydir(d.son[1]);
  }

  /* Ayet penceresi: meal, dinleme, tefsir */
  async function ayetAc(n) {
    const no = acik, s = liste[no - 1]; ayetNo = n;
    $('d-ayet-b').textContent = T(`${s[0]}, ${n}. ayet`, `${s[0]} ${no}:${n}`);
    $('ayet-metin').textContent = metin[n - 1];
    $('ayet-meal').textContent = T('Meal yükleniyor…', 'Loading translation…'); $('ayet-tefsir').hidden = true; $('ayet-tefsir-ac').hidden = false; $('ayet-kaynak').textContent = ''; $('ayet-durum').disabled = true; $('ayet-okunus').textContent = '';
    okunusAl(no).then(l => { if (ayetNo === n && acik === no) $('ayet-okunus').textContent = l[n - 1]; }).catch(() => {});
    $('ayet-once').disabled = n === 1; $('ayet-sonra').disabled = n === metin.length;
    isaret(false); kayitYaz();
    if (!$('d-ayet').open) $('d-ayet').showModal();
    $('d-ayet').scrollTop = 0;
    const m = MEALLER.find(x => x[0] === d.meal);
    try {
      const x = (await mealAl(no)).find(r => +r.aya === n);
      if (ayetNo !== n || acik !== no) return;
      $('ayet-meal').replaceChildren(x.translation, ...(x.footnotes ? [el('small', { textContent: x.footnotes })] : []));
      $('ayet-kaynak').textContent = T(`Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`, `Translation: ${m[1]}, QuranEnc.com, version ${m[2]}.`);
      $('ayet-durum').disabled = false;
      $('ayet-durum').onclick = () => durum({ ad: T('Ayet', 'Verse'), kart: { ar: metin[n - 1], metin: x.translation.replace(/\[\d+\]/g, '').trim(), kaynak: T(`${s[0]}, ${n}. ayet. Meal: ${m[1]}`, `${s[0]} ${no}:${n}. ${m[1]}`), yol: `a/${no}-${n}` } });
    } catch { if (ayetNo === n) $('ayet-meal').textContent = T('Meal yüklenemedi. İnternetini kontrol edip yeniden aç.', 'Could not load the translation. Check your connection and open it again.'); }
  }
  const kayitli = () => d.kayit.findIndex(([a, b]) => a === acik && b === ayetNo);
  function kayitYaz() { const evet = kayitli() >= 0; $('ayet-kaydet').setAttribute('aria-pressed', evet); $('ayet-kaydet').textContent = evet ? T('Kaydedildi', 'Saved') : T('Kaydet', 'Save'); }
  $('ayet-kaydet').onclick = () => { const i = kayitli(); i < 0 ? d.kayit.unshift([acik, ayetNo]) : d.kayit.splice(i, 1); yaz('kuran', d); kayitYaz(); };
  const gec = k => { const n = ayetNo + k; if (n >= 1 && n <= metin.length) { ayetAc(n); $('a' + n).scrollIntoView({ block: 'center' }); } };
  $('ayet-once').onclick = () => gec(-1); $('ayet-sonra').onclick = () => gec(1);
  $('ayet-dinle').onclick = () => (calan === ayetNo ? sus() : cal(ayetNo));
  $('ayet-tefsir-ac').onclick = () => {
    const no = acik, n = ayetNo, s = liste[no - 1], govde = el('div'), sec = el('select', {}, ...tefsirSec());
    sec.setAttribute('aria-label', T('Tefsir seç', 'Choose a tafsir')); sec.value = d.tefsir;
    $('ayet-tefsir-ac').hidden = true; $('ayet-tefsir').hidden = false;
    $('ayet-tefsir').replaceChildren(el('div', { className: 'h' }, el('span', { textContent: T('Tefsir', 'Tafsir') }), sec), govde, el('p', { className: 'kaynak' }, T('Daha genişi: ', 'Read more: '),
      EN ? el('a', { href: `https://quran.com/${no}:${n}/tafsirs/en-tafisr-ibn-kathir`, target: '_blank', rel: 'noopener', textContent: 'Quran.com' }) : el('a', { href: `https://kuran.diyanet.gov.tr/tefsir/${encodeURIComponent(s[0].replace(/ /g, '-'))}-suresi/${s[3] + n}/${n}-ayet-tefsiri`, target: '_blank', rel: 'noopener', textContent: 'Diyanet, Kur’an Yolu' })));
    async function yukle() {
      const t = d.tefsir; govde.replaceChildren(el('p', { textContent: T('Tefsir yükleniyor…', 'Loading tafsir…') }));
      try {
        const x = await sakla(`${TEFSIR}${t}/${no}/${n}.json`); if (t !== d.tefsir) return;
        const l = (x.text || '').split(/\n+/).map(p => p.trim()).filter(Boolean);
        govde.replaceChildren(...(l.length ? l : [T('Bu ayet için bu tefsirde açıklama yok.', 'This tafsir has no note on this verse.')]).map(p => el('p', { textContent: p })));
      } catch { if (t === d.tefsir) { govde.replaceChildren(el('p', { textContent: T('Tefsir yüklenemedi. İnternetini kontrol edip yeniden dene.', 'Could not load the tafsir. Check your connection and try again.') })); $('ayet-tefsir-ac').hidden = false; } }
    }
    sec.onchange = () => { d.tefsir = sec.value; yaz('kuran', d); gorunum(); yukle(); };
    yukle();
  };

  /* Kıraat */
  function isaret(kay = true) {
    kok.querySelectorAll('.ay.calan').forEach(x => x.classList.remove('calan'));
    $('calar').hidden = !calan; $('sure-dinle').hidden = !!calan;
    $('ayet-dinle').textContent = calan === ayetNo && calan ? T('Durdur', 'Stop') : T('Buradan dinle', 'Play from here');
    if (!calan) return;
    $('calar-ad').textContent = T(`${liste[acik - 1][0]}, ${calan}. ayet okunuyor`, `Playing ${liste[acik - 1][0]} ${acik}:${calan}`);
    const a = $('a' + calan); a?.classList.add('calan');
    if (kay && !$('d-ayet').open) a?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function sus() { ses.pause(); calan = null; isaret(); }
  async function cal(n) {
    if (!calan) sustur();
    calan = n; isaret();
    ses.src = `${SES}${kimlik(acik, n)}.mp3`;
    try { await ses.play(); } catch (e) { if (e.name !== 'AbortError' && calan === n) koptu(); }
  }
  function koptu() { sus(); ileti(T('Kıraat yüklenemedi. İnternetini kontrol et.', 'Could not load the recitation. Check your connection.')); }
  ses.onerror = () => { if (calan) koptu(); }; // ayetin ortasında internet giderse
  // Telefon (arama, başka uygulama, kilit ekranı) durdurduysa çubuk çalıyor gibi kalmasın.
  ses.onpause = () => { if (calan && ses.paused && !ses.ended) sus(); };
  ses.onended = () => { if (calan && calan < metin.length) cal(calan + 1); else sus(); };
  $('sure-dinle').onclick = () => cal(1); $('calar-dur').onclick = sus;
  $('calar-ad').onclick = () => { if (calan) $('a' + calan)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

  $('sure-ara').oninput = listeYaz;
  $('sure-ara').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('sureler').querySelector('button')?.click(); } };
  $('kaldigin').onclick = () => sureAc(...d.son);
  function listeyeDon() { sira++; sus(); acik = null; gozcu?.disconnect(); $('okuma').hidden = true; $('kuran-liste').hidden = false; delete document.body.dataset.okuma; listeYaz(); kutu.scrollTop = 0; }
  addEventListener('popstate', () => { donuyor = false; if (!geriVar) return; geriVar = false; for (const x of ['d-ayet', 'd-okuma', 'd-hatim']) $(x).close(); if (acik) listeyeDon(); });
  // Hızlı çift dokunuş iki kez geri gidip uygulamadan çıkarmasın.
  $('sureler-don').onclick = () => { if (!geriVar) listeyeDon(); else if (!donuyor) { donuyor = true; history.back(); } };
  $('onceki').onclick = () => sureAc(acik - 1); $('sonraki').onclick = () => sureAc(acik + 1);
  gorunum();
  return {
    ac() { if (acik) { document.body.dataset.okuma = ''; if (geriVar) history.replaceState({ okuma: true }, ''); } else listeYaz().catch(() => ileti(T('Sure listesi yüklenemedi.', 'Could not load the surah list.'))); },
    zeminSec(z) { d.zemin = z; yaz('kuran', d); gorunum(); }, sus, kapat() { sus(); delete document.body.dataset.okuma; }, sureAc, async ayetGoster(no, n) { await sureAc(no, n); if (acik === no) ayetAc(Math.min(n, metin.length)); }
  };
}
