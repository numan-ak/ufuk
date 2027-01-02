#if DEBUG
import ActivityKit
import AlarmKit
import SwiftUI
import UserNotifications
import WebKit

/// Yalnızca geliştirme derlemesinde: ios/UITest bu değişkenlerle açar, sonuçlar Documents klasörüne yazılır.
enum Deneme {
    private static let ortam = ProcessInfo.processInfo.environment

    static func basla(_ e: Ekran) {
        if let k = ortam["UFUK_JS"] { Task { @MainActor in await hazirBekle(e.web); try? await Task.sleep(for: .seconds(1)); e.js(k) } }
        if ortam["UFUK_DENEME"] != nil { Task { @MainActor in await dene(e) } }
    }
    @MainActor private static func js(_ w: WKWebView, _ k: String) async -> String {
        do { let v = try await w.callAsyncJavaScript("return await Promise.race([(async()=>{\(k)})(),new Promise(t=>setTimeout(t,20000,'SÜRE DOLDU'))])", contentWorld: .page); return v.map { "\($0)" } ?? "null" } catch { return "HATA \((error as NSError).userInfo)" }
    }
    @MainActor private static func hazirBekle(_ w: WKWebView) async { for _ in 0..<120 { if await js(w, "return !!window.ufukHazir") == "1" { return }; try? await Task.sleep(for: .milliseconds(500)) } }

    @MainActor private static func dene(_ e: Ekran) async {
        let w = e.web!, klasor = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        var l: [[String: String]] = []
        // Her adımda yazılır: deneme yarıda kalırsa nerede kaldığı görülür.
        func yazdir() { try? JSONSerialization.data(withJSONObject: l, options: [.prettyPrinted, .withoutEscapingSlashes]).write(to: klasor.appendingPathComponent("sonuc.json")) }
        func bak(_ ad: String, _ iyi: Bool, _ ek: String = "") { l.append(["ad": ad, "iyi": iyi ? "evet" : "hayır", "ek": String(ek.prefix(400))]); yazdir() }
        bak("deneme başladı", true)
        await hazirBekle(w)
        bak("sayfa bekleme bitti", true, w.url?.absoluteString ?? "")
        try? await Task.sleep(for: .seconds(2))
        let ac = await js(w, "return [!!window.ufukHazir, document.querySelectorAll('#vakitler li').length, document.documentElement.hasAttribute('data-ios'), location.href, navigator.language].join(' ')")
        bak("sayfa açıldı", ac.hasPrefix("true 6 true"), ac)
        let pay = await js(w, "const d=document.createElement('i');d.style.cssText='position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';document.body.append(d);const c=getComputedStyle(d);return c.paddingTop+' '+c.paddingBottom")
        bak("kenar payı", !pay.hasPrefix("0px"), pay)
        let acik = await js(w, "return localStorage['ufuk.alarm']")
        bak("kayıtlar kapanınca duruyor", acik.contains("true"), acik)
        let tonlar = await js(w, "const r=await fetch('ses/ton/liste.json');if(!r.ok)return 'kayıt yok';const l=Object.values(await r.json()).flat(),c=new AudioContext();for(const f of l)await c.decodeAudioData(await (await fetch('ses/ton/'+f)).arrayBuffer());return l.length+' kayıt açıldı'")
        bak("kayıtlı sesler", tonlar.hasSuffix("kayıt açıldı"), tonlar)
        let parca = await js(w, "const r=await fetch('ses/ezan.mp3',{headers:{Range:'bytes=0-99'}});return r.status+' '+(await r.arrayBuffer()).byteLength")
        bak("dosya parça parça okunuyor", parca == "206 100", parca)
        let ses = await js(w, "const a=new Audio('ses/ezan.mp3');a.volume=.2;await a.play();await new Promise(t=>setTimeout(t,2500));const s=a.currentTime+' '+a.duration;a.pause();return s")
        bak("ezan uygulamada çalıyor", (Double(ses.split(separator: " ").first ?? "") ?? 0) > 1, ses)
        let kon = await js(w, "return await new Promise(t=>navigator.geolocation.getCurrentPosition(k=>t(k.coords.latitude+' '+k.coords.longitude),h=>t('hata '+h.code)))")
        bak("konum", kon.hasPrefix("40."), kon)
        let pus = await js(w, "return await new Promise(t=>{addEventListener('deviceorientation',e=>t(e.webkitCompassHeading+' '+e.webkitCompassAccuracy),{once:true});ufukPusula(123.5,10)})")
        bak("pusula olayı", pus == "123.5 10", pus)
        let ag = await js(w, "const o=[];for(const u of ['https://geocoding-api.open-meteo.com/v1/search?name=Batman&count=1','https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/tr/1.json','https://quranenc.com/api/v1/translation/sura/turkish_shahin/1'])try{o.push((await fetch(u)).status)}catch(h){o.push(String(h))}return o.join(' ')")
        bak("dış kaynaklar", ag.hasPrefix("200 200"), ag)

        let b = Bildirimler.tek, p = b.plan
        bak("60 günlük plan", (p?.liste.count ?? 0) > 400, "\(p?.liste.count ?? 0) satır, sessizde \(b.sessizde), izin \(b.izin)")
        await withCheckedContinuation { c in b.dagit { c.resume() } }
        let r = await UNUserNotificationCenter.current().pendingNotificationRequests()
        let an = r.compactMap { ($0.trigger as? UNTimeIntervalNotificationTrigger)?.nextTriggerDate() }.sorted()
        let gun = (an.last ?? Date()).timeIntervalSinceNow / 86400
        bak("bildirim kuyruğu", r.count <= 64 && gun > 5, "\(r.count) bildirim, \(gun) gün, uzat \(r.contains { $0.identifier == "uzat" }), kıldım düğmesi \(r.filter { $0.content.categoryIdentifier == "namaz" }.count)")
        if #available(iOS 26.0, *) {
            let a = (try? AlarmManager.shared.alarms) ?? []
            bak("sessizi aşan alarmlar", b.sessizde && a.count > 10 && a.count <= 31, "\(a.count) alarm, izin \(AlarmManager.shared.authorizationState)")
        }
        if let x = p?.liste.first(where: { $0.u != nil && $0.n != nil && $0.g != nil }) {
            await withCheckedContinuation { c in b.kildi(x.n!, x.g!) { c.resume() } }
            let kalan = b.plan!.liste.filter { $0.u != nil && $0.n == x.n && $0.g == x.g }.count, al = await js(w, "return UfukAndroid.kildiAl()")
            bak("kıldım", kalan == 0 && al.contains(x.n!), al)
        } else { bak("kıldım", false, "uyarı satırı yok") }

