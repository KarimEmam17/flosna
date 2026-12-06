# Testing and reviewing Flosna

## 1. Automated tests

```
npm install
npx playwright install chromium
npm test
```

- `tools/test-banks.js` reads example bank messages (made-up data) and checks what each one becomes.
- `tests/e2e.js` opens the app in a headless browser with the demo data and runs TC-01 … TC-12 and TC-19 … TC-25 from the README.

GitHub Actions runs both on every push and pull request (`.github/workflows/build.yml`, job *Tests*). A red cross on a commit means a test failed; open the run to see which one.

Adding a feature? Add a line to the *Test cases* table in README.md and, if it can be automated, a `test('TC-xx', …)` block in `tests/e2e.js`.

## 2. Several agents testing and reviewing in parallel

The agents are Markdown files in `.claude/agents/`. Claude Code loads them when you open it in this folder.

1. Install Claude Code and open it in the project folder: `cd flosna && claude`.
2. Run **`/review-all`** — it starts `qa-tester`, `code-reviewer`, `privacy-reviewer` and `ui-reviewer` at the same time, each in its own context, and merges their findings into one list (bug → risk → nit) with file and line. Add a focus if you like: `/review-all the loans and payoff code`.
3. Or call one: "use the code-reviewer on my last commit", "use the bank-parser-tester for this CIB message: …" (change names and numbers first).
4. Ask Claude to fix the findings, then run `npm test` and `/review-all` again until it is clean.

Tips
- Reviewers only read and run commands; they don't change code, so you decide what to fix.
- Give each agent one job. Parallel agents work best on different questions (tests, maths, privacy, looks), not on the same file at once.
- To add your own, copy one of the files in `.claude/agents/`, change `name`, `description` (when to use it) and the instructions.

## 3. On a real phone

Some things only a phone can show: SMS permission, notifications at the right hour and after a restart, the keyboard while typing Arabic, the gesture bar under the bottom bar. Before a release, go through the cases marked *manual* in the README with the APK from the latest GitHub run.
