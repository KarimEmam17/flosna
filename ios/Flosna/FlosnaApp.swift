import SwiftUI
import WebKit
import UserNotifications

@main
struct FlosnaApp: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var bridge = Bridge.shared

    init() {
        UNUserNotificationCenter.current().delegate = Bridge.shared
        Notifier.refresh()
    }

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(bridge.barColor).ignoresSafeArea()
                WebContainer()
            }
            .preferredColorScheme(bridge.lightBars ? .light : .dark)
            .onOpenURL { url in bridge.handle(url: url) }
        }
        .onChange(of: phase) { p in
            if p == .active { bridge.appBecameActive() }
        }
    }
}

struct WebContainer: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebViewHolder { WKWebViewHolder() }
    func updateUIView(_ view: WKWebViewHolder, context: Context) {}
}

/// Hosts the single shared web view so SwiftUI can re-create the wrapper without reloading the app.
final class WKWebViewHolder: UIView {
    init() {
        super.init(frame: .zero)
        let w = Bridge.shared.webView
        w.translatesAutoresizingMaskIntoConstraints = false
        addSubview(w)
        NSLayoutConstraint.activate([
            w.leadingAnchor.constraint(equalTo: leadingAnchor), w.trailingAnchor.constraint(equalTo: trailingAnchor),
            w.topAnchor.constraint(equalTo: topAnchor), w.bottomAnchor.constraint(equalTo: bottomAnchor)
        ])
    }
    required init?(coder: NSCoder) { fatalError() }
}
