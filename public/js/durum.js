// Durum görseli: ayet, sünnet, cuma ve özel günler için paylaşılabilir kart. Görsel cihazda çizilir, hiçbir yere gönderilmez.
import { SITE } from './android.js';
import { EN, T } from './dil.js';
export const SILUET = 'M118 14L122.5 32.900000000000006V73.83999999999999h3.78v4.5h-3.78V150H113.5V78.33999999999999h-3.78v-4.5h3.78V32.900000000000006Z M482 14L486.5 32.900000000000006V73.83999999999999h3.78v4.5h-3.78V150H477.5V78.33999999999999h-3.78v-4.5h3.78V32.900000000000006Z M186 38L190.0 54.8V87.28h3.36v4.0h-3.36V150H182.0V91.28h-3.36v-4.0h3.36V54.8Z M414 38L418.0 54.8V87.28h3.36v4.0h-3.36V150H410.0V91.28h-3.36v-4.0h3.36V54.8Z M250 74A50 43.0 0 0 1 350 74Z M250 73h100v12H250z M216 104A84 72.24 0 0 1 384 104Z M196 112A26 22.36 0 0 1 248 112Z M352 112A26 22.36 0 0 1 404 112Z M190 126A20 17.2 0 0 1 230 126Z M370 126A20 17.2 0 0 1 410 126Z M196 103h208v50H196z M150 124h300v30H150z M150 125A12 10.32 0 0 1 174 125Z M174 125A12 10.32 0 0 1 198 125Z M402 125A12 10.32 0 0 1 426 125Z M426 125A12 10.32 0 0 1 450 125Z M298.5 16h3v18h-3z';
const MARKA = 'M166 262a90 90 0 0 1 80-89.4L256 132l10 40.600a90 90 0 0 1 80 89.400z M116 90L129.0 144.6V165.68h10.92v13.0h-10.92V262H103.0V178.68h-10.92v-13.0h10.92V144.6Z M396 90L409.0 144.6V165.68h10.92v13.0h-10.92V262H383.0V178.68h-10.92v-13.0h10.92V144.6Z M169.0 273.1A104 104 0 1 0 343.0 273.1A88 88 0 1 1 169.0 273.1Z';
const ZEMIN = {
  aksam: { ad: T('Akşam', 'Evening'), gok: [[0, '#16245a'], [.62, '#6f5f92'], [1, '#f0a26a']], deniz: ['#1b2350', '#0b1030'], yazi: '#fff', soluk: '#ece5f0', vurgu: '#ffd798', cami: '#1b2350' },
  gece: { ad: T('Gece', 'Night'), gok: [[0, '#050a20'], [.7, '#141d4a'], [1, '#2f3a72']], deniz: ['#080d26', '#04071a'], yazi: '#f3ecdc', soluk: '#cfcadb', vurgu: '#f2b861', cami: '#080d26', yildiz: true },
  seher: { ad: T('Seher', 'Dawn'), gok: [[0, '#123052'], [.6, '#3d6d86'], [1, '#efc39a']], deniz: ['#173a55', '#0c2438'], yazi: '#fff', soluk: '#e3eef2', vurgu: '#ffdfae', cami: '#173a55' },
  kagit: { ad: T('Kâğıt', 'Paper'), gok: [[0, '#f5ecd8'], [1, '#eedfc0']], deniz: ['#dcc79c', '#d3bb8b'], yazi: '#2c2212', soluk: '#5c4c31', vurgu: '#8a5a17', cami: '#b99d68' }
};
/* Resimli zeminler (public/zemin, küçükleri serit.jpg). sakin: resmin yazıya ayrılmış sakin üst bölümünün bittiği yer; odak: kare kırpmanın ortası; koyu: en az karartma. */
export const RESIM = {
  kubbe: { ad: T('Kubbe', 'Dome'), sakin: 830, odak: .52 }, deniz: { ad: T('Deniz', 'Sea'), sakin: 1210, odak: .55 }, gol: { ad: T('Göl', 'Lake'), sakin: 1060, odak: .5 }, kandil: { ad: T('Kandil', 'Lantern'), sakin: 1130, odak: .75 },
  pencere: { ad: T('Pencere', 'Window'), sakin: 790, odak: .55 }, dag: { ad: T('Dağ', 'Mountain'), sakin: 1240, odak: .6 }, yagmur: { ad: T('Yağmur', 'Rain'), sakin: 1000, odak: .5 }, col: { ad: T('Çöl', 'Desert'), sakin: 1230, odak: .6 },
  cini: { ad: T('Çini', 'Tiles'), sakin: 1430, odak: .5, koyu: .7 }, ebru: { ad: T('Ebru', 'Marbling'), sakin: 1430, odak: .5, koyu: .68 }
};
const FOTO = { yazi: '#fff', soluk: '#f1ece2', vurgu: '#ffe9c4', sakin: 1430, odak: .5, koyu: .2 };
/** Beyaz yazı okunsun diye bir bölgeye gereken karartma. p: RGBA piksel dizisi. */
export function karartma(p, hedef = .15) {
  const d = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, l = [];
  for (let i = 0; i < p.length; i += 4) l.push(.2126 * d(p[i]) + .7152 * d(p[i + 1]) + .0722 * d(p[i + 2]));
  const L = l.sort((a, b) => a - b)[Math.floor(l.length * .97)] || 0;
  return L <= hedef ? 0 : 1 - (hedef / L) ** (1 / 2.2);
}
const METIN = 'Metin, sans-serif', ARAPCA = 'Ayet, Arapca, serif';

