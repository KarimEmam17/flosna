# Supported Banks

| Bank | Messages |
|---|---|
| HSBC Egypt | credit and debit purchases, statements, IPN transfers, card payments, ATM and TT, cashback, declines |
| Banque Misr | English and Arabic purchases, card deposits, instant transfers, statements |
| CIB | card charges and refunds, debit withdrawals, IPN in and out, instant purchases |
| NBE | Arabic credit and debit purchases, ATM, instant transfers in |
| Mashreq | card purchases, IPN in and out, account debits and credits |
| QNB, AAIB, Banque du Caire, Bank of Alexandria, ADIB, Emirates NBD, Faisal, Crédit Agricole, Al Baraka, SAIB, United Bank, EG Bank, NBK, FABMISR, ABK, Attijariwafa, Suez Canal, HDB, BankNXT, Arab Bank | general parser for common English and Arabic wording |
| InstaPay | transfers (to complete names in bank messages) |

## How messages are filtered
1. Your own formats are tried first, then the built-in readers.
2. Phone companies, wallets and shops are never read as a bank. Known bank senders are read in full. An unknown sender with a name (not a phone number) is kept only for a clear card/account transaction with its last 4 digits.
3. OTPs, failed attempts, requests and adverts are dropped; declines are kept apart.
4. Duplicates count once (including InstaPay's copy of a bank transfer).
5. Bank messages it can't read go to *Settings → Messages → Not understood*.

Not listed? See [[Adding a Bank or Card]].

## Banks and cards
*Settings → Banks and cards* shows how many messages each card sent and when the last one came. If a card that used to send messages goes quiet for 3 weeks, Advisor tells you — the bank may have changed its wording. Tap *I stopped using it* to silence it until a new message arrives.

## Possible duplicates
If the same charge (same card, amount and shop) arrives twice within 10 minutes, Activity shows *charge may be counted twice*. Hide the copy, or keep both if you really paid twice.
