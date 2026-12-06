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

The step-by-step guide for new users is in [docs/GUIDE.md](docs/GUIDE.md). The app also shows it the first time it opens, and again from *Settings → How to use Flosna*.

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

**Another bank?** Go to Settings → *Teach a new message format*. Paste a regular expression with named groups (`amount`, `cur`, `last4`, `merchant`, `party`, `available`, `date`) and test it against a real message, all inside the app. Pull requests that add a built-in parser to `assets/logic.js` are very welcome (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Privacy

- Your messages are read and processed **only on your phone**. Flosna has no server and no analytics.
- Backups are off (`allowBackup=false`). Exports happen only when you share them yourself.
- **Ask Claude** is off until you add your own API key. When you ask a question, the app sends a *summary* (totals, bills, subscriptions, people's balances) to `api.anthropic.com`. It never sends raw SMS. The key is stored only in the app's private storage.

See [PRIVACY.md](PRIVACY.md) for details.

## Try it in a browser

Open `tools/demo.html` in Chrome. It loads the app with made-up demo messages.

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

## License

Flosna is **source-available**, not OSI open source:

- **Free** for personal, family, educational and other non-commercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may change it and share your changes under the same terms.
- **Selling it or using it commercially** (a paid app, a paid service, or bundling it in a product you sell) requires a commercial license, with a **3% royalty** on revenue from it. See [COMMERCIAL.md](COMMERCIAL.md).

Flosna is not affiliated with HSBC, Banque Misr, InstaPay, Fawry or Anthropic. Bank names are used only to describe the message formats the app reads. Flosna is not financial advice.
