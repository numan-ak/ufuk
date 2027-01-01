import ActivityKit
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
                case .systemLarge: BuyukGorunum(v: v, an: k.date)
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
            if boy == .accessoryCircular { AccessoryWidgetBackground() } else if boy == .systemSmall || boy == .systemMedium || boy == .systemLarge { Gok(id: k.v?.suanki(k.date)?.id ?? "yatsi") }
        }
    }
}

/// Kilit ekranı ve Dynamic Island. Vakit girince (bayat) sayaç yerine "vakti girdi" yazar.
struct CanliWidget: Widget {
    private let amber = Color(0xf2b861)
    private func sayac(_ s: GeriSayim.ContentState) -> some View { Text(timerInterval: min(Date(), s.tarih)...s.tarih, countsDown: true).monospacedDigit() }
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GeriSayim.self) { c in
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(c.isStale ? c.state.yer : c.state.kalan).font(.system(size: 15, weight: .medium)).opacity(0.92)
                    if c.isStale { Text(c.state.bitti).font(.system(size: 24, weight: .semibold)).minimumScaleFactor(0.6).lineLimit(1) }
                    else { sayac(c.state).font(.system(size: 38, weight: .semibold)).lineLimit(1) }
                }
                Spacer(minLength: 12)
                VStack(alignment: .trailing, spacing: 2) {
                    Text(c.state.ad).font(.system(size: 15, weight: .medium))
                    Text(c.state.saat).font(.system(size: 24, weight: .semibold)).monospacedDigit().foregroundStyle(Color(0xffd58f))
                    Text(c.state.yer).font(.system(size: 12)).opacity(0.85).lineLimit(1)
                }
            }
            .foregroundStyle(.white).shadow(color: .black.opacity(0.3), radius: 4)
            .padding(.horizontal, 18).padding(.vertical, 14)
            .background { Gok(id: c.state.id) }
            .activityBackgroundTint(Gok.deniz(c.state.id)).activitySystemActionForegroundColor(.white)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Label(c.state.simdi, systemImage: "sun.horizon.fill").font(.system(size: 14, weight: .medium)).foregroundStyle(amber).lineLimit(1).padding(.leading, 6) }
                DynamicIslandExpandedRegion(.trailing) { Text(c.state.yer).font(.system(size: 14)).foregroundStyle(.secondary).lineLimit(1).padding(.trailing, 6) }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(alignment: .lastTextBaseline) {
                        VStack(alignment: .leading, spacing: 0) {
                            if !c.isStale { Text(c.state.kalan).font(.system(size: 14)).foregroundStyle(.secondary) }
                            if c.isStale { Text(c.state.bitti).font(.system(size: 24, weight: .semibold)) } else { sayac(c.state).font(.system(size: 34, weight: .semibold)).lineLimit(1) }
                        }
                        Spacer(minLength: 8)
                        Text("\(c.state.ad) \(c.state.saat)").font(.system(size: 17, weight: .semibold)).foregroundStyle(amber).lineLimit(1).fixedSize()
                    }.padding(.horizontal, 6)
                }
            } compactLeading: { Image(systemName: "sun.horizon.fill").foregroundStyle(amber) }
            compactTrailing: {
                if c.isStale { Text(c.state.saat).monospacedDigit().foregroundStyle(amber) }
                else { sayac(c.state).font(.system(size: 14, weight: .medium)).lineLimit(1).minimumScaleFactor(0.7).multilineTextAlignment(.trailing).frame(maxWidth: 62).foregroundStyle(amber) }
            } minimal: { Image(systemName: "sun.horizon.fill").foregroundStyle(amber) }
            .keylineTint(amber)
        }
    }
}

@main struct UfukWidgetlar: WidgetBundle {
    var body: some Widget { UfukWidget(); CanliWidget() }
}

struct UfukWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "vakit", provider: Saglayici()) { WidgetGorunum(k: $0) }
            .configurationDisplayName("Ufuk")
            .description(Locale.current.language.languageCode?.identifier == "tr" ? "Sıradaki namaz vakti ve kalan süre" : "The next prayer and the time left")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}
