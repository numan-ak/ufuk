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

export function kuranKur({ $, el, oku, yaz, ileti }) {
  const d = oku('kuran', { meal: 'turkish_rwwad', goster: true, son: null, boy: 0 });
  let liste = null, acik = null, gozcu = null, calan = null;
  const ses = new Audio();
  const kok = $('kuran');

  async function listeYaz() {
    liste ||= await (await fetch('kuran/liste.json')).json();
    const a = $('sure-ara').value.trim(), yer = a.match(/^(\d{1,3})(?:\s*[:/. ]\s*(\d{1,3}))?$/);
    const bul = liste.map((s, i) => ({ s, no: i + 1 })).filter(({ s, no }) => !a || (yer ? no === +yer[1] : sade(s[0]).includes(sade(a))));
    $('sure-ara').dataset.ayet = yer?.[2] || '';
    $('kaldigin').hidden = !d.son || !!a; $('kisayol').hidden = !!a;
    if (d.son) $('kaldigin').replaceChildren(el('small', { textContent: 'Kaldığın yer' }), el('b', { textContent: `${liste[d.son[0] - 1][0]}, ${d.son[1]}. ayet` }));
    $('sureler').replaceChildren(...(bul.length ? bul.map(({ s, no }) => {
      const b = el('button', { type: 'button' }, el('i', { textContent: no }), el('span', {}, el('b', { textContent: s[0] }), el('small', { textContent: `${s[2]} ayet, ${s[4]}` })), el('span', { className: 'sure-ar', lang: 'ar', textContent: s[1] }));
      b.onclick = () => sureAc(no, +$('sure-ara').dataset.ayet || 1);
      return el('li', {}, b);
    }) : [el('li', { className: 'bos', textContent: 'Bu adla sure yok. Sure adı ya da 2:255 gibi bir yer yaz.' })]));
  }

  // Sık okunanlar: ad, sure, ayet
  $('kisayol').replaceChildren(...[['Yâsîn', 36], ['Mülk', 67], ['Âyetel Kürsî', 2, 255], ['Kehf', 18], ['Nebe', 78], ['İhlâs', 112]].map(([ad, no, a]) => { const b = el('button', { type: 'button', textContent: ad }); b.onclick = () => sureAc(no, a); return b; }));
  function boyUygula() { $('okuma').style.setProperty('--boy', 1 + d.boy * .14); $('kucult').disabled = d.boy <= -1; $('buyut').disabled = d.boy >= 4; }
  for (const [id, k] of [['kucult', -1], ['buyut', 1]]) $(id).onclick = () => { const a = d.son && acik === d.son[0] && $('a' + d.son[1]); d.boy = Math.min(4, Math.max(-1, d.boy + k)); yaz('kuran', d); boyUygula(); a?.scrollIntoView(); };
  boyUygula();

  async function mealYukle(no) {
    const kutular = kok.querySelectorAll('.meal'), secili = d.meal;
    if (!d.goster) { kutular.forEach(k => { k.hidden = true; }); $('meal-kaynak').textContent = ''; return; }
    kutular.forEach(k => { k.hidden = false; });
    const m = MEALLER.find(x => x[0] === secili);
    try {
      const { result } = await sakla(ACIK + secili + '/' + no);
      if (acik !== no || d.meal !== secili) return;
      for (const r of result) {
        const k = kok.querySelector(`#a${r.aya} .meal`);
        if (k) k.replaceChildren(r.translation, ...(r.footnotes ? [el('small', { textContent: r.footnotes })] : []));
      }
      $('meal-kaynak').textContent = `Meal: ${m[1]}, QuranEnc.com, sürüm ${m[2]}.`;
    } catch {
      if (acik === no) $('meal-kaynak').textContent = 'Meal yüklenemedi. İnternet gelince sureyi yeniden aç. Açtığın mealler sonra internetsiz de okunur.';
    }
  }

  async function sureAc(no, ayet = 1) {
    liste ||= await (await fetch('kuran/liste.json')).json();
    let metin;
    try { metin = await (await fetch(`kuran/${no}.json`)).json(); } catch { ileti('Sure yüklenemedi. İnternetini kontrol et.'); return; }
    sus(); acik = no; gozcu?.disconnect();
    const s = liste[no - 1];
    $('kuran-liste').hidden = true; $('okuma').hidden = false;
    $('sure-adi').textContent = `${s[0]} suresi`; $('sure-bilgi').textContent = `${s[2]} ayet, ${s[4]} döneminde indi`;
    $('sure-arapca').textContent = s[1];
    $('besmele').hidden = no === 1 || no === 9;
    $('ayetler').replaceChildren(...metin.map((t, i) => {
      const n = i + 1, a = el('article', { id: 'a' + n, className: 'ay' });
      const oynat = el('button', { type: 'button', className: 'git', textContent: 'Dinle' }), tefsir = el('button', { type: 'button', className: 'git', textContent: 'Tefsir' });
      oynat.onclick = () => (calan === n && !ses.paused ? sus() : cal(n));
      tefsir.setAttribute('aria-expanded', 'false');
      tefsir.onclick = () => tefsirAc(a, tefsir, no, n);
      a.append(el('p', { className: 'ayet-ar', lang: 'ar', dir: 'rtl' }, t, el('span', { className: 'ayet-no', textContent: ` ﴿${rakam(n)}﴾` })), el('p', { className: 'meal' }), el('div', { className: 'ay-alt' }, el('span', { textContent: `${no}:${n}` }), oynat, tefsir));
      return a;
    }));
    $('onceki').hidden = no === 1; $('sonraki').hidden = no === 114;
    if (no > 1) $('onceki').textContent = liste[no - 2][0]; if (no < 114) $('sonraki').textContent = liste[no][0];
    const kutu = kok.querySelector('.kaydir'), hedef = $('a' + Math.min(ayet, metin.length));
    const git = () => { if (ayet > 1) hedef.scrollIntoView(); else kutu.scrollTop = 0; };
    git();
    await mealYukle(no);
    if (acik !== no) return;
    git();
    gozcu = new IntersectionObserver(l => {
      const g = l.filter(x => x.isIntersecting).map(x => +x.target.id.slice(1));
      if (g.length) { d.son = [no, Math.min(...g)]; yaz('kuran', d); }
    }, { root: kutu, rootMargin: '-64px 0px -55% 0px' });
    kok.querySelectorAll('.ay').forEach(a => gozcu.observe(a));
  }

  async function tefsirAc(a, dugme, no, n) {
    const eski = a.querySelector('.tefsir');
    if (eski) { eski.remove(); dugme.setAttribute('aria-expanded', 'false'); return; }
    dugme.setAttribute('aria-expanded', 'true');
    const metin = el('p', { textContent: 'Tefsir yükleniyor…' }), s = liste[no - 1];
    a.append(el('div', { className: 'tefsir' }, metin, el('p', { className: 'kaynak' }, 'Muhtasar tefsir. Daha genişi: ',
      el('a', { href: `https://kuran.diyanet.gov.tr/tefsir/${encodeURIComponent(s[0].replace(/ /g, '-'))}-suresi/${s[3] + n}/${n}-ayet-tefsiri`, target: '_blank', rel: 'noopener', textContent: 'Diyanet, Kur’an Yolu' }))));
    try {
      const l = await sakla(`${TEFSIR}${no}.json`), t = (Array.isArray(l) ? l : l.ayahs || []).find(x => x.ayah === n);
      metin.textContent = t?.text || 'Bu ayet için kısa tefsir yok.';
    } catch { metin.textContent = 'Tefsir yüklenemedi. İnternetini kontrol edip yeniden aç.'; }
  }

  function isaret() {
    kok.querySelectorAll('.ay.calan').forEach(x => { x.classList.remove('calan'); x.querySelector('.git').textContent = 'Dinle'; });
    $('calar').hidden = !calan; $('sure-dinle').hidden = !!calan;
    if (calan) $('calar-ad').textContent = `${liste[acik - 1][0]}, ${calan}. ayet okunuyor`;
    if (calan) { const a = $('a' + calan); a?.classList.add('calan'); if (a) a.querySelector('.git').textContent = 'Durdur'; }
  }
  function sus() { ses.pause(); calan = null; isaret(); }
  async function cal(n) {
    calan = n; isaret();
    ses.src = `${SES}${liste[acik - 1][3] + n}.mp3`;
    try { await ses.play(); } catch (e) { if (e.name !== 'AbortError') { sus(); ileti('Kıraat yüklenemedi. İnternetini kontrol et.'); } }
  }
  ses.onended = () => {
    if (calan && calan < liste[acik - 1][2]) { cal(calan + 1); $('a' + calan).scrollIntoView({ block: 'center', behavior: 'smooth' }); } else sus();
  };

  $('sure-dinle').onclick = () => cal(1); $('calar-dur').onclick = sus;
  $('calar-ad').onclick = () => { if (calan) $('a' + calan)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  $('sure-ara').oninput = listeYaz;
  $('sure-ara').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('sureler').querySelector('button')?.click(); } };
  $('kaldigin').onclick = () => sureAc(...d.son);
  $('sureler-don').onclick = () => { sus(); acik = null; gozcu?.disconnect(); $('okuma').hidden = true; $('kuran-liste').hidden = false; listeYaz(); kok.querySelector('.kaydir').scrollTop = 0; };
  $('onceki').onclick = () => sureAc(acik - 1); $('sonraki').onclick = () => sureAc(acik + 1);
  const sec = $('meal-sec');
  sec.replaceChildren(...MEALLER.map(m => el('option', { value: m[0], textContent: m[1] })), el('option', { value: '', textContent: 'Yalnızca Arapça' }));
  sec.value = d.goster ? d.meal : '';
  sec.onchange = () => { d.goster = !!sec.value; if (sec.value) d.meal = sec.value; yaz('kuran', d); kok.querySelectorAll('.meal').forEach(k => k.replaceChildren()); mealYukle(acik); };
  return { ac() { if (!acik) listeYaz().catch(() => ileti('Sure listesi yüklenemedi.')); }, kapat: sus, sureAc };
}
