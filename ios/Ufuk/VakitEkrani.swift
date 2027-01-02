import SwiftUI

/// Sayfanın bildirdiği, yalnızca onun bildiği şeyler: tarih, işaretlenen namazlar, açık bildirimler, alt satır (public/js/app.js, vakitVer).
struct VakitDurumu: Codable, Equatable {
    struct Satir: Codable, Equatable { let id: String, zil: Bool, kil: Bool }
    let miladi: String, hicri: String, simdi: String, kildim: String, kilindi: Bool, kildimVar: Bool, notKalin: String, notEk: String, satirlar: [Satir], ad: [String: String]
}

@MainActor final class VakitVeri: ObservableObject {
    @Published var v: Vakitler?
    @Published var d: VakitDurumu?
    @Published var ileti: String?
    var bas: (String) -> Void = { _ in }
    private var silici: Task<Void, Never>?

    func goster(_ s: String, _ ms: Double) {
        withAnimation(.snappy) { ileti = s }
        silici?.cancel()
        silici = Task { try? await Task.sleep(for: .milliseconds(ms)); if !Task.isCancelled { withAnimation(.snappy) { ileti = nil } } }
    }
}

private extension View {
    /// iOS 26'da sıvı cam, öncesinde buzlu cam
    @ViewBuilder func cam(_ r: CGFloat, _ basilir: Bool = false) -> some View {
        if #available(iOS 26.0, *) { glassEffect(basilir ? .regular.interactive() : .regular, in: RoundedRectangle(cornerRadius: r, style: .continuous)) }
        else { background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: r, style: .continuous)) }
    }
}

/// iPhone'un vakit ekranı: gökyüzü bütün ekranı kaplar, güneş parmakla gezdirilir, günün vakitleri camdan bir kartta durur.
struct VakitEkrani: View {
    @ObservedObject var veri: VakitVeri
    @State private var bakis: Date?
    @State private var surBas: Date?
    @State private var donus: Task<Void, Never>?
    @Environment(\.accessibilityReduceMotion) private var sakin
    private let altin = Color(0xffd58f)

    var body: some View {
        TimelineView(.periodic(from: .now, by: 20)) { t in
            if let v = veri.v, let s = v.sonraki(t.date) { icerik(v, s, t.date) } else { Color(0x0a1130).ignoresSafeArea() }
        }
        .environment(\.colorScheme, .dark)
        .dynamicTypeSize(...DynamicTypeSize.xxLarge)
    }

