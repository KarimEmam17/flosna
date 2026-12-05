import Foundation
import UserNotifications

/// Payment reminders. The app works out what is due; this schedules local notifications (nothing leaves the phone).
enum Notifier {
    static var allowed = false

    static func refresh(_ done: (() -> Void)? = nil) {
        UNUserNotificationCenter.current().getNotificationSettings { s in
            allowed = s.authorizationStatus == .authorized || s.authorizationStatus == .provisional
            done?()
        }
    }

    static func ask(_ done: @escaping () -> Void) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
            allowed = ok
            done()
        }
    }

    /// json: [{id, title, text, at}] with at in epoch milliseconds
    static func schedule(_ json: String) {
        let c = UNUserNotificationCenter.current()
        c.getPendingNotificationRequests { pending in
            c.removePendingNotificationRequests(withIdentifiers: pending.map { $0.identifier }.filter { $0.hasPrefix("rem:") })
            guard let data = json.data(using: .utf8),
                  let list = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]] else { return }
            let now = Date().timeIntervalSince1970 * 1000
            for o in list.prefix(40) {
                let at = (o["at"] as? Double) ?? 0
                if at < now { continue }
                let content = UNMutableNotificationContent()
                content.title = o["title"] as? String ?? "Flosna"
                content.body = o["text"] as? String ?? ""
                content.sound = .default
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(5, (at - now) / 1000), repeats: false)
                c.add(UNNotificationRequest(identifier: "rem:" + ((o["id"] as? String) ?? UUID().uuidString), content: content, trigger: trigger))
            }
        }
    }

    static func test(title: String, text: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = text
        content.sound = .default
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "test", content: content,
                                                                    trigger: UNTimeIntervalNotificationTrigger(timeInterval: 2, repeats: false)))
    }
}
