import SwiftUI
import WidgetKit

struct Kayit: TimelineEntry { let date: Date, v: Vakitler? }

struct Saglayici: TimelineProvider {
    func placeholder(in c: Context) -> Kayit { Kayit(date: .now, v: Vakitler.oku()) }
    func getSnapshot(in c: Context, completion: @escaping (Kayit) -> Void) { completion(placeholder(in: c)) }
    /// Her vakit girişinde bir kayıt: aradaki geri sayımı sistem kendisi işletir.
    func getTimeline(in c: Context, completion: @escaping (Timeline<Kayit>) -> Void) {
        let v = Vakitler.oku(), simdi = Date()
        let anlar = [simdi] + (v?.liste.map(\.tarih).filter { $0 > simdi }.prefix(24) ?? [])
        completion(Timeline(entries: anlar.map { Kayit(date: $0, v: v) }, policy: .atEnd))
    }
}

struct WidgetGorunum: View {
    @Environment(\.widgetFamily) private var boy
    let k: Kayit
    var body: some View {
        Group {
            if let v = k.v {
                switch boy {
                case .systemMedium: OrtaGorunum(v: v, an: k.date)
                case .accessoryInline: if let s = v.sonraki(k.date) { Text("\(s.ad) \(v.saat(s))") }
                case .accessoryCircular:
                    if let s = v.sonraki(k.date) {
                        VStack(spacing: 0) { Text(s.ad).font(.system(size: 11, weight: .medium)).minimumScaleFactor(0.6); Text(v.saat(s)).font(.system(size: 16, weight: .bold)).minimumScaleFactor(0.7) }.lineLimit(1)
                    }
                case .accessoryRectangular:
                    if let s = v.sonraki(k.date) {
                        VStack(alignment: .leading, spacing: 1) { Text(s.kalan).font(.system(size: 13)); Sayac(v: s, an: k.date).font(.system(size: 21, weight: .semibold)); Text("\(s.ad) \(v.saat(s))").font(.system(size: 13)) }
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                default: KucukGorunum(v: v, an: k.date)
                }
            } else { AcYazisi() }
        }
        .containerBackground(for: .widget) {
            if boy == .accessoryCircular { AccessoryWidgetBackground() } else if boy == .systemSmall || boy == .systemMedium { Gok(id: k.v?.suanki(k.date)?.id ?? "yatsi") }
        }
    }
}

@main struct UfukWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "vakit", provider: Saglayici()) { WidgetGorunum(k: $0) }
            .configurationDisplayName("Ufuk")
            .description(Locale.current.language.languageCode?.identifier == "tr" ? "Sıradaki namaz vakti ve kalan süre" : "The next prayer and the time left")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}
