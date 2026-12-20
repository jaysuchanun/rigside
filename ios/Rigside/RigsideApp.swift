import CryptoKit
import SwiftUI
import WebKit

@main
struct RigsideApp: App {
    var body: some Scene {
        WindowGroup {
            PageView()
                .ignoresSafeArea()
                .background(Color(red: 0.106, green: 0.114, blue: 0.133).ignoresSafeArea())
                .preferredColorScheme(.dark)
                .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
        }
    }
}

struct PageView: UIViewRepresentable {
    func makeCoordinator() -> MidiBridge { MidiBridge() }
    func makeUIView(context: Context) -> WKWebView {
        let web = RigsidePage.make(context.coordinator)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.loadHTMLString(Editor.page(), baseURL: Editor.site)
        Task { await Editor.fetchUpdate() }
        return web
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

/// The editor page. One copy ships in the app, so it always opens without internet.
/// A newer copy from the website is saved for the next launch, so updates need no reinstall.
enum Editor {
    static let site = URL(string: "https://jaysuchanun.github.io/rigside/")!
    private static let saved = URL.applicationSupportDirectory.appending(path: "editor.html")
    private static var bundled: String {
        guard let u = Bundle.main.url(forResource: "index", withExtension: "html"), let s = try? String(contentsOf: u, encoding: .utf8) else { return "" }
        return s
    }

    static func page() -> String {
        let shipped = bundled
        // After installing a new version of the app, start again from the copy that came with it.
        let id = SHA256.hash(data: Data(shipped.utf8)).map { String(format: "%02x", $0) }.joined()
        if UserDefaults.standard.string(forKey: "shipped") != id {
            try? FileManager.default.removeItem(at: saved)
            UserDefaults.standard.set(id, forKey: "shipped")
        }
        if let s = try? String(contentsOf: saved, encoding: .utf8), isEditor(s) { return s }
        return shipped
    }

    static func fetchUpdate() async {
        let request = URLRequest(url: site, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200, response.url?.host == site.host,
              let s = String(data: data, encoding: .utf8), isEditor(s) else { return }
        try? FileManager.default.createDirectory(at: saved.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? data.write(to: saved, options: .atomic)
    }

    /// Guards against saving an error page, a Wi-Fi sign-in page or half a download.
    private static func isEditor(_ s: String) -> Bool {
        s.contains("<title>Rigside</title>") && s.contains("rigsideMidi") && s.trimmingCharacters(in: .whitespacesAndNewlines).hasSuffix("</html>")
    }
}
