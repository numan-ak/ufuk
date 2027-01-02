// Vakte ve güne bağlı sünnetler. Açıklamalar özet anlatımdır, kaynak satırı hadis kitabını, bölümünü ve bab ya da hadis numarasını gösterir.
import { sunnetEn } from './sunneten.js';
import { EN } from './dil.js';
import { gunVakitleri, hicri, parcalar, gunBasi, saat, GUN } from './vakit.js';

const DK = 60000;

/** Bir günün bütün verileri. ms o günün herhangi bir anı olabilir. Sonuç saklanır, değiştirilmez: 60 günlük plan her günü üç kez sorar. */
const bellek = new Map();
export function gunBilgisi(yer, ms) {
  const k = [yer.lat, yer.lng, yer.tz, yer.yontem, !!yer.hanefi, gunBasi(ms, yer.tz)].join();
  let g = bellek.get(k);
  if (!g) { if (bellek.size > 150) bellek.clear(); bellek.set(k, g = gunHesapla(yer, ms)); }
  return g;
}
function gunHesapla(yer, ms) {
  const v = Object.fromEntries(gunVakitleri(yer, ms).map(x => [x.id, x.an]));
  const p = parcalar(ms, yer.tz);
  return {
    v, yer, bas: gunBasi(ms, yer.tz), haftaGunu: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(),
    h: hicri(ms, yer.tz), sira: Math.floor(Date.UTC(p.year, p.month - 1, p.day) / GUN)
  };
}

const ramazan = g => g.h.ay === 9;
// Ramazan Bayramının ilk günü ile Kurban Bayramının dört günü oruç tutulmaz.
export const orucYasak = g => (g.h.ay === 10 && g.h.gun === 1) || (g.h.ay === 12 && g.h.gun >= 10 && g.h.gun <= 13);
const nafile = g => !ramazan(g) && !orucYasak(g);

/*
  gun(g, yarin): bugün geçerli mi (yazılmazsa her gün)
  pencere(g, once, yarin): [başlangıç, bitiş]
  hatirlat(g, once, yarin): bildirim anı
  uzun: pencere kaç gün önce açılmış olabilir (yazılmazsa 1)
  Oruçlar bir gün önceden, akşam namazından sonra hatırlatılır.
*/
const aksamdan = g => g.v.aksam + 60 * DK;
const oruc = kosul => ({
  gun: (g, y) => kosul(y),
  pencere: (g, o, y) => [g.v.aksam, y.v.aksam],
  hatirlat: aksamdan
});

