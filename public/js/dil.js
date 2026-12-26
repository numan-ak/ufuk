// İki dil: Türkçe ve İngilizce. Sunucuda (belge yokken) her zaman Türkçedir, bildirimlerin dili abonenin tercihinden gelir.
export const EN = typeof document !== 'undefined' && document.documentElement.lang === 'en';
export const YEREL = EN ? 'en-GB' : 'tr';
export const T = (tr, en) => (EN ? en : tr);
/** İngilizcede çoğul: cogul(1, 'day') "1 day", cogul(3, 'day') "3 days" */
export const cogul = (s, ad) => `${s} ${ad}${s === 1 ? '' : 's'}`;
export const dilDegis = d => { try { localStorage.setItem('ufuk.dil', d); localStorage.setItem('ufuk.dilson', '1'); } catch { /* gizli pencere */ } location.reload(); };

const GUN_EN = {
  'Miraç Kandili': ['Isra and Mi’raj', 'Blessed Isra and Mi’raj'], 'Berat Kandili': ['Laylat al-Bara’ah', 'Blessed Laylat al-Bara’ah'], 'Ramazan başlangıcı': ['Start of Ramadan', 'Ramadan Mubarak'],
  'Kadir Gecesi': ['Laylat al-Qadr', 'Blessed Laylat al-Qadr'], 'Ramazan Bayramı': ['Eid al-Fitr', 'Eid Mubarak'], 'Kurban Bayramı arefesi': ['Day of Arafah', 'Blessed Day of Arafah'], 'Kurban Bayramı': ['Eid al-Adha', 'Eid al-Adha Mubarak'],
  'Hicri yılbaşı': ['Islamic New Year', 'Blessed Islamic New Year'], 'Aşure Günü': ['Day of Ashura', 'Blessed Day of Ashura'], 'Mevlid Kandili': ['Mawlid an-Nabi', 'Blessed Mawlid an-Nabi'],
  'Üç ayların başlangıcı': ['Start of the Three Blessed Months', 'Blessed Three Months'], 'Regaip Kandili': ['Laylat al-Raghaib', 'Blessed Laylat al-Raghaib']
};
/** Dini günün ekranda görünen adı ve İngilizce tebriği. Hesaplar Türkçe adı anahtar olarak kullanır. */
export const gunAd = ad => (EN && GUN_EN[ad]?.[0]) || ad;
export const tebrikEn = ad => GUN_EN[ad]?.[1] || ad;
export const NAMAZ_EN = { imsak: 'Fajr', gunes: 'Sunrise', ogle: 'Dhuhr', ikindi: 'Asr', aksam: 'Maghrib', yatsi: 'Isha', vitir: 'Witr', oruc: 'Fasting' };
export const AY_EN = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Thani', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhul Qa’dah', 'Dhul Hijjah'];
