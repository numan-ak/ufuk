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
        _ = ac(); sleep(8); resim("1-vakit")
        for s in ["kuran", "sunnet", "zikir", "kible", "daha"] { _ = ac("document.querySelector('nav [data-git=\(s)]').click()"); sleep(6); resim("2-\(s)") }
        _ = ac(dil: "en"); sleep(7); resim("3-ingilizce")
    }

    func test2Bildirim() {
        let a = ac("document.getElementById('ac-hatirlat').onclick();document.getElementById('bildirim-ac').onclick();const s=setInterval(()=>{if(UfukAndroid.izin()==='granted'){clearInterval(s);setTimeout(()=>document.getElementById('bildirim-dene').onclick(),4000)}},500)")
        izinVer("4-izin"); sleep(3); resim("5-hatirlatici"); sleep(3)
        XCUIDevice.shared.press(.home)
        let b = sb.otherElements["NotificationShortLookView"].firstMatch
        XCTAssertTrue(b.waitForExistence(timeout: 30), "bildirim gelmedi"); resim("6-bildirim")
        if b.exists { b.tap() }
        XCTAssertTrue(a.wait(for: .runningForeground, timeout: 10), "dokununca açılmadı"); sleep(4); resim("7-dokununca")
    }

    func test3Sessizde() {
        _ = ac("document.getElementById('ac-hatirlat').onclick();const k=document.getElementById('h-sessiz');k.checked=true;k.dispatchEvent(new Event('change'));const s=setInterval(()=>{if(UfukAndroid.sessizde()){clearInterval(s);setTimeout(()=>document.getElementById('bildirim-dene').onclick(),3000)}},500)")
        izinVer("8-alarm-izni"); sleep(5); XCUIDevice.shared.press(.home); sleep(13); resim("9-alarm")
        for t in ["Durdur", "Stop"] where sb.buttons[t].exists { sb.buttons[t].firstMatch.tap(); break }
    }

    func test4Icerden() {
        let a = ac("", ["UFUK_DENEME": "1"])
        XCTAssertTrue(a.staticTexts["deneme bitti"].waitForExistence(timeout: 120), "iç deneme bitmedi")
    }
}