export const SUNNETLER = [
  {
    id: 'teheccud', grup: 'gunluk', ad: 'Teheccüd', bildirim: 'Teheccüd vakti',
    ne: 'Gecenin son üçte birinde kalkıp namaz kılmak, dua ve istiğfar etmek.',
    kaynak: 'Buhârî, Teheccüd, 14',
    pencere: (g, o) => [g.v.imsak - (g.v.imsak - o.v.aksam) / 3, g.v.imsak],
    hatirlat: g => g.v.imsak - 45 * DK, ne_zaman: 'İmsaktan 45 dakika önce', sus: ramazan
  },
  {
    id: 'sabahsunneti', grup: 'gunluk', ad: 'Sabahın iki rekâtı', bildirim: 'Sabahın iki rekât sünneti',
    ne: 'Sabah namazının farzından önce iki rekât kılmak. Dünyadan ve içindekilerden hayırlı olduğu bildirilir.',
    kaynak: 'Müslim, Müsâfirîn, 96',
    pencere: g => [g.v.imsak, g.v.gunes], hatirlat: g => g.v.gunes - 60 * DK, ne_zaman: 'Güneşten 1 saat önce'
  },
  {
    id: 'sabahzikri', grup: 'gunluk', ad: 'Sabah zikri', bildirim: 'Sabah zikri',
    ne: 'İhlâs, Felak ve Nâs surelerini üçer kez, ardından seyyidü’l istiğfarı okumak.',
    kaynak: 'Ebû Dâvûd, Edeb, 101; Buhârî, Deavât, 2',
    pencere: g => [g.v.imsak, g.v.gunes], hatirlat: g => g.v.gunes - 20 * DK, ne_zaman: 'Güneşten 20 dakika önce'
  },
  {
    id: 'kusluk', grup: 'gunluk', ad: 'Kuşluk namazı', bildirim: 'Kuşluk vakti',
    ne: 'En az iki rekât. Bedendeki her eklem için verilecek sadakanın yerini tuttuğu bildirilir.',
    kaynak: 'Müslim, Müsâfirîn, 84',
    pencere: g => [g.v.gunes + 50 * DK, g.v.ogle - 45 * DK], hatirlat: g => g.v.gunes + 60 * DK,
    ne_zaman: 'Güneş doğduktan 1 saat sonra', varsayilan: true
  },
  {
    id: 'aksamzikri', grup: 'gunluk', ad: 'Akşam zikri', bildirim: 'Akşam zikri',
    ne: 'Sabah okunan üç sureyi ve seyyidü’l istiğfarı akşam da tekrarlamak.',
    kaynak: 'Ebû Dâvûd, Edeb, 101; Buhârî, Deavât, 2',
    pencere: g => [g.v.ikindi, g.v.yatsi], hatirlat: g => g.v.aksam - 30 * DK, ne_zaman: 'Akşamdan 30 dakika önce', sus: ramazan
  },
  {
    id: 'uyku', grup: 'gunluk', ad: 'Uyumadan önce', bildirim: 'Uyumadan önce',
    ne: 'Abdest alıp sağ yana yatmak. İhlâs, Felak ve Nâs surelerini okuyup avuçlara üfleyerek bedene sürmek.',
    kaynak: 'Buhârî, Vudû, 75; Fezâilü’l Kur’ân, 14',
    pencere: (g, o, y) => [Math.max(g.v.yatsi + 45 * DK, g.bas + 22 * 60 * DK), Math.max(y.bas + 60 * DK, g.v.yatsi + 90 * DK)],
    hatirlat: g => Math.max(g.v.yatsi + 45 * DK, g.bas + 22.5 * 60 * DK), ne_zaman: '22:30, yazın yatsıdan sonra', varsayilan: true
  },
  {
    id: 'kehf', grup: 'cuma', ad: 'Kehf suresi', bildirim: 'Bugün cuma: Kehf suresi',
    ne: 'Cuma günü Kehf suresini okumak. İki cuma arasını aydınlattığı rivayet edilir.',
    kaynak: 'Hâkim, Müstedrek; Beyhakî, Sünen',
    gun: g => g.haftaGunu === 5, pencere: g => [g.v.imsak, g.v.aksam], hatirlat: g => g.v.gunes + 90 * DK, ne_zaman: 'Cuma sabahı'
  },
  {
    id: 'cuma', grup: 'cuma', ad: 'Cuma hazırlığı', bildirim: 'Cumaya hazırlık',
    ne: 'Gusül almak, dişleri misvakla temizlemek, güzel koku sürünmek ve namaza erken gitmek.',
    kaynak: 'Buhârî, Cum’a, 3, 4 ve 6',
    gun: g => g.haftaGunu === 5, pencere: g => [g.v.imsak, g.v.ogle], hatirlat: g => g.v.ogle - 120 * DK,
    ne_zaman: 'Cuma namazından 2 saat önce', varsayilan: true
  },
  {
    id: 'salavat', grup: 'cuma', ad: 'Çokça salavat', bildirim: 'Cuma günü çokça salavat',
    ne: 'Cuma günü Peygamberimize çokça salavat getirmek. Salavatların ona arz edildiği bildirilir.',
    kaynak: 'Ebû Dâvûd, Salât, 201', zikir: 'salavat',
    gun: g => g.haftaGunu === 5, pencere: g => [g.v.imsak, g.v.aksam], hatirlat: g => g.v.ogle + 75 * DK, ne_zaman: 'Cuma namazından sonra'
  },
  {
    id: 'icabet', grup: 'cuma', ad: 'İcabet saati', bildirim: 'Cuma icabet saati',
    ne: 'Cuma günü duaların kabul edildiği an. Bir rivayette ikindiden sonraki son saatte aranması tavsiye edilir, bir başka rivayette imamın minbere oturmasından namazın bitimine kadar olduğu bildirilir.',
    kaynak: 'Ebû Dâvûd, Salât, 202; Müslim, Cum’a, 16',
    gun: g => g.haftaGunu === 5, pencere: g => [g.v.ikindi, g.v.aksam], hatirlat: g => g.v.aksam - 45 * DK, ne_zaman: 'Cuma, akşamdan 45 dakika önce'
  },
  {
    id: 'pazartesi', grup: 'oruc', ad: 'Pazartesi ve perşembe orucu', bildirim: 'Yarın oruç günü',
    ne: 'Amellerin arz edildiği bu iki günü Peygamberimiz oruçlu geçirmeyi severdi.',
    kaynak: 'Tirmizî, Savm, 44', ne_zaman: 'Pazar ve çarşamba akşamı',
    ...oruc(y => (y.haftaGunu === 1 || y.haftaGunu === 4) && nafile(y))
  },
  {
    id: 'beyaz', grup: 'oruc', ad: 'Aydınlık günler orucu', bildirim: 'Yarın aydınlık günler başlıyor',
    ne: 'Her hicri ayın 13, 14 ve 15. günlerinde oruç tutmak (eyyâmı bîd).',
    kaynak: 'Tirmizî, Savm, 54', ne_zaman: 'Hicri ayın 12. günü akşamı',
    ...oruc(y => nafile(y) && y.h.gun === (y.h.ay === 12 ? 14 : 13)),
    pencere: (g, o, y) => [g.v.aksam, y.v.aksam + (y.h.ay === 12 ? 1 : 2) * GUN], uzun: 3
  },
  {
    id: 'asure', grup: 'oruc', ad: 'Aşure orucu', bildirim: 'Yarın 9 Muharrem',
    ne: 'Muharremin 9. ve 10. günlerinde oruç tutmak.',
    kaynak: 'Müslim, Sıyâm, 134; Tirmizî, Savm, 50', ne_zaman: '8 Muharrem akşamı',
    ...oruc(y => y.h.ay === 1 && y.h.gun === 9), pencere: (g, o, y) => [g.v.aksam, y.v.aksam + GUN], uzun: 2
  },
  {
    id: 'arefe', grup: 'oruc', ad: 'Arefe orucu', bildirim: 'Yarın Kurban Bayramı arefesi',
    ne: 'Hacda olmayanların Kurban Bayramından önceki günü oruçlu geçirmesi.',
    kaynak: 'Müslim, Sıyâm, 196', ne_zaman: '8 Zilhicce akşamı',
    ...oruc(y => y.h.ay === 12 && y.h.gun === 9)
  },
  {
    id: 'sevval', grup: 'oruc', ad: 'Şevval orucu', bildirim: 'Şevval orucu başlıyor',
    ne: 'Ramazandan sonra şevval ayında altı gün oruç tutmak. Peş peşe olması gerekmez.',
    kaynak: 'Müslim, Sıyâm, 204', ne_zaman: 'Bayramın ilk günü akşamı',
    ...oruc(y => y.h.ay === 10 && y.h.gun === 2), pencere: (g, o, y) => [g.v.aksam, y.v.aksam + 27 * GUN], uzun: 28
  },
  {
    id: 'sahur', grup: 'ozel', ad: 'Sahura kalkmak', bildirim: 'Sahur vakti',
    ne: 'Sahur yapmak. Sahurda bereket olduğu bildirilir.',
    kaynak: 'Müslim, Sıyâm, 45', gun: ramazan,
    pencere: g => [g.v.imsak - 120 * DK, g.v.imsak], hatirlat: g => g.v.imsak - 60 * DK, ne_zaman: 'Ramazanda, imsaktan 1 saat önce', varsayilan: true
  },
  {
    id: 'iftar', grup: 'ozel', ad: 'Hurma ve suyla iftar', bildirim: 'İftara 10 dakika',
    ne: 'Vakit girince beklemeden orucu açmak, hurmayla, yoksa suyla başlamak.',
    kaynak: 'Buhârî, Savm, 45; Ebû Dâvûd, Savm, 21', gun: ramazan,
    pencere: g => [g.v.aksam - 30 * DK, g.v.aksam + 30 * DK], hatirlat: g => g.v.aksam - 10 * DK, ne_zaman: 'Ramazanda, akşamdan 10 dakika önce', varsayilan: true
  },
  {
    id: 'bayram', grup: 'ozel', ad: 'Bayram sabahı', bildirim: 'Bayramınız mübarek olsun',
    ne: 'Yıkanıp güzel giyinmek, Ramazan Bayramında çıkmadan birkaç hurma yemek, namazdan farklı yoldan dönmek.',
    kaynak: 'Buhârî, Îdeyn, 1, 4 ve 24; Muvatta, Îdeyn, 2',
    gun: g => (g.h.ay === 10 && g.h.gun === 1) || (g.h.ay === 12 && g.h.gun === 10),
    pencere: g => [g.v.imsak, g.v.gunes + 90 * DK], hatirlat: g => g.v.gunes - 60 * DK, ne_zaman: 'Bayram günü, güneşten 1 saat önce', varsayilan: true
  }
];

