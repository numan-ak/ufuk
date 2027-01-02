import AVFoundation
import CoreLocation
import SwiftUI
import UIKit
import WebKit
import WidgetKit

/// Tek ekran: web sürümü, uygulamanın içindeki dosyalardan. Telefona özgü işler köprüden geçer.
final class Ekran: UIViewController, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, CLLocationManagerDelegate, UITabBarDelegate {
    private(set) var web: WKWebView!
    private(set) var hazir = false
    private let konumcu = CLLocationManager()
    private var konumBekliyor = false, bekleyen: (String, Bool, Bool)?

    /// public/js/android.js bu vekili Android köprüsü gibi kullanır. Cevap isteyenler prompt ile eşzamanlı döner.
    private let vekil = """
    window.UfukIos = true;
    window.UfukAndroid = (() => {
      const sor = k => (...a) => JSON.parse(prompt('ufuk:' + k, JSON.stringify(a))), de = k => (...a) => { webkit.messageHandlers.ufuk.postMessage([k, ...a]); };
      const o = { izin: sor('izin'), kesin: () => true, dene: sor('dene'), caliyor: () => false, kildiAl: sor('kildiAl'), konumIzni: sor('konumIzni'), alarmVar: sor('alarmVar'), sessizde: (...a) => a.length ? de('sessizde')(...a) : sor('sessizde')(), canli: (...a) => a.length ? de('canli')(...a) : sor('canli')() };
      return new Proxy(o, { get: (t, k) => t[k] || (typeof k === 'string' ? t[k] = de(k) : undefined) });
    })();
    """

