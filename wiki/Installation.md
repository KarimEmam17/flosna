# Installation

## Android (7.0 or newer)
1. Download `Flosna.apk` from the latest run under **Actions → Build APK → Artifacts**, or from a release.
2. Open it and allow installing from this source.
3. Open Flosna and tap **Allow** so it can read SMS. Allow notifications if you want [[Reminders]].

Updating: install the new APK over the old one. Your data stays.

## iPhone (iOS 16 or newer)
iPhones don't let apps read SMS. Build the app from `ios/` (see [[Development]]), then make a **Shortcuts automation**: Automation → + → Message → choose your bank as sender → Run Immediately → action **Add bank message (Flosna)**. Older messages: copy them and use *Settings → Messages → Add messages by paste*.

## Try it without installing
Open `assets/index.html?demo` in a browser — it uses made-up data.
