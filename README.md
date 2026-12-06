<img src="docs/icon.png" width="96" align="right">

# Flosna · فلوسنا

**Flosna** ("our money") is an Android app that reads your bank SMS messages **on your phone** and turns them into a clear picture of your cards, and of the people who use them.

It was built for households where a partner, a parent, a sibling or a friend uses your credit card and pays you back later. Flosna keeps a running balance for each of them, so nobody has to keep it in their head.

<p>
<img src="docs/screenshots/cards.png" width="200">
<img src="docs/screenshots/person.png" width="200">
<img src="docs/screenshots/spending.png" width="200">
<img src="docs/screenshots/advisor.png" width="200">
</p>

*Screenshots use made-up demo data.*

## What it does

- **Cards.** It shows each credit card's limit, what you owe, and what is available. Bills are worked out per month: what you spend from the 1st to the end of a month is due by the 26th/28th of the next month.
- **Debit account.** It shows your balance, using the last balance the bank sent you plus the transfers since then.
- **Shared people.** You can add as many partners, family members or friends as you like. Tap **Shared** to see the list, with a button to add someone new. Each person gets:
  - their charges on your cards. Everything is yours until you say otherwise: tick the **apps and subscriptions** that are always theirs, add **shop names**, or open **Pick their charges** and tick individual purchases (filter by card, period, or shop). Cards are shared, so a card alone never makes a charge theirs.
  - what they paid you back, matched by the name on their bank transfers.
  - money you lent them.
  - their balance month by month, the messages behind each month (add or remove items), a "set balance" option, a "no payment for 35 days" warning, and their subscriptions.
  - **Review with Claude**: Claude checks the person's payments, charges and transfers and suggests fixes you can apply one by one.
- **Spending.** Your spending is grouped by app or shop. Subscriptions are detected automatically (monthly and yearly). You can filter by Me, Shared or Everyone.
- **Salary.** Your salary can be in EGP only or linked to a foreign currency (EUR, USD, GBP, SAR or AED) and paid in EGP at the rate of the month before payday or of payday month. You can add a half-month bonus, a performance bonus (each paid in the months you choose) and the annual increase (usually January, June or July in Egypt), and Flosna shows the expected next salary, the next 12 months, and how the exchange rate is moving.
- **Bank loans.** Car, home, personal or any loan. The calculator handles reducing (متناقصة) and flat (ثابتة) rates and shows what a flat rate really costs. You get the monthly payment, total interest, admin fees, insurance, the total cost against the cash price, the share of your income, and a year-by-year table. Save a loan you took to count it in the budget and get a reminder before each installment. Point to past payments in your messages (or start a loan from one), and mark a loan as still going or paid off.
- **Paying something off.** For things you already pay by transfer (a club membership, school fees, an old loan, a person), open the name in People and tap *I'm paying this off*, or use *+ Add* under Spending → Loans & installments. Enter what is left (or the whole amount); every transfer to that name counts automatically, and it shows each month with the amount left and when it ends, until it is finished. You can leave out a transfer, mark the rest paid, or delete it.
- **Installment plans (تقسيط).** Something bought on your card in monthly installments, for you or for a shared person. Banks often send no SMS for each installment, so you add the plan once and each month counts automatically.
- **Foreign purchase fee.** For each bank, set the extra % it charges on dollar and euro purchases. Flosna adds it when the card limit doesn't show the real EGP amount.
- **Gam'eya (جمعية).** Track a rotating savings group that is yours or one you run for a partner. Set the monthly installment, number of months, start month and payout turn(s) (two half turns work too). Flosna marks months paid automatically from your transfers to the organizer, shows what's behind and the next payout, and adds a partner's installments to what they owe you.
- **Money moves.** Card charges to money-transfer apps and e-wallets (used to take cash out or pay one card from another) are tracked apart from spending, each with its own fee %. Built in: Fawry (myFawry), Vodafone Cash, e& cash, Orange Cash, WE Pay and Telda (on by default), plus MNT-Halan, BM Wallet, NBE Phone Cash, CIB Smart Wallet, Meeza, Masary, Aman, Damen, Bee, Sahl, Khazna and Lucky ONE (switch on in Settings). You can add any other app. Shop purchases paid through Fawry (`FawryPF*…`) still count as spending.
- **Money trail (optional).** Follows each cash-out to where the cash landed (an ATM deposit into your account, a cash deposit to another card such as a BM HUB machine) within 3 days, even when several cash-outs are deposited together. It shows what's not traced, and you can fix any link by hand.
- **Payment reminders.** Phone notifications before each card bill and gam'eya installment is due (7, 3 or 1 day before, or on the day, at the hour you choose), a reminder when a bill is overdue, and optionally before subscriptions renew. They keep working after a restart.
- **Advisor.** It gives on-device tips (card usage, upcoming bills, subscriptions, a monthly budget) and can **Ask Claude**, using your own Anthropic API key.
- **People.** This is a small CRM of everyone you send money to or receive money from.
- **109 styles in 11 groups**, following the categories on uistyleguide.com: Modern SaaS, Retro, Gaming, Accessibility, Experimental, Nature, Motion, Futuristic, Landing page, BI & Analytics, and Art & Culture. Styles marked *Layout* change the app itself: BI styles turn the home screen into a dashboard (KPIs, heatmap, forecast, statement table, this-vs-last-month, targets and leaderboard), AI-Native shows a chat, Editorial and Storytelling tell your month as a story, Accessibility styles make text and buttons bigger and turn off animation, and Motion styles add animation.

