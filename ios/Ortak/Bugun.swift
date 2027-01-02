import AppIntents
import SwiftUI
import WidgetKit

/// "Bugün" widget'ının verisi: kılınanlar, günün sünneti ve ağacın resmi. Hepsini web tarafı hazırlar, widget yalnızca "kıldım" ekler.
struct Bugun: Codable {
    let gun: String, kilinan: [String], baslik: String, ad: [String: String], dugme: [String: String], bitti: [String: String], sunnetBaslik: String, sunnet: [String: String], agac: String

    static let sira = ["imsak", "ogle", "ikindi", "aksam", "yatsi"]
    private static func yer(_ ad: String) -> URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: Vakitler.grup)?.appendingPathComponent(ad) }
    static func oku() -> Bugun? { yer("bugun.json").flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Bugun.self, from: $0) } }
    static func yaz(_ json: String) -> Bool {
        guard let d = yer("bugun.json"), let v = json.data(using: .utf8), (try? JSONDecoder().decode(Bugun.self, from: v)) != nil else { return false }
        return (try? v.write(to: d, options: .atomic)) != nil
    }

    /// Bildirimden ya da widget'tan "kıldım" denenler. Web tarafı açılınca alır, o zamana kadar widget buradan okur.
    static func isaretler() -> [[String: String]] { yer("isaret.json").flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode([[String: String]].self, from: $0) } ?? [] }
    /// Ortak klasöre yazılamazsa false döner, uygulama o zaman kendi deposunda saklar.
    @discardableResult static func isaretle(_ namaz: String, _ gun: String) -> Bool {
        let x = ["namaz": namaz, "gun": gun]; var l = isaretler()
        if !l.contains(x) { l.append(x) }
        guard let d = yer("isaret.json"), let v = try? JSONEncoder().encode(l) else { return false }
        return (try? v.write(to: d, options: .atomic)) != nil
    }
    static func isaretSil() { if let d = yer("isaret.json") { try? FileManager.default.removeItem(at: d) } }

    func kilinanlar(_ g: String) -> Set<String> {
        Set(g == gun ? kilinan : []).union(Self.isaretler().filter { $0["gun"] == g }.compactMap { $0["namaz"] })
    }
    var resim: Image? { Data(base64Encoded: agac).flatMap { UIImage(data: $0) }.map { Image(uiImage: $0) } }
}

extension Vakitler {
    /// Takibin günü imsakta başlar: gece yarısından sonra kılınan yatsı bir önceki güne yazılır.
    func takipGunu(_ an: Date) -> String {
        let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = TimeZone(identifier: tz); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: liste.last { $0.id == "imsak" && $0.tarih <= an }?.tarih ?? an)
    }
    /// Son girmiş namaz. Güneş doğduktan öğleye kadar sabahtır.
    func sonNamaz(_ an: Date) -> String? { liste.last { $0.tarih <= an && Bugun.sira.contains($0.id) }?.id }
}

/// Widget'taki düğme. LiveActivityIntent olduğu için uygulamanın içinde çalışır: o namazın "vakti çıkıyor" uyarısı da iptal edilir.
struct KildimIslem: LiveActivityIntent {
    static let title: LocalizedStringResource = "I prayed"
    static let isDiscoverable = false
    /// Uygulama açılırken doldurur. Son değer, bildirimler yeniden kurulunca çağrılır.
    @MainActor static var uygula: ((String, String, @escaping () -> Void) -> Void)?

    @Parameter(title: "Prayer") var namaz: String
    @Parameter(title: "Day") var gun: String
    init() { }
    init(namaz: String, gun: String) { self.namaz = namaz; self.gun = gun }

    @MainActor func perform() async throws -> some IntentResult {
        Bugun.isaretle(namaz, gun)
        // Beklenmezse sistem uygulamayı bildirimler yarı kurulmuşken uyutabilir.
        if let u = Self.uygula { await withCheckedContinuation { c in u(namaz, gun) { c.resume() } } }
        WidgetCenter.shared.reloadTimelines(ofKind: "bugun")
        return .result()
    }
}

