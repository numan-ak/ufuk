// Vakit, güneş, ay ve kıble hesapları. Hem tarayıcı hem sunucu bu dosyayı kullanır.
import { CalculationMethod, Coordinates, PrayerTimes, HighLatitudeRule, Madhab } from '../vendor/adhan.js';
import { EN, NAMAZ_EN, AY_EN } from './dil.js';

const D = Math.PI / 180;
export const GUN = 86400000;
export const VAKITLER = [
  { id: 'imsak', ad: 'İmsak', yonelme: 'İmsaka', kaynak: 'fajr' },
  { id: 'gunes', ad: 'Güneş', yonelme: 'Güneşe', kaynak: 'sunrise' },
  { id: 'ogle', ad: 'Öğle', yonelme: 'Öğleye', kaynak: 'dhuhr' },
  { id: 'ikindi', ad: 'İkindi', yonelme: 'İkindiye', kaynak: 'asr' },
  { id: 'aksam', ad: 'Akşam', yonelme: 'Akşama', kaynak: 'maghrib' },
  { id: 'yatsi', ad: 'Yatsı', yonelme: 'Yatsıya', kaynak: 'isha' }
];
if (EN) for (const v of VAKITLER) Object.assign(v, { ad: NAMAZ_EN[v.id], yonelme: NAMAZ_EN[v.id] });

/* Hesap yöntemleri: kimlik, Türkçe ad, İngilizce ad */
export const YONTEMLER = [
  ['Turkey', 'Diyanet', 'Diyanet, Türkiye'], ['MuslimWorldLeague', 'Dünya İslam Birliği', 'Muslim World League'], ['NorthAmerica', 'Kuzey Amerika (ISNA)', 'North America (ISNA)'],
  ['MoonsightingCommittee', 'Moonsighting Committee', 'Moonsighting Committee'], ['UmmAlQura', 'Ümmü’l Kura, Mekke', 'Umm al-Qura, Makkah'], ['Egyptian', 'Mısır', 'Egyptian Survey Authority'],
  ['Karachi', 'Karaçi', 'University of Karachi'], ['Dubai', 'Dubai', 'Dubai'], ['Kuwait', 'Kuveyt', 'Kuwait'], ['Qatar', 'Katar', 'Qatar'], ['Singapore', 'Singapur, Malezya, Endonezya', 'Singapore, Malaysia, Indonesia'], ['Tehran', 'Tahran', 'Tehran']
];
const HANEFI = /^Asia\/(Karachi|Kolkata|Calcutta|Dhaka|Kabul|Tashkent|Samarkand|Almaty|Bishkek|Dushanbe)$/;
/** Yerin saat dilimine göre o ülkede yaygın olan yöntem. */
export function yontemBul(tz) {
  const b = [[/^Europe\/Istanbul$/, 'Turkey'], [/^(America|US|Canada)\/|^Pacific\/Honolulu$/, 'NorthAmerica'], [/^Asia\/(Riyadh|Aden)$/, 'UmmAlQura'], [/^Africa\/(Cairo|Tripoli|Khartoum)$/, 'Egyptian'], [/^Asia\/Tehran$/, 'Tehran'],
    [/^Asia\/(Dubai|Muscat)$/, 'Dubai'], [/^Asia\/Kuwait$/, 'Kuwait'], [/^Asia\/(Qatar|Bahrain)$/, 'Qatar'], [/^Asia\/(Singapore|Kuala_Lumpur|Kuching|Brunei|Jakarta|Makassar|Jayapura|Pontianak)$/, 'Singapore'], [HANEFI, 'Karachi']].find(([r]) => r.test(tz));
  return { yontem: b ? b[1] : 'MuslimWorldLeague', hanefi: HANEFI.test(tz) };
}

const bicimler = new Map();
function bicim(tz) {
  if (!bicimler.has(tz)) {
    bicimler.set(tz, new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric'
    }));
  }
  return bicimler.get(tz);
}

