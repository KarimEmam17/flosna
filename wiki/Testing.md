# Testing

```
npm install
npx playwright install chromium
npm test
```
- `tools/test-banks.js` — sample bank messages.
- `tests/e2e.js` — 19 browser tests on demo data (TC-01…TC-12 and TC-19…TC-25 in the README).
- Manual phone checks: TC-14…TC-18.

## Several agents reviewing in parallel
`.claude/agents/` has `qa-tester`, `code-reviewer`, `privacy-reviewer`, `ui-reviewer`, `bank-parser-tester`. In Claude Code run **`/review-all`** to start four at once and get one merged report, or ask for one by name. Details: `docs/TESTING.md`.