// Belli bir vakti olmayan sünnetler. Her gün biri "günün sünneti" olur.
export const HER_AN = [
  { ad: 'Selamı yaymak', ne: 'Tanıdığına da tanımadığına da selam vermek. Sevginin yolu olarak öğretilir.', kaynak: 'Buhârî, Îmân, 20; Müslim, Îmân, 93' },
  { ad: 'Güler yüz', ne: 'Karşındakine tebessüm etmek de sadaka sayılır.', kaynak: 'Tirmizî, Birr, 36' },
  { ad: 'Sağdan başlamak', ne: 'Giyinirken, taranırken ve temizlenirken sağ taraftan başlamak.', kaynak: 'Buhârî, Vudû, 31' },
  { ad: 'Sağ elle yemek', ne: 'Yemeği ve suyu sağ elle almak.', kaynak: 'Müslim, Eşribe, 105' },
  { ad: 'Misvak', ne: 'Namazdan önce ağzı ve dişleri temizlemek.', kaynak: 'Müslim, Tahâret, 42' },
  { ad: 'Ezanla kamet arasında dua', ne: 'Bu aralıkta edilen duanın geri çevrilmediği bildirilir.', kaynak: 'Ebû Dâvûd, Salât, 35' },
  { ad: 'Namazdan sonra tesbih', ne: '33 sübhânallah, 33 elhamdülillah, 33 Allahu ekber, ardından yüze tamamlamak için bir kez “Lâ ilâhe illallahü vahdehû lâ şerîke leh, lehü’l mülkü ve lehü’l hamdü ve hüve alâ külli şey’in kadîr.”', kaynak: 'Müslim, Mesâcid, 146', zikir: 'namaz' },
  { ad: 'Günde on iki rekât', ne: 'Farzların yanında sabah 2, öğleden önce 4, sonra 2, akşam 2, yatsı 2 rekât.', kaynak: 'Müslim, Müsâfirîn, 101; Tirmizî, Salât, 189' }
];
if (EN) for (const l of [SUNNETLER, HER_AN]) for (const s of l) Object.assign(s, sunnetEn(s));
export const gununSunneti = g => HER_AN[g.sira % HER_AN.length];

