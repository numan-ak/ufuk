import BackgroundTasks
import UIKit

@main final class Uygulama: UIResponder, UIApplicationDelegate {
    static let gorev = Bundle.main.bundleIdentifier! + ".tazele"

    func application(_ u: UIApplication, didFinishLaunchingWithOptions s: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        Bildirimler.tek.basla()
        KildimIslem.uygula = { Bildirimler.tek.kildi($0, $1, $2) }
        // Uygulama açılmasa da arada bir çalışır, bildirim kuyruğunu saklanan 60 günlük plandan tazeler.
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Self.gorev, using: .main) { g in
            Self.gorevKur()
            var bitti = false
            let bitir = { (oldu: Bool) in DispatchQueue.main.async { if !bitti { bitti = true; g.setTaskCompleted(success: oldu) } } }
            g.expirationHandler = { bitir(false) }
            Bildirimler.tek.dagit { bitir(true) }
        }
        return true
    }

    static func gorevKur() {
        let i = BGAppRefreshTaskRequest(identifier: gorev)
        i.earliestBeginDate = Date(timeIntervalSinceNow: 12 * 3600)
        try? BGTaskScheduler.shared.submit(i)
    }
}

/// Uygulamanın tek penceresi.
final class Sahne: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var ekran: Ekran?

    func scene(_ s: UIScene, willConnectTo o: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = s as? UIWindowScene else { return }
        let e = Ekran()
        ekran = e
        window = UIWindow(windowScene: s)
        window?.backgroundColor = UIColor(named: "Gece")
        window?.rootViewController = e
        window?.makeKeyAndVisible()
        Bildirimler.tek.ekranVer(e)
        if let k = options.shortcutItem { Bildirimler.tek.sekmeyeGit(k.type) }
        adres(options.urlContexts)
    }
    /// Widget'taki ağaca dokununca sünnet sekmesi açılır.
    private func adres(_ l: Set<UIOpenURLContext>) { if l.contains(where: { $0.url.absoluteString == "ufuk://sunnet" }) { Bildirimler.tek.sekmeyeGit("sunnet") } }
    func scene(_ s: UIScene, openURLContexts l: Set<UIOpenURLContext>) { adres(l) }
    func windowScene(_ s: UIWindowScene, performActionFor k: UIApplicationShortcutItem, completionHandler c: @escaping (Bool) -> Void) { Bildirimler.tek.sekmeyeGit(k.type); c(true) }
    /// Sistem pencereyi bırakırsa sayfa da bırakılır, yenisi açılınca iki sayfa birden çalışmaz.
    func sceneDidDisconnect(_ s: UIScene) { ekran?.birak(); ekran = nil; window = nil }
    func sceneDidBecomeActive(_ s: UIScene) { CanliSayim.tazele(baslat: true) }
    func sceneDidEnterBackground(_ s: UIScene) { Uygulama.gorevKur() }
    func sceneWillEnterForeground(_ s: UIScene) { Bildirimler.tek.izinTazele { [weak self] in self?.ekran?.js("document.dispatchEvent(new Event('visibilitychange'))") } }
}
