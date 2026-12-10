import SwiftUI
import WebKit
import UniformTypeIdentifiers

/// Hosts the HTML5 game (index.html, style.css, game.js and fonts/ from the repo root,
/// copied into the app bundle's `web` folder at build time) in a full-screen web view.
///
/// Files are served through a custom `app://` scheme rather than `file://`, so WebKit
/// treats the game like a normal web origin (web fonts, localStorage high scores).
struct GameView: UIViewRepresentable {
    static let scheme = "app"

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: Self.scheme)
        config.userContentController.add(HapticBridge(), name: "haptic")
        let store = StoreBridge()
        config.userContentController.add(store, name: "store")

        let webView = WKWebView(frame: .zero, configuration: config)
        store.webView = webView
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.backgroundColor = .black
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { webView.isInspectable = true }
        // Debug-only demo: launch with SP_AUTOPLAY=1 to watch a scripted run through all
        // 10 levels in real time (workers frozen, player hops object to object).
        // Debug-only: SP_JS=<script> runs a script after load (used to stage screenshots).
        if let js = ProcessInfo.processInfo.environment["SP_JS"] {
            config.userContentController.addUserScript(
                WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        if ProcessInfo.processInfo.environment["SP_AUTOPLAY"] == "1" {
            config.userContentController.addUserScript(
                WKUserScript(source: Self.autoplayJS, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        #endif

        webView.load(URLRequest(url: URL(string: "\(Self.scheme)://game/index.html")!))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    #if DEBUG
    static let autoplayJS = """
    (() => {
      const s = window.__SP; if (!s) return;
      setTimeout(() => s.newGame(), 1500);
      setInterval(() => {
        if (s.state !== 'play') return;
        s.workers.forEach(w => { w.state = 'stunned'; w.stun = 9999; });
        const p = s.player;
        const put = (f, x) => { p.floor = f; p.y = 388 - f * 56; p.x = x; p.onGround = true; p.climbing = false; };
        if (s.extra.exitOpen) { put(5, s.LEVELS[s.extra.level - 1].exit + 10); return; }
        const o = s.objects.find(o => !o.def.hide && !o.defiled);
        if (!o) return;
        put(o.floor, o.x + o.def.w / 2);
        s.set({ gut: 5 });
        s.pressed.add('poop');
      }, 650);
    })();
    """
    #endif
}

/// Serves files from the bundle's `web` folder for `app://game/<path>` requests.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL

        guard file.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            let response = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!
            task.didReceive(response)
            task.didFinish()
            return
        }

        let mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": mime,
            "Content-Length": String(data.count),
            "Access-Control-Allow-Origin": "*",
        ])!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// Plays haptic feedback for game events. The game posts one of:
/// "light", "medium", "heavy", "success", "warning", "error".
final class HapticBridge: NSObject, WKScriptMessageHandler {
    private let impacts: [String: UIImpactFeedbackGenerator] = [
        "light": UIImpactFeedbackGenerator(style: .light),
        "medium": UIImpactFeedbackGenerator(style: .medium),
        "heavy": UIImpactFeedbackGenerator(style: .heavy),
    ]
    private let notify = UINotificationFeedbackGenerator()

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let kind = message.body as? String else { return }
        switch kind {
        case "success": notify.notificationOccurred(.success)
        case "warning": notify.notificationOccurred(.warning)
        case "error": notify.notificationOccurred(.error)
        default: impacts[kind]?.impactOccurred()
        }
    }
}