        CanliSayim.yap(true)
        try? await Task.sleep(for: .seconds(2))
        let c = Activity<GeriSayim>.activities.first
        bak("canlı geri sayım", (c?.content.state.tarih ?? .distantPast) > Date(), "izin \(CanliSayim.izinli), \(c?.content.state.kalan ?? "yok") \(c?.content.state.saat ?? "")")
        if let s = try? await SiradakiVakit().perform() { bak("siri cevabı", true, "\(s)") } else { bak("siri cevabı", false) }

        let v = Vakitler.oku()
        bak("widget verisi", (v?.liste.count ?? 0) == 246, "\(v?.yer ?? "yok") \(v?.liste.count ?? 0)")
        if let v {
            // Günün dört ayrı anında, üç boyda: gökyüzü vakte göre değişiyor mu
            for (saat, t) in v.gun(.now).enumerated().filter({ [0, 2, 4, 5].contains($0.offset) }).map({ ($0.element.id, $0.element.tarih.addingTimeInterval(1500)) }) {
                for (ad, boy, z, g) in [("kucuk", CGSize(width: 170, height: 170), WidgetZemini.Boy.kucuk, AnyView(KucukGorunum(v: v, an: t))), ("orta", CGSize(width: 364, height: 170), .orta, AnyView(OrtaGorunum(v: v, an: t))), ("buyuk", CGSize(width: 364, height: 382), .buyuk, AnyView(BuyukGorunum(v: v, an: t)))] {
                    let c = ImageRenderer(content: g.padding(16).frame(width: boy.width, height: boy.height).background { WidgetZemini(v: v, an: t, boy: z) }.clipShape(RoundedRectangle(cornerRadius: 24)))
                    c.scale = 2
                    try? c.uiImage?.pngData()?.write(to: klasor.appendingPathComponent("widget-\(ad)-\(saat).png"))
                }
            }
        }
        let bg = Bugun.oku(), bt = Date()
        bak("bugün verisi", bg?.sunnet.count == 41 && bg?.resim != nil, "\(bg?.gun ?? "yok") \(bg?.kilinan ?? [])")
        if let v, let bg, let n = v.sonNamaz(bt) {
            func ciz(_ ek: String) {
                for (ad, en, genis) in [("kucuk", 170.0, false), ("orta", 364.0, true)] {
                    let c = ImageRenderer(content: BugunGorunum(v: v, b: bg, an: bt, genis: genis).padding(16).frame(width: en, height: 170).background { BugunZemini() }.clipShape(RoundedRectangle(cornerRadius: 24)))
                    c.scale = 2; try? c.uiImage?.pngData()?.write(to: klasor.appendingPathComponent("widget-\(ad)-bugun-\(ek).png"))
                }
            }
            ciz("once")
            _ = try? await KildimIslem(namaz: n, gun: v.takipGunu(bt)).perform()
            bak("widget kıldım", bg.kilinanlar(v.takipGunu(bt)).contains(n), "\(n) \(v.takipGunu(bt))")
            for x in ["imsak", "ogle"] { Bugun.isaretle(x, v.takipGunu(bt)) }
            ciz("sonra")
            let w2 = await js(w, "document.dispatchEvent(new Event('visibilitychange'));await new Promise(t=>setTimeout(t,1500));return localStorage['ufuk.takip']")
            bak("widget işareti uygulamaya geçti", w2.contains(n) && Bugun.isaretler().isEmpty, w2)
        }
        let y = UILabel(frame: CGRect(x: 20, y: 80, width: 200, height: 30)); y.text = "deneme bitti"; e.view.addSubview(y)
    }
}
#endif
