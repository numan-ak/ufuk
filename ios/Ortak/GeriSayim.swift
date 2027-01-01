import ActivityKit
import Foundation

/// Kilit ekranında ve Dynamic Island'da sıradaki vakte kalan süre.
struct GeriSayim: ActivityAttributes {
    struct ContentState: Codable, Hashable { let an: Double, id: String, simdi: String, ad: String, kalan: String, saat: String, yer: String, bitti: String
        var tarih: Date { Date(timeIntervalSince1970: an / 1000) } }
}
