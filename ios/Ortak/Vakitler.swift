import Foundation

/// Web tarafının hesapladığı 40 günlük vakitler. Uygulama yazar, widget okur.
struct Vakitler: Codable {
    struct Vakit: Codable { let an: Double, id: String, ad: String, kalan: String
        var tarih: Date { Date(timeIntervalSince1970: an / 1000) } }
    let yer: String, tz: String, dil: String, liste: [Vakit]

    static let grup = Bundle.main.object(forInfoDictionaryKey: "UfukGrup") as? String ?? ""
    private static var dosya: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grup)?.appendingPathComponent("vakitler.json") }
    static func oku() -> Vakitler? { dosya.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Vakitler.self, from: $0) } }
    @discardableResult static func yaz(_ json: String) -> Bool {
        guard let d = dosya, let v = json.data(using: .utf8), (try? JSONDecoder().decode(Vakitler.self, from: v)) != nil else { return false }
        return (try? v.write(to: d, options: .atomic)) != nil
    }

    func sonraki(_ an: Date) -> Vakit? { liste.first { $0.tarih > an } }
    func suanki(_ an: Date) -> Vakit? { liste.last { $0.tarih <= an } }
    /// Gündüz güneşin, gece ayın ufuktan ufuğa aldığı yol (0...1)
    func yol(_ an: Date) -> Double? {
        let u = liste.filter { $0.id == "gunes" || $0.id == "aksam" }
        guard let b = u.last(where: { $0.tarih <= an }), let s = u.first(where: { $0.tarih > an }) else { return nil }
        return an.timeIntervalSince(b.tarih) / s.tarih.timeIntervalSince(b.tarih)
    }
    /// Sıradaki vaktin gününe ait altı vakit
    func gun(_ an: Date) -> [Vakit] {
        guard let i = liste.firstIndex(where: { $0.tarih > an }) else { return [] }
        let bas = liste[...i].lastIndex { $0.id == "imsak" } ?? i
        return Array(liste[bas..<min(bas + 6, liste.count)])
    }
    func saat(_ v: Vakit) -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = TimeZone(identifier: tz); f.dateFormat = "HH:mm"
        return f.string(from: v.tarih)
    }
}
