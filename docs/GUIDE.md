# Using Flosna

Flosna works the same way for everyone. Each person installs it on their own phone, and their messages, people, settings and Claude key stay on that phone. There is no Flosna server or account, and no setup is shared between users.

## 1. Let Flosna read your bank messages

- **Android:** allow SMS when asked. Flosna reads only bank and payment messages.
- **iPhone:** create a Shortcuts automation that hands each bank SMS to Flosna (the app shows the steps under *Show me*, and they are also in [ios/README.md](../ios/README.md)).

Your cards, limits, bills, debit balance and subscriptions then appear by themselves. If your bank isn't read correctly, use *Settings → Teach a new message format* or open an issue with an anonymised example.

## 2. Add the people who use your card

Tap **Shared** at the top, then **+ Add person**. Enter their name and the name their bank transfers to you show (for example `SARA AHMED`). Flosna matches their payments by that name.

You can add as many people as you like: a partner, parents, siblings, friends.

## 3. Choose what is theirs

Everything is yours until you say otherwise. On the person's page:

| What | Where | Example |
|---|---|---|
| Start date | *Tracking from* bar → exact date, plus what they owed you that day | the day your arrangement started |
| Apps they use | **+ Track an app** | a Netflix, Apple or Cursor subscription they use on your card |
| A gam'eya you run for them | *What does … use?* → tick it, or **+ New gam'eya for …** | 10,000 a month for 10 months, payout in month 5 |
| Installment plan on your card | **+ Installment** (amount, months, first month) | a laptop they bought on your card over 11 months |
| One-off purchases | *or pick single charges* | a dinner they paid for with your card |
| Money you sent them | in the month page: **Lent**, **Payout** or leave it uncounted | a loan, or their gam'eya payout |

## 4. Check month by month

The person's page shows each month: what they owed (tracked apps, gam'eya installment, loans), what they paid, and the running balance. Tap a month to see the SMS behind every number, remove items with **✕**, or add other messages from that month. If the two of you agree on a number, use **Set balance**.

## 5. Optional: let Claude review it

1. Create an API key at [console.anthropic.com](https://console.anthropic.com). It's billed to you, and each review is a small paid request.
2. In Flosna: **Advisor → Ask Claude → add key**. The key is stored only on your phone.
3. On a person's page tap **✨ Review … with Claude**. Claude gets that person's counted items and your other transfers since the start date (dates, amounts, names and shops, but no SMS text and no card or account numbers). It replies with a summary, suggested fixes and questions. Nothing changes until you tap **Apply**.

Choose the cheaper Haiku model in *Advisor → Ask Claude* if you want to spend less.

## 6. Make it yours

*Settings*: salary (EGP or linked to a foreign currency, bonuses, annual increase), money-move apps (Fawry, Vodafone Cash and other wallets) and the money trail, payment reminders, exchange rates, message formats for other banks, and 109 styles in 11 groups. Styles marked *Layout* also change the home screen, for example the BI & Analytics dashboards. *Settings → How to use Flosna* shows these steps again.

## Paying something off

Paying a club, a school or a person back by bank transfer? Open their name in **People** and tap **I'm paying this off — track what is left**. Choose *What is left now* and type the amount. Your transfers to that name count by themselves, and it appears under **Spending → Loans & installments** every month with what is left and the month it ends. When it reaches zero it is marked finished. Tap it to leave out a transfer, mark the rest paid, or delete it.