/** Verilen anın, verilen saat dilimindeki takvim parçaları. */
export function parcalar(ms, tz) {
  const p = {};
  for (const { type, value } of bicim(tz).formatToParts(ms)) p[type] = +value;
  return p;
}

export function saat(ms, tz) {
  const p = parcalar(ms, tz);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export function gunBasi(ms, tz) {
  const p = parcalar(ms, tz);
  return Math.floor(ms / 1000) * 1000 - (p.hour * 3600 + p.minute * 60 + p.second) * 1000;
}

/** Yerin yöntemi, yazılmamışsa Diyanet (imsak 18°, yatsı 17°, temkinli). Sonuçlar dakikaya yuvarlıdır. */
export function gunVakitleri(yer, ms) {
  const p = parcalar(ms, yer.tz);
  const k = new Coordinates(yer.lat, yer.lng);
  const yontem = (YONTEMLER.some(y => y[0] === yer.yontem) ? CalculationMethod[yer.yontem] : CalculationMethod.Turkey)();
  if (yer.hanefi) yontem.madhab = Madhab.Hanafi;
  yontem.highLatitudeRule = HighLatitudeRule.recommended(new Coordinates(Math.abs(yer.lat), yer.lng));
  // Diyanet, Türkiye dışında yatsıyı 16° alır ve kuzeyde geceyi kısaltır. Oranlar Diyanet'in Almanya takvimleriyle denendi, kalan fark imsakta erken yöndedir.
  if (yontem.method === 'Turkey' && yer.tz !== 'Europe/Istanbul') {
    yontem.ishaAngle = 16;
    if (Math.abs(yer.lat) > 45) yontem.nightPortions = () => ({ fajr: 1 / 4.5, isha: 1 / 5 });
  }
  // Ümmü'l Kurâ takviminde ramazanda yatsı akşamdan iki saat sonradır.
  if (yontem.method === 'UmmAlQura' && hicri(ms, yer.tz).ay === 9) yontem.ishaInterval = 120;
  let h = new PrayerTimes(k, new Date(p.year, p.month - 1, p.day), yontem);
  // Tarih çizgisinin doğusundan +13 saat kullanan adalarda (Samoa, Tonga, Kiribati) hesap bir gün ileri düşer.
  if (yer.lng < -150 && parcalar(h.dhuhr.getTime(), yer.tz).day !== p.day) h = new PrayerTimes(k, new Date(p.year, p.month - 1, p.day - 1), yontem);
  return VAKITLER.map(v => ({ ...v, an: h[v.kaynak].getTime() }));
}

/** Güneşin yüksekliği ve kuzeyden saat yönünde açısı, derece. */
export function gunes(ms, lat, lng) {
  const n = ms / GUN + 2440587.5 - 2451545;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * D;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D;
  const eps = (23.439 - 4e-7 * n) * D;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const yildiz = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * D;
  const H = yildiz + lng * D - ra;
  const f = lat * D;
  const yukseklik = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const aci = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  return { yukseklik: yukseklik / D, aci: ((aci / D) + 360) % 360 };
}

/** Ayın evresi: 0 yeni ay, 0.5 dolunay, 1 yeniden yeni ay. */
export function ayEvresi(ms) {
  const e = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / GUN / 29.530588853) % 1;
  return e < 0 ? e + 1 : e;
}

const KABE = { lat: 21.4225, lng: 39.8262 };
export function kible(lat, lng) {
  const a = lat * D, b = KABE.lat * D, d = (KABE.lng - lng) * D;
  const aci = Math.atan2(Math.sin(d), Math.cos(a) * Math.tan(b) - Math.sin(a) * Math.cos(d));
  const km = 6371 * Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(d)));
  return { aci: ((aci / D) + 360) % 360, km };
}

export const farkAci = (a, b) => ((a - b + 540) % 360) - 180;

