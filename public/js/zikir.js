// Zikir bölümü: sayının çevresinde dönen halka tesbih.
import { YEREL, T } from './dil.js';
import { cal, tonAc, tonHazirla } from './ton.js';
import { tuvalAc } from './buyume.js';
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
  const d = oku('zikir', { takim: 'namaz', sayilar: {}, ses: false, ozeller: [], gun: '', bugun: 0 });
  // Eskiden tek bir özel zikir tutuluyordu: varsa listeye geçer, sayısı korunur.
  if (d.ozel) { if (d.ozel.ad !== 'Kendi zikrim' || d.ozel.hedef) { d.ozeller.push({ id: 'o1', ad: d.ozel.ad, hedef: d.ozel.hedef }); d.sayilar.o1 = d.sayilar.serbest || 0; delete d.sayilar.serbest; if (d.takim === 'serbest') d.takim = 'o1'; } delete d.ozel; yaz('zikir', d); }
  let gecmis = null, kilit = null, kilitNo = 0, acik = false, parla = 0;
  const SERBEST = T('Serbest sayaç', 'Free counter');
  const hepsi = () => [...TAKIM, ...d.ozeller.map(o => ({ id: o.id, ad: o.ad, ozel: true, adim: [['', o.ad, o.hedef, '']] })), { id: 'serbest', ad: SERBEST, adim: [['', SERBEST, 0, '']] }];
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
    tonAc(); tonHazirla('imame');
    // Her tane biraz farklı duyulur, aynı sesin tekrarı kulağı yorar.
    cal('boncuk', { perde: .93 + Math.random() * .14, guc: .75 + Math.random() * .25 });
    if (buyuk) { cal('imame', { bekle: .12 }); if (durum().bitti) cal('imame', { perde: .86, bekle: .62, guc: .9 }); }
  }
  function cek() {
    const t = takim(), top = toplam(t);
    if (top && n() >= top) { gecmis = n(); d.sayilar[d.takim] = 0; hemen(); } // fazladan bir dokunuşsa Geri al ile döner
    else {
      const once = durum();
      d.sayilar[d.takim] = n() + 1;
      if (d.gun !== gunNo()) { d.gun = gunNo(); d.bugun = 0; }
      d.bugun++;
      const sonra = durum(), buyuk = sonra.bitti || once.adim !== sonra.adim;
      tik(buyuk); parla = buyuk ? 1 : .35; kay(); gecmis = null;
    }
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
  function listele() {
    $('zikir-bugun').textContent = d.gun === gunNo() && d.bugun ? T(`Bugün toplam ${d.bugun.toLocaleString(YEREL)} zikir çektin.`, `You have counted ${d.bugun.toLocaleString(YEREL)} today.`) : T('Hangisini çekmek istersin?', 'Which one would you like?');
    $('zikir-liste').replaceChildren(...hepsi().map(t => {
      const b = document.createElement('button'), ad = document.createElement('b'), alt = document.createElement('small'), ar = document.createElement('span');
      b.type = 'button'; ad.textContent = t.ad; ar.lang = 'ar'; ar.dir = 'rtl'; ar.textContent = t.adim.length > 1 ? '' : t.adim[0][0];
      const s = d.sayilar[t.id] || 0, top = toplam(t);
      alt.textContent = [t.adim.length > 1 ? T('33 sübhânallah, 33 elhamdülillah, 33 Allahu ekber, 1 tevhid', '33 SubhanAllah, 33 Alhamdulillah, 33 Allahu Akbar, 1 tahlil') : t.adim[0][3] || (top ? T(`Hedef ${top}`, `Goal ${top}`) : T('Sınırsız sayar', 'Counts without limit')), s && (!top || s < top) && T(`${s} çekildi`, `${s} counted`)].filter(Boolean).join(', ');
      b.setAttribute('aria-pressed', t.id === takim().id); b.append(ad, ...(ar.textContent ? [ar] : []), alt);
      b.onclick = () => { sec(t.id); $('d-zikir').close(); };
      const li = document.createElement('li'); li.append(b);
      if (t.ozel) { // kendi eklediği silinir: ilk dokunuş sorar, ikincisi siler
        const x = document.createElement('button'); x.type = 'button'; x.className = 'zikir-sil'; x.textContent = '×'; x.setAttribute('aria-label', T(`${t.ad} zikrini sil`, `Delete ${t.ad}`));
        x.onclick = () => {
          if (!('sor' in x.dataset)) { x.dataset.sor = ''; x.textContent = T('Sil', 'Delete'); setTimeout(() => { delete x.dataset.sor; x.textContent = '×'; }, 3500); return; }
          d.ozeller = d.ozeller.filter(o => o.id !== t.id); delete d.sayilar[t.id]; if (d.takim === t.id) sec('namaz'); yaz('zikir', d); listele(); ileti(T('Zikir silindi.', 'Dhikr deleted.'));
        };
        li.append(x);
      }
      return li;
    }));
  }
  $('zikir-ac').onclick = () => { listele(); $('ozel-ad').value = $('ozel-hedef').value = ''; $('d-zikir').showModal(); };
  $('ozel').onsubmit = e => {
    e.preventDefault();
    const ad = $('ozel-ad').value.trim().slice(0, 60), hedef = Math.min(9999, Math.max(0, Math.round(+$('ozel-hedef').value) || 0));
    if (!ad) { $('ozel-ad').focus(); ileti(T('Önce zikrin adını yaz.', 'Write the name of the dhikr first.')); return; }
    // Aynı ad ve hedefle yeniden eklenirse eskisi açılır, sayısı kaybolmaz.
    const ayni = d.ozeller.find(o => o.ad === ad && o.hedef === hedef), id = ayni?.id || 'o' + Date.now();
    if (!ayni && d.ozeller.length >= 40) { ileti(T('En fazla 40 zikir ekleyebilirsin. Önce birini sil.', 'You can add up to 40 dhikr. Delete one first.')); return; }
    if (!ayni) d.ozeller = [...d.ozeller, { id, ad, hedef }]; sec(id); $('d-zikir').close();
  };

  /* Tesbih: ipte dizili taneler, altta imame ve püskül. Çekilen tane boşluğu geçip ötekilerin yanına kayar. */
  const tuval = $('tesbih'), c = tuvalAc(tuval);
  let murekkep = '255,236,205', W = 0, H = 0, M = 0, O = 0, konum = 0, hiz = 0, kareVar = false, yol = [], puskul = 60;
  const IMAME = 17; // imamenin ipte kapladığı yarım boy
  function boyut() {
    const k = tuval.getBoundingClientRect(), p = Math.min(/Android/.test(navigator.userAgent) ? 2 : 3, devicePixelRatio || 1);
    W = k.width; H = k.height; if (!W || !H) return;
    murekkep = getComputedStyle(tuval).getPropertyValue('--murekkep').trim() || murekkep;
    tuval.width = W * p; tuval.height = H * p; c.setTransform(p, 0, 0, p, 0, 0);
    puskul = Math.min(92, Math.max(26, H * .17));
    const b = Math.min(W / 2 - 18, (H - puskul - 46) / 2.1, 176); M = W / 2; c.clearRect(0, 0, W, H);
    if (b < 44) { yol = []; $('halka').style.setProperty('--orta', '0px'); return; } // uzun zikir, küçük ekran: yalnızca sayı
    O = Math.max(b + 16, (H - puskul - b * .1) / 2 - 6);
    // İp, imameye doğru damla gibi toplanır. Noktalar eşit aralıklı yürümek için uzunluğuyla saklanır.
    yol = []; let u = 0;
    for (let i = 0; i <= 480; i++) {
      const t = i / 480 * Math.PI * 2, f = Math.min(t, Math.PI * 2 - t), e = Math.exp(-((f / .42) ** 2)), x = M - Math.sin(t) * b * (1 - .5 * e), y = O + Math.cos(t) * b + b * .1 * e;
      if (i) u += Math.hypot(x - yol[i - 1][0], y - yol[i - 1][1]); yol.push([x, y, u]);
    }
    $('halka').style.setProperty('--orta', `${O - H / 2}px`); taneYap.boy = 0; ciz();
  }
  new ResizeObserver(() => { if (acik) boyut(); }).observe($('halka'));
  const hedefKonum = () => durum().sayi;
  const nokta = u => {
    let a = 0, b = yol.length - 1; while (b - a > 1) { const o = a + b >> 1; yol[o][2] < u ? a = o : b = o; }
    const [x, y, v] = yol[a], [q, w, z] = yol[b], f = z > v ? (u - v) / (z - v) : 0; return [x + (q - x) * f, y + (w - y) * f];
  };
  // Işık sol üstten gelir: kehribarın içi alttan aydınlanır, üstünde küçük bir parıltı durur.
  function tane(c, x, y, r, [acikR, orta, koyu, ic]) {
    let g = c.createRadialGradient(x - r * .32, y - r * .38, r * .08, x, y, r * 1.02);
    g.addColorStop(0, acikR); g.addColorStop(.48, orta); g.addColorStop(1, koyu);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    g = c.createRadialGradient(x + r * .25, y + r * .45, 0, x + r * .25, y + r * .45, r * .75);
    g.addColorStop(0, ic); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.62)'; c.beginPath(); c.ellipse(x - r * .36, y - r * .44, r * .24, r * .14, -.7, 0, 7); c.fill();
  }
  const KEHRIBAR = ['#ffd894', '#d98d33', '#7d4210', 'rgba(255,196,96,.55)'], BEKLEYEN = ['#94774f', '#5b432a', '#2a1c10', 'rgba(190,140,80,.22)'];
  /** Aynı tane her karede yeniden hesaplanmasın diye iki renkte bir kez çizilir. */
  function taneYap(r) {
    if (taneYap.boy === r) return; taneYap.boy = r; const p = 3, B = Math.ceil(r + 3) * 2;
    taneYap.resim = [BEKLEYEN, KEHRIBAR].map(renk => {
      const t = document.createElement('canvas'); t.width = t.height = B * p; const k = tuvalAc(t); k.scale(p, p);
      const g = k.createRadialGradient(B / 2, B / 2 + 1.2, r * .8, B / 2, B / 2 + 1.2, r + 2.4); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, B, B);
      tane(k, B / 2, B / 2, r, renk); return t;
    });
    taneYap.en = B;
  }
  function imameCiz() {
    const [x, y0] = yol[0], y = y0 - 4, k = Math.min(1, puskul / 70);
    c.save(); c.translate(x, y); c.scale(k, k);
    const g = c.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, '#8a4c14'); g.addColorStop(.35, '#f3bd6a'); g.addColorStop(.6, '#cf8430'); g.addColorStop(1, '#6d390d');
    // püskül
    const ip = c.createLinearGradient(0, 40, 0, 92); ip.addColorStop(0, '#e9cf9d'); ip.addColorStop(1, '#a07b45'); c.strokeStyle = ip; c.lineWidth = 1.15; c.lineCap = 'round';
    const sal = Math.sin(konum * .9) * Math.min(1, Math.abs(hiz) * 6) * 5;
    for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * .5, 44); c.quadraticCurveTo(i * 1.15 + sal * .3, 62, i * 1.25 + sal, 88 - Math.abs(i) * .7); c.stroke(); }
    c.fillStyle = '#f0d9a8'; c.beginPath(); c.rect(-4.5, 40, 9, 6); c.fill();
    // imame: boğumlu, uzun gövde
    c.fillStyle = g; c.beginPath(); c.moveTo(-4, -6); c.bezierCurveTo(-9, 2, -8, 16, -4, 30); c.lineTo(4, 30); c.bezierCurveTo(8, 16, 9, 2, 4, -6); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, -7, 6.5, 2.6, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 31, 6, 2.4, 0, 0, 7); c.fill();
    c.restore(); tane(c, x, y + 37 * k, 4.6 * k, KEHRIBAR);
  }
  function ciz() {
    if (!W || !yol.length) return;
    const s = durum(), B = taneSayisi(s.adim[2]), bas = IMAME, L = yol.at(-1)[2] - 2 * IMAME, w = Math.min(30, L / (B + 2.4)), r = Math.round(w * 4.9) / 10, bos = L - B * w;
    c.clearRect(0, 0, W, H); taneYap(r);
    if (parla > .02) {
      const g = c.createRadialGradient(M, O, O * .35, M, O, O * 1.05);
      g.addColorStop(0, 'rgba(242,184,97,0)'); g.addColorStop(.72, `rgba(242,184,97,${.24 * parla})`); g.addColorStop(1, 'rgba(242,184,97,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    c.beginPath(); yol.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = '#a5804b'; c.lineWidth = 1.6; c.stroke();
    const tur = Math.floor(Math.max(0, konum - .001) / B) * B, ic = konum - tur;
    // Yeni tura girerken bütün taneler boşluk kadar geri kayar: tesbih elde döner.
    const geri = tur ? Math.min(1, ic * 1.6) : 1, { resim, en } = taneYap;
    for (let i = B - 1; i >= 0; i--) {
      const t = Math.min(1, Math.max(0, ic - i)), dolu = t * t * (3 - 2 * t), [x, y] = nokta(bas + (i + .5) * w + bos * (1 - dolu) * geri);
      const renk = Math.max(dolu, 1 - geri);
      if (renk < 1) c.drawImage(resim[0], x - en / 2, y - en / 2, en, en);
      if (renk > 0) { c.globalAlpha = renk; c.drawImage(resim[1], x - en / 2, y - en / 2, en, en); c.globalAlpha = 1; }
    }
    imameCiz();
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

  // Kilit gelmeden sayfadan çıkılırsa geri verilir, yoksa ekran hep açık kalır.
  const birak = () => { kilitNo++; kilit?.release().catch(() => {}); kilit = null; };
  const uyanik = async () => {
    if (!acik || document.hidden) return;
    birak(); const bu = kilitNo;
    try { const k = await navigator.wakeLock?.request('screen'); if (bu === kilitNo) kilit = k; else k?.release().catch(() => {}); } catch { /* desteklenmiyor */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { kilitNo++; kilit = null; } else uyanik(); }); // arkaya geçince kilidi telefon kendisi bırakır
  goster();
  return {
    ac(id) { acik = true; if (id) sec(id); goster(); boyut(); hemen(); uyanik(); },
    kapat() { acik = false; kapa(); birak(); }
  };
}
