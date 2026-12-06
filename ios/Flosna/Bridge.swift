import SwiftUI
import WebKit
import UserNotifications

/// Runs the same web app as the Android version (../assets) and gives it the same `window.Android` bridge,
/// so app.js and logic.js work unchanged. Calls that return a value go through prompt() (synchronous);
/// the rest are messages.
final class Bridge: NSObject, ObservableObject, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate, UNUserNotificationCenterDelegate {
    static let shared = Bridge()

    @Published var barColor: UIColor = UIColor(red: 0.05, green: 0.06, blue: 0.12, alpha: 1)
    @Published var lightBars = false

    private var seenMessages: Double = Store.messagesChanged
    private var loaded = false

    lazy var webView: WKWebView = {
        let config = WKWebViewConfiguration()
        let uc = WKUserContentController()
        uc.add(self, name: "flosna")
        uc.addUserScript(WKUserScript(source: Bridge.shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController = uc
        let w = WKWebView(frame: .zero, configuration: config)
        w.uiDelegate = self
        w.navigationDelegate = self
        w.isOpaque = false
        w.backgroundColor = .clear
        w.scrollView.backgroundColor = .clear
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.allowsBackForwardNavigationGestures = false
        if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "assets") {
            w.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return w
    }()

    static let shim = """
    (function () {
      function call(c, a) { try { var r = window.prompt('flosna:' + c, a == null ? '' : String(a)); return r == null ? '' : r; } catch (e) { return ''; } }
      function post(c, o) { o = o || {}; o.cmd = c; try { window.webkit.messageHandlers.flosna.postMessage(o); } catch (e) {} }
      window.FLOSNA_IOS = true;
      window.Android = {
        load: function () { return call('load'); },
        save: function (j) { post('save', { j: j }); },
        hasPermission: function () { return true; },
        requestPermission: function () { post('openShortcuts'); },
        getSms: function () { return call('getSms') || '[]'; },
        getSmsAll: function () { return call('getSms') || '[]'; },
        hasKey: function () { return call('hasKey') === '1'; },
        setKey: function (k) { post('setKey', { k: k || '' }); },
        askClaude: function (id, b) { post('askClaude', { id: id, b: b }); },
        httpGet: function (id, u) { post('httpGet', { id: id, u: u }); },
        setReminders: function (j) { post('setReminders', { j: j }); },
        askNotify: function () { post('askNotify'); },
        canNotify: function () { return call('canNotify') === '1'; },
        testNotify: function (t, x) { post('testNotify', { t: t, x: x }); },
        setBars: function (c, l) { post('setBars', { c: c, l: !!l }); },
        copy: function (t) { post('copy', { t: t }); },
        paste: function () { return call('paste'); },
        share: function (t) { post('share', { t: t }); },
        clearMessages: function () { post('clearMessages'); },
        exportText: function (n, t) { return call('exportText', JSON.stringify({ n: n, t: t })) || 'ERROR'; }
      };
    })();
    """

    // MARK: JavaScript → Swift (value-returning calls)
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard prompt.hasPrefix("flosna:") else { completionHandler(nil); return }
        completionHandler(sync(String(prompt.dropFirst(7)), defaultText ?? ""))
    }

    private func sync(_ cmd: String, _ arg: String) -> String {
        switch cmd {
        case "load": return Store.state
        case "getSms": seenMessages = Store.messagesChanged; return Store.messagesJSON()
        case "hasKey": return Store.claudeKey.count > 10 ? "1" : "0"
        case "canNotify": return Notifier.allowed ? "1" : "0"
        case "paste": return UIPasteboard.general.string ?? ""
        case "exportText":
            guard let d = arg.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: String],
                  let name = o["n"], let text = o["t"] else { return "ERROR: bad request" }
            do {
                let dir = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
                let file = dir.appendingPathComponent(name.replacingOccurrences(of: "/", with: "-"))
                try text.write(to: file, atomically: true, encoding: .utf8)
                DispatchQueue.main.async { self.present([file]) }
                return "Files › On My iPhone › Flosna › " + file.lastPathComponent
            } catch { return "ERROR: \(error.localizedDescription)" }
        default: return ""
        }
    }