function sar(c, metin, en) {
  const l = []; let s = '';
  for (const k of metin.split(/\s+/).filter(Boolean)) { const d = s ? s + ' ' + k : k; if (s && c.measureText(d).width > en) { l.push(s); s = k; } else s = d; }
  if (s) l.push(s);
  return l;
}
/** Satır sayısını artırmadan daraltır: son satırda tek kelime kalmaz. */
function bol(c, metin, en) {
  const ilk = sar(c, metin, en); let az = en * .45, cok = en;
  if (ilk.length < 2) return ilk;
  while (cok - az > 8) { const o = (az + cok) / 2, l = sar(c, metin, o); l.length > ilk.length || l.some(s => c.measureText(s).width > o) ? az = o : cok = o; }
  return sar(c, metin, cok);
}
/** Bölümleri verilen ölçekte satırlara böler, toplam yüksekliği hesaplar. */
function yerlestir(c, k, en, o) {
  const l = []; let y = 0;
  const ekle = (metin, boy, ara, renk, ust, aile = METIN, kalin = 400) => {
    if (!metin) return;
    if (l.length) y += ust * o;
    c.font = `${kalin} ${boy * o}px ${aile}`; c.direction = aile === ARAPCA ? 'rtl' : 'ltr';
    for (const s of bol(c, metin, en)) { y += boy * o * ara; l.push({ s, y: y - boy * o * (ara - 1) * .5 - boy * o * .22, font: c.font, yon: c.direction, renk }); }
  };
  ekle(k.baslik, k.ar || k.metin ? 82 : 104, 1.16, 'yazi', 0, METIN, 600);
  ekle(k.ar, 72, 1.95, 'yazi', 20, ARAPCA);
  ekle(k.metin, 51, 1.42, 'yazi', 34, METIN, 500);
  ekle(k.kaynak, 35, 1.4, 'vurgu', 30, METIN, 500);
  return { l, y };
}
/** Kartı çizer. Metin en küçük okunur boyda bile sığmıyorsa Arapçasını çıkarır, yine sığmazsa false döner: ayet hiçbir zaman kesilmez. */
export function ciz(tuval, kart, zemin = 'aksam', kare = false, resim = null) {
  const W = 1080, H = kare ? 1080 : 1920, z = resim ? { ...FOTO, ...RESIM[zemin] } : ZEMIN[zemin] || ZEMIN.aksam, c = tuval.getContext('2d');
  tuval.width = W; tuval.height = H;
  const ufuk = kare ? 868 : 1430, ust = kare ? 70 : 270, siluetEn = kare ? 460 : 720, siluetBoy = siluetEn / 4, en = W - 2 * 96;
  const tam = resim ? ufuk - ust : ufuk - siluetBoy - (kare ? 34 : 70) - ust;
  let bos = resim && !kare ? z.sakin - ust : tam;
  let k = kart, yer = null, arapcasiz = false;
  for (const deneme of kart.ar && kart.metin ? [kart, { ...kart, ar: '' }] : [kart]) {
    // Resimde yazı önce sakin bölüme rahat boyda sığdırılır, sığmazsa bütün alana yayılır.
    for (const [alan, enAz] of bos < tam ? [[bos, .82], [tam, .58]] : [[tam, .58]]) {
      for (let o = kare ? 1 : 1.12; o >= enAz; o -= .03) { const y = yerlestir(c, deneme, en, o); if (y.y <= alan) { yer = y; bos = alan; break; } }
      if (yer) break;
    }
    if (yer) { k = deneme; arapcasiz = !k.ar && !!kart.ar; break; }
  }
  if (!yer) return { sigdi: false };
  const bas = ust + (bos - yer.y) * .42, imza = resim ? kare ? 974 : 1650 : ufuk + (H - ufuk) * (kare ? .5 : .36);
  if (resim) resimCiz(c, resim, W, H, z, [bas - 20, bas + yer.y + 30], [imza - 60, imza + 70]);
  else {
  const g = c.createLinearGradient(0, 0, 0, ufuk); for (const [p, r] of z.gok) g.addColorStop(p, r);
  c.fillStyle = g; c.fillRect(0, 0, W, ufuk);
  if (z.yildiz) { let r = 7; const s = () => (r = (r * 16807) % 2147483647) / 2147483647; c.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { c.globalAlpha = .15 + s() * .55; c.beginPath(); c.arc(s() * W, s() * ufuk * .9, .8 + s() * 1.7, 0, 7); c.fill(); } c.globalAlpha = 1; }
  // Hilal
  c.save(); c.translate(W - (kare ? 150 : 170), kare ? ufuk - 128 : 168); c.rotate(.66); c.fillStyle = z.vurgu;
  const h = kare ? .62 : 1; c.beginPath(); c.arc(0, 0, 58 * h, -.72, Math.PI + .72); c.arc(0, -26 * h, 45.6 * h, Math.PI - .28, .28, true); c.fill(); c.restore();
  const d = c.createLinearGradient(0, ufuk, 0, H); d.addColorStop(0, z.deniz[0]); d.addColorStop(1, z.deniz[1]); c.fillStyle = d; c.fillRect(0, ufuk, W, H - ufuk);
  c.save(); c.translate((W - siluetEn) / 2, ufuk - siluetBoy + 1); c.scale(siluetEn / 600, siluetEn / 600); c.fillStyle = z.cami; c.fill(new Path2D(SILUET)); c.restore();
  }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  for (const s of yer.l) { c.font = s.font; c.direction = s.yon; c.fillStyle = z[s.renk]; c.fillText(s.s, W / 2, bas + s.y); }
  // İmza
  const y = imza, m = kare ? 66 : 84; c.direction = 'ltr'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = `600 ${m * .66}px ${METIN}`; const x = (W - c.measureText('Ufuk').width - m * 1.16) / 2;
  c.save(); c.translate(x, y - m / 2); c.scale(m / 350, m / 350); c.translate(-82, -88); c.fillStyle = z.vurgu; c.fill(new Path2D(MARKA)); c.restore();
  c.fillStyle = z.yazi; c.fillText('Ufuk', x + m * 1.16, y + m * .04);
  return { sigdi: true, arapcasiz };
}
/** Resmi kırpıp yerleştirir, yazının ve imzanın altını okunacak kadar karartır. */
function resimCiz(c, r, W, H, z, ...bolge) {
  const o = Math.max(W / r.width, H / r.height), w = r.width * o, h = r.height * o;
  c.drawImage(r, (W - w) / 2, Math.min(0, Math.max(H - h, H / 2 - h * z.odak)), w, h);
  const k = document.createElement('canvas'); k.width = k.height = 72; const kc = k.getContext('2d', { willReadFrequently: true });
  const koyu = bolge.map(([a, b]) => { kc.drawImage(c.canvas, 80, a, W - 160, b - a, 0, 0, 72, 72); return Math.max(z.koyu || 0, karartma(kc.getImageData(0, 0, 72, 72).data)); });
  if (z.koyu) { c.fillStyle = `rgba(6,10,28,${Math.max(...koyu)})`; c.fillRect(0, 0, W, H); return; }
  bolge.forEach(([a, b], i) => {
    if (!koyu[i]) return;
    const pay = 170, g = c.createLinearGradient(0, a - pay, 0, b + pay), p = pay / (b - a + 2 * pay), q = koyu[i];
    // Kenarlar yumuşak iner: bant gibi görünmez.
    for (let t = 0; t <= 8; t++) { const s = t / 8, y = q * s * s * (3 - 2 * s); g.addColorStop(p * s, `rgba(6,10,28,${y})`); g.addColorStop(1 - p * s, `rgba(6,10,28,${y})`); }
    c.fillStyle = g; c.fillRect(0, a - pay, W, b - a + 2 * pay);
  });
}

