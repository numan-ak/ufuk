import SwiftUI
import WidgetKit

extension Color { init(_ h: UInt32) { self.init(.sRGB, red: Double(h >> 16 & 255) / 255, green: Double(h >> 8 & 255) / 255, blue: Double(h & 255) / 255) } }

/// Uygulamadaki ufuk: vaktin gökyüzü, altında deniz.
struct Gok: View {
    let id: String
    static func deniz(_ id: String) -> Color { Gok(id: id).renk.1 }
    private var renk: ([Color], Color) {
        switch id {
        case "imsak": return ([Color(0x0d1236), Color(0x3b3470), Color(0xc07f7a)], Color(0x0c1230))
        case "gunes": return ([Color(0x2f5f96), Color(0x86acc9), Color(0xf2d3a2)], Color(0x1c4670))
        case "ogle": return ([Color(0x1d5a94), Color(0x4f90bd), Color(0xa9d0e0)], Color(0x11426a))
        case "ikindi": return ([Color(0x2a5c92), Color(0x86a3bd), Color(0xf0c891)], Color(0x173e66))
        case "aksam": return ([Color(0x232c66), Color(0x8a6590), Color(0xf0a26a)], Color(0x141a3e))
        default: return ([Color(0x060a20), Color(0x10173c), Color(0x252e5e)], Color(0x070b1f))
        }
    }
    var body: some View {
        GeometryReader { g in
            VStack(spacing: 0) {
                LinearGradient(colors: renk.0, startPoint: .top, endPoint: .bottom).frame(height: g.size.height * 0.66)
                renk.1
            }
        }
    }
}

struct Sayac: View {
    let v: Vakitler.Vakit, an: Date
    var body: some View { Text(timerInterval: min(an, v.tarih)...v.tarih, countsDown: true).monospacedDigit() }
}

struct KucukGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            VStack(alignment: .leading, spacing: 0) {
                Text(s.kalan).font(.system(size: 14, weight: .medium)).opacity(0.92)
                Sayac(v: s, an: an).font(.system(size: 30, weight: .semibold)).minimumScaleFactor(0.6).lineLimit(1)
                Spacer(minLength: 0)
                Text("\(s.ad) \(v.saat(s))").font(.system(size: 15, weight: .semibold))
                Text(v.yer).font(.system(size: 12)).opacity(0.8).lineLimit(1)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .foregroundStyle(.white).shadow(color: .black.opacity(0.28), radius: 5)
        } else { AcYazisi(dil: v.dil) }
    }
}

struct OrtaGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            HStack(spacing: 12) {
                KucukGorunum(v: v, an: an)
                VStack(spacing: 0) {
                    ForEach(v.gun(an), id: \.an) { x in
                        HStack { Text(x.ad); Spacer(); Text(v.saat(x)).monospacedDigit() }
                            .font(.system(size: 13.5, weight: x.an == s.an ? .bold : .regular))
                            .foregroundStyle(x.an == s.an ? Color(0xffd58f) : .white).opacity(x.tarih <= an ? 0.72 : 1)
                            .widgetAccentable(x.an == s.an)
                            .frame(maxHeight: .infinity)
                    }
                }
                .padding(.horizontal, 11).padding(.vertical, 5)
                .frame(maxWidth: .infinity).foregroundStyle(.white)
                // Parlak ufukta okunsun diye tablo denizin renginde durur
                .background(Gok.deniz(v.suanki(an)?.id ?? "yatsi").opacity(0.82), in: RoundedRectangle(cornerRadius: 12))
            }
        } else { AcYazisi(dil: v.dil) }
    }
}

struct BuyukGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            VStack(alignment: .leading, spacing: 0) {
                Text(s.kalan).font(.system(size: 17, weight: .medium)).opacity(0.92)
                Sayac(v: s, an: an).font(.system(size: 50, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.6)
                Text(v.yer).font(.system(size: 14)).opacity(0.85).lineLimit(1)
                Spacer(minLength: 10)
                VStack(spacing: 0) {
                    ForEach(v.gun(an), id: \.an) { x in
                        HStack { Text(x.ad); Spacer(); Text(v.saat(x)).monospacedDigit() }
                            .font(.system(size: 17, weight: x.an == s.an ? .bold : .regular))
                            .foregroundStyle(x.an == s.an ? Color(0xffd58f) : .white).opacity(x.tarih <= an ? 0.72 : 1)
                            .widgetAccentable(x.an == s.an)
                            .frame(maxHeight: .infinity)
                    }
                }
                .padding(.horizontal, 14).padding(.vertical, 8).frame(height: 194)
                .background(Gok.deniz(v.suanki(an)?.id ?? "yatsi").opacity(0.82), in: RoundedRectangle(cornerRadius: 16))
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .foregroundStyle(.white).shadow(color: .black.opacity(0.25), radius: 4)
        } else { AcYazisi(dil: v.dil) }
    }
}

struct AcYazisi: View {
    var dil = Locale.current.language.languageCode?.identifier ?? "en"
    var body: some View {
        Text(dil == "tr" ? "Vakitler için Ufuk’u bir kez aç" : "Open Ufuk once to see prayer times")
            .font(.system(size: 14, weight: .medium)).foregroundStyle(.white).frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
