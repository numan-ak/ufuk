const TAKIM = [
  { id: 'namaz', ad: 'Namaz tesbihi', adim: [
    ['سُبْحَانَ اللّٰهِ', 'Sübhânallah', 33], ['اَلْحَمْدُ لِلّٰهِ', 'Elhamdülillah', 33], ['اَللّٰهُ اَكْبَرُ', 'Allahu ekber', 33]] },
  { id: 'istigfar', ad: 'İstiğfar', adim: [['اَسْتَغْفِرُ اللّٰهَ', 'Estağfirullah', 100]] },
  { id: 'salavat', ad: 'Salavat', adim: [['اَللّٰهُمَّ صَلِّ عَلٰى سَيِّدِنَا مُحَمَّدٍ', 'Allâhümme salli alâ seyyidinâ Muhammed', 100]] },
  { id: 'tevhid', ad: 'Tevhid', adim: [['لَا اِلٰهَ اِلَّا اللّٰهُ', 'Lâ ilâhe illallah', 100]] },
  { id: 'serbest', ad: 'Serbest', adim: [['', 'Kendi zikrin', 0]] }
];

export function zikirKur({ oku, yaz, ileti, sakin }) {
  const $ = id => document.getElementById(id);
  const d = oku('zikir', { takim: 'namaz', sayilar: {}, ses: false });
  let gecmis = null, ses = null, kilit = null, acik = false;
  const takim = () => TAKIM.find(t => t.id === d.takim) || TAKIM[0];
  const n = () => d.sayilar[d.takim] || 0;
  const toplam = t => t.adim.reduce((a, x) => a + x[2], 0);
  function durum() {
    const t = takim(), top = toplam(t);
    let kalan = n();
    if (top && kalan >= top) return { bitti: true, adim: t.adim.at(-1), sayi: t.adim.at(-1)[2] };
    for (const a of t.adim) { if (!a[2] || kalan < a[2]) return { adim: a, sayi: kalan }; kalan -= a[2]; }
  }

  $('zikir-sec').replaceChildren(...TAKIM.map(t => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t.ad; b.dataset.id = t.id;
    b.onclick = () => sec(t.id);
    return b;
  }));
  function sec(id) { d.takim = id; gecmis = null; yaz('zikir', d); goster(); kaymaHemen(); }

  function goster() {
    const s = durum(), t = takim();
    for (const b of $('zikir-sec').children) b.setAttribute('aria-pressed', b.dataset.id === t.id);
    $('zikir-arapca').textContent = s.adim[0];
    $('zikir-ad').textContent = s.adim[1];
    $('sayi').textContent = s.sayi;
    $('hedef-sayi').textContent = s.bitti ? 'Tamamlandı, Allah kabul etsin. Dokunursan yeniden başlar.' : s.adim[2] ? `Hedef ${s.adim[2]}` : 'Dokunarak say';
    let kalan = n();
    $('zikir-yol').replaceChildren(...(t.adim[0][2] ? t.adim : []).map(a => { const i = document.createElement('i'), dolu = Math.min(a[2], Math.max(0, kalan)); kalan -= a[2]; i.style.setProperty('--d', dolu / a[2]); return i; }));
    $('zikir-ses').textContent = d.ses ? 'Ses açık' : 'Ses kapalı';
    $('zikir-ses').setAttribute('aria-pressed', d.ses);
    $('cek').setAttribute('aria-label', `Çek. ${s.adim[1]}, ${s.sayi}`);
  }

  function tik(buyuk) {
    navigator.vibrate?.(buyuk ? [40, 60, 90] : 12);
    if (!d.ses) return;
    ses ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ses.state === 'suspended') ses.resume();
    const t = ses.currentTime;
    for (const [f, g, s] of buyuk ? [[1250, .16, .09], [830, .2, .22]] : [[2100, .1, .025], [1180, .13, .05]]) {
      const o = ses.createOscillator(), k = ses.createGain();
      o.type = 'triangle'; o.frequency.value = f * (.97 + Math.random() * .06);
      k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0001, t + s);
      o.connect(k).connect(ses.destination); o.start(t); o.stop(t + s);
    }
  }
  function cek() {
    const t = takim(), top = toplam(t);
    if (top && n() >= top) { d.sayilar[d.takim] = 0; kaymaHemen(); }
    else {
      const once = durum();
      d.sayilar[d.takim] = n() + 1;
      const sonra = durum();
      tik(sonra.bitti || once.adim !== sonra.adim);
      kay();
    }
    gecmis = null;
    yaz('zikir', d); goster();
  }
  let bas = null;
  const dugme = $('cek');
  dugme.addEventListener('pointerdown', e => { if (e.button === 0) { bas = e.pointerId; cek(); } });
  dugme.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); cek(); } });
  // Ekran okuyucular pointerdown göndermeden tıklar.
  dugme.addEventListener('click', e => { if (e.detail === 0 && bas == null) cek(); bas = null; });
  $('zikir-geri').onclick = () => {
    if (gecmis != null) { d.sayilar[d.takim] = gecmis; gecmis = null; } else if (n() > 0) d.sayilar[d.takim]--; else return;
    yaz('zikir', d); goster(); kaymaHemen();
  };
  $('zikir-sifir').onclick = () => {
    if (!n()) return;
    gecmis = n(); d.sayilar[d.takim] = 0; yaz('zikir', d); goster(); kaymaHemen();
    ileti('Sıfırlandı. Yanlışlıkla olduysa Geri al’a dokun.');
  };
  $('zikir-ses').onclick = () => { d.ses = !d.ses; yaz('zikir', d); goster(); if (d.ses) tik(); };

  // Tesbih: çekilen tane sağdan sola boşluğu geçer.
  const tuval = $('tesbih'), c = tuval.getContext('2d');
  let W = 0, H = 0, konum = 0, hiz = 0, kareVar = false, tane = null, R = 22;
  function taneCiz(r) {
    const o = document.createElement('canvas'), k = Math.min(3, (devicePixelRatio || 1)) , b = r * 2.6;
    o.width = o.height = b * k; const x = o.getContext('2d'); x.scale(k, k); x.translate(b / 2, b / 2);
    let g = x.createRadialGradient(-r * .1, r * .45, r * .05, 0, 0, r);
    g.addColorStop(0, '#ffd27a'); g.addColorStop(.45, '#e58a1f'); g.addColorStop(.85, '#a34a0a'); g.addColorStop(1, '#6e2c06');
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r * 1.04, r * .94, 0, 0, 7); x.fill();
    g = x.createRadialGradient(-r * .36, -r * .42, 0, -r * .36, -r * .42, r * .55);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, 'rgba(255,246,220,.45)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    x.fillStyle = g; x.beginPath(); x.arc(-r * .36, -r * .42, r * .55, 0, 7); x.fill();
    return { o, b };
  }
  function boyut() {
    const k = tuval.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1);
    W = k.width; H = k.height; if (!W) return;
    tuval.width = W * p; tuval.height = H * p; c.setTransform(p, 0, 0, p, 0, 0);
    R = Math.max(18, Math.min(30, W / 17)); tane = taneCiz(R); ciz();
  }
  const ipY = x => { const t = (x - W / 2) / (W / 2); return H - R * 1.9 - Math.min(H * .28, 110) * t * t; };
  function ciz() {
    if (!tane) return;
    c.clearRect(0, 0, W, H);
    c.beginPath(); for (let x = -10; x <= W + 10; x += 10) x < 0 ? c.moveTo(x, ipY(x)) : c.lineTo(x, ipY(x));
    c.strokeStyle = 'rgba(255,236,200,.75)'; c.lineWidth = 2; c.stroke();
    const adim = R * 2.04, bosluk = R * 3.4, adet = Math.ceil(W / adim / 2) + 2;
    const i0 = Math.floor(konum) - adet, i1 = Math.floor(konum) + adet + 1;
    for (let i = i0; i <= i1; i++) {
      const s = i - konum; // s>=0 çekilmemiş, s<=-1 çekilmiş
      const gec = Math.min(1, Math.max(0, s + 1));
      const x = W / 2 + (s + .5) * adim + (gec - .5) * bosluk;
      const y = ipY(x);
      if (i < 0) continue;
      if (i > 0 && i % 33 === 0) {
        const xa = x - adim / 2; c.fillStyle = '#e9e4d6';
        c.beginPath(); c.ellipse(xa, ipY(xa), 3.5, R * .72, (xa - W / 2) / W * -.9, 0, 7); c.fill();
      }
      c.drawImage(tane.o, x - tane.b / 2, y - tane.b / 2, tane.b, tane.b);
    }
  }
  function kare() {
    kareVar = false;
    const f = n() - konum;
    hiz = hiz * .62 + f * .2; konum += hiz;
    if (Math.abs(f) < .002 && Math.abs(hiz) < .002) { konum = n(); hiz = 0; ciz(); return; }
    ciz(); kay();
  }
  function kay() { if (sakin) return kaymaHemen(); if (!kareVar && acik) { kareVar = true; requestAnimationFrame(kare); } }
  function kaymaHemen() { konum = n(); hiz = 0; ciz(); }
  new ResizeObserver(boyut).observe(tuval);

  const uyanik = async () => { try { if (acik && !document.hidden) kilit = await navigator.wakeLock?.request('screen'); } catch { /* desteklenmiyor */ } };
  document.addEventListener('visibilitychange', uyanik);
  goster();
  return {
    ac(id) { acik = true; if (id) sec(id); goster(); boyut(); kaymaHemen(); uyanik(); },
    kapat() { acik = false; kilit?.release().catch(() => {}); kilit = null; }
  };
}
