import SwiftUI
import WidgetKit

extension Color { init(_ h: UInt32) { self.init(.sRGB, red: Double(h >> 16 & 255) / 255, green: Double(h >> 8 & 255) / 255, blue: Double(h & 255) / 255) } }

/// Paylaşma görselindeki caminin aynısı, 600 x 150'lik kutuda. Alt yarılar denizin arkasında kalır.
struct Cami: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        for (x, u, k) in [(118.0, 14.0, 4.5), (482, 14, 4.5), (186, 38, 4), (414, 38, 4)] as [(CGFloat, CGFloat, CGFloat)] {
            let boy = 150 - u, omuz = u + boy * 0.14, serefe = u + boy * 0.45
            p.move(to: CGPoint(x: x, y: u)); p.addLine(to: CGPoint(x: x + k, y: omuz)); p.addLine(to: CGPoint(x: x - k, y: omuz)); p.closeSubpath()
            p.addRect(CGRect(x: x - k, y: omuz, width: 2 * k, height: 150 - omuz))
            p.addRect(CGRect(x: x - k * 1.85, y: serefe, width: k * 3.7, height: 4.5))
        }
        for (x, y, a, b) in [(300.0, 74.0, 50.0, 43.0), (300, 104, 84, 72), (222, 112, 26, 22), (378, 112, 26, 22), (210, 126, 20, 17), (390, 126, 20, 17), (162, 125, 12, 10), (186, 125, 12, 10), (414, 125, 12, 10), (438, 125, 12, 10)] as [(CGFloat, CGFloat, CGFloat, CGFloat)] {
            p.addEllipse(in: CGRect(x: x - a, y: y - b, width: 2 * a, height: 2 * b))
        }
        p.addRect(CGRect(x: 250, y: 73, width: 100, height: 12)); p.addRect(CGRect(x: 196, y: 103, width: 208, height: 50)); p.addRect(CGRect(x: 150, y: 124, width: 300, height: 30)); p.addRect(CGRect(x: 298.5, y: 16, width: 3, height: 18))
        return p.applying(CGAffineTransform(scaleX: r.width / 600, y: r.height / 150)).offsetBy(dx: r.minX, dy: r.minY)
    }
}

