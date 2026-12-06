import Foundation
import Security

/// Everything stays on the phone: the app state, the bank messages Shortcuts hand over, and the Claude key (Keychain).
enum Store {
    private static let d = UserDefaults.standard

    static var state: String {
        get { d.string(forKey: "state") ?? "" }
        set { d.set(newValue, forKey: "state") }
    }

    static var messagesChanged: Double { d.double(forKey: "messagesChanged") }

    static func clearMessages() { d.removeObject(forKey: "messages"); d.set(Date().timeIntervalSince1970, forKey: "messagesChanged") }

    static func messages() -> [[String: Any]] { (d.array(forKey: "messages") as? [[String: Any]]) ?? [] }

    static func messagesJSON() -> String {
        let list = messages().map { m -> [String: Any] in
            ["address": m["address"] as? String ?? "", "body": m["body"] as? String ?? "", "date": m["date"] as? Double ?? 0, "bank": true]
        }
        guard let data = try? JSONSerialization.data(withJSONObject: list) else { return "[]" }
        return String(data: data, encoding: .utf8) ?? "[]"
    }

    /// Called by the "Add bank message" shortcut action and by flosna://add links.
    @discardableResult
    static func addMessage(text: String, sender: String?, date: Date = Date()) -> Bool {
        let body = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !body.isEmpty else { return false }
        var list = messages()
        if list.contains(where: { ($0["body"] as? String) == body }) { return false }
        list.append(["body": body, "address": sender ?? "", "date": date.timeIntervalSince1970 * 1000])
        if list.count > 20000 { list.removeFirst(list.count - 20000) }
        d.set(list, forKey: "messages")
        d.set(Date().timeIntervalSince1970, forKey: "messagesChanged")
        return true
    }

    static var claudeKey: String {
        get { Keychain.get("claudeKey") ?? "" }
        set { Keychain.set(newValue.trimmingCharacters(in: .whitespacesAndNewlines), for: "claudeKey") }
    }
}

enum Keychain {
    static func set(_ value: String, for key: String) {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: key]
        SecItemDelete(q as CFDictionary)
        guard !value.isEmpty else { return }
        var add = q
        add[kSecValueData as String] = Data(value.utf8)
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(add as CFDictionary, nil)
    }

    static func get(_ key: String) -> String? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: key,
                                kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var out: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}
