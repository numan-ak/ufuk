import AppIntents

/// "Ufuk'ta sıradaki vakit": Siri, Kestirmeler ve arama. Uygulama açılmadan cevap verir.
struct SiradakiVakit: AppIntent {
    static let title: LocalizedStringResource = "Next prayer"
    static let description = IntentDescription("Tells you the next prayer time and how long is left.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let v = Vakitler.oku(), let s = v.sonraki(Date()) else { return .result(dialog: "Open Ufuk once to see prayer times.") }
        let f = DateComponentsFormatter(); f.allowedUnits = [.hour, .minute]; f.unitsStyle = .full
        var t = Calendar(identifier: .gregorian); t.locale = Locale(identifier: v.dil); f.calendar = t
        let sure = f.string(from: max(60, s.tarih.timeIntervalSinceNow)) ?? ""
        return .result(dialog: IntentDialog(stringLiteral: "\(s.kalan): \(sure). \(s.ad) \(v.saat(s))."))
    }
}

struct KibleAc: AppIntent {
    static let title: LocalizedStringResource = "Open Qibla compass"
    static let openAppWhenRun = true
    @MainActor func perform() async throws -> some IntentResult { Bildirimler.tek.sekmeyeGit("kible"); return .result() }
}

struct Kestirmeler: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: SiradakiVakit(), phrases: ["Next prayer in \(.applicationName)", "When is the next prayer in \(.applicationName)"], shortTitle: "Next prayer", systemImageName: "sun.horizon")
        AppShortcut(intent: KibleAc(), phrases: ["Open Qibla in \(.applicationName)", "Find Qibla with \(.applicationName)"], shortTitle: "Qibla", systemImageName: "location.north.line")
    }
}