    private func icerik(_ v: Vakitler, _ s: Vakitler.Vakit, _ simdi: Date) -> some View {
        let an = bakis ?? simdi, id = v.suanki(an)?.id ?? "yatsi"
        return GeometryReader { g in
            // Ufuk çizgisi kartın hemen üstünde durur: cami ve deniz görünür kalır.
            let tam = g.size.height + g.safeAreaInsets.top + g.safeAreaInsets.bottom
            let kart: CGFloat = 272 + (veri.d?.kildimVar == true ? 62 : 0) + (veri.d?.notKalin.isEmpty == false ? 46 : 0) + 8
            let ufuk: CGFloat = min(0.62, max(0.34, (tam - g.safeAreaInsets.bottom - kart + 6) / tam))
            ZStack {
                Gok(id: id, yol: v.yol(an), alan: 0.08...0.92, tepe: 0.42, olcek: 1.9, ufuk: ufuk, cami: min(250, g.size.width * 0.6))
                    .animation(sakin ? nil : .easeInOut(duration: 0.7), value: id)
                    .ignoresSafeArea()
                    .contentShape(Rectangle())
                    .gesture(surukle(v, simdi, g.size.width))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 0) {
                    ust(v)
                    baslik(v, s, simdi).padding(.top, 14).allowsHitTesting(false)
                    Spacer(minLength: 12).allowsHitTesting(false)
                    alt(v, s, simdi)
                }
                .padding(.horizontal, 16).padding(.bottom, 8)
                if let m = veri.ileti {
                    Text(m).font(.system(size: 15, weight: .medium)).multilineTextAlignment(.center).padding(.horizontal, 18).padding(.vertical, 12).cam(18)
                        .frame(maxHeight: .infinity, alignment: .top).padding(.top, 58).padding(.horizontal, 24).transition(.move(edge: .top).combined(with: .opacity))
                }
            }
        }
        .foregroundStyle(.white)
        .sensoryFeedback(.selection, trigger: bakis == nil ? "" : id)
    }

    // MARK: Üst

    private func ust(_ v: Vakitler) -> some View {
        HStack {
            Button { veri.bas("#yer") } label: {
                Label(v.yer, systemImage: "location.fill").font(.system(size: 15, weight: .semibold)).lineLimit(1).padding(.horizontal, 15).frame(height: 44).cam(22, true)
            }.accessibilityIdentifier("yer")
            Spacer(minLength: 8)
            if let d = veri.d {
                Button { veri.bas("#tarih") } label: {
                    VStack(alignment: .trailing, spacing: 0) { Text(d.miladi).font(.system(size: 13, weight: .semibold)); Text(d.hicri).font(.system(size: 12)).opacity(0.85) }
                        .lineLimit(1).padding(.horizontal, 15).frame(height: 44).cam(22, true)
                }.accessibilityIdentifier("tarih")
            }
        }.buttonStyle(.plain).padding(.top, 4)
    }

    @ViewBuilder private func baslik(_ v: Vakitler, _ s: Vakitler.Vakit, _ simdi: Date) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            if let b = bakis {
                Text(v.suanki(b)?.ad ?? "").font(.system(size: 18, weight: .medium)).opacity(0.94)
                Text(saat(b, v.tz)).font(.system(size: 66, weight: .medium, design: .rounded)).monospacedDigit().contentTransition(.numericText())
            } else {
                Text(s.kalan).font(.system(size: 18, weight: .medium)).opacity(0.94)
                Sayac(v: s, an: simdi).font(.system(size: 66, weight: .medium, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
                if let b = v.suanki(simdi) {
                    ProgressView(timerInterval: b.tarih...s.tarih, countsDown: false) { } currentValueLabel: { }.progressViewStyle(.linear).tint(altin)
                    HStack { Text(veri.d?.simdi ?? b.ad); Spacer(); Text("\(s.ad) \(v.saat(s))").fontWeight(.semibold).monospacedDigit() }.font(.system(size: 14.5)).padding(.top, 2)
                }
            }
        }
        .padding(.horizontal, 6).shadow(color: .black.opacity(0.28), radius: 8)
        .accessibilityElement(children: .combine)
    }

    // MARK: Kart

    private func alt(_ v: Vakitler, _ s: Vakitler.Vakit, _ simdi: Date) -> some View {
        VStack(spacing: 10) {
            VStack(spacing: 0) {
                ForEach(v.gun(simdi), id: \.an) { x in satir(v, x, siradaki: x.an == s.an, gecti: x.tarih <= simdi) }
            }
            .padding(.vertical, 7).padding(.horizontal, 7).cam(28)
            if let d = veri.d {
                if d.kildimVar {
                    Button { veri.bas("#kildim") } label: {
                        Label(d.kildim, systemImage: d.kilindi ? "checkmark.circle.fill" : "circle").font(.system(size: 16.5, weight: .semibold)).contentTransition(.symbolEffect(.replace))
                            .foregroundStyle(d.kilindi ? altin : Color(0x2a2010)).frame(maxWidth: .infinity).frame(height: 52)
                            .background { if !d.kilindi { Capsule().fill(Color(0xf6dfb4)) } }.cam(26, true)
                    }.accessibilityIdentifier("kildim").accessibilityAddTraits(d.kilindi ? .isSelected : [])
                }
                if !d.notKalin.isEmpty {
                    Button { veri.bas("#not") } label: {
                        HStack(spacing: 6) { (Text(d.notKalin).fontWeight(.semibold) + Text(d.notEk)).font(.system(size: 14.5)).lineLimit(1).minimumScaleFactor(0.8); Spacer(minLength: 4); Image(systemName: "chevron.right").font(.system(size: 12, weight: .semibold)).opacity(0.7) }
                            .padding(.horizontal, 10).frame(minHeight: 36).contentShape(Rectangle())
                    }.accessibilityIdentifier("not")
                }
            }
        }.buttonStyle(.plain)
    }

    private func satir(_ v: Vakitler, _ x: Vakitler.Vakit, siradaki: Bool, gecti: Bool) -> some View {
        let w = veri.d?.satirlar.first { $0.id == x.id }, simdiki = v.suanki(Date())?.an == x.an
        return HStack(spacing: 0) {
            Button { gez(x.tarih.addingTimeInterval(1)) } label: {
                HStack(spacing: 12) {
                    Image(systemName: vakitSimge(x.id)).font(.system(size: 15)).frame(width: 24).foregroundStyle(siradaki || simdiki ? altin : .white)
                    Text(x.ad).font(.system(size: 17, weight: siradaki || simdiki ? .semibold : .regular))
                    Spacer(minLength: 6)
                    Text(v.saat(x)).font(.system(size: 18, weight: siradaki || simdiki ? .semibold : .medium, design: .rounded)).monospacedDigit()
                }.foregroundStyle(siradaki ? altin : .white).opacity(gecti && !simdiki ? 0.66 : 1).contentShape(Rectangle())
            }.accessibilityLabel("\(x.ad) \(v.saat(x))")
            if let w {
                dugme(w.zil ? "bell.fill" : "bell.slash", w.zil, 1, x, veri.d?.ad["zil"]).padding(.leading, 6)
                dugme(w.kil ? "checkmark.circle.fill" : "circle", w.kil, 2, x, veri.d?.ad["kil"]).disabled(x.tarih > Date()).opacity(x.tarih > Date() ? 0.3 : 1)
            } else { Color.clear.frame(width: 86, height: 1) }
        }
        .padding(.leading, 10).frame(height: 43)
        .background { if siradaki { RoundedRectangle(cornerRadius: 21, style: .continuous).fill(.white.opacity(0.14)) } }
    }

    private func dugme(_ simge: String, _ acik: Bool, _ sira: Int, _ x: Vakitler.Vakit, _ ad: String?) -> some View {
        Button { veri.bas("#vakitler li[data-id=\(x.id)] > button:nth-of-type(\(sira + 1))") } label: {
            Image(systemName: simge).font(.system(size: sira == 1 ? 14 : 19, weight: .medium)).foregroundStyle(acik ? altin : .white.opacity(0.62)).contentTransition(.symbolEffect(.replace)).frame(width: 40, height: 43).contentShape(Rectangle())
        }.accessibilityLabel("\(x.ad), \(ad ?? "")").accessibilityAddTraits(acik ? .isSelected : []).accessibilityIdentifier("\(sira == 1 ? "zil" : "kil")-\(x.id)")
    }

    // MARK: Güneşi gezdirme

    private func sinir(_ v: Vakitler, _ simdi: Date) -> ClosedRange<Date> {
        let l = v.gun(simdi), b = min(l.first?.tarih ?? simdi, simdi)
        return b...max(b, (l.last?.tarih ?? simdi).addingTimeInterval(3 * 3600))
    }
    private func surukle(_ v: Vakitler, _ simdi: Date, _ en: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 8).onChanged { e in
            donus?.cancel()
            let b = surBas ?? bakis ?? Date(), s = sinir(v, simdi); surBas = b
            bakis = min(s.upperBound, max(s.lowerBound, b.addingTimeInterval(Double(e.translation.width / en) * 11 * 3600)))
        }.onEnded { _ in surBas = nil; birak(2.2) }
    }
    /// Satıra dokununca güneş o vakte yürür, sonra şimdiye döner.
    private func gez(_ hedef: Date) { yuru(hedef); birak(3.4) }
    private func yuru(_ hedef: Date?) {
        let ilk = bakis ?? Date(); donus?.cancel()
        donus = Task { @MainActor in
            for i in 1...(sakin ? 1 : 36) {
                let k = sakin ? 1 : Double(i) / 36, e = k * k * (3 - 2 * k)
                if Task.isCancelled { return }
                bakis = ilk.addingTimeInterval((hedef ?? Date()).timeIntervalSince(ilk) * e)
                try? await Task.sleep(for: .milliseconds(16))
            }
            if hedef == nil, !Task.isCancelled { bakis = nil }
        }
    }
    private func birak(_ sn: Double) {
        let once = donus
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(sn))
            if donus == once, surBas == nil { yuru(nil) }
        }
    }
    private func saat(_ t: Date, _ tz: String) -> String { let f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = TimeZone(identifier: tz); f.dateFormat = "HH:mm"; return f.string(from: t) }
}
