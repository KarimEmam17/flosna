# Development

- `assets/logic.js` — reads SMS, builds cards, bills, people, gam'eya, plans.
- `assets/app.js` — the UI. `assets/themes.js`, `assets/uistyles.js`, `assets/style.css` — styles and layout kits.
- `src/app/flosna/*.java` — Android WebView wrapper (SMS, reminders, bridge). `ios/` — Swift wrapper and Shortcuts intent.
- Build Android: `./build.sh` (aapt, javac, dalvik-exchange, zipalign, apksigner; no Gradle).
- Build iOS: `cd ios && xcodegen` then Xcode.
- CI: `.github/workflows/build.yml` (tests + APK), `ios.yml` (unsigned IPA), `wiki.yml` (publishes this wiki from `wiki/`).

Rules: never commit real messages, names, salaries, chat exports, keystores or API keys. See `CONTRIBUTING.md` and `CLAUDE.md`.
