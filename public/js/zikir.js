// Zikir bölümü: sayının çevresinde dönen halka tesbih.
import { YEREL, T } from './dil.js';
// adım: Arapça, okunuş, hedef, kısa anlam
const TAKIM = [
  { id: 'namaz', ad: T('Namaz tesbihi', 'Tasbih after prayer'), adim: [
    ['سُبْحَانَ اللّٰهِ', T('Sübhânallah', 'SubhanAllah'), 33, T('Allah her eksiklikten uzaktır', 'Glory be to Allah')], ['اَلْحَمْدُ لِلّٰهِ', T('Elhamdülillah', 'Alhamdulillah'), 33, T('Hamd Allah’a mahsustur', 'All praise is for Allah')], ['اَللّٰهُ اَكْبَرُ', T('Allahu ekber', 'Allahu Akbar'), 33, T('Allah en büyüktür', 'Allah is the Greatest')],
    ['لَا اِلٰهَ اِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيرٌ', T('Lâ ilâhe illallahü vahdehû lâ şerîke leh, lehü’l mülkü ve lehü’l hamdü ve hüve alâ külli şey’in kadîr', 'La ilaha illallahu wahdahu la sharika lah, lahul mulku wa lahul hamdu wa huwa ala kulli shay’in qadir'), 1, T('Allah’tan başka ilah yoktur. O tektir, ortağı yoktur. Mülk O’nundur, hamd O’nadır. O’nun her şeye gücü yeter.', 'There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.')]] },
  { id: 'istigfar', ad: T('İstiğfar', 'Istighfar'), adim: [['اَسْتَغْفِرُ اللّٰهَ', T('Estağfirullah', 'Astaghfirullah'), 100, T('Allah’tan bağışlanma dilerim', 'I ask Allah for forgiveness')]] },
  { id: 'salavat', ad: T('Salavat', 'Salawat'), adim: [['اَللّٰهُمَّ صَلِّ عَلٰى سَيِّدِنَا مُحَمَّدٍ', T('Allâhümme salli alâ seyyidinâ Muhammed', 'Allahumma salli ala sayyidina Muhammad'), 100, T('Allah’ım, Efendimiz Muhammed’e rahmet eyle', 'O Allah, send blessings upon our master Muhammad')]] },
  { id: 'tevhid', ad: T('Tevhid', 'Tawhid'), adim: [['لَا اِلٰهَ اِلَّا اللّٰهُ', T('Lâ ilâhe illallah', 'La ilaha illallah'), 100, T('Allah’tan başka ilah yoktur', 'There is no god but Allah')]] }
];
/** Halkadaki tane sayısı: hedef büyükse birkaç tura bölünür. */
export const taneSayisi = h => (!h ? 33 : h <= 40 ? h : Math.ceil(h / Math.ceil(h / 50)));

