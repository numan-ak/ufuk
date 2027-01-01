// Sünnetlerin İngilizcesi. Anahtar sunnet.js içindeki kimliktir; sıra: ad, bildirim başlığı, açıklama, kaynak, ne zaman.
const Y = {
  teheccud: ['Tahajjud', 'Time for Tahajjud', 'Rising in the last third of the night to pray, make dua and ask forgiveness.', 'Bukhari, Tahajjud, 14', '45 minutes before Fajr'],
  sabahsunneti: ['Two rak’ahs of Fajr', 'The two sunnah rak’ahs of Fajr', 'Praying two rak’ahs before the obligatory Fajr prayer. They are described as better than the world and all it contains.', 'Muslim, Salat al-Musafirin, 96', '1 hour before sunrise'],
  sabahzikri: ['Morning adhkar', 'Morning adhkar', 'Reciting surahs Al-Ikhlas, Al-Falaq and An-Nas three times each, then Sayyid al-Istighfar.', 'Abu Dawud, Adab, 101; Bukhari, Da’awat, 2', '20 minutes before sunrise'],
  kusluk: ['Duha prayer', 'Time for Duha', 'At least two rak’ahs. They are said to stand in place of the charity due for every joint of the body.', 'Muslim, Salat al-Musafirin, 84', '1 hour after sunrise'],
  aksamzikri: ['Evening adhkar', 'Evening adhkar', 'Repeating the three morning surahs and Sayyid al-Istighfar in the evening.', 'Abu Dawud, Adab, 101; Bukhari, Da’awat, 2', '30 minutes before Maghrib'],
  uyku: ['Before sleep', 'Before you sleep', 'Making wudu and lying on the right side. Reciting Al-Ikhlas, Al-Falaq and An-Nas, blowing into the palms and wiping them over the body.', 'Bukhari, Wudu, 75; Fada’il al-Qur’an, 14', '22:30, after Isha in summer'],
  kehf: ['Surah Al-Kahf', 'It is Friday: Surah Al-Kahf', 'Reciting Surah Al-Kahf on Friday. It is narrated to bring light until the next Friday.', 'Hakim, Al-Mustadrak; Bayhaqi, As-Sunan', 'Friday morning'],
  cuma: ['Preparing for Jumu’ah', 'Prepare for Jumu’ah', 'Performing ghusl, cleaning the teeth with a miswak, wearing a pleasant scent and going early to the prayer.', 'Bukhari, Jumu’ah, 3, 4 and 6', '2 hours before Jumu’ah'],
  salavat: ['Plenty of salawat', 'Send plenty of salawat this Friday', 'Sending many blessings upon the Prophet (peace be upon him) on Friday. They are said to be presented to him.', 'Abu Dawud, Salat, 201', 'After Jumu’ah'],
  icabet: ['The hour of acceptance', 'The hour of acceptance on Friday', 'A moment on Friday when duas are answered. One narration advises seeking it in the last hour after Asr, another places it between the imam sitting on the minbar and the end of the prayer.', 'Abu Dawud, Salat, 202; Muslim, Jumu’ah, 16', 'Friday, 45 minutes before Maghrib'],
  pazartesi: ['Monday and Thursday fast', 'Tomorrow is a fasting day', 'Deeds are presented on these two days, and the Prophet (peace be upon him) loved to be fasting on them.', 'Tirmidhi, Sawm, 44', 'Sunday and Wednesday evening'],
  beyaz: ['Fast of the white days', 'The white days begin tomorrow', 'Fasting on the 13th, 14th and 15th of each Hijri month (ayyam al-bid).', 'Tirmidhi, Sawm, 54', 'Evening of the 12th of the Hijri month'],
  asure: ['Ashura fast', 'Tomorrow is 9 Muharram', 'Fasting on the 9th and 10th of Muharram.', 'Muslim, Siyam, 134; Tirmidhi, Sawm, 50', 'Evening of 8 Muharram'],
  arefe: ['Fast of Arafah', 'Tomorrow is the Day of Arafah', 'For those not on Hajj, fasting the day before Eid al-Adha.', 'Muslim, Siyam, 196', 'Evening of 8 Dhul Hijjah'],
  sevval: ['Shawwal fast', 'The Shawwal fast begins', 'Fasting six days in Shawwal after Ramadan. They do not have to be consecutive.', 'Muslim, Siyam, 204', 'Evening of the first day of Eid'],
  sahur: ['Waking for suhoor', 'Time for suhoor', 'Having suhoor. It is said that there is blessing in it.', 'Muslim, Siyam, 45', 'In Ramadan, 1 hour before Fajr'],
  iftar: ['Iftar with dates and water', '10 minutes to iftar', 'Breaking the fast without delay once the time comes, starting with dates, or with water if there are none.', 'Bukhari, Sawm, 45; Abu Dawud, Sawm, 21', 'In Ramadan, 10 minutes before Maghrib'],
  bayram: ['Eid morning', 'Eid Mubarak', 'Bathing and dressing well, eating a few dates before leaving on Eid al-Fitr, and returning from the prayer by a different road.', 'Bukhari, Idayn, 1, 4 and 24; Muwatta, Idayn, 2', 'On Eid, 1 hour before sunrise']
};
const H = {
  'Selamı yaymak': ['Spreading salam', 'Greeting those you know and those you do not. It is taught as a path to love for one another.', 'Bukhari, Iman, 20; Muslim, Iman, 93'],
  'Güler yüz': ['A smiling face', 'Smiling at someone also counts as charity.', 'Tirmidhi, Birr, 36'],
  'Sağdan başlamak': ['Starting from the right', 'Beginning with the right side when dressing, combing the hair and washing.', 'Bukhari, Wudu, 31'],
  'Sağ elle yemek': ['Eating with the right hand', 'Taking food and water with the right hand.', 'Muslim, Ashriba, 105'],
  Misvak: ['Miswak', 'Cleaning the mouth and teeth before prayer.', 'Muslim, Tahara, 42'],
  'Ezanla kamet arasında dua': ['Dua between adhan and iqamah', 'A dua made in this interval is said not to be turned away.', 'Abu Dawud, Salat, 35'],
  'Namazdan sonra tesbih': ['Tasbih after prayer', '33 SubhanAllah, 33 Alhamdulillah, 33 Allahu Akbar, then once to complete the hundred: “La ilaha illallahu wahdahu la sharika lah, lahul mulku wa lahul hamdu wa huwa ala kulli shay’in qadir.”', 'Muslim, Masajid, 146'],
  'Günde on iki rekât': ['Twelve rak’ahs a day', 'Beside the obligatory prayers: 2 before Fajr, 4 before Dhuhr and 2 after, 2 after Maghrib, 2 after Isha.', 'Muslim, Salat al-Musafirin, 101; Tirmidhi, Salat, 189']
};
const nesne = (s, dizi, alan) => (dizi ? { ...s, tr: s.ad, ...Object.fromEntries(alan.map((a, i) => [a, dizi[i]])) } : s);
/** Sünnetin İngilizce metinli kopyası. tr alanında Türkçe adı kalır: kayıtlar onunla tutulur, dil değişince kaybolmaz. */
export const sunnetEn = s => (s.id ? nesne(s, Y[s.id], ['ad', 'bildirim', 'ne', 'kaynak', 'ne_zaman']) : nesne(s, H[s.ad], ['ad', 'ne', 'kaynak']));
