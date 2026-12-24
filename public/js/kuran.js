// Kur'an bölümü. Arapça metin uygulamanın içindedir. Meal, tefsir ve kıraat açık kaynaklardan istenince alınır ve cihazda saklanır.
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

export function kuranKur({ $, el, oku, yaz, ileti }) {
  const d = oku('kuran', { meal: 'turkish_rwwad', bicim: 'sayfa', zemin: 'gece', son: null, boy: 0, liste: 'sure' });
  let liste = null, sayfalar = null, acik = null, metin = [], gozcu = null, calan = null, ayetNo = 0, sira = 0, geriVar = false;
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
    $('kaldigin').hidden = !d.son || !!a; $('kisayol').hidden = !!a; $('kuran-sec').hidden = !!a;
    for (const b of $('kuran-sec').children) b.setAttribute('aria-pressed', b.dataset.liste === d.liste);
    if (d.son) {
      const [no, n] = d.son, i = kimlik(no, n);
      $('kaldigin').replaceChildren(el('small', { textContent: 'Kaldığın yerden devam et' }), el('b', { textContent: `${liste[no - 1][0]}, ${n}. ayet` }), el('small', { textContent: `Sayfa ${sayfaNo(i)}, ${cuzNo(no, n)}. cüz` }), el('i'));
      $('kaldigin').style.setProperty('--d', i / 6236);
    }
    const satir = (no, ad, alt, ar, f) => { const b = el('button', { type: 'button' }, el('i', { textContent: no }), el('span', {}, el('b', { textContent: ad }), el('small', { textContent: alt })), ar ? el('span', { className: 'sure-ar', lang: 'ar', textContent: ar }) : ''); b.onclick = f; return el('li', {}, b); };
    if (cuz) { $('sureler').replaceChildren(...CUZ.map(([no, n], i) => satir(i + 1, `${i + 1}. cüz`, `${liste[no - 1][0]} ${n}. ayetten, sayfa ${sayfaNo(kimlik(no, n))}`, '', () => sureAc(no, n)))); return; }
    const bul = liste.map((s, i) => ({ s, no: i + 1 })).filter(({ s, no }) => !a || (yer ? no === +yer[1] : sade(s[0]).includes(sade(a))));
    $('sureler').replaceChildren(...(bul.length ? bul.map(({ s, no }) => satir(no, s[0], `${s[2]} ayet, ${s[4]}`, s[1], () => sureAc(no, +$('sure-ara').dataset.ayet || 1)))
      : [el('li', { className: 'bos', textContent: 'Bu adla sure yok. Sure adı ya da 2:255 gibi bir yer yaz.' })]));
  }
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
    const no = acik, s = liste[no - 1], ilk = s[3];
    if (d.bicim === 'sayfa') {
      // Mushaf gibi kesintisiz metin, gerçek sayfa sınırlarında ince bir ayraçla.
      const parcalar = []; let p = null, sp = 0;
      metin.forEach((t, i) => {
        const n = i + 1, yeniSp = sayfaNo(ilk + n);
        if (yeniSp !== sp) { if (sp) parcalar.push(el('p', { className: 'sayfa-no', textContent: `Sayfa ${yeniSp}, ${cuzNo(no, n)}. cüz` })); p = el('p', { className: 'mushaf', lang: 'ar', dir: 'rtl' }); parcalar.push(p); sp = yeniSp; }
        const a = el('span', { id: 'a' + n, className: 'ay', tabIndex: 0 }, ...isaretli(t, n));
        a.setAttribute('role', 'button'); a.onclick = () => ayetAc(n); a.onkeydown = e => { if (e.key === 'Enter') ayetAc(n); };
        p.append(a);
      });
      $('ayetler').replaceChildren(...parcalar);
      $('meal-kaynak').textContent = 'Meal, tefsir ve dinlemek için ayete dokun.';
    } else {
      $('ayetler').replaceChildren(...metin.map((t, i) => {
        const n = i + 1, a = el('article', { id: 'a' + n, className: 'ay satirli' }), b = el('button', { type: 'button', className: 'yumusak', textContent: 'Tefsir ve dinle' });
        b.onclick = () => ayetAc(n); b.setAttribute('aria-label', `${n}. ayetin tefsiri, dinleme`);
        a.append(el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl' }, ...isaretli(t, n)), el('p', { className: 'meal' }), el('div', { className: 'ay-alt' }, el('span', { textContent: `${no}:${n}` }), b));
        return a;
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
    $('ayet-meal').textContent = 'Meal yükleniyor…'; $('ayet-tefsir').hidden = true; $('ayet-tefsir-ac').hidden = false; $('ayet-kaynak').textContent = '';
    $('ayet-once').disabled = n === 1; $('ayet-sonra').disabled = n === metin.length;
    isaret(false);
    if (!$('d-ayet').open) $('d-ayet').showModal();
    $('d-ayet').scrollTop = 0;
    const m = MEALLER.find(x => x[0] === d.meal);
    try {
      const x = (await mealAl(no)).find(r => +r.aya === n);
      if (ayetNo !== n || acik !== no) return;
      $('ayet-meal').replaceChildren(x.translation, ...(x.footnotes ? [el('small', { textContent: x.footnotes })] : []));
      $('ayet-kaynak').textContent = `Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`;
    } catch { if (ayetNo === n) $('ayet-meal').textContent = 'Meal yüklenemedi. İnternetini kontrol edip yeniden aç.'; }
  }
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
  addEventListener('popstate', () => { if (!geriVar) return; geriVar = false; for (const x of ['d-ayet', 'd-okuma']) $(x).close(); if (acik) listeyeDon(); });
  $('sureler-don').onclick = () => (geriVar ? history.back() : listeyeDon());
  $('onceki').onclick = () => sureAc(acik - 1); $('sonraki').onclick = () => sureAc(acik + 1);
  gorunum();
  return {
    ac() { if (acik) document.body.dataset.okuma = ''; else listeYaz().catch(() => ileti('Sure listesi yüklenemedi.')); },
    kapat() { sus(); delete document.body.dataset.okuma; }, sureAc
  };
}
