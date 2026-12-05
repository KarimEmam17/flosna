# Contributing

Thank you for helping. By contributing, you agree that your contribution is licensed under the project's license ([PolyForm Noncommercial 1.0.0](LICENSE)), and that the author may also include it in commercially licensed versions (see [COMMERCIAL.md](COMMERCIAL.md)).

## Most wanted: more banks

1. Collect a few real messages from your bank. **Replace every real name, card number, account number, reference and amount** before you share them anywhere.
2. Add a parser in `parseSms()` in `assets/logic.js`. Return an object such as
   `{ kind: 'purchase' | 'card_payment' | 'acct_in' | 'acct_out' | 'statement' | 'declined', bank, last4, cur, amount, merchant, party, available }`.
3. Add anonymised examples to `tools/samples.js` and open `tools/demo.html` to check the result.
4. Open a pull request.

## Rules

- Never commit real messages, names, card or account numbers, API keys or keystores.
- Keep the app working offline. Nothing may leave the phone unless the user explicitly asks.
- Plain JavaScript (ES5 style with `var`) and Java 8. No build tools beyond `build.sh`.