/// Uygulamadaki ufuk: vaktin göğü, güneş ya da ay gerçekten olduğu yerde, kıyıda cami, altında deniz.
struct Gok: View {
    let id: String
    /// Güneşin (gece ayın) yolculuğu: 0 doğuş, 1 batış
    var yol: Double? = nil
    /// Yolun yatayda kapladığı aralık ve tepesinin yüksekliği: widget'ta yazının arkasına denk gelmesin
    var alan: ClosedRange<CGFloat> = 0.1...0.9
    var tepe: CGFloat = 0.72
    var olcek: CGFloat = 1
    var ufuk: CGFloat = 0.66
    var cami: CGFloat = 0
    static func deniz(_ id: String) -> Color { Gok(id: id).renk.1 }
    private var gece: Bool { ["imsak", "aksam", "yatsi"].contains(id) }
    private var renk: ([Color], Color, Color) { // gök, deniz, denizin dibi
        switch id {
        case "imsak": return ([Color(0x0b1034), Color(0x2c2b66), Color(0x7c5480), Color(0xe09a78)], Color(0x1a1c48), Color(0x080c24))
        case "gunes": return ([Color(0x2a5f9a), Color(0x6c9fc6), Color(0xb9cbd0), Color(0xf6d6a0)], Color(0x2b5f86), Color(0x123553))
        case "ogle": return ([Color(0x164f8c), Color(0x2f77ae), Color(0x69a6cb), Color(0xb4d8e4)], Color(0x1b5a86), Color(0x0b3454))
        case "ikindi": return ([Color(0x24558c), Color(0x5d8ab0), Color(0xb5b3a8), Color(0xf4c481)], Color(0x28517a), Color(0x112f4e))
        case "aksam": return ([Color(0x1a2358), Color(0x54497f), Color(0xb06f83), Color(0xf7a468)], Color(0x2a2654), Color(0x0d1030))
        default: return ([Color(0x04071a), Color(0x0b1132), Color(0x182150), Color(0x323c74)], Color(0x0d1334), Color(0x040717))
        }
    }
    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height, y = h * ufuk, k = gece ? Color(0xf6e3bd) : Color(0xfff3d0)
            ZStack(alignment: .topLeading) {
                LinearGradient(colors: renk.0, startPoint: .top, endPoint: .bottom).frame(height: y)
                if gece { Yildizlar().frame(width: w, height: y * 0.8).opacity(id == "yatsi" ? 0.9 : 0.45) }
                if let t = yol {
                    let c = CGPoint(x: w * (alan.lowerBound + (alan.upperBound - alan.lowerBound) * t), y: y - sin(.pi * min(1, max(0, t))) * y * tepe - 3), r: CGFloat = (gece ? 9 : 11) * olcek
                    Circle().fill(RadialGradient(colors: [k.opacity(gece ? 0.3 : 0.6), k.opacity(0)], center: .center, startRadius: r * 0.6, endRadius: r * 5)).frame(width: r * 10, height: r * 10).position(c)
                    if gece {
                        Circle().fill(k).frame(width: 2 * r, height: 2 * r).mask { ZStack { Rectangle(); Circle().frame(width: 2 * r, height: 2 * r).offset(x: r * 0.72, y: -r * 0.3).blendMode(.destinationOut) }.compositingGroup() }.position(c)
                    } else { Circle().fill(k).frame(width: 2 * r, height: 2 * r).position(c) }
                }
                if cami > 0 { Cami().fill(renk.1).frame(width: cami, height: cami / 4).position(x: w - cami * 0.5 - 4, y: y - cami / 8 + 0.5) }
                ZStack(alignment: .top) {
                    LinearGradient(colors: [renk.1, renk.2], startPoint: .top, endPoint: .bottom)
                    LinearGradient(colors: [renk.0[3].opacity(0.34), .clear], startPoint: .top, endPoint: .bottom).frame(height: max(0, (h - y) * 0.5))
                }.frame(width: w, height: max(0, h - y)).offset(y: y)
            }.frame(width: w, height: h, alignment: .topLeading).clipped()
        }
    }
}

private struct Yildizlar: View {
    var body: some View {
        Canvas { c, b in
            var s: UInt64 = 11
            func r() -> Double { s = (s &* 48271) % 2147483647; return Double(s) / 2147483647 }
            for _ in 0..<Int(b.width * b.height / 620) {
                let x = r() * b.width, y = r() * b.height, d = 0.6 + r() * 1.1, o = 0.25 + r() * 0.6
                c.fill(Path(ellipseIn: CGRect(x: x, y: y, width: d, height: d)), with: .color(.white.opacity(o)))
            }
        }
    }
}

struct Sayac: View {
    let v: Vakitler.Vakit, an: Date
    var body: some View { Text(timerInterval: min(an, v.tarih)...v.tarih, countsDown: true).monospacedDigit() }
}

private let altin = Color(0xffd58f)
func vakitSimge(_ id: String) -> String { ["imsak": "moon.haze.fill", "gunes": "sunrise.fill", "ogle": "sun.max.fill", "ikindi": "sun.min.fill", "aksam": "sunset.fill"][id] ?? "moon.stars.fill" }

/// Gökyüzünün widget'a yerleşimi: ufkun yüksekliği ve caminin boyu büyüklüğe göre değişir.
struct WidgetZemini: View {
    enum Boy { case kucuk, orta, buyuk }
    let v: Vakitler?, an: Date, boy: Boy
    var body: some View {
        Gok(id: v?.suanki(an)?.id ?? "yatsi", yol: v?.yol(an), alan: boy == .kucuk ? 0.64...0.94 : 0.5...0.94, tepe: boy == .kucuk ? 0.3 : 0.56, ufuk: boy == .kucuk ? 0.76 : boy == .orta ? 0.63 : 0.4, cami: boy == .kucuk ? 92 : boy == .orta ? 132 : 168)
    }
}

