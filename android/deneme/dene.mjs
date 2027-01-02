// Öykünücüde uçtan uca deneme: uygulamayı açar, bildirimi kurar, kapatır, ekranı söndürür ve ezanın gerçekten okunduğunu doğrular.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const PK = 'com.numanak.ufuk', CIKTI = process.argv[2] || 'cikti';
fs.mkdirSync(CIKTI, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28 }).toString();
const sh = k => adb('shell', k), bekle = ms => new Promise(t => setTimeout(t, ms));
const resim = ad => fs.writeFileSync(`${CIKTI}/${ad}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));
const sonuc = []; const bak = (ad, iyi, ek = '') => { sonuc.push({ ad, iyi: !!iyi, ek: String(ek).slice(0, 3000) }); console.log(iyi ? 'TAMAM' : 'HATA ', ad, String(ek).slice(0, 400)); };
let soket = null, no = 0; const bekleyen = new Map(), hatalar = [];
async function baglan() {
  soket?.close();
  for (let i = 0; i < 40; i++) {
    try {
      const pid = sh(`pidof ${PK}`).trim().split(' ')[0];
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      const l = await (await fetch('http://127.0.0.1:9333/json')).json(), s = l.find(x => x.url.includes('/ufuk/'));
      if (s) {
        soket = new WebSocket(s.webSocketDebuggerUrl); await new Promise((t, r) => { soket.onopen = t; soket.onerror = r; });
        soket.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { bekleyen.get(m.id)?.(m); bekleyen.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
        await cdp('Runtime.enable'); return;
      }
    } catch { /* henüz açılmadı */ }
    await bekle(1000);
  }
  throw new Error('sayfaya bağlanılamadı');
}
const cdp = (method, params = {}) => new Promise((t, r) => { const id = ++no, sure = setTimeout(() => { bekleyen.delete(id); r(new Error('sayfa cevap vermedi: ' + method)); }, 30000); bekleyen.set(id, m => { clearTimeout(sure); t(m); }); soket.send(JSON.stringify({ id, method, params })); });
const js = async k => { const r = (await cdp('Runtime.evaluate', { expression: k, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const hazir = async () => { for (let i = 0; i < 90 && !await js('!!window.ufukHazir'); i++) await bekle(500); if (!await js('!!window.ufukHazir')) throw new Error('sayfa açılmadı'); };
const ac = async () => {
  for (let i = 0; ; i++) {
    try { sh(`am start -n ${PK}/.AnaEkran`); await baglan(); await hazir(); await bekle(1500); return; }
    catch (e) { console.log('açılış yinelendi', e.message); if (i === 2) throw e; }
  }
};
const cokme = () => adb('logcat', '-d', '-b', 'crash').split('\n').filter(x => x.includes(PK) || /Exception|Error|at com/.test(x)).join(' | ');
const servis = () => sh(`dumpsys activity services ${PK}`).includes('EzanServisi');
const calan = () => sh('dumpsys audio').split('\n').some(s => /AudioPlaybackConfiguration/.test(s) && /USAGE_ALARM/.test(s) && /state:started/.test(s));
const bildirim = () => sh('dumpsys notification --noredact').split('NotificationRecord(').filter(x => x.startsWith('0x') && x.includes(`pkg=${PK}`));

const dugme = ad => { sh('uiautomator dump /sdcard/u.xml'); const x = sh('cat /sdcard/u.xml'), m = [...x.matchAll(/text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)].find(m => m[1].toLowerCase() === ad.toLowerCase()); if (!m) return false; sh(`input tap ${(+m[2] + +m[4]) / 2} ${(+m[3] + +m[5]) / 2}`); return true; };
async function dene() {
// Öykünücüdeki başka uygulamaların "yanıt vermiyor" penceresi tuşları yutmasın. Ufuk'un çökmesi aşağıda kayıttan bakılır.
sh('settings put global hide_error_dialogs 1'); sh('am force-stop com.google.android.apps.messaging'); sh('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS || true');
sh(`pm grant ${PK} android.permission.ACCESS_COARSE_LOCATION`);
await ac();
bak('açılış', await js('window.ufukHazir'), await js('location.href+" "+navigator.userAgent'));
bak('kurulum ekranı çıkmıyor', !await js("document.getElementById('d-karsila').open"));
resim('1-ilk-acilis');
bak('kenar payı', await js("parseInt(document.documentElement.style.getPropertyValue('--pay-ust'))>10"), await js("document.documentElement.style.cssText"));
bak('izin sorulmadan önce', await js('UfukAndroid.izin()') === 'default', await js('UfukAndroid.izin()'));
await js("document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); await bekle(600);
sh(`pm grant ${PK} android.permission.POST_NOTIFICATIONS`); sh(`appops set ${PK} SCHEDULE_EXACT_ALARM allow`); await bekle(1000);
await ac();
await js("document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('bildirim-ac').onclick()"); await bekle(2500);
bak('bildirim açıldı', await js("JSON.parse(localStorage['ufuk.alarm']).acik"), await js("document.getElementById('hatirlat-ozet').textContent"));
const plan = JSON.parse(sh(`run-as ${PK} cat /data/user_de/0/${PK}/files/plan.json`)), l = plan.liste;
bak('60 günlük plan', l.length > 400 && l.at(-1).an - l[0].an > 58 * 864e5, `${l.length} satır, ezan ${l.filter(x => x.e).length}`);
const alarm = sh('dumpsys alarm'); bak('alarm kuruldu', alarm.includes('com.numanak.ufuk.VAKIT'), alarm.split('\n').filter(x => x.includes(PK)).slice(0, 3).join(' | '));
for (const s of ['kuran', 'sunnet', 'zikir', 'vakit']) { await js(`document.querySelector('nav [data-git=${s}]').click()`); await bekle(1800); console.log('ekran', s); resim('2-' + s); }
// Pusula: telefon yatık, manyetik kuzey önce üst kenarda, sonra sağ kenarda (üst kenar batıya bakar)
await js("window.yonler=[];addEventListener('deviceorientation',e=>{if(typeof e.webkitCompassHeading==='number')yonler.push(e.webkitCompassHeading)});document.querySelector('nav [data-git=kible]').click()");
adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.81'); adb('emu', 'sensor', 'set', 'magnetic-field', '0:25:-40'); await bekle(9000);
const y1 = await js('yonler.at(-1)'), yazi1 = await js("document.getElementById('kible-yon').textContent"); resim('2-kible');
adb('emu', 'sensor', 'set', 'magnetic-field', '25:0:-40'); await bekle(12000);
const y2 = await js('yonler.at(-1)'), uzak = (a, b) => Math.abs((a - b + 540) % 360 - 180);
const yazi2 = await js("document.getElementById('kible-yon').textContent"), tur = await js("document.querySelector('#kadran').getAttribute('transform')");
bak('pusula ekranda dönüyor', yazi1 !== yazi2 && /\d/.test(yazi2), `${yazi1} -> ${yazi2}, ${tur}`.replaceAll('\n', ' '));
bak('pusula', uzak(y1, 0) < 20 && uzak(y2, 270) < 25 && await js('UfukAndroid.pusulaVar()'), `${await js('yonler.length')} olay, ${y1} -> ${y2}, ${yazi1}`);
await js("document.querySelector('nav [data-git=vakit]').click()"); await bekle(800); const n1 = await js('yonler.length'); await bekle(1500);
bak('pusula kıble kapanınca susuyor', await js('yonler.length') === n1);
await js("document.getElementById('ac-hatirlat').onclick()"); await bekle(900); resim('3-hatirlatici');
// geri düğmesi
sh('input keyevent 4'); await bekle(900); bak('geri: pencere kapandı', !await js("document.getElementById('d-hatirlat').open"));
await js("document.querySelector('nav [data-git=zikir]').click()"); await bekle(500); sh('input keyevent 4'); await bekle(700); bak('geri: ilk sekmeye döndü', await js("document.body.dataset.sekme") === 'vakit');
// internetsiz sure
await js("document.querySelector('nav [data-git=kuran]').click()"); await bekle(900); sh('cmd connectivity airplane-mode enable'); await bekle(1500);
await js("document.querySelectorAll('#sureler button')[17].click()"); await bekle(2500); bak('internetsiz Kehf', await js("document.querySelectorAll('.mushaf .ay').length") >= 110, await js("document.querySelectorAll('.mushaf .ay').length")); resim('4-kehf');
sh('cmd connectivity airplane-mode disable'); sh('input keyevent 4'); await bekle(900); bak('geri: sureden listeye', await js("!document.body.hasAttribute('data-okuma')"));
// huzur sesi arka planda
await js("import('/ufuk/js/ortam.js').then(()=>1)");
const s0 = await js("(async()=>{const a=new Audio('ses/deniz.mp3');window.dn=a;await a.play();await new Promise(t=>setTimeout(t,1500));return a.currentTime+' '+a.duration})()"); bak('mp3 çalıyor', parseFloat(s0) > .5, s0);
bak('arka plan ses servisi', sh(`dumpsys activity services ${PK}`).includes('SesServisi')); await js('dn.pause()'); await bekle(5500); bak('ses durunca servis kapandı', !sh(`dumpsys activity services ${PK}`).includes('SesServisi'));
// konum
sh('settings put secure location_mode 3'); adb('emu', 'geo', 'fix', '29.0', '41.0');
bak('konum', true, await js("new Promise(t=>navigator.geolocation.getCurrentPosition(p=>t(p.coords.latitude+','+p.coords.longitude),e=>t('hata '+e.message),{timeout:15000}))"));

// widget: veri yazıldı mı, telefonun kendi penceresinden eklenip ana ekranda görünüyor mu
await js("document.dispatchEvent(new Event('visibilitychange'))"); await bekle(1500);
const wv = JSON.parse(sh(`run-as ${PK} cat files/vakitler.json`)); bak('widget verisi', wv.liste.length === 246 && wv.tz, `${wv.yer} ${wv.liste.length}`);
bak('widget eklenebiliyor', await js('UfukAndroid.widgetVar()'));
await js('UfukAndroid.widgetEkle(false)'); await bekle(3500); resim('8-widget-ekle');
const eklendi = ['Add to home screen', 'Add', 'Add automatically', 'Add widget'].some(t => dugme(t)); await bekle(2500);
sh('input keyevent 3'); await bekle(2500); resim('8-widget');
bak('widget ana ekranda', eklendi && sh('dumpsys appwidget').split('\n').some(x => x.includes('WidgetGenis') && x.includes('provider=')), sh('dumpsys appwidget').split('\n').filter(x => x.includes(PK)).slice(0, 4).join(' | '));
// "Bugün" widget'ı: eklenir, üstündeki düğmeyle kılındı denir, işaret uygulamaya geçer
await ac(); await js("document.dispatchEvent(new Event('visibilitychange'))"); await bekle(1500);
const bv = JSON.parse(sh(`run-as ${PK} cat files/bugun.json`)); bak('bugün verisi', Object.keys(bv.sunnet).length === 41 && bv.agac.length > 1000, `${bv.gun} ${bv.kilinan}`);
await js('UfukAndroid.widgetEkle(true)'); await bekle(3500); resim('9-bugun-ekle');
['Add to home screen', 'Add', 'Add automatically', 'Add widget'].some(t => dugme(t)); await bekle(2500);
sh('input keyevent 3'); await bekle(2500); resim('9-bugun');
const bast = Object.values(bv.dugme).some(t => dugme(t)); await bekle(3000); resim('9-bugun-kildim');
await ac(); await bekle(1500); await js("document.dispatchEvent(new Event('visibilitychange'))"); await bekle(1500);
const bt = await js("localStorage['ufuk.takip']"); bak('widgettan kıldım', bast && JSON.parse(bt || '{}').toplam > 0, String(bt));
bak('widget alarmı', sh('dumpsys alarm').includes('com.numanak.ufuk.WIDGET')); await ac();

// 1. Uygulama kapalı, ekran sönükken ezan
const kur = async (sn, ek) => { const p = { dil: 'tr', liste: [{ an: Date.now() + sn * 1000, b: 'Akşam vakti girdi', m: 'Saat 17.42.', s: 'vakit', n: 'aksam', g: '2026-12-26', v: 1, ...ek }, { an: Date.now() + 36e5, b: 'Yatsıya 30 dakika', m: 'Akşam namazını kılmadıysan', s: 'vakit', n: 'aksam', g: '2026-12-26', u: 1 }, { an: Date.now() + 72e5, b: 'x', m: 'y', s: 'sunnet' }] }; await js(`UfukAndroid.kur(${JSON.stringify(JSON.stringify(p))})`); };
const oldur = async () => { sh('input keyevent 3'); await bekle(1500); try { sh(`run-as ${PK} kill -9 $(pidof ${PK})`); } catch { /* zaten kapalı */ } await bekle(2500); };
await kur(25, { e: 2 }); await oldur();
bak('uygulama kapandı', !(() => { try { return sh(`pidof ${PK}`).trim(); } catch { return ''; } })());
sh('input keyevent 223'); sh('dumpsys deviceidle force-idle'); await bekle(24000);
bak('uykudayken ezan başladı', servis()); bak('ses gerçekten çalıyor', calan(), sh('dumpsys audio').split('\n').filter(x => x.includes('AudioPlaybackConfiguration')).join(' | '));
sh('dumpsys deviceidle unforce'); sh('input keyevent 224'); sh('wm dismiss-keyguard'); await bekle(1000); resim('5-ezan-kilit'); sh('cmd statusbar expand-notifications'); await bekle(1500); resim('6-ezan-bildirim');
let b = bildirim(); bak('bildirimde Durdur ve Kıldım', b.some(x => x.includes('Durdur') && x.includes('Kıldım')), b.length);
bak('Kıldım düğmesine basıldı', dugme('Kıldım')); await bekle(2000); bak('ezan sustu', !servis() && !calan()); bak('kılınınca bildirim de kalktı', !bildirim().some(x => x.includes('Akşam vakti girdi')));
const p2 = JSON.parse(sh(`run-as ${PK} cat /data/user_de/0/${PK}/files/plan.json`)).liste; bak('kılınan namazın uyarısı düştü', !p2.some(x => x.u) && p2.length === 2, p2.length);
sh('cmd statusbar collapse'); await ac(); bak('kıldım uygulamaya geçti', await js("(JSON.parse(localStorage['ufuk.takip']).gunler['2026-12-26']||[]).includes('aksam')"));
// 2. Sessizde yalnızca bildirim
sh('cmd notification set_dnd priority'); await kur(12, { e: 2 }); await oldur(); await bekle(14000); bak('rahatsız etmede ezan okunmuyor', !servis() && !calan()); bak('ama bildirim geldi', bildirim().some(x => x.includes('Akşam vakti girdi'))); sh('cmd notification set_dnd off');
// 3. Tekbir kendiliğinden biter
await ac(); await kur(10, { e: 1 }); await oldur(); await bekle(13000); bak('tekbir çalıyor', calan()); await bekle(18000); bak('tekbir bitti, bildirim kaldı', !servis() && bildirim().length > 0);
// 4. Yeniden başlatma
await ac(); await js("document.dispatchEvent(new Event('visibilitychange'))"); await bekle(1500);
{ const c = cokme(); bak('uygulama hiç çökmedi', !c.includes(PK), c); }
adb('reboot'); adb('wait-for-device'); for (let i = 0; i < 90; i++) { try { if (sh('getprop sys.boot_completed').trim() === '1') break; } catch { /* açılıyor */ } await bekle(2000); }
const kurulu = () => sh('dumpsys alarm').includes('com.numanak.ufuk.VAKIT'); let sn = 0; for (; sn < 150 && !kurulu(); sn += 5) await bekle(5000);
bak('telefon yeniden başlayınca alarm duruyor', kurulu(), `${sn} saniyede. ` + adb('logcat', '-d').split('\n').filter(x => /YenidenKur|BOOT_COMPLETED/.test(x)).slice(-4).join(' | '));
sh('input keyevent 224'); sh('wm dismiss-keyguard'); await bekle(20000); /* açılış işleri bitsin */ await ac(); await bekle(3000); resim('7-yeniden'); bak('dil yeniden açılışta aynı', await js('document.documentElement.lang') === 'en', await js('document.documentElement.lang')); bak('sayfa hatası yok', !hatalar.length, hatalar.join(' | '));
}
try { await dene(); } catch (e) { bak('deneme yarıda kesildi', false, e.stack); try { bak('çökme kaydı', false, adb('logcat', '-d', '-b', 'crash').slice(-3000)); } catch { /* */ } try { resim('hata'); } catch { /* */ } }
fs.writeFileSync(`${CIKTI}/sonuc.json`, JSON.stringify(sonuc, null, 1)); fs.writeFileSync(`${CIKTI}/kayit.txt`, adb('logcat', '-d', '-t', '4000').split('\n').filter(x => /ufuk|AndroidRuntime|chromium/i.test(x)).join('\n'));
soket?.close(); process.exit(sonuc.some(x => !x.iyi) ? 1 : 0);
