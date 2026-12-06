# Flosna — notes for Claude Code

- App code: assets/logic.js (reading SMS, ledgers), assets/app.js (UI), assets/themes.js + assets/uistyles.js (styles), assets/style.css.
- Android wrapper: src/app/flosna/*.java, built by ./build.sh (no Gradle). iOS: ios/ (xcodegen).
- Try it: open assets/index.html?demo in a browser (made-up data from tools/samples.js).
- Tests: `npm test` = tools/test-banks.js + tests/e2e.js (Playwright). Every change must keep them passing; add a test case to README.md and tests/e2e.js for new features.
- Reviewers: .claude/agents (qa-tester, code-reviewer, privacy-reviewer, ui-reviewer, bank-parser-tester). `/review-all` runs them together.
- Never commit real bank messages, names, salaries, chat exports, keystores or API keys.
- Inputs: don't re-render while the Android keyboard is composing (check e.isComposing). Deletes need a second tap (confirmTap).
