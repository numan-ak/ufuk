import ActivityKit
import AlarmKit
import SwiftUI
import UIKit
import UserNotifications
import WidgetKit

/// Web tarafının 60 günlük planını saklar, en yakınlarını telefona verir. iOS en çok 64 bekleyen bildirim tutar, ses en çok 30 saniyedir.
final class Bildirimler: NSObject, UNUserNotificationCenterDelegate {
    static let tek = Bildirimler()

    struct Satir: Codable { let an: Double, b: String, m: String, s: String; var n: String?, g: String?, u: Int?, v: Int?, e: Int?
        var tarih: Date { Date(timeIntervalSince1970: an / 1000) } }
    struct Plan: Codable { var dil: String, liste: [Satir] }

    private let m = UNUserNotificationCenter.current(), d = UserDefaults.standard
    private weak var ekran: Ekran?
    private var bekleyen: (String, Bool, Bool)?
    private var sira: Task<Void, Never>?
    private var deneme: (Satir, UUID)? // plan yenilenirken bekleyen deneme silinmesin
    private(set) var izin = "default"
    /// İzin sonradan telefon ayarından kapatılmışsa alarm değil bildirim kurulur.
    var sessizde: Bool {
        guard d.bool(forKey: "sessizde"), #available(iOS 26.0, *) else { return false }
        return AlarmManager.shared.authorizationState == .authorized
    }

