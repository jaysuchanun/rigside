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
                .persistentSystemOverlays(.hidden)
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
        if let page = Bundle.module.url(forResource: "index", withExtension: "html") {
            web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }
        return web
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