/** Verilen anda penceresi açık olan sünnetler. */
export function simdikiler(yer, ms) {
  const liste = [];
  for (const k of [-1, 0]) {
    const [o, g, y] = [k - 1, k, k + 1].map(d => gunBilgisi(yer, ms + d * GUN));
    for (const s of SUNNETLER) {
      if (s.gun && !s.gun(g, y)) continue;
      const [a, b] = s.pencere(g, o, y);
      if (ms >= a && ms < b && !liste.some(x => x.s === s)) liste.push({ s, bas: a, bitis: b });
    }
  }
  return liste.sort((a, b) => (a.bitis - a.bas) - (b.bitis - b.bas));
}

/** O günün sünnet bildirimleri. */
export function sunnetBildirimleri(yer, secim, ms, dil) {
  if (!secim.length) return [];
  const en = dil === 'en', cevir = s => (en ? sunnetEn(s) : s);
  const [o, g, y] = [-1, 0, 1].map(d => gunBilgisi(yer, ms + d * GUN));
  const l = SUNNETLER.filter(s => secim.includes(s.id) && (!s.gun || s.gun(g, y)) && !s.sus?.(g)).map(cevir)
    .map(s => ({ an: Math.max(s.hatirlat(g, o, y), s.pencere(g, o, y)[0]), // kuzeyde kısa gecelerde vakit girmeden haber verilmesin
      id: s.id, baslik: s.bildirim, metin: s.ne, sekme: 'sunnet' }));
  if (secim.includes('gunun')) {
    const s = cevir(gununSunneti(g));
    l.push({ an: Math.max(g.v.gunes + 30 * DK, g.bas + 9.5 * 60 * DK), id: 'gunun', baslik: `${en ? 'Sunnah of the day' : 'Günün sünneti'}: ${s.ad}`, metin: s.ne, sekme: 'sunnet' });
  }
  return l;
}
export const SECILEBILIR = new Set([...SUNNETLER.map(s => s.id), 'gunun']);
export { saat };