/** Güneşin tam kıble yönünde (ya da tam arkasında) olduğu an. */
export function kibleSaati(yer, ms) {
  const bas = gunBasi(ms, yer.tz), q = kible(yer.lat, yer.lng).aci;
  let golge = null;
  for (const ters of [0, 180]) {
    let once = null;
    for (let d = 0; d < 1440; d++) {
      const g = gunes(bas + d * 60000, yer.lat, yer.lng);
      const f = farkAci(g.aci, q + ters);
      if (once !== null && Math.sign(once) !== Math.sign(f) && Math.abs(f) < 20 && g.yukseklik > 3) {
        const an = bas + d * 60000;
        if (!ters) return { an, ters: false };
        golge = { an, ters: true };
      }
      once = f;
    }
  }
  return golge;
}

// Hicri ay başlangıçları: Diyanet takvimi (Recep 1448 ile Recep 1449 arası).
const AYLAR = ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir',
  'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'].map((a, i) => (EN ? AY_EN[i] : a));
const BASLAR = [
  [2026, 12, 10, 7, 1448], [2027, 1, 9, 8, 1448], [2027, 2, 8, 9, 1448], [2027, 3, 9, 10, 1448],
  [2027, 4, 8, 11, 1448], [2027, 5, 7, 12, 1448], [2027, 6, 6, 1, 1449], [2027, 7, 5, 2, 1449],
  [2027, 8, 3, 3, 1449], [2027, 9, 2, 4, 1449], [2027, 10, 1, 5, 1449], [2027, 10, 31, 6, 1449],
  [2027, 11, 29, 7, 1449]
].map(([y, a, g, ay, yil]) => ({ gun: Date.UTC(y, a - 1, g) / GUN, ay, yil }));

export function hicri(ms, tz) {
  const p = parcalar(ms, tz);
  const gun = Date.UTC(p.year, p.month - 1, p.day) / GUN;
  const son = BASLAR[BASLAR.length - 1];
  if (gun >= BASLAR[0].gun && gun < son.gun + 29) {
    const b = BASLAR.findLast(x => x.gun <= gun);
    return { gun: gun - b.gun + 1, ay: b.ay, ad: AYLAR[b.ay - 1], yil: b.yil };
  }
  const q = {};
  for (const { type, value } of new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',
    { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(gun * GUN)) q[type] = parseInt(value, 10);
  return { gun: q.day, ay: q.month, ad: AYLAR[q.month - 1], yil: q.year };
}

// Diyanet 2027 dini günler takvimi.
export const DINI_GUNLER = [
  ['2027-01-04', 'Miraç Kandili'], ['2027-01-22', 'Berat Kandili'], ['2027-02-08', 'Ramazan başlangıcı'],
  ['2027-03-05', 'Kadir Gecesi'], ['2027-03-09', 'Ramazan Bayramı'], ['2027-05-15', 'Kurban Bayramı arefesi'],
  ['2027-05-16', 'Kurban Bayramı'], ['2027-06-06', 'Hicri yılbaşı'], ['2027-06-15', 'Aşure Günü'],
  ['2027-08-13', 'Mevlid Kandili'], ['2027-11-29', 'Üç ayların başlangıcı'], ['2027-12-02', 'Regaip Kandili'],
  ['2027-12-24', 'Miraç Kandili']
].map(([t, ad]) => ({ gun: Date.parse(t) / GUN, ad }));

export function gelecekGunler(ms, tz) {
  const p = parcalar(ms, tz);
  const bugun = Date.UTC(p.year, p.month - 1, p.day) / GUN;
  return DINI_GUNLER.filter(g => g.gun >= bugun).map(g => ({ ...g, kalan: g.gun - bugun }));
}

/** Namaz günü imsakla başlar: gece yarısından imsağa kadar hâlâ dünün yatsısı sürer. O günün içinden bir an döner. */
export const namazAni = (yer, ms) => (ms < gunVakitleri(yer, ms)[0].an ? gunBasi(ms, yer.tz) - GUN / 2 : ms);
