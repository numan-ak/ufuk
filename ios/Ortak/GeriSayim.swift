import ActivityKit
import Foundation

/// Kilit ekranında ve Dynamic Island'da sıradaki vakte kalan süre.
struct GeriSayim: ActivityAttributes {
    struct ContentState: Codable, Hashable { let an: Double, id: String, simdi: String, ad: String, kalan: String, saat: String, yer: String, bitti: String; var bas: Double?
        /// Süren vaktin başından sıradakine: dolan çizgi bu aralığı gösterir
        var aralik: ClosedRange<Date> { let b = Date(timeIntervalSince1970: (bas ?? an) / 1000); return min(b, tarih)...tarih }
        var tarih: Date { Date(timeIntervalSince1970: an / 1000) } }
}
