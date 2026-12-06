# Complaints about rival money apps (research, Dec 2026)

Rivals looked at: SMS trackers (axio/Walnut, Masareef, Filu, Pockito, Flosy, Masareefy, TrackNest, FinArt), budget apps (YNAB, Monarch, Rocket Money, Copilot, Wallet by BudgetBakers, Spendee), bill splitting (Splitwise).

| # | Complaint | Seen in |
|---|---|---|
| C1 | Bank sync breaks / transactions go missing; app "supports my bank" but doesn't | YNAB, Monarch, Rocket Money, Copilot (Plaid/Finicity); Spendee (6 weeks no data); Wallet ("claim to support my bank but do not") |
| C2 | Transactions put in the wrong category, and the app doesn't learn from corrections, so cleanup never ends | category-wide (Gerald analysis) |
| C3 | Duplicate transactions | Wallet by BudgetBakers (developer reply about duplicate data); category-wide |
| C4 | Lost data: records disappear after sync, changing phone, no backup; "delete all data" not implemented | Wallet by BudgetBakers |
| C5 | Paywalls, ads and price: Splitwise free tier limited to 3 expenses/day plus ads; YNAB/Monarch ~$100-180/yr | Splitwise, YNAB, Monarch, Rocket Money |
| C6 | Splitting needs every person to have an account / contacts access; can't split one mixed purchase | Splitwise; Klutter users ("transaction split for mixed receipts") |
| C7 | Keeping it up is a chore; people give up; scolding notifications | YNAB, Spendalyst survey on Product Hunt |
| C8 | Must sign in (Facebook/email), data linked to identity | Wallet by BudgetBakers |
| C9 | Breaks on new Android versions; support doesn't answer | Spendee, BudgetBakers |
| C10 | No undo when you delete by mistake | Flosy added undo in an update |

## What Flosna does about each

| # | Flosna |
|---|---|
| C1 | Reads SMS on the phone (no bank sync to break). *Settings → Banks and cards* shows each card's message count and last message, and Advisor warns when a card that used to get messages has been quiet for 3+ weeks, with links to *Not understood*, *Teach a new message format* and paste. |
| C2 | Change a charge's owner and tick *Do the same for every "<app>" charge* to apply it to all charges from that app. |
| C3 | Same message twice, and the same card + amount + shop within 10 minutes, are listed as possible duplicates: keep both or hide the copy (with Undo). |
| C4 | *Save backup file* / *Restore from file* (preview, then Undo) and a real *Erase all my data*. |
| C5 | Free for personal use, no ads, no limits. |
| C6 | Shared people need no account. *Split* one purchase by % or amount; their part goes on their balance. |
| C7 | Reads messages by itself; notifications only for payments you choose. |
| C8 | No sign-in. |
| C9 | Quiet-card warning catches silent breakage; open source, so anyone can fix it. |
| C10 | Every delete needs a second tap and can be undone for 8 seconds. |