export function zikirKur({ oku, yaz, ileti, sakin }) {
  const $ = id => document.getElementById(id);
  const d = oku('zikir', { takim: 'namaz', sayilar: {}, ses: false, ozel: { ad: 'Kendi zikrim', hedef: 0 }, gun: '', bugun: 0 });
  let gecmis = null, ses = null, kilit = null, acik = false, parla = 0;
  const ozelAd = () => (d.ozel.ad === 'Kendi zikrim' ? T('Kendi zikrim', 'My own dhikr') : d.ozel.ad);
  const hepsi = () => [...TAKIM, { id: 'serbest', ad: ozelAd(), adim: [['', ozelAd(), d.ozel.hedef, '']] }];
  const takim = () => hepsi().find(t => t.id === d.takim) || TAKIM[0];
  const n = () => d.sayilar[d.takim] || 0;
  const toplam = t => t.adim.reduce((a, x) => a + x[2], 0);
  const gunNo = () => new Date().toLocaleDateString('sv');
  function durum() {
    const t = takim(), top = toplam(t);
    let kalan = n();
    if (top && kalan >= top) return { bitti: true, adim: t.adim.at(-1), sayi: t.adim.at(-1)[2] };
    for (const a of t.adim) { if (!a[2] || kalan < a[2]) return { adim: a, sayi: kalan }; kalan -= a[2]; }
  }
  function sec(id) { d.takim = id; gecmis = null; yaz('zikir', d); goster(); hemen(); }

  function goster() {
    const s = durum(), t = takim();
    $('zikir-ac').firstElementChild.textContent = t.ad;
    $('zikir-arapca').textContent = s.adim[0]; $('zikir-arapca').hidden = !s.adim[0];
    $('zikir-ad').textContent = s.adim[1]; $('zikir-anlam').textContent = s.adim[3];
    for (const k of ['sayi', 'karanlik-sayi']) $(k).textContent = s.sayi;
    $('hedef-sayi').textContent = s.bitti ? T('Tamamlandı', 'Complete') : s.adim[2] ? T(`Hedef ${s.adim[2]}`, `Goal ${s.adim[2]}`) : T('Dokun, say', 'Tap to count');
    if (s.bitti) $('zikir-anlam').textContent = T('Allah kabul etsin. Dokunursan yeniden başlar.', 'May Allah accept it. Tap to start again.');
    let kalan = n();
    $('zikir-yol').replaceChildren(...(t.adim.length > 1 ? t.adim : []).map(a => { const i = document.createElement('i'), dolu = Math.min(a[2], Math.max(0, kalan)); kalan -= a[2]; i.style.setProperty('--d', dolu / a[2]); return i; }));
    $('zikir-ses').setAttribute('aria-pressed', d.ses); $('zikir-ses').lastElementChild.textContent = d.ses ? T('Ses açık', 'Sound on') : T('Sessiz', 'Silent');
    $('zikir-geri').disabled = gecmis == null && !n(); $('zikir-sifir').disabled = !n();
    for (const k of ['cek', 'karanlik']) $(k).setAttribute('aria-label', T(`Çek. ${s.adim[1]}, ${s.sayi}`, `Count. ${s.adim[1]}, ${s.sayi}`));
  }

  function tik(buyuk) {
    navigator.vibrate?.(buyuk ? [40, 60, 90] : 12);
    if (!d.ses) return;
    ses ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ses.state === 'suspended') ses.resume();
    const t = ses.currentTime;
    for (const [f, g, s] of buyuk ? [[1250, .14, .09], [830, .17, .22]] : [[1900, .06, .025], [1050, .09, .05]]) {
      const o = ses.createOscillator(), k = ses.createGain();
      o.type = 'triangle'; o.frequency.value = f * (.97 + Math.random() * .06);
      k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0001, t + s);
      o.connect(k).connect(ses.destination); o.start(t); o.stop(t + s);
    }
  }
  function cek() {
    const t = takim(), top = toplam(t);
    if (top && n() >= top) { d.sayilar[d.takim] = 0; hemen(); }
    else {
      const once = durum();
      d.sayilar[d.takim] = n() + 1;
      if (d.gun !== gunNo()) { d.gun = gunNo(); d.bugun = 0; }
      d.bugun++;
      const sonra = durum(), buyuk = sonra.bitti || once.adim !== sonra.adim;
      tik(buyuk); parla = buyuk ? 1 : .35; kay();
    }
    gecmis = null;
    yaz('zikir', d); goster();
  }
  function dugmeBagla(dugme, izin = () => true) {
    let bas = null;
    dugme.addEventListener('pointerdown', e => { if (e.button === 0 && izin(e)) { bas = e.pointerId; cek(); } });
    dugme.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && e.target === dugme) { e.preventDefault(); cek(); } });
    // Ekran okuyucular pointerdown göndermeden tıklar.
    dugme.addEventListener('click', e => { if (e.detail === 0 && bas == null && e.target === dugme) cek(); bas = null; });
  }
  dugmeBagla($('cek'));
  $('zikir-geri').onclick = () => {
    if (gecmis != null) { d.sayilar[d.takim] = gecmis; gecmis = null; } else if (n() > 0) { d.sayilar[d.takim]--; if (d.bugun > 0) d.bugun--; } else return;
    yaz('zikir', d); goster(); kay();
  };
  $('zikir-sifir').onclick = () => {
    if (!n()) return;
    gecmis = n(); d.sayilar[d.takim] = 0; yaz('zikir', d); goster(); hemen();
    ileti(T('Sıfırlandı. Yanlışlıkla olduysa Geri al’a dokun.', 'Reset. If that was a mistake, tap Undo.'));
  };
  $('zikir-ses').onclick = () => { d.ses = !d.ses; yaz('zikir', d); goster(); if (d.ses) tik(); };

  /* Karanlıkta çekme: ekran neredeyse söner, her yeri düğmedir. Çıkmak için basılı tutulur. */
  const kr = $('karanlik'), cik = $('karanlik-cik'); let tut;
  const kapa = () => { clearTimeout(tut); if (kr.open) kr.close(); };
  $('zikir-karanlik').onclick = () => { kr.showModal(); kr.focus(); if (!navigator.vibrate && !d.ses) ileti(T('Bu telefon titreşim vermiyor. Dokunuşları duymak için sesi açabilirsin.', 'This phone does not vibrate. You can turn on sound to hear your taps.'), 5000); };
  dugmeBagla(kr, e => !e.target.closest('#karanlik-cik'));
  cik.addEventListener('pointerdown', () => { cik.dataset.tut = ''; tut = setTimeout(() => { navigator.vibrate?.(30); kapa(); }, 700); });
  for (const o of ['pointerup', 'pointercancel', 'pointerleave']) cik.addEventListener(o, () => { delete cik.dataset.tut; clearTimeout(tut); });
  cik.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kapa(); } });
  cik.addEventListener('click', e => { if (e.detail === 0) kapa(); });

  /* Zikir seçme penceresi */
  $('zikir-ac').onclick = () => {
    $('zikir-bugun').textContent = d.gun === gunNo() && d.bugun ? T(`Bugün toplam ${d.bugun.toLocaleString(YEREL)} zikir çektin.`, `You have counted ${d.bugun.toLocaleString(YEREL)} today.`) : T('Hangisini çekmek istersin?', 'Which one would you like?');
    $('zikir-liste').replaceChildren(...hepsi().map(t => {
      const b = document.createElement('button'), ad = document.createElement('b'), alt = document.createElement('small'), ar = document.createElement('span');
      b.type = 'button'; ad.textContent = t.ad; ar.lang = 'ar'; ar.dir = 'rtl'; ar.textContent = t.adim.length > 1 ? '' : t.adim[0][0];
      const s = d.sayilar[t.id] || 0, top = toplam(t);
      alt.textContent = [t.adim.length > 1 ? T('33 sübhânallah, 33 elhamdülillah, 33 Allahu ekber, 1 tevhid', '33 SubhanAllah, 33 Alhamdulillah, 33 Allahu Akbar, 1 tahlil') : t.adim[0][3] || (top ? T(`Hedef ${top}`, `Goal ${top}`) : T('Sınırsız sayar', 'Counts without limit')), s && (!top || s < top) && T(`${s} çekildi`, `${s} counted`)].filter(Boolean).join(', ');
      b.setAttribute('aria-pressed', t.id === takim().id); b.append(ad, ...(ar.textContent ? [ar] : []), alt);
      b.onclick = () => { sec(t.id); $('d-zikir').close(); };
      const li = document.createElement('li'); li.append(b); return li;
    }));
    $('ozel-ad').value = d.ozel.ad === 'Kendi zikrim' ? '' : d.ozel.ad; $('ozel-hedef').value = d.ozel.hedef || '';
    $('d-zikir').showModal();
  };
  $('ozel').onsubmit = e => {
    e.preventDefault();
    d.ozel = { ad: $('ozel-ad').value.trim().slice(0, 60) || 'Kendi zikrim', hedef: Math.min(9999, Math.max(0, Math.round(+$('ozel-hedef').value) || 0)) };
    d.sayilar.serbest = 0; sec('serbest'); $('d-zikir').close();
  };

  /* Halka: üstteki işaretin altından her dokunuşta bir tane geçer. */
  const tuval = $('tesbih'), c = tuval.getContext('2d');
  let murekkep = '255,236,205', W = 0, konum = 0, hiz = 0, kareVar = false;
  function boyut() {
    const k = tuval.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1);
    W = k.width; if (!W) return;
    murekkep = getComputedStyle(tuval).getPropertyValue('--murekkep').trim() || murekkep;
    tuval.width = tuval.height = W * p; c.setTransform(p, 0, 0, p, 0, 0); ciz();
  }
  new ResizeObserver(() => { if (acik) boyut(); }).observe($('halka'));
  const hedefKonum = () => durum().sayi;
  function ciz() {
    if (!W) return;
    const s = durum(), B = taneSayisi(s.adim[2]), r = Math.min(13, Math.PI * W * .43 / B * .86), M = W / 2, Y = M - r - 9;
    c.clearRect(0, 0, W, W);
    if (parla > .02) {
      const g = c.createRadialGradient(M, M, Y * .4, M, M, M);
      g.addColorStop(0, 'rgba(242,184,97,0)'); g.addColorStop(.75, `rgba(242,184,97,${.2 * parla})`); g.addColorStop(1, 'rgba(242,184,97,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, W);
    }
    c.beginPath(); c.arc(M, M, Y, 0, 7); c.strokeStyle = `rgba(${murekkep},.2)`; c.lineWidth = 1.5; c.stroke();
    const tur = Math.floor(Math.max(0, konum - .001) / B) * B;
    for (let i = 0; i < B; i++) {
      const a = (i - konum + .5) / B * Math.PI * 2 - Math.PI / 2, x = M + Math.cos(a) * Y, y = M + Math.sin(a) * Y;
      const dolu = Math.min(1, Math.max(0, konum - tur - i));
      if (i === 0) { // imame
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.fillStyle = '#d9c39a'; c.beginPath(); c.ellipse(-r * 1.15, 0, 2.2, r * .95, 0, 0, 7); c.fill(); c.restore();
      }
      c.beginPath(); c.arc(x, y, r, 0, 7);
      c.fillStyle = `rgba(${murekkep},.09)`; c.fill(); c.strokeStyle = `rgba(${murekkep},.34)`; c.lineWidth = 1.2; c.stroke();
      if (dolu > 0) {
        const g = c.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
        g.addColorStop(0, '#edbd78'); g.addColorStop(.55, '#c98638'); g.addColorStop(1, '#84501d');
        c.globalAlpha = dolu; c.fillStyle = g; c.beginPath(); c.arc(x, y, r * (.6 + .4 * dolu), 0, 7); c.fill(); c.globalAlpha = 1;
      }
    }
    c.fillStyle = `rgba(${murekkep},.8)`; c.beginPath(); c.moveTo(M, M - Y + r + 5); c.lineTo(M - 5, M - Y + r + 13); c.lineTo(M + 5, M - Y + r + 13); c.fill();
  }
  function kare() {
    kareVar = false;
    let h = hedefKonum();
    if (h < konum - 1.5) konum = 0; // yeni adıma geçildi
    const f = h - konum;
    hiz = hiz * .55 + f * .24; konum += hiz; parla *= .93;
    if (Math.abs(f) < .003 && Math.abs(hiz) < .003 && parla < .02) { konum = h; hiz = 0; parla = 0; ciz(); return; }
    ciz(); kay();
  }
  function kay() { if (sakin) return hemen(); if (!kareVar && acik) { kareVar = true; requestAnimationFrame(kare); } }
  function hemen() { konum = hedefKonum(); hiz = 0; parla = 0; ciz(); }
  new ResizeObserver(boyut).observe(tuval);

  const uyanik = async () => { try { if (acik && !document.hidden) kilit = await navigator.wakeLock?.request('screen'); } catch { /* desteklenmiyor */ } };
  document.addEventListener('visibilitychange', uyanik);
  goster();
  return {
    ac(id) { acik = true; if (id) sec(id); goster(); boyut(); hemen(); uyanik(); },
    kapat() { acik = false; kapa(); kilit?.release().catch(() => {}); kilit = null; }
  };
}