/** Telefon fotoğrafı 50 MB ve üstü bellek tutabilir: karta yetecek boya indirilir, büyüğü hemen bırakılır. */
function kucult(r) {
  const o = Math.min(1, Math.max(1080 / r.width, 1920 / r.height)), t = document.createElement('canvas');
  t.width = Math.round(r.width * o); t.height = Math.round(r.height * o);
  const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(r, 0, 0, t.width, t.height); r.close?.();
  return t;
}

const TEBRIK = { 'Ramazan başlangıcı': 'Hayırlı Ramazanlar', 'Kadir Gecesi': 'Kadir Geceniz mübarek olsun', 'Kurban Bayramı arefesi': 'Arefe Gününüz mübarek olsun', 'Hicri yılbaşı': 'Hicri yeni yılınız mübarek olsun', 'Aşure Günü': 'Aşure Gününüz mübarek olsun', 'Üç ayların başlangıcı': 'Üç aylarınız mübarek olsun' };
/** Paylaşılan bağlantının adı: 'Miraç Kandili' için 'mirac-kandili' */
export const kisaAd = ad => ad.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z]+/g, '-');
export const tebrik = ad => TEBRIK[ad] || ad.replace(/Kandili$/, 'Kandiliniz').replace(/Bayramı$/, 'Bayramınız') + ' mübarek olsun';

