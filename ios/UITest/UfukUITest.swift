import XCTest

/// Uygulamayı gerçek bir kullanıcı gibi açar: izin pencerelerine basar, ana ekrana çıkar, bildirimi bekler.
final class UfukUITest: XCTestCase {
    private let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = true }

    private func ac(_ js: String = "", dil: String = "tr", _ ortam: [String: String] = [:]) -> XCUIApplication {
        let a = XCUIApplication()
        a.launchArguments = ["-AppleLanguages", "(\(dil))", "-AppleLocale", dil == "tr" ? "tr_TR" : "en_US"]
        a.launchEnvironment = ortam.merging(["UFUK_JS": "document.querySelectorAll('dialog[open]').forEach(d=>d.close());" + js]) { a, _ in a }
        a.launch()
        return a
    }
    private func resim(_ ad: String) { let e = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); e.name = ad; e.lifetime = .keepAlways; add(e) }
    private func izinVer(_ ad: String) {
        for t in ["Allow", "İzin Ver"] where sb.buttons[t].waitForExistence(timeout: t == "Allow" ? 25 : 2) { resim(ad); sb.buttons[t].tap(); return }
        resim(ad); XCTFail("izin penceresi çıkmadı: \(ad)")
    }

    func test1Ekranlar() {
        _ = ac(); for i in 1...6 { sleep(3); resim("0-ilk-\(i)") }; _ = ac(); sleep(6); resim("1-vakit")
        for s in ["kuran", "sunnet", "zikir", "kible", "daha"] { _ = ac("document.querySelector('nav [data-git=\(s)]').click()"); sleep(6); resim("2-\(s)") }
        _ = ac("localStorage.setItem('ufuk.dil','en');location.reload();", dil: "en"); sleep(9); resim("3-ingilizce"); _ = ac("localStorage.setItem('ufuk.dil','tr');"); sleep(4)
    }

    private let bekle = "const s=setInterval(()=>{if(%@){clearInterval(s);setTimeout(()=>document.getElementById('bildirim-dene').onclick(),1500)}},400);"
    /// Denemenin ekrana düşmesini görüntüleyerek bekler.
    private func izle(_ ad: String, _ n: Int, _ bul: () -> XCUIElement?) -> XCUIElement? {
        for i in 0..<n { sleep(2); if let e = bul(), e.exists { resim(ad); return e }; if i % 2 == 1 { resim("\(ad)-\(i)") } }
        let t = XCTAttachment(string: sb.debugDescription); t.name = "\(ad)-agac"; t.lifetime = .keepAlways; add(t)
        return nil
    }

    func test2Bildirim() {
        let a = ac("document.getElementById('ac-hatirlat').onclick();document.getElementById('bildirim-ac').onclick();" + String(format: bekle, "UfukAndroid.izin()==='granted'"))
        izinVer("4-izin"); sleep(5); resim("5-hatirlatici")
        XCUIDevice.shared.press(.home)
        let b = izle("6-bildirim", 10) { self.sb.descendants(matching: .any).matching(NSPredicate(format: "identifier CONTAINS 'NotificationShortLook' OR label CONTAINS 'Deneme ezanı' OR label CONTAINS 'Test adhan'")).firstMatch }
        XCTAssertNotNil(b, "bildirim gelmedi")
        b?.tap()
        XCTAssertTrue(a.wait(for: .runningForeground, timeout: 12), "dokununca açılmadı"); sleep(5); resim("7-dokununca")
    }

    private func anaEkranCokmesi() -> (String, String)? {
        guard let ev = ProcessInfo.processInfo.environment["SIMULATOR_HOST_HOME"] else { return nil }
        let k = URL(fileURLWithPath: ev + "/Library/Logs/DiagnosticReports")
        for _ in 0..<15 { // kayıt birkaç saniye sonra yazılır
            let l = (try? FileManager.default.contentsOfDirectory(at: k, includingPropertiesForKeys: nil)) ?? []
            if let u = l.filter({ $0.lastPathComponent.hasPrefix("SpringBoard") }).max(by: { $0.lastPathComponent < $1.lastPathComponent }), let ic = try? String(contentsOf: u, encoding: .utf8) { return (u.lastPathComponent, ic) }
            sleep(2)
        }
        return nil
    }

    private func sbNo() -> Substring? { sb.debugDescription.split(separator: "pid: ").dropFirst().first?.prefix { $0.isNumber } }

    /// Sona yakın koşar: simülatörün ana ekranını çökertebildiği için ötekileri etkilemesin. Alarm iznini sonraki deneme kullanır.
    func test7Sessizde() throws {
        let o = XCTExpectedFailure.Options(); o.isStrict = false; o.issueMatcher = { $0.compactDescription.contains("Lost connection") }
        XCTExpectFailure("simülatörün ana ekranı çökünce bağlantı kopar", options: o)
        _ = ac("document.getElementById('ac-hatirlat').onclick();const k=document.getElementById('h-sessiz');k.checked=true;k.dispatchEvent(new Event('change'));" + String(format: bekle, "UfukAndroid.sessizde()"))
        izinVer("8-alarm-izni"); sleep(5); XCUIDevice.shared.press(.home)
        let once = sbNo()
        let b = izle("9-alarm", 10) { ["Durdur", "Stop"].map { self.sb.buttons[$0].firstMatch }.first { $0.exists } }
        // Simülatörün ana ekranı alarm sesini çalarken kendisi çökebiliyor. O zaman suç uygulamada aranmaz, kayıt saklanır.
        if b == nil, let (ad, ic) = anaEkranCokmesi() {
            let t = XCTAttachment(string: ic); t.name = "9-cokme"; t.lifetime = .keepAlways; add(t)
            if ic.contains("TLAlert") { throw XCTSkip("simülatörün ana ekranı çöktü: \(ad)") }
        }
        if b == nil, sbNo() != once { throw XCTSkip("simülatörün ana ekranı alarm sırasında yeniden başladı") }
        XCTAssertNotNil(b, "alarm çalmadı") // Durdur'a basılmaz: simülatör bu sırada çökmüş olabiliyor
    }

    /// Gezinme telefonun kendi çubuğunda: altı sekme, her biri sayfayı değiştirir, pencere açılınca çekilir.
    func test5Cubuk() {
        let a = ac(); sleep(7)
        let c = a.tabBars.firstMatch
        XCTAssertTrue(c.waitForExistence(timeout: 20), "sekme çubuğu yok"); XCTAssertEqual(c.buttons.count, 6)
        c.buttons.element(boundBy: 1).tap(); sleep(3); XCTAssertTrue(a.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Bakara'")).firstMatch.waitForExistence(timeout: 15), "Kur'an açılmadı"); resim("10-cubuk-kuran")
        c.buttons.element(boundBy: 5).tap(); let an = Date()
        XCTAssertTrue(a.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Namaz takibi'")).firstMatch.waitForExistence(timeout: 15), "menü açılmadı")
        let t = XCTAttachment(string: "menü \(Date().timeIntervalSince(an)) sn"); t.name = "10-sure"; t.lifetime = .keepAlways; add(t); resim("10-cubuk-menu"); sleep(3); resim("10-cubuk-menu-sonra")
        let b = ac("document.getElementById('ac-hatirlat').onclick()"); sleep(7); XCTAssertFalse(b.tabBars.firstMatch.isHittable, "pencere açıkken çubuk duruyor"); resim("10-cubuk-pencere")
        _ = ac("document.querySelector('#g-tema [data-tema=ebru]').click()"); sleep(6); resim("10-cubuk-ebru")
        _ = ac("document.querySelector('#g-tema [data-tema=gok]').click()"); sleep(4)
    }

    /// Canlı geri sayım: Dynamic Island'da küçük, basılı tutunca geniş, kilit ekranında.
    func test6Canli() {
        _ = ac("const k=document.getElementById('h-canli');k.checked=true;k.dispatchEvent(new Event('change'))"); sleep(8)
        XCUIDevice.shared.press(.home); for i in 1...5 { sleep(3); resim("11-ada-\(i)") }
        sb.coordinate(withNormalizedOffset: CGVector(dx: 0.27, dy: 0.036)).press(forDuration: 1.5); for i in 1...3 { resim("11-ada-genis-\(i)") }
        XCUIDevice.shared.press(.home); sleep(2)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); sleep(2)
        XCUIDevice.shared.press(.home); sleep(3); resim("11-kilit")
        for t in ["Allow", "İzin Ver"] where sb.buttons[t].exists { sb.buttons[t].tap(); sleep(2); resim("11-kilit-izin") }
    }

    /// Yerel vakit ekranı: kart, kıldım, güneşi gezdirme, pencere açılınca çekilme
    func test4Vakit() {
        let a = ac("localStorage.setItem('ufuk.takip','{}')"); sleep(8); resim("13-vakit")
        XCTAssertTrue(a.buttons["yer"].waitForExistence(timeout: 20), "yerel vakit ekranı yok")
        a.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.42)).press(forDuration: 0.1, thenDragTo: a.coordinate(withNormalizedOffset: CGVector(dx: 0.75, dy: 0.42))); resim("13-vakit-gez"); sleep(5)
        let k = a.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'kil-' AND enabled == true")).firstMatch
        if k.exists { k.tap(); sleep(2); resim("13-vakit-kildim"); XCTAssertTrue(k.isSelected, "kıldım işaretlenmedi") }
        a.buttons["tarih"].tap(); sleep(3); resim("13-vakit-takvim"); XCTAssertFalse(a.buttons["yer"].exists && a.buttons["yer"].isHittable, "pencere açıkken yerel ekran duruyor")
    }

    func test8Icerden() {
        _ = ac(); sleep(30); resim("12-isinma") // simülatör yeni açıldı, ilk açılış ağırdır
        let a = ac("", ["UFUK_DENEME": "1"])
        let bitti = a.staticTexts["deneme bitti"].waitForExistence(timeout: 180); resim("12-ic-deneme")
        XCTAssertTrue(bitti, "iç deneme bitmedi")
    }
}
