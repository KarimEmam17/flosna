# Adding a Bank or Card

1. **Check *Settings → Messages → Not understood*.** If the card's messages are there, Flosna sees the bank but not the wording.
2. **Teach the format:** *Settings → Teach a new message format → + Add*.
   - Name, the bank's short name, and the type: card purchase, card payment, money in, money out.
   - A **pattern** (regular expression) with named groups: `amount` (required) and any of `cur`, `last4`, `merchant`, `party`, `available`, `date` (DD/MM/YY).
   - Paste one real message, tap **Test**, then **Save**. The card appears with all its old messages.
   - **Easier:** paste the message and tap **✨ Write the pattern with Claude**. It needs your API key (Settings). Claude gets only that message with every digit changed to 0; Flosna fills in the pattern, name and type and tests it on your real message. Check the result, then **Save**.

   Example — message: `Card 1234 used for EGP 250.00 at CARREFOUR. Available EGP 9,750.00`
   ```
   Card (?<last4>\d{4}) used for (?<cur>EGP|USD) (?<amount>[\d,.]+) at (?<merchant>.+?)\. Available EGP (?<available>[\d,.]+)
   ```
   Tips: copy the message and replace only the changing parts with groups; escape `.` `(` `)` `*` with `\`; use `.+?` for text that changes.
3. **Not an SMS** (app notification, email, iPhone)? Copy and use *Settings → Messages → Add messages by paste*.
4. **Make it built in:** open an issue with one example where you changed the name, card number and amounts, or send a pull request with a line in `tools/test-banks.js`.

**Card gone quiet?** Advisor warns when a card that used to send messages has been silent for 3 weeks. Open *Settings → Banks and cards* to see each card's last message, then check *Not understood* or teach the new format.
