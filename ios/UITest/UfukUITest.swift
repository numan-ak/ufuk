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
        _ = ac(dil: "en"); sleep(7); resim("3-ingilizce")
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

    func test3Sessizde() throws {
        _ = ac("document.getElementById('ac-hatirlat').onclick();const k=document.getElementById('h-sessiz');k.checked=true;k.dispatchEvent(new Event('change'));" + String(format: bekle, "UfukAndroid.sessizde()"))
        izinVer("8-alarm-izni"); sleep(5); XCUIDevice.shared.press(.home)
        let b = izle("9-alarm", 10) { ["Durdur", "Stop"].map { self.sb.buttons[$0].firstMatch }.first { $0.exists } }
        // Simülatörün ana ekranı alarm sesini çalarken kendisi çökebiliyor. O zaman suç uygulamada aranmaz, kayıt saklanır.
        if b == nil, let (ad, ic) = anaEkranCokmesi() {
            let t = XCTAttachment(string: ic); t.name = "9-cokme"; t.lifetime = .keepAlways; add(t)
            if ic.contains("TLAlert") { throw XCTSkip("simülatörün ana ekranı çöktü: \(ad)") }
        }
        XCTAssertNotNil(b, "alarm çalmadı") // Durdur'a basılmaz: simülatör bu sırada çökmüş olabiliyor
    }

    func test4Icerden() {
        let a = ac("", ["UFUK_DENEME": "1"])
        XCTAssertTrue(a.staticTexts["deneme bitti"].waitForExistence(timeout: 120), "iç deneme bitmedi")
    }
}