## How to use it

The full documentation is in the **[wiki](https://github.com/KarimEmam17/flosna/wiki)** (source in [`wiki/`](wiki)). The step-by-step guide for new users is in [docs/GUIDE.md](docs/GUIDE.md). The app also shows it the first time it opens, and again from *Settings → How to use Flosna*.

## Banks it reads today

| Bank | Messages |
|---|---|
| HSBC Egypt | credit and debit purchases, statements, IPN transfers, card payments, ATM and TT, cashback, declines |
| Banque Misr | English and Arabic purchases, card deposits, instant transfers (تحويل لحظي), statements |
| CIB | credit card charges and refunds, debit card withdrawals, IPN transfers in and out, instant purchases |
| National Bank of Egypt (NBE) | Arabic credit and debit card purchases, ATM, instant transfers in |
| Mashreq Egypt | card purchases, IPN in and out, account debits and credits |
| QNB, AAIB, Banque du Caire, Bank of Alexandria, ADIB, Emirates NBD, Faisal, Crédit Agricole, Al Baraka, SAIB, United Bank, EG Bank, NBK, FABMISR, ABK, Attijariwafa, Suez Canal Bank, HDB, BankNXT, Arab Bank | read by a general parser that understands the common English and Arabic wording (card purchases, ATM, transfers, account credits and debits, refunds). It recognises the bank from the SMS sender or the message. |
| InstaPay | transfers (used to complete the names in bank messages) |

The general parser skips codes (OTP), adverts, failed and declined attempts, and messages from phone companies and wallets. `node tools/test-banks.js` runs the example messages.

### How messages are filtered

1. Flosna reads the SMS inbox on the phone. Your own formats (below) are tried first, then the built-in readers.
2. **Sender:** messages from phone companies, wallets and shops (Vodafone, e&, Orange, WE, Fawry, InstaPay ads, valU…) are never read as a bank. Known bank senders are read in full. A sender with a name (not a phone number) that Flosna doesn't know is kept only if the message clearly reports a card or account transaction with its last 4 digits.
3. **Not transactions:** OTP codes, failed attempts, requests and adverts are dropped; declined payments are kept apart.
4. **Duplicates:** the same message received twice, and InstaPay's copy of a bank transfer, count once.
5. Bank messages Flosna recognises as a bank but can't read go to *Settings → Messages → Not understood*.

### A card or bank Flosna doesn't recognise

1. **Look in *Settings → Messages → Not understood*.** If the card's messages are there, Flosna sees the bank but not the wording.
2. **Teach the format:** *Settings → Teach a new message format → + Add*. Give it a name, the bank's short name and the type (card purchase, card payment, money in, money out). Write a pattern with named groups: `amount` (required), and any of `cur`, `last4`, `merchant`, `party`, `available`, `date`. Paste one real message, tap **Test** (it shows what was read), then **Save**. Don't want to write the pattern? Paste the message and tap **✨ Write the pattern with Claude** (uses your API key; Claude gets the message with every digit changed to 0, and Flosna tests the pattern on your real message before you save). The card appears straight away with all its old messages. Example for "Card 1234 used for EGP 250.00 at CARREFOUR. Available EGP 9,750.00":
   `Card (?<last4>\d{4}) used for (?<cur>EGP|USD) (?<amount>[\d,.]+) at (?<merchant>.+?)\. Available EGP (?<available>[\d,.]+)`
3. **Messages that are not SMS** (app notifications, email, an iPhone): copy them and use *Settings → Messages → Add messages by paste*.
4. **Make it built in for everyone:** open an issue with one example message where you changed the name, card number and amounts, or send a pull request with a test line in `tools/test-banks.js` (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Privacy

- Your messages are read and processed **only on your phone**. Flosna has no server and no analytics.
- Android's automatic cloud backup is off (`allowBackup=false`). *Settings → Backup → Save backup file* writes a file where you choose (Downloads, Drive…). It holds your shared people's names and notes, and on iPhone also your bank messages; it never holds your Claude key. Keep it somewhere private.
- **Ask Claude** is off until you add your own API key. When you ask a question, the app sends a *summary* (totals, bills, subscriptions, people's balances) to `api.anthropic.com`. It never sends raw SMS. The key is stored only in the app's private storage.

See [PRIVACY.md](PRIVACY.md) for details.

## Try it in a browser

Open `tools/demo.html` in Chrome. It loads the app with made-up demo messages.

## Requirements

**To use it**
- Android 7.0 or newer, with permission to read SMS (to read bank messages) and to post notifications (for reminders). Nothing else: no account and no internet needed.
- iPhone: iOS 16 or newer, with a Shortcuts automation that hands each bank SMS to Flosna (iPhones don't let apps read SMS).
- Optional: an Anthropic API key for *Ask Claude* and *Review with Claude*; internet for live exchange rates.

**To build it**
- Android: Linux with `aapt`, `apksigner`, `zipalign`, `dalvik-exchange`, `android-sdk-platform-23` and a JDK (see *Build the APK*).
- iOS: macOS with Xcode 15+ and xcodegen.
- Tests: Node.js 18+ and Playwright (`npm install && npx playwright install chromium`).

**What the app must do** (each line is checked by the test cases below)

| ID | Requirement |
|---|---|
| R-01 | Read bank SMS on the phone and never send them anywhere. |
| R-02 | Understand messages from HSBC, Banque Misr, NBE, CIB, QNB, AAIB, Mashreq and other Egyptian banks; ignore OTPs, adverts and failed payments; list messages it could not read. |
| R-03 | Let the user teach a new message format, or paste messages, when a bank or card is not recognised. |
| R-04 | Show each credit card's limit, amount owed, available amount and monthly bill with its due date. |
| R-05 | Keep a balance for each shared person; everything is the user's unless the user gives an app, shop or charge to that person. |
| R-06 | Track gam'eya, installment plans, bank loans and things paid off by transfer, each month until they end. |
| R-07 | Calculate loans correctly (reducing and flat rates) and let the user pay off early or delete. |
| R-08 | Forecast salary (EGP or linked to a foreign currency, bonuses, annual increase). |
| R-09 | Remind the user before payments are due. |
| R-10 | Offer 109 styles; *Layout* styles change the home screen (e.g. BI dashboards); previewing a style can be undone. |
| R-11 | Keep the bottom bar fixed while scrolling; deleting anything needs a second tap. |
| R-12 | Guide a new user on first launch. |
| R-13 | Save a backup file and restore it, erase all data, and undo a delete. |
| R-14 | Split one purchase between you and a shared person. |
| R-15 | Point out charges that may be counted twice, and cards that stopped sending messages. |

## Build the APK

No Gradle or Android Studio needed. On Ubuntu or Debian:

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk-headless
./build.sh            # -> build/Flosna.apk
```

The first build creates a local signing key in `~/.flosna/`. To sign with your own key, set `FLOSNA_KEYSTORE` and `FLOSNA_KS_PASS`. **Never commit a keystore.**

Every push to GitHub also builds the APK (see the *Actions* tab → latest run → *Artifacts*).

Install it by copying the APK to the phone and opening it. Allow "install unknown apps" and then the SMS permission.

## iPhone

There is an iPhone version in [`ios/`](ios/README.md). It uses the same screens and calculations. iOS doesn't let apps read SMS, so a Shortcuts automation hands each bank message to Flosna as it arrives. The **Build iOS** workflow produces an unsigned IPA, which you then sign with your Apple ID (Xcode, or a sideloading tool).

## Project layout

```
AndroidManifest.xml        app id app.flosna, READ_SMS + INTERNET (Ask Claude and exchange rates only)
src/app/flosna/            MainActivity.java: WebView + JS bridge (SMS, storage, share, Claude API)
assets/logic.js            SMS parsers + all calculations (pure JS, testable in Node)
assets/app.js              UI
assets/themes.js           the original 50 visual styles
assets/uistyles.js         uistyleguide.com categories: skins + layout kits (density, motion, effects, home widgets)
tools/samples.js           made-up demo messages
ios/                       iPhone app (Swift wrapper + Shortcuts action), see ios/README.md
```

## Test cases

Run all automated tests with `npm test` (after `npm install && npx playwright install chromium`). GitHub runs them on every push.

| ID | Checks | What is done | Expected | How |
|---|---|---|---|---|
| TC-01 | R-01 | Open every tab and the Shared and Settings screens | Each shows content, no script errors | automated |
| TC-02 | R-02, R-04 | Load the demo messages | Credit cards and the total owed are shown | automated |
| TC-03 | R-10 | Apply each of the 109 styles | The home screen renders with no errors | automated |
| TC-04 | R-10 | Choose Data-Dense, Heatmap, Predictive, Comparative, Sales Intelligence | The home screen shows the matching dashboard | automated |
| TC-05 | R-10 | Preview a style, tap Back; preview again, tap Use | Back keeps the old style; Use keeps the new one | automated |
| TC-06 | R-11 | Scroll to the middle and the end of Cards | The bottom bar stays at the bottom | automated |
| TC-07 | R-07 | Loan of 500,000 at 14% reducing for 5 years | Monthly payment 11,634; the typed name stays | automated |
| TC-08 | R-06, R-07 | Save a loan; open Spending; tap *I paid it off* twice | Listed with its end month; then marked paid off | automated |
| TC-09 | R-06 | People → a name → *I'm paying this off*, 20,000 left | Shows 20,000 left and appears in Spending | automated |
| TC-10 | R-11 | Tap ✕ on a shared person and a loan, once and twice | Nothing deleted after one tap; deleted after two | automated |
| TC-11 | R-01 | Use every tab with live rates off | No network requests | automated |
| TC-12 | R-12 | Open the app with no saved data | The first-run guide appears | automated |
| TC-13 | R-02 | `node tools/test-banks.js` | Every sample bank message is read as expected | automated |
| TC-14 | R-03 | Settings → *Teach a new message format* → write a pattern, paste a message, Test, Save | The test shows the amount and card; the card appears | manual |
| TC-15 | R-05 | Add a person, give them one app, pay them by transfer | Only that app's charges are theirs; the transfer lowers their balance | manual |
| TC-16 | R-06 | Gam'eya with your payout this month | No installment that month; "Received" is the payout minus your share | manual |
| TC-17 | R-08 | Salary linked to EUR with a half-month bonus in June | June's expected salary includes the bonus at the EUR rate | manual |
| TC-18 | R-09 | Set a bill due tomorrow, reminders 1 day before | A notification arrives at the chosen hour, also after a restart | manual (phone) |
| TC-19 | R-13 | Save a backup file, clear people, restore the file, then Undo; try a file that isn't a backup | The file holds the data (no Claude key); restore brings it back; Undo reverts; other files are refused | automated |
| TC-20 | R-13 | Settings → Erase all my data → Erase everything, once and twice | Nothing erased after one tap; everything erased after two | automated |
| TC-21 | R-13, R-11 | Delete a shared person, tap Undo; delete from inside their edit sheet | Undo brings them back; the sheet's delete needs a second tap | automated |
| TC-22 | R-14 | Split a Talabat charge 50% with a shared person | Half goes on their balance; your spending drops by the same amount | automated |
| TC-23 | R-15 | The same charge arrives twice within minutes, plus a real second charge | Only the copy is flagged; Hide and Keep both clear the warning | automated |
| TC-24 | R-15 | A card with no messages for 40 days | Advisor warns; Banks and cards shows it; "I stopped using it" silences it | automated |
| TC-25 | R-05 | Change one Uber charge's owner and tick "Do the same for every Uber charge" | Every Uber charge now belongs to that person | automated |

What users of other money apps complain about, and what Flosna does about each, is in [docs/RIVAL-COMPLAINTS.md](docs/RIVAL-COMPLAINTS.md).

## Testing and reviewing with several agents

The repository comes with Claude Code reviewers in `.claude/agents/`:

| Agent | What it does |
|---|---|
| `qa-tester` | runs `npm test`, walks the manual test cases, tries edge cases |
| `code-reviewer` | reviews `git diff` for bugs, money maths and broken saved data |
| `privacy-reviewer` | checks that SMS stay on the phone and no personal data or keys are in the repo |
| `ui-reviewer` | screenshots every screen in many styles and reports layout problems |
| `bank-parser-tester` | adds tests and fixes for bank messages that are not understood |

In Claude Code, from the project folder, run `/review-all` to start the first four in parallel and get one merged report, or ask for one by name, e.g. "use the privacy-reviewer". More detail in [docs/TESTING.md](docs/TESTING.md).

## License

Flosna is **source-available**, not OSI open source:

- **Free** for personal, family, educational and other non-commercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may change it and share your changes under the same terms.
- **Selling it or using it commercially** (a paid app, a paid service, or bundling it in a product you sell) requires a commercial license, with a **3% royalty** on revenue from it. See [COMMERCIAL.md](COMMERCIAL.md).

Flosna is not affiliated with HSBC, Banque Misr, InstaPay, Fawry or Anthropic. Bank names are used only to describe the message formats the app reads. Flosna is not financial advice.