    // MARK: JavaScript → Swift (messages)
    func userContentController(_ u: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let d = message.body as? [String: Any], let cmd = d["cmd"] as? String else { return }
        let s: (String) -> String = { d[$0] as? String ?? "" }
        switch cmd {
        case "save": Store.state = s("j")
        case "setKey": Store.claudeKey = s("k")
        case "askClaude": askClaude(id: s("id"), body: s("b"))
        case "httpGet": httpGet(id: s("id"), url: s("u"))
        case "setReminders": Notifier.schedule(s("j"))
        case "askNotify": Notifier.ask { self.js("window.onAppResume && window.onAppResume()") }
        case "testNotify": Notifier.test(title: s("t"), text: s("x"))
        case "copy": UIPasteboard.general.string = s("t")
        case "share": present([s("t")])
        case "clearMessages": Store.clearMessages()
        case "openShortcuts": if let url = URL(string: "shortcuts://") { UIApplication.shared.open(url) }
        case "setBars":
            if let c = UIColor(hex: s("c")) { barColor = c }
            lightBars = (d["l"] as? Bool) ?? false
        default: break
        }
    }

    // MARK: Swift → JavaScript
    func js(_ code: String) {
        DispatchQueue.main.async { self.webView.evaluateJavaScript(code, completionHandler: nil) }
    }

    private static func quote(_ s: String) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: [s]), let str = String(data: d, encoding: .utf8) else { return "\"\"" }
        return String(str.dropFirst().dropLast())
    }

    private func result(_ status: Int, _ body: String) -> String { "{\"status\":\(status),\"body\":\(Bridge.quote(body))}" }

    private func askClaude(id: String, body: String) {
        var req = URLRequest(url: URL(string: "https://api.anthropic.com/v1/messages")!)
        req.httpMethod = "POST"
        req.timeoutInterval = 120
        req.setValue("application/json", forHTTPHeaderField: "content-type")
        req.setValue(Store.claudeKey, forHTTPHeaderField: "x-api-key")
        req.setValue("2023-06-01", forHTTPHeaderField: "anthropic-version")
        req.httpBody = body.data(using: .utf8)
        URLSession.shared.dataTask(with: req) { data, resp, err in
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let text = data.flatMap { String(data: $0, encoding: .utf8) } ?? (err?.localizedDescription ?? "")
            self.js("window.onClaude && window.onClaude(\(Bridge.quote(id)),\(self.result(code, text)))")
        }.resume()
    }

    private func httpGet(id: String, url: String) {
        guard url.hasPrefix("https://api.frankfurter.dev/"), let u = URL(string: url) else { return }
        URLSession.shared.dataTask(with: u) { data, resp, err in
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let text = data.flatMap { String(data: $0, encoding: .utf8) } ?? (err?.localizedDescription ?? "")
            self.js("window.onHttp && window.onHttp(\(Bridge.quote(id)),\(self.result(code, text)))")
        }.resume()
    }

    private func present(_ items: [Any]) {
        guard let root = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first?.rootViewController else { return }
        var top = root
        while let p = top.presentedViewController { top = p }
        let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = top.view
        vc.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 80, width: 1, height: 1)
        top.present(vc, animated: true)
    }

    // MARK: app life
    func appBecameActive() {
        Notifier.refresh()
        guard loaded else { return }
        if Store.messagesChanged != seenMessages { js("window.onSmsPermission && window.onSmsPermission()") }
        else { js("window.onAppResume && window.onAppResume()") }
    }

    /// flosna://add?text=...&sender=...  (for older iPhones or other automation apps)
    func handle(url: URL) {
        guard url.scheme == "flosna", let c = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return }
        let q = Dictionary(uniqueKeysWithValues: (c.queryItems ?? []).map { ($0.name, $0.value ?? "") })
        if url.host == "add", let text = q["text"] ?? q["message"] { Store.addMessage(text: text, sender: q["sender"]) }
        if loaded { js("window.onSmsPermission && window.onSmsPermission()") }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loaded = true; seenMessages = Store.messagesChanged }

    // open web links in Safari, keep the app's own files inside
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, url.scheme == "http" || url.scheme == "https" || url.scheme == "mailto" || url.scheme == "tel" {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    // show reminders even when Flosna is open
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }
}

extension UIColor {
    convenience init?(hex: String) {
        var h = hex.trimmingCharacters(in: .whitespaces)
        if h.hasPrefix("#") { h.removeFirst() }
        if h.count == 3 { h = h.map { "\($0)\($0)" }.joined() }
        guard h.count == 6, let v = UInt32(h, radix: 16) else { return nil }
        self.init(red: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
    }
}
