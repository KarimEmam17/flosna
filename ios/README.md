# Flosna for iPhone

The iPhone app runs the same screens and calculations as the Android app (the `assets/` folder) inside a small Swift wrapper.

## How bank messages get in

iOS does not let any app read SMS. Flosna adds a Shortcuts action, **Add bank message**. Set up an automation once per bank:

1. **Shortcuts** → **Automation** → **+** → **Message**
2. **Sender**: your bank (HSBC, CIB, NBE, …), or **Message Contains**: a word your bank always sends (`EGP`, `جم`)
3. **Run Immediately** → **Next**
4. Action **Add bank message**: *Message* = Shortcut Input, *Sender* = Shortcut Input → Sender
5. **Done**

From then on, each bank SMS is handed to Flosna as it arrives and stays on the phone. Older messages can be pasted in (Settings → Add messages by paste). Other tools can also send a message with the link `flosna://add?text=…&sender=…`.

The app needs iOS 16 or later. "Run Immediately" for message automations needs iOS 17 or later; on iOS 16 the automation asks before it runs.

## Build

The GitHub workflow **Build iOS** compiles the app on a Mac runner and uploads an **unsigned** `Flosna-unsigned.ipa`.

To put it on an iPhone you need to sign it:

- **With a Mac:** `brew install xcodegen && cd ios && xcodegen generate && open Flosna.xcodeproj`. Pick your Apple ID team under *Signing & Capabilities* and run it on your iPhone. With a free Apple ID the app works for 7 days before you run it again from Xcode. With an Apple Developer account ($99 a year) it lasts a year, and you can share it through TestFlight or the App Store.
- **Without a Mac:** sign the unsigned IPA with a sideloading tool that uses your Apple ID (for example Sideloadly or AltStore on Windows). The same 7-day limit applies with a free Apple ID.

## What is different from Android

| | Android | iPhone |
|---|---|---|
| Bank SMS | read from the inbox, including old messages | handed over by a Shortcuts automation as they arrive; old ones pasted in |
| Reminders | notifications | notifications |
| Ask Claude key | app private storage | iOS Keychain |
| Exports | Downloads folder | Files → On My iPhone → Flosna |
