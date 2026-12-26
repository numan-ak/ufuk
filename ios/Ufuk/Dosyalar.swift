import WebKit

/// Web sürümünün dosyalarını uygulamanın içinden verir: ufuk://app/ufuk/… → www/…
final class Dosyalar: NSObject, WKURLSchemeHandler {
    static let sema = "ufuk", adres = "ufuk://app/ufuk/"
    private let kok = Bundle.main.resourceURL!.appendingPathComponent("www")
    private let turler = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "webmanifest": "application/json", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg", "woff2": "font/woff2", "mp3": "audio/mpeg"]

    func webView(_ w: WKWebView, start g: WKURLSchemeTask) {
        guard let u = g.request.url, u.path.hasPrefix("/ufuk") else { return bitir(g, 404, [:], Data()) }
        let ad = String(u.path.dropFirst("/ufuk".count)).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let d = kok.appendingPathComponent(ad.isEmpty ? "index.html" : ad).standardizedFileURL
        guard d.path.hasPrefix(kok.standardizedFileURL.path), let v = try? Data(contentsOf: d) else { return bitir(g, 404, [:], Data()) }
        var b = ["Content-Type": (turler[d.pathExtension] ?? "application/octet-stream") + (["html", "js", "css", "json", "svg", "webmanifest"].contains(d.pathExtension) ? "; charset=utf-8" : ""), "Cache-Control": "no-cache", "Accept-Ranges": "bytes"]
        // Ses çalar dosyayı parça parça ister
        if let a = g.request.value(forHTTPHeaderField: "Range"), a.hasPrefix("bytes=") {
            let p = a.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
            let bas = Int(p[0]) ?? 0, son = min(p.count > 1 ? Int(p[1]) ?? v.count - 1 : v.count - 1, v.count - 1)
            if bas <= son { b["Content-Range"] = "bytes \(bas)-\(son)/\(v.count)"; return bitir(g, 206, b, v.subdata(in: bas..<son + 1)) }
        }
        bitir(g, 200, b, v)
    }
    func webView(_ w: WKWebView, stop g: WKURLSchemeTask) { }

    private func bitir(_ g: WKURLSchemeTask, _ kod: Int, _ b: [String: String], _ v: Data) {
        var b = b; b["Content-Length"] = String(v.count)
        g.didReceive(HTTPURLResponse(url: g.request.url!, statusCode: kod, httpVersion: "HTTP/1.1", headerFields: b)!)
        g.didReceive(v); g.didFinish()
    }
}