/// Üç boyun ortak başlığı: sıradaki vaktin adı, saati ve kalan süre
private struct Baslik: View {
    let v: Vakitler, s: Vakitler.Vakit, an: Date, boy: CGFloat
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(s.ad).font(.system(size: boy * 0.36, weight: .semibold)).foregroundStyle(altin).widgetAccentable()
            Text(v.saat(s)).font(.system(size: boy, weight: .medium, design: .rounded)).monospacedDigit().padding(.vertical, -boy * 0.05)
            Sayac(v: s, an: an).font(.system(size: boy * 0.38, weight: .medium)).opacity(0.94)
        }.lineLimit(1).minimumScaleFactor(0.7)
    }
}

struct KucukGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            VStack(alignment: .leading, spacing: 0) {
                Baslik(v: v, s: s, an: an, boy: 42)
                Spacer(minLength: 0)
                Text(v.yer).font(.system(size: 12, weight: .medium)).opacity(0.85).lineLimit(1)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .foregroundStyle(.white).shadow(color: .black.opacity(0.3), radius: 4)
        } else { AcYazisi(dil: v.dil) }
    }
}

struct OrtaGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            VStack(spacing: 0) {
                HStack(alignment: .top) {
                    Baslik(v: v, s: s, an: an, boy: 40)
                    Spacer(minLength: 8)
                    Text(v.yer).font(.system(size: 13, weight: .medium)).opacity(0.9).lineLimit(1)
                }
                Spacer(minLength: 0)
                HStack(spacing: 0) {
                    ForEach(v.gun(an), id: \.an) { x in
                        let bu = x.an == s.an
                        VStack(spacing: 2) {
                            Text(x.ad).font(.system(size: 11.5, weight: bu ? .semibold : .regular)).opacity(bu ? 1 : 0.85)
                            Text(v.saat(x)).font(.system(size: 14.5, weight: bu ? .bold : .medium)).monospacedDigit()
                        }
                        .lineLimit(1).minimumScaleFactor(0.75)
                        .foregroundStyle(bu ? altin : .white).opacity(x.tarih <= an ? 0.62 : 1).widgetAccentable(bu)
                        .frame(maxWidth: .infinity)
                    }
                }.padding(.horizontal, -6)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .foregroundStyle(.white).shadow(color: .black.opacity(0.3), radius: 4)
        } else { AcYazisi(dil: v.dil) }
    }
}

struct BuyukGorunum: View {
    let v: Vakitler, an: Date
    var body: some View {
        if let s = v.sonraki(an) {
            VStack(spacing: 0) {
                HStack(alignment: .top) {
                    Baslik(v: v, s: s, an: an, boy: 52)
                    Spacer(minLength: 8)
                    Text(v.yer).font(.system(size: 14, weight: .medium)).opacity(0.9).lineLimit(1)
                }
                Spacer(minLength: 26)
                VStack(spacing: 0) {
                    ForEach(v.gun(an), id: \.an) { x in
                        let bu = x.an == s.an
                        HStack(spacing: 12) {
                            Image(systemName: vakitSimge(x.id)).font(.system(size: 14)).frame(width: 22)
                            Text(x.ad); Spacer(); Text(v.saat(x)).monospacedDigit()
                        }
                        .font(.system(size: 16.5, weight: bu ? .semibold : .regular))
                        .foregroundStyle(bu ? altin : .white).opacity(x.tarih <= an ? 0.6 : 1).widgetAccentable(bu)
                        .padding(.horizontal, 10).frame(maxHeight: .infinity)
                        .background { if bu { RoundedRectangle(cornerRadius: 11).fill(.white.opacity(0.13)) } }
                    }
                }.padding(.horizontal, -6).frame(height: 204)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .foregroundStyle(.white).shadow(color: .black.opacity(0.25), radius: 3)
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
