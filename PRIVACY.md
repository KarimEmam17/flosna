# Privacy

**What Flosna reads.** Flosna reads SMS messages on your phone. It keeps only messages from banks and payment services it recognises (built-in senders, plus formats you add yourself). It does not read anything else.

**Where data stays.** All parsing and calculations run on the phone. Your settings and labels are kept in the app's private storage. Android backup is disabled. Flosna has no server, no account, no ads and no analytics.

**What can leave the phone, and only when you choose:**

| Feature | What is sent | To |
|---|---|---|
| Export messages | your bank messages, as a text file | wherever you share it |
| Backup | your Flosna settings (no SMS) | your clipboard |
| Exchange rates (live rates, and your salary currency) | currency codes only, e.g. `USD`, `EUR` — nothing about you | `api.frankfurter.dev` |
| Review a shared person's balance with Claude (optional, you tap it) | that person's counted items and your other transfers since the tracking date: dates, amounts, names, shops. **No SMS text, card or account numbers.** | `api.anthropic.com`, using **your** API key |
| Ask Claude (optional) | a summary: card totals, bills, subscriptions, monthly totals, shared people's balances, and your question. **Never the raw SMS, card numbers or account numbers.** | `api.anthropic.com`, using **your** API key |
| Write a message pattern with Claude (optional, you tap it) | the one message you pasted, with **every digit changed to 0** (so no amounts, card or account numbers), and the type you picked | `api.anthropic.com`, using **your** API key |

Your Anthropic API key is stored only in the app's private storage. It is never included in exports or backups.

**Permissions.** `READ_SMS` is used to read bank messages. `INTERNET` is used only for Ask Claude and exchange rates. `POST_NOTIFICATIONS` and `RECEIVE_BOOT_COMPLETED` are used for payment reminders, which are scheduled on the phone.

If you publish a fork on Google Play, note that SMS permissions require a Play policy declaration ("SMS-based money management").

**Backup file.** *Settings → Backup → Save backup file* writes one file to the place you choose (Downloads, Google Drive, Files). It contains everything you set up: card names and limits, shared people with their names and notes, labels, gam'eya, loans and your changes to charges. On iPhone it also contains the bank messages Shortcuts handed to Flosna, because they exist nowhere else. It never contains your Claude API key. Nothing is uploaded unless you put the file somewhere yourself. *Erase all my data* deletes everything Flosna stored on the phone, including the key; your SMS inbox is not touched.