/// Uygulamadaki #i-yildiz'ın aynısı, 24 x 24'lük kutuda
private struct Yildiz: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.addLines([(12, 3.6), (14.5, 8.9), (20.3, 9.6), (16, 13.6), (17.1, 19.3), (12, 16.5), (6.9, 19.3), (8, 13.6), (3.7, 9.6), (9.5, 8.9)].map { CGPoint(x: $0.0, y: $0.1) }); p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24)).offsetBy(dx: r.minX, dy: r.minY)
    }
}

/// Namazların yıldızları hep gece göğünde durur, vakte göre değişmez.
struct BugunZemini: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(0x0a1030), Color(0x17234f), Color(0x2a3a6b)], startPoint: .top, endPoint: .bottom)
            Yildizlar().opacity(0.35)
        }
    }
}

struct BugunGorunum: View {
    @Environment(\.widgetRenderingMode) private var kip
    let v: Vakitler, b: Bugun, an: Date, genis: Bool
    private let altin = Color(0xffd58f)
    /// Renkli ve saydam ana ekranda sistem bütün renkleri tek renge çevirir: dolu düğmenin yazısı görünmez olur.
    private var dugmeYazi: Color { kip == .fullColor ? Color(0x2a1d05) : Color.white }
    private var dugmeZemin: Color { kip == .fullColor ? altin : Color.white.opacity(0.22) }
    var body: some View {
        let g = v.takipGunu(an), k = b.kilinanlar(g), simdi = v.sonNamaz(an)
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline) {
                    Text(b.baslik).font(.system(size: 15, weight: .semibold)).foregroundStyle(altin)
                    Spacer(minLength: 4)
                    Text("\(k.count) / 5").font(.system(size: 17, weight: .semibold, design: .rounded)).monospacedDigit().privacySensitive()
                }
                Spacer(minLength: 4)
                HStack(spacing: 0) {
                    ForEach(Bugun.sira, id: \.self) { n in
                        VStack(spacing: 4) {
                            ZStack {
                                if k.contains(n) { Yildiz().fill(altin).shadow(color: altin.opacity(0.7), radius: 5) }
                                else { Yildiz().stroke(.white.opacity(n == simdi ? 0.95 : 0.5), style: StrokeStyle(lineWidth: 1.5, lineJoin: .round)) }
                            }.frame(width: 23, height: 23)
                            if genis { Text(b.ad[n] ?? "").font(.system(size: 10.5, weight: n == simdi ? .semibold : .regular)).opacity(n == simdi ? 1 : 0.75).lineLimit(1).minimumScaleFactor(0.7) }
                        }
                        .frame(maxWidth: .infinity).privacySensitive()
                        .accessibilityElement().accessibilityLabel(b.ad[n] ?? n).accessibilityValue(k.contains(n) ? "✓" : "")
                    }
                }.padding(.horizontal, -3)
                Spacer(minLength: 4)
                if let n = simdi {
                    if k.contains(n) {
                        Text(b.bitti[n] ?? "").font(.system(size: 13, weight: .medium)).opacity(0.85).frame(maxWidth: .infinity, minHeight: 34).privacySensitive()
                    } else {
                        Button(intent: KildimIslem(namaz: n, gun: g)) {
                            Text(b.dugme[n] ?? "").font(.system(size: 13.5, weight: .semibold)).frame(maxWidth: .infinity, minHeight: 34)
                        }
                        .buttonStyle(.plain).foregroundStyle(dugmeYazi).background(dugmeZemin, in: Capsule())
                    }
                }
            }.frame(maxWidth: .infinity)
            if genis, let s = b.sunnet[g], let u = URL(string: "ufuk://sunnet") {
                Link(destination: u) {
                    VStack(spacing: 1) {
                        if let r = b.resim { r.resizable().scaledToFit().padding(.horizontal, -8).accessibilityHidden(true) }
                        Spacer(minLength: 0)
                        Text(b.sunnetBaslik).font(.system(size: 11, weight: .medium)).foregroundStyle(altin)
                        Text(s).font(.system(size: 13, weight: .semibold)).multilineTextAlignment(.center).lineLimit(2).fixedSize(horizontal: false, vertical: true)
                    }.frame(maxHeight: .infinity)
                }.frame(width: 128)
            }
        }
        .lineLimit(1).minimumScaleFactor(0.75)
        .frame(maxWidth: .infinity, maxHeight: .infinity).foregroundStyle(.white)
    }
}