    private var dosya: URL {
        let k = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: k, withIntermediateDirectories: true)
        return k.appendingPathComponent("plan.json")
    }
    private(set) var plan: Plan? {
        get { (try? Data(contentsOf: dosya)).flatMap { try? JSONDecoder().decode(Plan.self, from: $0) } }
        set { if let p = newValue, let v = try? JSONEncoder().encode(p) { try? v.write(to: dosya, options: .atomic) } else { try? FileManager.default.removeItem(at: dosya) } }
    }

    func basla() { m.delegate = self }
    /// Ekran bildirime dokunuştan sonra kurulabilir: dokunuş o zamana kadar bekler.
    func ekranVer(_ e: Ekran) { ekran = e; if let b = bekleyen { bekleyen = nil; e.git(b.0, ezan: b.1, deneme: b.2) } }
    private func git(_ s: String, _ ezan: Bool, _ deneme: Bool) { if let e = ekran { e.git(s, ezan: ezan, deneme: deneme) } else { bekleyen = (s, ezan, deneme) } }

    /// Siri, kısayol ve canlı geri sayımdan gelen istek
    func sekmeyeGit(_ s: String) { git(s, false, false) }

    // MARK: İzin

    func izinTazele(_ bitti: @escaping () -> Void) {
        m.getNotificationSettings { a in
            DispatchQueue.main.async {
                switch a.authorizationStatus { case .notDetermined: self.izin = "default"; case .denied: self.izin = "denied"; default: self.izin = "granted" }
                bitti()
            }
        }
    }
    func izinIste(_ bitti: @escaping () -> Void) { m.requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in self.izinTazele(bitti) } }

    /// Alarm özelliği sessizi ve odak kiplerini aşar, bu yüzden yalnızca kişi isterse kullanılır.
    func sessizdeYap(_ ac: Bool, _ bitti: @escaping (Bool) -> Void) {
        guard ac else { d.set(false, forKey: "sessizde"); dagit(); return bitti(true) }
        guard #available(iOS 26.0, *) else { return bitti(false) }
        Task { @MainActor in
            let oldu = (try? await AlarmManager.shared.requestAuthorization()) == .authorized
            d.set(oldu, forKey: "sessizde"); dagit(); bitti(oldu)
        }
    }

    // MARK: Plan

    func kur(_ json: String) {
        guard let v = json.data(using: .utf8), let p = try? JSONDecoder().decode(Plan.self, from: v) else { return }
        plan = p; dagit()
    }
    func kapat() {
        deneme = nil
        plan = nil; m.removeAllPendingNotificationRequests(); alarmlariSil()
        // Süren bir dağıtım sonradan eklemişse onlar da silinir.
        let once = sira
        sira = Task { @MainActor in await once?.value; if self.plan == nil { self.m.removeAllPendingNotificationRequests(); self.alarmlariSil() } }
    }

    /// İlk üç gün her şey, sonrasında önce vakitler: böylece kuyruk bir haftayı aşar. Yer kalırsa öbürleri de girer.
    static func sec(_ l: [Satir], _ simdi: Date) -> [Satir] {
        let uc = simdi.addingTimeInterval(3 * 86400), g = l.filter { $0.tarih > simdi }
        let ilk = g.filter { $0.v != nil || $0.tarih < uc }.prefix(62), ek = g.filter { $0.v == nil && $0.tarih >= uc }.prefix(62 - ilk.count)
        return (Array(ilk) + Array(ek)).sorted { $0.an < $1.an }
    }

    func dagit(_ bitti: @escaping () -> Void = { }) {
        guard let p = plan else { return bitti() }
        let tr = p.dil == "tr"
        m.setNotificationCategories([UNNotificationCategory(identifier: "namaz", actions: [UNNotificationAction(identifier: "kildim", title: tr ? "Kıldım" : "I prayed")], intentIdentifiers: [])])
        m.removeAllPendingNotificationRequests()
        if let (x, _) = deneme, x.tarih > Date(), !sessizde { denemeEkle(x) }
        let l = Self.sec(p.liste, Date())
        var alarmlar: [Satir] = []
        let alarmla = sessizde
        for x in l {
            if x.e != nil, alarmla, alarmlar.count < 30 { alarmlar.append(x); continue }
            ekle("\(Int(x.an))-\(x.s)", icerik(x), x.tarih)
        }
        if let son = l.last {
            let c = UNMutableNotificationContent()
            c.title = tr ? "Ufuk’u bir kez aç" : "Open Ufuk once"
            c.body = tr ? "Hatırlatıcıların sürmesi için uygulamayı bir kez aç." : "Open the app once so your reminders continue."
            c.userInfo = ["s": "vakit"]
            ekle("uzat", c, son.tarih.addingTimeInterval(120))
        }
        // Art arda gelen dağıtımlar birbirinin alarmını çiftlemesin diye sıraya girer.
        let once = sira, kurulacak = alarmlar
        sira = Task { @MainActor in
            await once?.value
            if #available(iOS 26.0, *) { await self.alarmKur(kurulacak, tr) }
            _ = await self.m.pendingNotificationRequests() // eklemeler bitsin
            CanliSayim.tazele(baslat: false)
            bitti()
        }
    }

    private func icerik(_ x: Satir) -> UNMutableNotificationContent {
        let c = UNMutableNotificationContent()
        c.title = x.b; c.body = x.m; c.threadIdentifier = x.s
        c.sound = x.e == nil ? .default : UNNotificationSound(named: UNNotificationSoundName(x.e == 1 ? "tekbir.caf" : "ezan-basi.caf"))
        c.userInfo = ["s": x.s, "ezan": x.e != nil, "n": x.n ?? "", "g": x.g ?? ""]
        if x.n != nil { c.categoryIdentifier = "namaz" }
        return c
    }
    private func ekle(_ id: String, _ c: UNNotificationContent, _ t: Date) {
        m.add(UNNotificationRequest(identifier: id, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: max(1, t.timeIntervalSinceNow), repeats: false)))
    }

    func dene() {
        let tr = plan?.dil != "en", x = Satir(an: Date().addingTimeInterval(10).timeIntervalSince1970 * 1000, b: tr ? "Deneme ezanı" : "Test adhan", m: tr ? "Tamamını dinlemek için dokun." : "Tap to hear all of it.", s: "vakit", e: 2), no = UUID()
        deneme = (x, no)
        if sessizde, #available(iOS 26.0, *) { Task { await alarmEkle(x, tr, no) } } else { denemeEkle(x) }
    }
    private func denemeEkle(_ x: Satir) { let c = icerik(x); c.userInfo["deneme"] = true; ekle("deneme", c, x.tarih) }

    // MARK: Alarm (iOS 26)

    @available(iOS 26.0, *) private struct Bos: AlarmMetadata { }

    @available(iOS 26.0, *) private func alarmEkle(_ x: Satir, _ tr: Bool, _ no: UUID = UUID()) async {
        let dur = AlarmButton(text: tr ? "Durdur" : "Stop", textColor: .white, systemImageName: "stop.fill")
        let uyari = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: x.b), stopButton: dur)
        let o = AlarmAttributes<Bos>(presentation: AlarmPresentation(alert: uyari), metadata: Bos(), tintColor: Color(red: 0.72, green: 0.47, blue: 0.16))
        // Alarm kurulamazsa (sınır, kapanan izin) vakit sessizce kaybolmaz, bildirim olarak gelir.
        do { _ = try await AlarmManager.shared.schedule(id: no, configuration: .alarm(schedule: .fixed(x.tarih), attributes: o, sound: .named(x.e == 1 ? "tekbir.caf" : "ezan-basi.caf"))) }
        catch { ekle("\(Int(x.an))-\(x.s)", icerik(x), x.tarih) }
    }
    @available(iOS 26.0, *) private func alarmKur(_ l: [Satir], _ tr: Bool) async { alarmlariSil(); for x in l { await alarmEkle(x, tr) } }
    private func alarmlariSil() { if #available(iOS 26.0, *) { for a in (try? AlarmManager.shared.alarms) ?? [] where a.state == .scheduled && a.id != deneme?.1 { try? AlarmManager.shared.cancel(id: a.id) } } }

    // MARK: Kıldım

    /// O namazın "vakti çıkıyor" uyarısı plandan düşer, web tarafı açılınca işareti alır.
    func kildi(_ n: String, _ g: String, _ bitti: @escaping () -> Void = { }) {
        if !Bugun.isaretle(n, g) { d.set((d.array(forKey: "kildi") as? [[String: String]] ?? []) + [["namaz": n, "gun": g]], forKey: "kildi") }
        WidgetCenter.shared.reloadTimelines(ofKind: "bugun")
        if var p = plan { p.liste.removeAll { $0.u != nil && $0.n == n && $0.g == g }; plan = p }
        dagit(bitti)
    }
    func kildiAl() -> String {
        // Eski sürümün ve ortak klasöre yazılamayınca uygulamanın sakladıkları da alınır.
        let k = (d.array(forKey: "kildi") as? [[String: String]] ?? []) + Bugun.isaretler(); d.removeObject(forKey: "kildi"); Bugun.isaretSil()
        return (try? JSONEncoder().encode(k)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
    }

    // MARK: Bildirim geldi

    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification, withCompletionHandler h: @escaping (UNNotificationPresentationOptions) -> Void) { h([.banner, .list, .sound]) }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler h: @escaping () -> Void) {
        let b = r.notification.request.content.userInfo
        DispatchQueue.main.async {
            if r.actionIdentifier == "kildim" {
                self.kildi(b["n"] as? String ?? "", b["g"] as? String ?? "", { DispatchQueue.main.async(execute: h) })
                // Uygulama açıkken basılırsa sayfa işareti hemen alsın.
                if UIApplication.shared.applicationState == .active { self.ekran?.js("document.dispatchEvent(new Event('visibilitychange'))") }
                return
            }
            if r.actionIdentifier == UNNotificationDefaultActionIdentifier { self.git(b["s"] as? String ?? "vakit", b["ezan"] as? Bool ?? false, b["deneme"] as? Bool ?? false) }
            h()
        }
    }
}
