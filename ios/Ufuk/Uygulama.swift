import BackgroundTasks
import UIKit

@main final class Uygulama: UIResponder, UIApplicationDelegate {
    static let gorev = Bundle.main.bundleIdentifier! + ".tazele"
    var window: UIWindow?
    private(set) var ekran: Ekran!

    func application(_ u: UIApplication, didFinishLaunchingWithOptions s: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        ekran = Ekran()
        Bildirimler.tek.basla(ekran)
        // Uygulama açılmasa da arada bir çalışır, bildirim kuyruğunu saklanan 60 günlük plandan tazeler.
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Self.gorev, using: .main) { g in
            Self.gorevKur()
            Bildirimler.tek.dagit { g.setTaskCompleted(success: true) }
        }
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = ekran
        window?.makeKeyAndVisible()
        return true
    }

    static func gorevKur() {
        let i = BGAppRefreshTaskRequest(identifier: gorev)
        i.earliestBeginDate = Date(timeIntervalSinceNow: 12 * 3600)
        try? BGTaskScheduler.shared.submit(i)
    }
    func applicationDidEnterBackground(_ u: UIApplication) { Self.gorevKur() }
    func applicationWillEnterForeground(_ u: UIApplication) { Bildirimler.tek.izinTazele { [weak self] in self?.ekran.js("document.dispatchEvent(new Event('visibilitychange'))") } }
}
