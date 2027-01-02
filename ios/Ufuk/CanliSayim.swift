import ActivityKit
import Foundation

/// Kişi açarsa çalışır. Sistem yalnızca uygulama öndeyken başlatmaya izin verir, arkadayken var olan yenilenir.
enum CanliSayim {
    private static let d = UserDefaults.standard
    static var acik: Bool { d.bool(forKey: "canli") }
    static var izinli: Bool { ActivityAuthorizationInfo().areActivitiesEnabled }

    static func yap(_ ac: Bool) { d.set(ac, forKey: "canli"); tazele(baslat: ac) }

    static func tazele(baslat: Bool) {
        // Sekiz saat dolunca sistemin bitirdiği sayaç kilit ekranında dört saat daha durabilir: o yenilenmez, yerine yenisi başlar.
        let hepsi = Activity<GeriSayim>.activities, biten = hepsi.filter { $0.activityState == .ended }, var_ = hepsi.filter { $0.activityState != .ended && $0.activityState != .dismissed }
        guard acik, let v = Vakitler.oku(), let s = v.sonraki(Date()) else {
            Task { for a in hepsi { await a.end(nil, dismissalPolicy: .immediate) } }
            return
        }
        if !biten.isEmpty { Task { for a in biten { await a.end(nil, dismissalPolicy: .immediate) } } }
        let tr = v.dil == "tr"
        let i = ActivityContent(state: GeriSayim.ContentState(an: s.an, id: v.suanki(Date())?.id ?? "yatsi", simdi: v.suanki(Date())?.ad ?? "", ad: s.ad, kalan: s.kalan, saat: v.saat(s), yer: v.yer,
                                                              bitti: tr ? "\(s.ad) vakti girdi" : "It is time for \(s.ad)", bas: v.suanki(Date())?.an), staleDate: s.tarih)
        if let a = var_.first {
            Task { await a.update(i); for b in var_.dropFirst() { await b.end(nil, dismissalPolicy: .immediate) } }
        } else if baslat, izinli { _ = try? Activity.request(attributes: GeriSayim(), content: i) }
    }
}