    override var preferredStatusBarStyle: UIStatusBarStyle { ustAydin ? .darkContent : .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Gece")
        let a = WKWebViewConfiguration()
        a.setURLSchemeHandler(Dosyalar(), forURLScheme: Dosyalar.sema)
        a.allowsInlineMediaPlayback = true
        a.mediaTypesRequiringUserActionForPlayback = []
        a.userContentController.addUserScript(WKUserScript(source: vekil, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        a.userContentController.add(self, name: "ufuk")
        web = WKWebView(frame: view.bounds, configuration: a)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false; web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.uiDelegate = self; web.navigationDelegate = self
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        vakitKur()
        cubukKur()
        konumcu.delegate = self
        konumcu.desiredAccuracy = kCLLocationAccuracyHundredMeters
        Bildirimler.tek.izinTazele { [self] in
            web.load(URLRequest(url: URL(string: Dosyalar.adres)!))
            #if DEBUG
            Deneme.basla(self)
            #endif
        }
    }

    // MARK: Sekme çubuğu

    /// Gezinme iPhone'un kendi çubuğudur. Hangi sekmede olunduğunu, adları ve rengi sayfa bildirir (public/js/android.js).
    private let cubuk = UITabBar()
    private static let sekmeler = [("vakit", "sun.horizon"), ("kuran", "book"), ("sunnet", "leaf"), ("zikir", "circle.dotted"), ("kible", "location.north.line"), ("daha", "line.3.horizontal")]
    private var cubukBoy: CGFloat = 0, ustAydin = false

    private struct Durum: Codable { let sekme: String, adlar: [String], gizli: Bool, aydin: Bool, ust: Bool, renk: String; var yerel: Bool? }

    private func cubukKur() {
        cubuk.delegate = self
        cubuk.isHidden = true
        cubuk.items = Self.sekmeler.enumerated().map { i, s in
            let o = UITabBarItem(title: "", image: UIImage(systemName: s.1), selectedImage: UIImage(systemName: s.1 + ".fill") ?? UIImage(systemName: s.1))
            o.tag = i; o.accessibilityIdentifier = s.0
            return o
        }
        if #unavailable(iOS 26.0) { let g = UITabBarAppearance(); g.configureWithTransparentBackground(); cubuk.standardAppearance = g; cubuk.scrollEdgeAppearance = g }
        cubuk.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(cubuk)
        NSLayoutConstraint.activate([cubuk.leadingAnchor.constraint(equalTo: view.leadingAnchor), cubuk.trailingAnchor.constraint(equalTo: view.trailingAnchor),
                                     cubuk.bottomAnchor.constraint(equalTo: view.bottomAnchor), cubuk.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -49)])
    }
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); cubukBoyu() }
    private func cubukBoyu(_ zorla: Bool = false) {
        let b = view.bounds.height - cubuk.frame.minY
        if zorla || b != cubukBoy { cubukBoy = b; js("document.documentElement.style.setProperty('--cubuk', '\(b)px')") }
    }
    private func cubukYaz(_ s: String) {
        guard let d = s.data(using: .utf8).flatMap({ try? JSONDecoder().decode(Durum.self, from: $0) }) else { return }
        for (o, ad) in zip(cubuk.items ?? [], d.adlar) where o.title != ad { o.title = ad }
        cubuk.selectedItem = cubuk.items?.first { Self.sekmeler[$0.tag].0 == d.sekme }
        if ustAydin != d.ust { ustAydin = d.ust; setNeedsStatusBarAppearanceUpdate() }
        cubuk.overrideUserInterfaceStyle = d.aydin ? .light : .dark
        if let r = UInt32(d.renk.trimmingCharacters(in: CharacterSet(charactersIn: "# ")), radix: 16) { cubuk.tintColor = UIColor(red: CGFloat(r >> 16 & 255) / 255, green: CGFloat(r >> 8 & 255) / 255, blue: CGFloat(r & 255) / 255, alpha: 1) }
        if cubuk.isHidden, !d.gizli { cubukBoyu(true) }
        cubuk.isHidden = d.gizli
        vakitGoster(d.yerel == true && !d.gizli)
    }
    func tabBar(_ t: UITabBar, didSelect o: UITabBarItem) {
        UISelectionFeedbackGenerator().selectionChanged()
        js("document.querySelector('nav [data-git=\(Self.sekmeler[o.tag].0)]').click()")
    }

    // MARK: Vakit ekranı

    /// Vakit sekmesi iPhone'un kendi ekranıdır. Pencere açılınca, ezan okunurken ve öbür temalarda sayfanın ekranı görünür.
    let vakitVeri = VakitVeri()
    private lazy var vakit = UIHostingController(rootView: VakitEkrani(veri: vakitVeri))
    private func vakitKur() {
        vakitVeri.bas = { [weak self] s in self?.js("document.querySelector(\(self?.dizi(s) ?? "''"))?.click()") }
        addChild(vakit)
        vakit.view.backgroundColor = .clear
        vakit.view.frame = view.bounds; vakit.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        vakit.additionalSafeAreaInsets.bottom = 49
        vakit.view.isHidden = true
        view.addSubview(vakit.view); vakit.didMove(toParent: self)
    }
    private func vakitGoster(_ ac: Bool) {
        let g = ac && vakitVeri.v != nil
        guard vakit.view.isHidden == g else { return }
        if g { vakit.view.alpha = 0; vakit.view.isHidden = false; UIView.animate(withDuration: 0.22) { self.vakit.view.alpha = 1 } } else { vakit.view.isHidden = true }
        web.accessibilityElementsHidden = g
    }

    func js(_ s: String) { web?.evaluateJavaScript(s) }
    private func dizi(_ s: String) -> String { String(data: try! JSONEncoder().encode(s), encoding: .utf8)! }

    /// Bildirime dokunulunca. Sayfa henüz yüklenmediyse yüklenince gidilir.
    func git(_ sekme: String, ezan: Bool, deneme: Bool = false) {
        guard hazir else { bekleyen = (sekme, ezan, deneme); return }
        js("window.ufukGit && ufukGit('\(sekme.filter { $0.isLetter })', \(ezan), \(deneme))")
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        hazir = true
        if let b = bekleyen { bekleyen = nil; git(b.0, ezan: b.1, deneme: b.2) }
    }

    // MARK: Köprü

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler c: @escaping (String?) -> Void) {
        switch p {
        case "ufuk:izin": c(dizi(Bildirimler.tek.izin))
        case "ufuk:dene": Bildirimler.tek.dene(); c("true")
        case "ufuk:kildiAl": c(dizi(Bildirimler.tek.kildiAl()))
        case "ufuk:konumIzni": c([.authorizedWhenInUse, .authorizedAlways].contains(konumcu.authorizationStatus) ? "true" : "false")
        case "ufuk:alarmVar": if #available(iOS 26.0, *) { c("true") } else { c("false") }
        case "ufuk:sessizde": c(Bildirimler.tek.sessizde ? "true" : "false")
        case "ufuk:canli": c(CanliSayim.acik && CanliSayim.izinli ? "true" : "false")
        default: c("null")
        }
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let a = m.body as? [Any], let k = a.first as? String else { return }
        let s = { (i: Int) in a.count > i ? a[i] as? String ?? "" : "" }, b = { (i: Int) in a.count > i ? a[i] as? Bool ?? false : false }
        switch k {
        case "kur": Bildirimler.tek.kur(s(1))
        case "kapat": Bildirimler.tek.kapat()
        case "izinIste": Bildirimler.tek.izinIste { [self] in js("window.ufukIzin && ufukIzin('\(Bildirimler.tek.izin)')") }
        case "ayarlar": UIApplication.shared.open(URL(string: UIApplication.openNotificationSettingsURLString)!)
        case "sessizde": Bildirimler.tek.sessizdeYap(b(1)) { [self] oldu in if !oldu { js("ufukSessizOlmadi()") } }
        case "widget": if Vakitler.yaz(s(1)) { vakitVeri.v = Vakitler.oku(); WidgetCenter.shared.reloadAllTimelines(); CanliSayim.tazele(baslat: true) }
        case "sekme": cubukYaz(s(1))
        case "vakit": if let d = s(1).data(using: .utf8).flatMap({ try? JSONDecoder().decode(VakitDurumu.self, from: $0) }), d != vakitVeri.d { vakitVeri.d = d }
        case "ileti": vakitVeri.goster(s(1), a.count > 2 ? a[2] as? Double ?? 3500 : 3500)
        case "canli":
            CanliSayim.yap(b(1))
            if b(1), !CanliSayim.izinli { js("ufukCanliKapali()") }
        case "konum": konumIste()
        case "pusula": if b(1) { konumcu.headingFilter = 1; konumcu.startUpdatingHeading() } else { konumcu.stopUpdatingHeading() }
        case "titre": titre(s(1))
        case "ekranAcik": UIApplication.shared.isIdleTimerDisabled = b(1)
        case "arkada": arkada(b(1))
        case "paylas": paylas([s(2)])
        case "paylasDosya", "kaydet": if let v = Data(base64Encoded: s(3)) { dosya(s(1), v) }
        default: break
        }
    }

    private func titre(_ t: String) {
        switch t {
        case "basari": UINotificationFeedbackGenerator().notificationOccurred(.success); DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { UIImpactFeedbackGenerator(style: .heavy).impactOccurred() }
        case "orta": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
        }
    }

    /// Kıraat ve huzur sesi: sessiz düğmesine takılmaz, ekran kapanınca sürer.
    private func arkada(_ acik: Bool) {
        let s = AVAudioSession.sharedInstance()
        if acik { try? s.setCategory(.playback); try? s.setActive(true) } else { try? s.setActive(false, options: .notifyOthersOnDeactivation) }
    }

    private func paylas(_ o: [Any]) {
        let v = UIActivityViewController(activityItems: o, applicationActivities: nil)
        v.popoverPresentationController?.sourceView = view
        (presentedViewController ?? self).present(v, animated: true)
    }
    private func dosya(_ ad: String, _ v: Data) {
        let d = FileManager.default.temporaryDirectory.appendingPathComponent(ad.replacingOccurrences(of: "/", with: "-"))
        if (try? v.write(to: d)) != nil { paylas([d]) }
    }

    // MARK: Konum ve pusula

    private func konumIste() {
        konumBekliyor = true
        switch konumcu.authorizationStatus {
        case .notDetermined: konumcu.requestWhenInUseAuthorization()
        case .denied, .restricted: konumBitti(nil, 1)
        default: konumcu.requestLocation()
        }
    }
    private func konumBitti(_ k: CLLocation?, _ hata: Int) {
        guard konumBekliyor else { return }
        konumBekliyor = false
        js(k.map { "ufukKonum(\($0.coordinate.latitude), \($0.coordinate.longitude))" } ?? "ufukKonum(0, 0, \(hata))")
    }
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { if konumBekliyor, m.authorizationStatus != .notDetermined { konumIste() } }
    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) { konumBitti(l.last, 2) }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { konumBitti(nil, (e as? CLError)?.code == .denied ? 1 : 2) }
    func locationManager(_ m: CLLocationManager, didUpdateHeading y: CLHeading) { js("ufukPusula(\(y.magneticHeading), \(y.headingAccuracy))") }
    func locationManagerShouldDisplayHeadingCalibration(_ m: CLLocationManager) -> Bool { true }

    // MARK: Gezinme

    func webView(_ w: WKWebView, decidePolicyFor n: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = n.request.url else { return d(.cancel) }
        if u.scheme == Dosyalar.sema || u.scheme == "about" || u.scheme == "blob" { return d(.allow) }
        if ["http", "https", "mailto"].contains(u.scheme) { UIApplication.shared.open(u) }
        d(.cancel)
    }
    func webView(_ w: WKWebView, createWebViewWith a: WKWebViewConfiguration, for n: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = n.request.url, ["http", "https"].contains(u.scheme) { UIApplication.shared.open(u) }
        return nil
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { hazir = false; w.reload() }
}