/** kaynaklar(): [{ id, ad, kart(n) }] listesi verir. n, "Başka söz" düğmesiyle artar. */
export function durumKur({ $, el, oku, yaz, ileti, kaynaklar }) {
  const d = oku('durum', { zemin: 'aksam', kare: false });
  const adres = k => new URL((EN ? 'en/' : '') + (k.yol || (EN ? '' : '.')), SITE).href;
  const resimler = {}; let foto = null;
  const resimAl = id => id === 'foto' ? foto : RESIM[id] ? resimler[id] ||= new Promise((ok, hata) => { const r = new Image(); r.onload = () => ok(r); r.onerror = () => { delete resimler[id]; hata(); }; r.src = `zemin/${id}.jpg`; }) : null;
  const zeminSec = id => { d.zemin = id; if (id !== 'foto') yaz('durum', d); goster(); };
  $('durum-foto').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { foto = kucult(await createImageBitmap(f)); zeminSec('foto'); } catch { ileti(T('Bu fotoğraf açılamadı. Başka bir fotoğraf dene.', 'This photo could not be opened. Try another one.')); }
  };
  let bag = '', liste = [], secili = null, n = 0, dosya = null, sira = 0;
  const sec = (kutu, ogeler, bu, f) => kutu.replaceChildren(...ogeler.map(([id, ad]) => { const b = el('button', { type: 'button', textContent: ad }); b.setAttribute('aria-pressed', id === bu); b.onclick = () => f(id); return b; }));
  /* Şerit bir kez kurulur ki seçim yaparken kaydırma yeri kaybolmasın. */
  function zeminYaz() {
    const kutu = $('durum-zemin');
    if (!kutu.children.length) {
      const dugme = (id, ad, zemin) => { const b = el('button', { type: 'button', className: 'zemin' }); b.dataset.id = id; b.setAttribute('aria-label', ad); if (zemin) b.style.background = zemin; b.onclick = () => zeminSec(id); return b; };
      const f = dugme('foto', T('Kendi fotoğrafın', 'Your own photo')); f.innerHTML = '<svg class="ik" aria-hidden="true"><use href="#i-foto"/></svg><span>' + T('Fotoğrafın', 'Your photo') + '</span>'; f.onclick = () => $('durum-foto').click();
      const say = Object.keys(RESIM).length;
      kutu.replaceChildren(f, ...Object.entries(RESIM).map(([id, z], i) => dugme(id, z.ad, `url(zemin/serit.jpg) ${i / (say - 1) * 100}% 0/${say * 100}% 100%`)),
        ...Object.entries(ZEMIN).map(([id, z]) => dugme(id, z.ad, `linear-gradient(${z.gok.map(([p, r]) => `${r} ${p * 62}%`).join(',')},${z.deniz[0]} 62%,${z.deniz[1]})`)));
    }
    for (const b of kutu.children) b.setAttribute('aria-pressed', b.dataset.id === d.zemin);
  }
  async function goster() {
    const s = ++sira, k = secili.kart(n); dosya = null; bag = adres(k);
    sec($('durum-tur'), liste.map(x => [x.id, x.ad]), secili.id, id => { secili = liste.find(x => x.id === id); n = 0; goster(); });
    zeminYaz();
    sec($('durum-boy'), [['0', T('Durum', 'Status')], ['1', T('Kare', 'Square')]], d.kare ? '1' : '0', id => { d.kare = id === '1'; yaz('durum', d); goster(); });
    $('durum-tur').hidden = liste.length < 2; $('durum-baska').hidden = !secili.cok; $('durum-gonder').disabled = true;
    const yazi = [k.baslik, k.metin, k.kaynak].filter(Boolean).join(' ');
    await Promise.all([document.fonts.load(`500 40px ${METIN}`, yazi + 'ğşıİ'), document.fonts.load(`600 40px ${METIN}`, yazi + 'ğşıİ'), document.fonts.load(`40px Ayet`, k.ar || 'ا'), document.fonts.load(`40px Arapca`, k.ar || 'ا')]).catch(() => {});
    let resim = null;
    try { resim = await resimAl(d.zemin); } catch { if (s === sira) { ileti(T('Görsel indirilemedi. İnternetini kontrol et.', 'The picture could not be downloaded. Check your connection.')); d.zemin = 'aksam'; zeminYaz(); } }
    if (s !== sira) return;
    const t = $('durum-tuval'), r = ciz(t, k, d.zemin, d.kare, resim);
    t.hidden = !r.sigdi; t.setAttribute('aria-label', yazi);
    $('durum-not').textContent = !r.sigdi ? EN ? `This text does not fit the ${d.kare ? 'square. Try the status size.' : 'picture. No picture was made, so that the verse is not cut.'}` : `Bu metin ${d.kare ? 'kareye' : 'görsele'} sığmıyor. ${d.kare ? 'Durum boyunu dene.' : 'Ayeti kesmemek için görsel hazırlanmadı.'}` : r.arapcasiz ? T('Uzun olduğu için yalnızca meali yazıldı.', 'It is long, so only the translation is shown.') : '';
    if (!r.sigdi) return;
    t.toBlob(b => { if (s !== sira || !b) return; dosya = new File([b], `ufuk-${secili.id}.jpg`, { type: 'image/jpeg' }); $('durum-gonder').disabled = false; $('durum-gonder').textContent = navigator.canShare?.({ files: [dosya] }) ? T('Paylaş', 'Share') : T('Görseli indir', 'Download picture'); }, 'image/jpeg', .93);
  }
  // Görseli yana kaydırınca sıradaki zemin gelir.
  let x0 = null;
  $('durum-sahne').addEventListener('pointerdown', e => { x0 = e.clientX; });
  $('durum-sahne').addEventListener('pointerup', e => {
    const f = x0 == null ? 0 : e.clientX - x0, l = [...Object.keys(RESIM), ...Object.keys(ZEMIN)], i = l.indexOf(d.zemin); x0 = null;
    if (Math.abs(f) < 40) return;
    zeminSec(l[(i + (f < 0 ? 1 : l.length - 1) + l.length) % l.length]);
    $('durum-zemin').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  });
  $('durum-baska').onclick = () => { n++; goster(); };
  $('durum-gonder').onclick = async () => {
    if (!dosya) return;
    if (navigator.canShare?.({ files: [dosya] })) { try { await navigator.share({ files: [dosya] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(dosya); el('a', { href: u, download: dosya.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    ileti(T('Görsel indirildi.', 'Picture downloaded.'), 6000);
  };
  // Yalnızca adres gönderilir: WhatsApp gibi uygulamalar onu resimli karta çevirir.
  $('durum-bag').onclick = async () => {
    try { if (navigator.share) { await navigator.share({ url: bag }); return; } await navigator.clipboard.writeText(bag); ileti(T('Kartın bağlantısı kopyalandı.', 'Card link copied.')); }
    catch (e) { if (e.name !== 'AbortError') ileti(bag, 8000); }
  };
  /** tur: listeden bir id ya da hazır kart nesnesi */
  return { ac(tur) {
    liste = kaynaklar(); n = 0;
    if (tur && typeof tur === 'object') liste = [{ id: 'secilen', ad: tur.ad, kart: () => tur.kart }];
    secili = liste.find(x => x.id === tur) || liste[0];
    if (d.zemin === 'foto' && !foto || !(d.zemin in RESIM || d.zemin in ZEMIN || d.zemin === 'foto')) d.zemin = 'aksam';
    goster(); $('d-durum').showModal(); $('durum-zemin').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  } };
}
