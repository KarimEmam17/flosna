import AppIntents

/// iPhones don't let apps read SMS. Instead, a Shortcuts automation
/// ("When I get a message from my bank → Add bank message") hands each bank SMS to Flosna.
@available(iOS 16.0, *)
struct AddBankMessageIntent: AppIntent {
    static var title: LocalizedStringResource = "Add bank message"
    static var description = IntentDescription("Gives Flosna a bank SMS to read. Use it in a Shortcuts automation that runs when a message arrives from your bank.")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "Message")
    var message: String

    @Parameter(title: "Sender")
    var sender: String?

    static var parameterSummary: some ParameterSummary {
        Summary("Add \(\.$message) to Flosna") { \.$sender }
    }

    func perform() async throws -> some IntentResult {
        Store.addMessage(text: message, sender: sender)
        return .result()
    }
}

@available(iOS 16.0, *)
struct FlosnaShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: AddBankMessageIntent(), phrases: ["Add a bank message to \(.applicationName)"])
    }
}
