/* Flosna - SMS parsing and calculations (no UI code here) */
(function (root) {
  'use strict';

  var MONTHS = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
  var DAY = 86400000;

  function fmtNum(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function num(s) { return parseFloat(String(s).replace(/,/g, '')); }
  function dmy(s) {
    var p = String(s).split(/[\/-]/).map(Number);
    return new Date(p[2] < 100 ? 2000 + p[2] : p[2], p[1] - 1, p[0]).getTime();
  }
  function monDate(d, mon, yy) {
    return new Date(2000 + Number(yy), MONTHS[mon.toUpperCase()] || 0, Number(d)).getTime();
  }
  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function addMonths(t, n) { var d = new Date(t); d.setMonth(d.getMonth() + n); return d.getTime(); }

  var CUR = '([A-Z]{3})\\s?([\\d,]+(?:\\.\\d+)?)';

  /* Parse one SMS body. Returns an object with a `kind`, or null when the SMS is not from a tracked bank. */
  // ---------- Other banks in Egypt ----------
  // Bank is found from the SMS sender name or from words in the message.
  var EG_BANKS = [
    ['NBE', 'National Bank of Egypt', /^(NBE|AL-?AHLY|ELAHLY|NBEGYPT)/i, /\bNBE\b|البنك الأهلي|البنك الاهلي|الأهلي المصري|19623/],
    ['CIB', 'CIB', /^CIB/i, /\bCIB\b|cib\.eg|19666/i],
    ['QNB', 'QNB', /^QNB/i, /\bQNB\b|كيو إن بي|19700/i],
    ['MASHREQ', 'Mashreq Egypt', /SHREQ/i, /mashreq|المشرق/i],
    ['AAIB', 'Arab African Intl Bank', /^AAIB/i, /\bAAIB\b|العربي الأفريقي/i],
    ['BDC', 'Banque du Caire', /^(BDC|BANQUE ?DU ?CAIRE|BANQUEDUCAIRE)/i, /Banque du Caire|بنك القاهرة|\bBdC\b/i],
    ['ALEX', 'Bank of Alexandria', /^(ALEX|BOA)/i, /ALEX ?BANK|بنك الإسكندرية|بنك الاسكندرية/i],
    ['ADIB', 'ADIB Egypt', /^ADIB/i, /\bADIB\b|أبوظبي الإسلامي|ابوظبي الاسلامي/i],
    ['ENBD', 'Emirates NBD', /^(ENBD|EMIRATES ?NBD)/i, /Emirates ?NBD|الإمارات دبي الوطني/i],
    ['FAISAL', 'Faisal Islamic Bank', /^(FAISAL|FAIB)/i, /فيصل الإسلامي|Faisal Islamic/i],
    ['CAE', 'Crédit Agricole Egypt', /^(CAE|CA-?EGYPT|CREDIT ?AGRICOLE)/i, /Cr[ée]dit Agricole|كريدي أجريكول/i],
    ['BARAKA', 'Al Baraka Bank', /^(ALBARAKA|BARAKA)/i, /Al ?Baraka|البركة/i],
    ['SAIB', 'SAIB', /^SAIB/i, /\bSAIB\b/],
    ['UB', 'The United Bank', /^(UB|UNITED ?BANK)$/i, /United Bank|المصرف المتحد/i],
    ['EGBANK', 'EG Bank', /^EG ?BANK/i, /\bEG ?Bank\b/i],
    ['NBK', 'NBK Egypt', /^NBK/i, /\bNBK\b/],
    ['FABMISR', 'FABMISR', /^(FAB|FABMISR)/i, /FAB ?MISR|بنك أبوظبي الأول/i],
    ['ABK', 'ABK Egypt', /^ABK/i, /\bABK\b|الأهلي الكويتي/i],
    ['ATTIJARI', 'Attijariwafa Egypt', /^ATTIJARI/i, /Attijari|التجاري وفا/i],
    ['SCB', 'Suez Canal Bank', /^(SCB|SUEZ)/i, /Suez Canal Bank|بنك قناة السويس/i],
    ['HDB', 'Housing & Development Bank', /^HDB/i, /\bHDB\b|التعمير والإسكان/i],
    ['BANKNXT', 'BankNXT', /^(BANKNXT|AIB)/i, /BankNXT|banknxt/i],
    ['AUB', 'Ahli United Bank', /^AUB/i, /\bAUB\b/],
    ['ARAB', 'Arab Bank', /^ARABBANK/i, /Arab Bank|البنك العربي/i]
  ];
  var BANK_NAMES = { HSBC: 'HSBC', BM: 'Banque Misr', INSTAPAY: 'InstaPay' };
  EG_BANKS.forEach(function (x) { BANK_NAMES[x[0]] = x[1]; });
  function egBank(b, addr) {
    var a = String(addr || '').replace(/[\s_.-]+/g, ' ').trim();
    // phone companies, wallets and shops advertise bank cards — never read them as the bank
    if (/^(e&|ETISALAT|VODAFONE|ORANGE|WE$|WE |TE DATA)/i.test(a) || /CASH|WALLET|FAWRY|INSTA|MASARY|VALU|SYMPL|TELDA|KHAZNA|CONTACT/i.test(a)) return null;
    for (var i = 0; i < EG_BANKS.length; i++) if (a && EG_BANKS[i][2].test(a)) return EG_BANKS[i][0];
    for (var j = 0; j < EG_BANKS.length; j++) if (EG_BANKS[j][3].test(b)) return EG_BANKS[j][0];
    // an unknown sender with letters in its name (banks use names, people use numbers)
    if (/HSBC|BANQUE ?MISR|^BM$|4722|2267836477/i.test(a)) return null;
    if (/[A-Za-z]{2,}/.test(a) && !/\d{6,}/.test(a)) return a.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || null;
    return null;
  }
  var AMT = '([\\d,]*\\.?\\d+)';
  var CURS = '(EGP|USD|EUR|GBP|SAR|AED|KWD|LE|L\\.E\\.?|جم|ج\\.م|جنيه(?:ا)?(?: مصري)?)';
  function cur3(c) { c = String(c || 'EGP').toUpperCase(); return /^(LE|L\.E\.?|جم|ج\.م|جنيه.*)$/i.test(c) ? 'EGP' : c; }
  // amount + currency in either order: "EGP 100", "100 EGP", "EGP100", "100 جم"
  function amtCur(s) {
    var m = s.match(new RegExp(CURS + '\\s?\\u061C?' + AMT, 'i'));
    var n = s.match(new RegExp(AMT + '\\s?' + CURS, 'i'));
    if (m && (!n || m.index <= n.index)) return { cur: cur3(m[1]), amount: num(m[2]), at: m.index };
    if (n) return { cur: cur3(n[2]), amount: num(n[1]), at: n.index };
    return null;
  }
  function dateIn(s) {
    var m = s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
    if (m) { var y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[2] - 1, +m[1]).getTime(); }
    m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : null;
  }
  var STOP_EN = '(?=\\s+(?:on|for|with|dated|in|via)\\b|\\s*[.,;]\\s|\\s*\\.$|\\s+\\d{1,2}[\\/-]|$)';
  var STOP_AR = '(?=\\s+(?:يوم|في|فى|بتاريخ|الساعة|برقم|رقم مرجعي|بقيمة|بمبلغ|المتاح|الرصيد)|\\s*[،,.]|\\s+\\d{1,2}[\\/-]|$)';
  function parseEgypt(b, addr) {
    var r = parseEgypt0(b, addr);
    // a sender we don't know as a bank: only keep clear card / account transactions
    if (r && !BANK_NAMES[r.bank] && (r.kind === 'ignore' || r.kind === 'declined' || !(r.last4 || r.fromAcct))) return null;
    return r;
  }
  function parseEgypt0(b, addr) {
    var bank = egBank(b, addr);
    if (!bank) return null;
    // not transactions: codes, failed / declined / pending, requests, adverts
    if (/(\bOTP\b|one.time|verification code|الرمز السري|رمز التحقق|كلمة المرور|لتأكيد العملية)/i.test(b)) return { kind: 'ignore', bank: bank };
    if (/(لم (?:ي\S{0,2}تم|تتم|يكن)|not been|unsuccessful|failed|تم رفض|لقد تم رفض)/i.test(b)) return /رفض|declin/i.test(b) ? { kind: 'declined', bank: bank } : { kind: 'ignore', bank: bank };
    if (/declined/i.test(b)) return { kind: 'declined', bank: bank };
    if (/(تم استلام (?:ال)?طلب|request (?:has been )?received)/i.test(b)) return { kind: 'ignore', bank: bank };
    var ac = amtCur(b);
    if (!ac) return { kind: 'ignore', bank: bank };
    // adverts: offers, gifts, "open an account", links — unless they clearly report a transaction
    if (/(هدية|افتح|استمتع|اطلب|ابعت|قدم دلوقتي|عرض|احصل|offer|enjoy|apply now|get up to|win|%)/i.test(b) && !/(تم خصم|تم سحب|تم إضافة|تمت إضافة|تم تنفيذ|استقبلت|قمت بتحويل|was charged|has been used|debited|credited|تم رد)/i.test(b)) return { kind: 'ignore', bank: bank };
    var cardNo = b.match(/(?:card|بطاق\S*)[^\d]{0,45}?[#*xX•]*\s?(\d{4})(?!\d)/i);
    var acctNo = b.match(/(?:account|acct|a\/c|حساب\S*)[^\d]{0,30}?[#*xX•]+\s?\d*?(\d{4})(?!\d)/i) || b.match(/(?:account|حساب\S*|لحسابكم|على)\s*(?:رقم)?\s*(\d{4})(?!\d)/i);
    var avail = b.match(new RegExp('(?:available (?:limit|balance|credit)|avail\\.? bal\\w*|current balance|المتاح|الرصيد المتاح|متاح الان)(?: is| now)?\\s*:?\\s*(?:' + CURS + '\\s*)?' + AMT, 'i'));
    var available = avail ? num(avail[2]) : null;
    var isCredit = /(credit card|الائتمان|ائتمانية|الإئتمان)/i.test(b);
    var isDebitCard = /(debit card|prepaid|meeza|ميزة|الخصم المباشر|مسبقة الدفع)/i.test(b);
    var t = dateIn(b);

    // refunds to a card → like a payment to it
    if (/(refunded|refund of|تم رد|استرداد)/i.test(b) && cardNo) {
      var rf = b.match(/(?:from|من)\s+(.+?)(?:\s+(?:with|on|بقيمة)\b|\s*[.،]|$)/i);
      return { kind: 'card_payment', bank: bank, last4: cardNo[1], cur: ac.cur, amount: ac.amount, txDate: t, party: 'Refund' + (rf ? ': ' + rf[1].trim() : ''), refund: true };
    }
    // money into the account
    var inW = /(credited|has been added|deposited|received|incoming|تم إضافة|تمت إضافة|تم اضافة|تمت اضافة|تم إيداع|تم ايداع|استقبلت|إلى حسابك|الى حسابك|لحسابكم)/i.test(b);
    var outW = /(debited|charged|has been used|was used|purchase|spent|withdraw|paid|transfer(?:red)? (?:to|from your)|تم خصم|تم سحب|عملية شراء|قمت بتحويل|من حسابك|تم دفع)/i.test(b);
    var partyFrom = b.match(new RegExp('(?:\\bfrom|(?:^|\\s)من)\\s+(?!حساب|بطاق|\\d)(.+?)' + STOP_AR, 'i')), partyTo = b.match(new RegExp('(?:\\bto\\b|(?:^|\\s)(?:إلى|الى))\\s+(?!حساب|بطاق|\\d)(.+?)' + STOP_AR, 'i'));
    var ipn = /(IPN|تحويل لحظي|المدفوعات اللحظية|instapay|انستاباي|إنستاباي)/i.test(b);
    if (cardNo && !(ipn && !/بطاق|card/i.test(b.slice(0, 40)) && acctNo) && outW && !inW) {
      var MSTOP = '(?=\\s+(?:on|for|with|dated|via)\\b|\\s+(?:يوم|في|فى|بتاريخ|الساعة|المتاح|الرصيد|برقم)(?=\\s|\\d|$)|\\s*[.,;،]\\s|\\s*\\.$|\\s+\\d{1,2}[\\/-]|$)';
      var mer = b.match(new RegExp('(?:\\bat\\b|@|عند|لدى|(?:في|فى)(?!\\s*\\d))\\s*(.+?)' + MSTOP, 'i'))
             || b.match(new RegExp('بطاق\\S*[^\\d]{0,40}?\\d{4}\\s*(?:من|عند)\\s*(.+?)' + MSTOP, 'i'));
      var merchant = mer ? mer[1].replace(/^\s*(?:the\s+)?/, '').trim() : 'Card purchase';
      var atm = /(\bATM|cash withdrawal|سحب|صراف)/i.test(b + ' ' + merchant);
      if (atm && !isCredit) return { kind: 'acct_out', bank: bank, cur: ac.cur, amount: ac.amount, txDate: t, party: 'ATM ' + merchant.replace(/^ATM\s*/i, ''), balance: available };
      return { kind: 'purchase', bank: bank, debit: isDebitCard && !isCredit, last4: cardNo[1], cur: ac.cur, amount: ac.amount, txDate: t, merchant: merchant, available: available };
    }
    if (cardNo && isCredit && inW && !outW) return { kind: 'card_payment', bank: bank, last4: cardNo[1], cur: ac.cur, amount: ac.amount, txDate: t, party: partyFrom ? partyFrom[1].trim() : 'Payment', available: available };
    if (acctNo || /(تحويل لحظي|المدفوعات اللحظية|IPN|من حسابك|إلى حسابك|الى حسابك|لحسابكم|your account|a\/c)/i.test(b)) {
      var incoming = inW && !outW ? true : outW && !inW ? false : /(إلى حسابك|الى حسابك|لحسابكم|استقبلت|credited)/i.test(b);
      var who = incoming ? partyFrom : (partyTo || b.match(new RegExp('بمبلغ\\s*' + AMT + '\\s*\\S*\\s*من\\s+(?!حساب|بطاق)(.+?)' + STOP_AR, 'i')));
      var party = who ? who[who.length - 1].trim() : (ipn ? 'InstaPay transfer' : incoming ? 'Money in' : 'Money out');
      if (/^\d+$/.test(party)) party = ipn ? 'InstaPay transfer' : party;
      if (/تفاصيل|خلال|الاتصال|المعلومات|details|login/i.test(party)) party = ipn ? 'InstaPay transfer' : incoming ? 'Money in' : 'Money out';
      return { kind: incoming ? 'acct_in' : 'acct_out', bank: bank, cur: ac.cur, amount: ac.amount, txDate: t, party: party, balance: available, via: ipn ? 'InstaPay' : '', fromAcct: !!acctNo };
    }
    return { kind: 'ignore', bank: bank };
  }

  function parseSms(body, addr) {
    var b = String(body || '').replace(/\s+/g, ' ').trim();
    var r;

    // ---------- HSBC ----------
    // One-time PIN messages: not transactions
    if (/^Use PIN \d+ to pay/i.test(b) || /invalid .*PIN/i.test(b)) return { kind: 'ignore', bank: 'HSBC' };

    // Cashback: "You have earned Cashback of EGP 329.07 credited to your card ending with *** 1234."
    r = b.match(new RegExp('Cashback of ' + CUR + ' credited to your card ending with \\*+\\s?(\\d{4})', 'i'));
    if (r) return { kind: 'card_payment', cashback: true, bank: 'HSBC', last4: r[3], cur: r[1].toUpperCase(), amount: num(r[2]), party: 'Cashback' };

    // Purchase: "Your Credit Card ending with *** 1234 has been used for EGP 4040.00 on 02/12/2026 at MY FAWRY. Your available limit is EGP 27146.79"
    // (same wording for the debit card, which reports "available balance" instead of "available limit")
    r = b.match(new RegExp('(Credit|Debit|Prepaid) Card ending with \\*+\\s?(\\d{4}) has been used for ' + CUR + ' on (\\d{1,2}/\\d{1,2}/\\d{4}) at (.*?)\\.\\s*Your available (limit|balance) is EGP\\s?([\\d,]+(?:\\.\\d+)?)', 'i'));
    if (r) return { kind: 'purchase', bank: 'HSBC', debit: !/credit/i.test(r[1]) || /balance/i.test(r[7]), last4: r[2], cur: r[3].toUpperCase(), amount: num(r[4]), txDate: dmy(r[5]), merchant: r[6].trim() || 'Unknown shop', available: num(r[8]) };
    // Debit card without the available part: "Your Debit Card ending with *** 1234 has been used for EGP 100 on 01/12/2026 at SHOP"
    r = b.match(new RegExp('(Debit|Prepaid) Card ending (?:with )?\\*+\\s?(\\d{4}) (?:has been|was) used for ' + CUR + ' on (\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}) at (.+?)(?:\\.|$)', 'i'));
    if (r) return { kind: 'purchase', bank: 'HSBC', debit: true, last4: r[2], cur: r[3].toUpperCase(), amount: num(r[4]), txDate: dmy(r[5]), merchant: r[6].trim(), available: null };

    // Declined: "Transaction of EGP 4040.00 from MY FAWRY using HSBC card ending with *** 1234 was declined."
    r = b.match(new RegExp('Transaction of ' + CUR + ' from (.+?) using HSBC card ending with \\*+\\s?(\\d{4}) was declined', 'i'));
    if (r) return { kind: 'declined', bank: 'HSBC', last4: r[4], cur: r[1].toUpperCase(), amount: num(r[2]), merchant: r[3].trim() };

    // Payment into the card: "Your HSBC Card *********1234 was credited with IPN inward transfer for EGP 5500.00 on 21-11-2026 16:51 from A NAME ... with reference"
    r = b.match(new RegExp('HSBC Card \\*+\\s?(\\d{4}) was credited with (.+?) for ' + CUR + ' on (\\d{1,2}-\\d{1,2}-\\d{4})(?:\\s\\d{1,2}:\\d{2})?(?: from (.+?) with reference)?', 'i'));
    if (r) return { kind: 'card_payment', bank: 'HSBC', last4: r[1], cur: r[3].toUpperCase(), amount: num(r[4]), txDate: dmy(r[5]), party: (r[6] || '').trim(), via: r[2] };

    // Statement: "HSBC Credit Card ending *** 1234 Statement Date 01/11/2026. Total Amt Due EGP 3,644.37, Due Date 26/11/2026. Min. Amt Due EGP 182.22."
    r = b.match(/Credit Card ending \*+\s?(\d{4}) Statement Date (\d{1,2}\/\d{1,2}\/\d{4})\.?\s*Total Amt Due EGP\s?([\d,]+(?:\.\d+)?),?\s*Due Date (\d{1,2}\/\d{1,2}\/\d{4})\.?\s*Min\.? Amt Due EGP\s?([\d,]+(?:\.\d+)?)/i);
    if (r) return { kind: 'statement', bank: 'HSBC', last4: r[1], stmtDate: dmy(r[2]), total: num(r[3]), due: dmy(r[4]), min: num(r[5]) };

    // Bank account transfers: "Your HSBC Account ********9001 was debited with IPN outward transfer for EGP 70,020.00 on 03-12-2026 22:40 to SOME NAME with reference ..."
    r = b.match(new RegExp('HSBC Account \\*+\\s?(\\d{4}) was (debited|credited|reversed) with (.+?) for ' + CUR + ' on (\\d{1,2}-\\d{1,2}-\\d{4})(?:\\s\\d{1,2}:\\d{2})?\\s(?:to|from) (.+?) with reference', 'i'));
    if (r) return { kind: r[2].toLowerCase() === 'debited' ? 'acct_out' : 'acct_in', reversed: /reversed/i.test(r[2]), bank: 'HSBC', last4: r[1], cur: r[4].toUpperCase(), amount: num(r[5]), txDate: dmy(r[6]), party: r[7].trim(), via: r[3] };

    // Transfer from the account to a credit card (= paying the card):
    // "From HSBC: 28OCT26 Transfer from 000-000***-001 EGP 581.56- to your Credit Card ending with 1234 as per your instruction. Your available balance is EGP 79,310.91"
    r = b.match(/From HSBC: (\d{2})([A-Z]{3})(\d{2}) Transfer from [\d*\-]+ ([A-Z]{3})\s?([\d,]+(?:\.\d+)?)-? to your Credit Card ending with (\d{4}).*?available balance is EGP\s?([\d,]+(?:\.\d+)?)/i);
    if (r) return { kind: 'card_payment', bank: 'HSBC', last4: r[6], cur: r[4].toUpperCase(), amount: num(r[5]), txDate: monDate(r[1], r[2], r[3]), party: 'From your HSBC account', fromAccount: true, balance: num(r[7]) };

    // Not transactions: PIN changes, greetings, adverts (no card / account number and no amount we can use)
    if (/HSBC/i.test(b) && /(PIN has been|Happy Birthday|wishes you|T&Cs? apply|تطبق الشروط|rewards points|DealsGo|Amazon\.eg|installment|أقساط|راكد|لن يطلب منك|شكوى|cashback credit card\. Take)/i.test(b)
        && !/(has been used|was (debited|credited|reversed)|Transfer from|Statement Date|Cash (Deposit|Withdrawal)|TT Payment|Cashback of)/i.test(b)) return { kind: 'ignore', bank: 'HSBC' };

    // ATM / TT: "From HSBC: 03DEC26 ATM Cash Deposit to 000-000***-001 EGP 26,800.00+ Your available balance is EGP 121,580.61"
    r = b.match(/From HSBC: (\d{2})([A-Z]{3})(\d{2}) (.+?)(?: (?:from|to|at) [\d*\-]{6,})? ([A-Z]{3})\s?([\d,]+(?:\.\d+)?)([+-])\s*Your available balance is EGP\s?([\d,]+(?:\.\d+)?)/i);
    if (r) {
      var desc = r[4].trim();
      // debit card shop payments that come in this account format (POS / purchase / e-commerce)
      if (r[7] === '-' && /\b(POS|PURCHASE|E-?COM|ECOM|ONLINE)\b/i.test(desc)) {
        var shop = desc.replace(/^(POS|PURCHASE|E-?COM\w*|ONLINE)\s*(PURCHASE|TRX|TXN)?\s*(at|-)?\s*/i, '').trim() || desc;
        return { kind: 'purchase', bank: 'HSBC', debit: true, last4: 'ACCT', cur: r[5].toUpperCase(), amount: num(r[6]), txDate: monDate(r[1], r[2], r[3]), merchant: shop, available: num(r[8]), balance: num(r[8]) };
      }
      return { kind: r[7] === '+' ? 'acct_in' : 'acct_out', bank: 'HSBC', cur: r[5].toUpperCase(), amount: num(r[6]), txDate: monDate(r[1], r[2], r[3]), party: desc, balance: num(r[8]) };
    }

    // ---------- Banque Misr ----------
    // "Thank you for using BM credit card*****5678 now debited by USD20 at CURSOR, AI POWE on 19/11/2026, available now EGP82995.64,available inter.limit EGP 98920.07"
    r = b.match(new RegExp('BM (credit|debit|prepaid|meeza) card\\s?\\*+\\s?(\\d{4}) now debited by ' + CUR + ' at (.+?)\\s+on (\\d{1,2}/\\d{1,2}/\\d{4})\\s*,\\s*available now EGP\\s?([\\d,]+(?:\\.\\d+)?)(?:,\\s*available inter\\.?\\s?limit EGP\\s?([\\d,]+(?:\\.\\d+)?))?', 'i'));
    if (r) return { kind: 'purchase', bank: 'BM', debit: !/credit/i.test(r[1]), last4: r[2], cur: r[3].toUpperCase(), amount: num(r[4]), txDate: dmy(r[6]), merchant: r[5].trim(), available: num(r[7]), interLimit: r[8] ? num(r[8]) : null };

    // BM Arabic purchase: "...بطاقة بنك مصر*****5678 تم خصم مبلغ EGP 249.99 فيUDEMY ONLINE COURSES بتاريخ 29/11/2024،الرصيدالمتاحEGP 60827.33،..."
    r = b.match(/بطاقة بنك مصر[^*\d]*\*+\s?(\d{4})\s*تم خصم مبلغ\s*([A-Z]{3})\s?([\d,]+(?:\.\d+)?)\s*في\s*(.+?)\s*بتاريخ\s*(\d{1,2}\/\d{1,2}\/\d{4})[،,]?\s*الرصيد\s*المتاح\s*EGP\s?([\d,]+(?:\.\d+)?)/);
    if (r) return { kind: 'purchase', bank: 'BM', last4: r[1], cur: r[2].toUpperCase(), amount: num(r[3]), txDate: dmy(r[5]), merchant: r[4].trim(), available: num(r[6]) };

    // BM card payment (English): "Deposit of EGP 1000 was made to BM credit card ending ****5678 at BM-Online on 26/07/2025.Your current balance is EGP 74287.4."
    r = b.match(new RegExp('Deposit of ' + CUR + ' was made to BM (?:credit|debit|prepaid) card ending \\*+\\s?(\\d{4}) at (.+?) on (\\d{1,2}/\\d{1,2}/\\d{4})\\.?\\s*Your current balance is EGP\\s?([\\d,]+(?:\\.\\d+)?)', 'i'));
    if (r) return { kind: 'card_payment', bank: 'BM', last4: r[3], cur: r[1].toUpperCase(), amount: num(r[2]), txDate: dmy(r[5]), party: r[4].trim(), available: num(r[6]) };

    // BM card payment (Arabic): "شكرا لاستخدامكم بطاقة بنك مصر الائتمانية ****5678 تم ايداع 9000 EGP فى BM HUB WARAK 2 يوم 24/12/2024 متاح الان EGP 68573.83"
    r = b.match(/بطاقة بنك مصر[^*\d]*\*+\s?(\d{4})\s*تم (?:ايداع|إيداع)\s*([\d,]+(?:\.\d+)?)\s*([A-Z]{3})\s*(?:فى|في)\s*(.+?)\s*يوم\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*متاح الان\s*EGP\s?([\d,]+(?:\.\d+)?)/);
    if (r) return { kind: 'card_payment', bank: 'BM', last4: r[1], cur: r[3].toUpperCase(), amount: num(r[2]), txDate: dmy(r[5]), party: r[4].trim(), available: num(r[6]) };

    // BM instant transfer to the card: "تم إضافة تحويل لحظي الي بطاقة رقم 400000******5678 بمبلغ 1000 من A NAME ... رقم مرجعي ...يوم 2025-08-29 الساعه 23:45"
    r = b.match(/تحويل لحظي (?:الي|إلى|الى) بطاقة رقم\s*[\d*]*?(\d{4})\s*بمبلغ\s*([\d,]+(?:\.\d+)?)\s*من\s*(.+?)\s*رقم مرجعي.*?يوم\s*(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (r) return { kind: 'card_payment', bank: 'BM', last4: r[1], cur: 'EGP', amount: num(r[2]), txDate: new Date(+r[4], +r[5] - 1, +r[6]).getTime(), party: r[3].trim(), via: 'InstaPay' };

    // BM statement: "Dear customer, your card ****5678 statement is issued with total EGP 36991.26, minimum due is EGP 1849.56, due before 26/04/2025"
    r = b.match(/your card \*+\s?(\d{4}) statement is issued with total EGP\s?([\d,]+(?:\.\d+)?),\s*minimum due is EGP\s?([\d,]+(?:\.\d+)?)\s*,\s*due before (\d{1,2}\/\d{1,2}\/\d{4})/i);
    if (r) { var dueT = dmy(r[4]); var sd = new Date(dueT); return { kind: 'statement', bank: 'BM', last4: r[1], stmtDate: new Date(sd.getFullYear(), sd.getMonth(), 1).getTime(), total: num(r[2]), due: dueT, min: num(r[3]) }; }

    // BM cashback (no card number): "تم إضافة مبلغ 87 جنيه قيمة الكاش باك لاستخدامك بطاقة بنك مصر الائتمانية"
    r = b.match(/تم إضافة مبلغ\s*([\d,]+(?:\.\d+)?)\s*جنيه قيمة الكاش ?باك/);
    if (r) return { kind: 'card_payment', cashback: true, bank: 'BM', last4: '*', cur: 'EGP', amount: num(r[1]), party: 'Cashback' };

    // BM messages that are not transactions: codes, logins, password changes, declined tries, adverts
    if ((/\bBM\b|بنك مصر|Banque Misr|bnkmsr/i.test(b) || /^(BM|BANQUE ?MISR|2267836477)/i.test(String(addr || ''))) &&
        /(OTP|code|كود|الرقم السري|الرقم السرى|تسجيل الدخول|الانترنت البنكي|Apple Pay|تم رفضها|happy birthday|تطبق الشروط|bnkmsr\.com\/(?!online)|لغة الرسائل|BM Rewards)/i.test(b) &&
        !/(now debited|تم خصم|تم ايداع|تم إيداع|Deposit of|تحويل لحظي|statement is issued)/i.test(b)) return { kind: 'ignore', bank: 'BM' };

    // Banque Misr card credited / payment received (wording not seen yet, so match loosely)
    if (/BM (credit|debit|prepaid|meeza) card/i.test(b) && /(credited|payment|refund|reversal)/i.test(b)) {
      var l4 = b.match(/card\s?\*+\s?(\d{4})/i);
      var am = b.match(new RegExp(CUR));
      if (l4 && am) return { kind: 'card_payment', bank: 'BM', last4: l4[1], cur: am[1].toUpperCase(), amount: num(am[2]), party: '', loose: true };
    }

    // ---------- Other Egyptian banks (CIB, NBE, QNB, Mashreq, …) ----------
    if (!/HSBC|BM (credit|debit|prepaid|meeza) card|Banque Misr|بنك مصر/i.test(b) || (addr && egBank('', addr))) {
      var eg = parseEgypt(b, addr);
      if (eg) return eg;
    }

    // ---------- InstaPay (English or Arabic; wording varies, so read it loosely) ----------
    var isInsta = /insta ?pay|إنستا ?باي|انستا ?باي|انستاباي/i.test(b);
    if (isInsta) {
      if (/(OTP|one.time|verification|رمز|كود التفعيل|password|كلمة (السر|المرور)|PIN)/i.test(b) && !/(received|sent|transferred|استلام|تحويل)/i.test(b)) return { kind: 'ignore', bank: 'INSTAPAY' };
      var amt = b.match(/(?:EGP|LE|L\.E\.?)\s?([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s?(?:EGP|LE|جنيه|ج\.?م)/i) || b.match(/(?:مبلغ|amount(?: of)?)\s*([\d,]+(?:\.\d+)?)/i);
      if (amt) {
        var amount = num(amt[1] || amt[2]);
        var inW = /(received|credited|incoming|استلام|استلمت|تم إضافة|تم اضافة|وارد|إيداع|ايداع)/i.test(b);
        var outW = /(\bsent\b|transferred|debited|you paid|payment to|تم تحويل|صادر|خصم|تم دفع)/i.test(b);
        var incoming = inW && !outW ? true : outW && !inW ? false : (/(\bfrom\b|من)/i.test(b) && !/(\bto\b|إلى|الى)/i.test(b));
        var who = b.match(incoming ? /(?:\bfrom|من)\s+(.+?)(?:\s+(?:to|on|at|via|with|ref)\b|\s+(?:إلى|الى|في|بتاريخ|عبر|رقم|على)(?=\s|$)|[.,،]|$)/i
                                   : /(?:\bto\b|إلى|الى)\s+(.+?)(?:\s+(?:from|on|at|via|with|ref)\b|\s+(?:من|في|بتاريخ|عبر|رقم|على)(?=\s|$)|[.,،]|$)/i);
        var bank = /HSBC/i.test(b) ? 'HSBC' : /(BM|Banque Misr|بنك مصر)/i.test(b) ? 'BM' : 'INSTAPAY';
        var dm = b.match(/(\d{1,2}[\/-]\d{1,2}[\/-]\d{4})/);
        return { kind: incoming ? 'acct_in' : 'acct_out', instapay: true, bank: bank, cur: 'EGP', amount: amount, txDate: dm ? dmy(dm[1]) : null,
                 party: who ? who[1].trim() : 'InstaPay', via: 'InstaPay' };
      }
      return { kind: 'ignore', bank: 'INSTAPAY' };   // adverts / donations mentioning InstaPay
    }

    if (/BM (credit|debit|prepaid|meeza) card|Banque Misr|بنك مصر/i.test(b)) return { kind: 'unknown', bank: 'BM' };
    if (/HSBC/i.test(b)) {
      // only flag HSBC messages that mention a card/account number and an amount; the rest are notices and adverts
      if (/(\*{2,}\s?\d{3,4}|ending( with)? \*?\s?\d{4})/i.test(b) && /(EGP|USD|EUR|GBP)\s?[\d,]+/i.test(b) && !/should be credited|refund of/i.test(b)) return { kind: 'unknown', bank: 'HSBC' };
      return { kind: 'ignore', bank: 'HSBC' };
    }
    return null;
  }

  // ---------- apps / subscriptions ----------
  var BRANDS = [
    ['APPLE', 'Apple'], ['ITUNES', 'Apple'], ['ANTHROPIC', 'Claude'], ['CLAUDE', 'Claude'], ['OPENAI', 'ChatGPT'], ['CHATGPT', 'ChatGPT'],
    ['CURSOR', 'Cursor'], ['UDEMY', 'Udemy'], ['COURSERA', 'Coursera'], ['NETFLIX', 'Netflix'], ['SPOTIFY', 'Spotify'], ['YOUTUBE', 'YouTube'],
    ['GOOGLE ONE', 'Google One'], ['MUZZ', 'Muzz'], ['GOOGLE', 'Google'], ['AMAZON', 'Amazon'], ['AMZN', 'Amazon'], ['MICROSOFT', 'Microsoft'], ['MSFT', 'Microsoft'], ['XBOX', 'Xbox'],
    ['ADOBE', 'Adobe'], ['EPIC GAMES', 'Epic Games'], ['STEAM', 'Steam'], ['PLAYSTATION', 'PlayStation'], ['SONY', 'PlayStation'],
    ['NINTENDO', 'Nintendo'], ['SHAHID', 'Shahid'], ['OSN', 'OSN+'], ['WATCH IT', 'Watch It'], ['WATCHIT', 'Watch It'], ['ANGHAMI', 'Anghami'],
    ['DISNEY', 'Disney+'], ['LINKEDIN', 'LinkedIn'], ['GITHUB', 'GitHub'], ['NOTION', 'Notion'], ['CANVA', 'Canva'], ['DROPBOX', 'Dropbox'],
    ['ETISALAT', 'Etisalat'], ['VODAFONE', 'Vodafone'], ['ORANGE', 'Orange'], ['TE DATA', 'WE'], ['TELECOM EGYPT', 'WE'],
    ['UBER', 'Uber'], ['CAREEM', 'Careem'], ['TALABAT', 'Talabat'], ['BREADFAST', 'Breadfast'], ['NOON', 'Noon'], ['ELECTRONIC ARTS', 'EA'],
    ['FAWRY', 'Fawry'], ['GOETHE', 'Goethe-Institut'], ['EZABY', 'El Ezaby Pharmacy'], ['TOP UP', 'Mobile top-up']
  ];
  function titleCase(s) { return s.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); }
  function appName(state, merchant) {
    var m = String(merchant || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (state.groups && state.groups[m]) return state.groups[m];
    if (/^EA[ *]/.test(m)) return 'EA';
    // "PROCESSOR*SHOP": the shop name is after the star (e.g. FAWRYPF*BEANOS -> Beanos)
    var rest = m.indexOf('*') >= 0 ? m.split('*').slice(1).join(' ').trim() : '';
    var i;
    if (rest) for (i = 0; i < BRANDS.length; i++) if (rest.indexOf(BRANDS[i][0]) >= 0) return BRANDS[i][1];
    if (!rest) for (i = 0; i < BRANDS.length; i++) if (m.indexOf(BRANDS[i][0]) >= 0) return BRANDS[i][1];
    if (rest) { var pre = m.split('*')[0]; for (i = 0; i < BRANDS.length; i++) if (pre.indexOf(BRANDS[i][0]) >= 0 && !/FAWRY|PAYMOB|PAYPAL|PAYSKY/.test(pre)) return BRANDS[i][1]; }
    var s = rest || m;
    s = s.replace(/\b[A-Z]{0,3}\d{2,}\b/g, '').replace(/[.,]+$/, '').trim().split(' ').slice(0, 3).join(' ');
    return titleCase(s || m);
  }
  var PERIODS = { weekly: 7, monthly: 30.44, quarterly: 91.3, yearly: 365.25 };

  function defaultState() {
    return {
      version: 2,
      onboarded: false,
      cards: {},            // "BANK-last4" -> {name, limit, dueDay, debit}
      overrides: {},        // txId -> {owner, person, egp, purpose, note, hidden, move}
      manual: [],           // {id, person, kind:'payment'|'charge'|'lent', amount, date, note}
      pasted: [],           // {body, date}
      gameyas: [],
      loans: [],            // bank loans: {id, name, type, price, down, principal, rate, rateType:'reducing'|'flat', years, feePct, insPct, start, dueDay}
      plans: [],            // installment plans on your card: {id, owner:'me'|personId, name, amount, months, start:'yyyy-mm', dueDay}
      fxFee: {},            // foreign-purchase fee % per bank, e.g. {BM: 10}
      people: [],           // shared people: {id, name, names:[], rules:[], cards:[cardKey], apps:[app], from:'yyyy-mm-dd', opening, payLag}
      moveRules: [],           // extra shop names that only move money (custom, uses moveFeePct)
      moveTools: null,         // money-move apps (see MOVE_TOOLS); null = use the presets
      moveFeePct: 1,
      groups: {},           // MERCHANT TEXT -> app name chosen by the user
      contacts: {},         // person name -> {tag, note}
      expenses: [],         // fixed monthly expenses: {name, amount, match}
      icons: {},            // app name -> picture chosen by the user (data URL)
      incomeNames: ['TT Payment', 'SALARY', 'PAYROLL', 'راتب'],
      subs: {},             // subscription key -> 'monthly'|'yearly'|'none'
      customParsers: [],    // user-taught SMS formats: {name, bank, kind, regex}
      rates: { USD: 50, GBP: 65, EUR: 55, SAR: 13.3, AED: 13.6 },
      theme: 'glass',
      dupOk: {},            // possible-duplicate pairs the user kept: "idA|idB" -> 1
      quietOk: {},          // cardKey -> time of the last message when the user said "I stopped using it"
      lastBackup: 0,        // time of the last saved backup file
      lastSync: 0
    };
  }

  // Apps people use to move money from a credit card (cash out / pay another card). Charges to these are not spending.
  // How each one shows up in bank SMS varies; every entry can be edited, switched off, or added to in Settings.
  var MOVE_TOOLS = [
    { id: 'fawry', name: 'Fawry (myFawry app)', match: ['MY FAWRY', 'MYFAWRY', 'FAWRY CASH', 'FAWRY WALLET'], fee: 1, on: true },   // FawryPF*shop / FAWRY*shop = buying at a shop, not a move
    { id: 'vodafone', name: 'Vodafone Cash', match: ['VODAFONE CASH', 'VODAFONECASH', 'VF CASH', 'VFCASH', 'VF-CASH', 'فودافون كاش'], fee: 1, on: true },
    { id: 'etisalat', name: 'e& cash (Etisalat Cash)', match: ['ETISALAT CASH', 'ETISALATCASH', 'E& CASH', 'E&CASH', 'E& MONEY', 'اتصالات كاش'], fee: 1, on: true },
    { id: 'orange', name: 'Orange Cash', match: ['ORANGE CASH', 'ORANGE MONEY', 'اورنج كاش'], fee: 1, on: true },
    { id: 'wepay', name: 'WE Pay', match: ['WE PAY', 'WEPAY'], fee: 1, on: true },
    { id: 'telda', name: 'Telda', match: ['TELDA'], fee: 0, on: true },
    { id: 'halan', name: 'MNT-Halan wallet', match: ['HALAN', 'MNT-HALAN', 'حالا'], fee: 1, on: false },
    { id: 'bmwallet', name: 'BM Wallet (Banque Misr)', match: ['BM WALLET', 'محفظة بنك مصر'], fee: 0, on: false },
    { id: 'phonecash', name: 'NBE Phone Cash', match: ['PHONE CASH', 'فون كاش'], fee: 0, on: false },
    { id: 'cibwallet', name: 'CIB Smart Wallet', match: ['SMART WALLET', 'CIB WALLET'], fee: 0, on: false },
    { id: 'meeza', name: 'Meeza wallet / prepaid top-up', match: ['MEEZA WALLET', 'MEEZA TOPUP', 'MEEZA TOP UP', 'ميزة'], fee: 0, on: false },
    { id: 'masary', name: 'Masary', match: ['MASARY', 'مصاري'], fee: 1, on: false },
    { id: 'aman', name: 'Aman', match: ['AMAN E-PAY', 'AMAN HOLDING', 'AMAN PAY'], fee: 1, on: false },
    { id: 'damen', name: 'Damen', match: ['DAMEN'], fee: 1, on: false },
    { id: 'bee', name: 'Bee', match: ['BEE PAY', 'BEE E-PAY', 'BEEPAY'], fee: 1, on: false },
    { id: 'sahl', name: 'Sahl', match: ['SAHL APP', 'SAHL PAY'], fee: 1, on: false },
    { id: 'khazna', name: 'Khazna', match: ['KHAZNA'], fee: 0, on: false },
    { id: 'lucky', name: 'Lucky ONE', match: ['LUCKY ONE', 'LUCKYONE'], fee: 0, on: false }
  ];
  function moveTools(state) {
    var list = state.moveTools || MOVE_TOOLS.map(function (t) { return JSON.parse(JSON.stringify(t)); });
    if ((state.moveRules || []).length) list = list.concat([{ id: 'custom', name: 'Other', match: state.moveRules, fee: Number(state.moveFeePct) || 0, on: true }]);
    return list;
  }

  function mergeState(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    for (var k in d) if (s[k] === undefined || s[k] === null) s[k] = d[k];
    for (var c in d.rates) if (s.rates[c] === undefined) s.rates[c] = d.rates[c];
    return s;
  }

  function upper(x) { return String(x || '').toUpperCase().replace(/\s+/g, ' '); }
  function parseYmd(s) { if (!s) return 0; var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getTime(); }

  /* Formats taught by the user in Settings: a regular expression with named groups
     (amount, cur, last4, merchant, party, available, date). */
  var customCache = { key: '', list: [] };
  function parseCustom(state, b) {
    var defs = (state && state.customParsers) || [];
    var key = JSON.stringify(defs);
    if (customCache.key !== key) {
      customCache = { key: key, list: defs.map(function (d) { try { return { d: d, re: new RegExp(d.regex, 'i') }; } catch (e) { return null; } }).filter(Boolean) };
    }
    for (var i = 0; i < customCache.list.length; i++) {
      var m = b.match(customCache.list[i].re), d = customCache.list[i].d;
      if (!m || !m.groups || !m.groups.amount) continue;
      var g = m.groups;
      return { kind: d.kind || 'purchase', bank: d.bank || 'BANK', last4: g.last4 || (d.kind === 'acct_in' || d.kind === 'acct_out' ? undefined : 'CARD'),
        cur: (g.cur || 'EGP').toUpperCase(), amount: num(g.amount), txDate: g.date ? dmy(g.date) : null,
        merchant: (g.merchant || '').trim(), party: (g.party || '').trim(), available: g.available ? num(g.available) : null, custom: d.name };
    }
    return null;
  }

  function parseYmd(s) { if (!s) return 0; var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getTime(); }

  /* Build everything the UI needs from the raw SMS list + saved state */
  function compute(state, smsList, now) {
    now = now || Date.now();
    var all = (smsList || []).concat(state.pasted || []);
    var seen = {};
    var txs = [], unknown = [], statements = [], declined = [];

    all.forEach(function (m) {
      var p = parseCustom(state, String(m.body || '').replace(/\s+/g, ' ').trim()) || parseSms(m.body, m.address);
      if (!p) return;
      var id = hash((m.body || '').replace(/\s+/g, ' ').trim() + '|' + Math.floor((m.date || 0) / 60000));
      if (seen[id]) return; seen[id] = 1;
      p.id = id; p.time = m.date || p.txDate || p.stmtDate || 0; p.raw = m.body;
      if (!p.txDate) p.txDate = p.time;
      if (p.kind === 'ignore') return;
      if (p.kind === 'unknown') { unknown.push(p); return; }
      if (p.kind === 'statement') { statements.push(p); return; }
      if (p.kind === 'declined') { declined.push(p); return; }
      txs.push(p);
    });

    txs.sort(function (a, b) { return a.time - b.time; });

    // InstaPay sends its own SMS for the same transfer the bank reports. Keep the bank's one, but take the
    // full name from InstaPay (banks hide part of it), and the InstaPay bank if the bank sent nothing.
    var bankTr = txs.filter(function (t) { return !t.instapay && (t.kind === 'acct_in' || t.kind === 'acct_out' || t.kind === 'card_payment'); });
    txs = txs.filter(function (t) {
      if (!t.instapay) return true;
      var dir = t.kind === 'acct_in' ? 'in' : 'out';
      var twin = bankTr.filter(function (x) {
        var xd = x.kind === 'acct_out' ? 'out' : 'in';
        return !x.twinned && xd === dir && Math.abs(x.amount - t.amount) < 0.01 && Math.abs(x.time - t.time) < 30 * 60000;
      })[0];
      if (!twin) return true;
      twin.twinned = true;
      if (t.party && t.party !== 'InstaPay' && (!twin.party || /\*/.test(twin.party) || twin.party.length < t.party.length)) { twin.partyFull = t.party; }
      return false;
    });
    txs.forEach(function (t) { if (t.partyFull) t.party = t.partyFull; });
    var payDup = {};
    txs = txs.filter(function (t) {
      if (t.kind !== 'card_payment' || t.bank !== 'BM' || t.cashback) return true;
      var key = t.last4 + '|' + t.amount + '|' + new Date(t.txDate || t.time).toDateString();
      var other = payDup[key];
      if (other) { if (!other.party || /BM|Online|HUB/i.test(other.party)) { other.party = t.party || other.party; } if (t.available != null) other.available = t.available; return false; }
      payDup[key] = t; return true;
    });

    // Cards
    var cards = {};
    function card(bank, last4) {
      var key = bank + '-' + last4;
      if (!cards[key]) {
        var cfg = state.cards[key] || {};
        cards[key] = { key: key, bank: bank, last4: last4, debit: !!cfg.debit, name: cfg.name || '', limit: cfg.limit || null, dueDay: cfg.dueDay || null,
          available: null, availTime: 0, interLimit: null, statement: null, txs: [], lastEvent: null };
      }
      return cards[key];
    }

    txs.forEach(function (t) {
      if (t.kind === 'card_payment' && t.last4 === '*') {
        // cashback without a card number: give it to that bank's credit card
        var anyK = Object.keys(cards).filter(function (k) { return cards[k].bank === t.bank && !cards[k].debit && !cards[k].isAccount; })[0];
        if (anyK) t.last4 = cards[anyK].last4; else { t.kind = 'acct_in'; }
      }
      if (t.kind === 'purchase' || t.kind === 'card_payment') {
        var c = card(t.bank, t.last4);
        t.cardKey = c.key;
        if (t.debit) c.debit = true;
        if (t.kind === 'purchase') t.app = appName(state, t.merchant);
        // EGP value of foreign purchases: use the drop in available limit when possible
        if (t.kind === 'purchase') {
          t.egpAuto = t.cur === 'EGP' ? t.amount : null;
          if (t.cur !== 'EGP') {
            var prev = c.lastEvent;
            if (prev && prev.kind === 'purchase' && prev.available != null && t.available != null) {
              var delta = prev.available - t.available;
              if (delta > 0 && delta / t.amount > 5 && delta / t.amount < 300) t.egpAuto = Math.round(delta * 100) / 100;
            }
            if (t.egpAuto == null) {
              // no limit change to read: exchange rate + the bank's foreign-purchase fee (Settings → Foreign purchase fee)
              var fxPct = Number((state.fxFee || {})[t.bank]) || 0;
              t.egpAuto = Math.round(t.amount * (state.rates[t.cur] || 50) * (1 + fxPct / 100) * 100) / 100;
              t.viaRate = true;
            }
            t.egpEstimated = true;
          }
          if (t.available != null && t.time >= c.availTime) { c.available = t.available; c.availTime = t.time; if (t.interLimit) c.interLimit = t.interLimit; }
        } else {
          t.egpAuto = t.cur === 'EGP' ? t.amount : Math.round(t.amount * (state.rates[t.cur] || 50) * 100) / 100;
          if (t.available != null && t.time >= c.availTime) { c.available = t.available; c.availTime = t.time; }
          if (t.fromAccount && t.balance != null) {
            var acc = card(t.bank, 'ACCT'); acc.debit = true; acc.isAccount = true;
            if (t.time >= acc.availTime) { acc.available = t.balance; acc.availTime = t.time; }
          }
        }
        c.lastEvent = t;
        c.txs.push(t);
      } else {
        t.egpAuto = t.cur === 'EGP' ? t.amount : Math.round(t.amount * (state.rates[t.cur] || 50) * 100) / 100;
        // HSBC account = the debit card (transfers, ATM, deposits)
        if (t.kind === 'acct_in' || t.kind === 'acct_out') {
          var ac = card(t.bank, 'ACCT'); ac.debit = true; ac.isAccount = true; t.cardKey = ac.key; ac.txs.push(t);
          if (t.balance != null && t.time >= ac.availTime) { ac.available = t.balance; ac.availTime = t.time; }
        }
      }
      var o = state.overrides[t.id] || {};
      t.egp = o.egp != null ? o.egp : t.egpAuto;
      t.note = o.note || '';
      t.hidden = !!o.hidden;
    });
    Object.keys(state.cards).forEach(function (k) { var p = k.split('-'); card(p[0], p[1]); });

    statements.sort(function (a, b) { return a.time - b.time; }).forEach(function (s) {
      var c = card(s.bank, s.last4);
      (c.statements = c.statements || []).push(s);
      if (!c.statement || s.stmtDate >= c.statement.stmtDate) c.statement = s;
    });

    var outFromAcct = {};
    txs.forEach(function (t) { if (t.kind === 'card_payment' && t.fromAccount) (outFromAcct[t.bank] = outFromAcct[t.bank] || []).push(t); });
    // Card summaries
    Object.keys(cards).forEach(function (k) {
      var c = cards[k];
      if (c.debit) {
        c.debt = null; c.usedPct = null; c.dueStatus = 'debit'; c.daysLeft = null; c.dueRef = null;
        // Balance now = last balance the bank sent + money in − money out since then
        if (c.available != null) {
          var delta = 0, after = 0;
          c.txs.forEach(function (t) {
            if (t.time <= c.availTime || t.hidden) return;
            if (t.balance != null) return;
            if (t.kind === 'acct_in') { delta += t.egp; after++; }
            else if (t.kind === 'acct_out' || t.kind === 'purchase') { delta -= t.egp; after++; }
          });
          (outFromAcct[c.bank] || []).forEach(function (t) { if (t.time > c.availTime && t.balance == null) { delta -= t.egp; after++; } });
          c.bankBalance = c.available; c.bankBalanceTime = c.availTime;
          c.available = Math.round((c.available + delta) * 100) / 100; c.balanceAdjusted = after;
        }
        return;
      }
      // Limit: if not typed in, work it out from the messages.
      //  - right after a statement: available + statement total = limit
      //  - after a full payoff the "available" keeps coming back to the same level (the limit)
      if (!c.limit) {
        var votes = {}, yearAgo = now - 400 * DAY;
        var vote = function (v, w) { if (!(v > 0)) return; var r = Math.round(v / 100) * 100; votes[r] = (votes[r] || 0) + w; };
        var evs = c.txs.filter(function (t) { return t.available != null; });
        evs.forEach(function (t) { if (t.time > yearAgo) vote(t.available, 1); });
        (c.statements || []).forEach(function (st) {
          if (st.stmtDate < yearAgo) return;
          var before = evs.filter(function (t) { return t.time <= st.stmtDate + DAY; }).slice(-1)[0];
          if (before && st.stmtDate - before.time < 7 * DAY) vote(before.available + st.total, 2);
        });
        var keys = Object.keys(votes).map(Number).sort(function (a, b) { return b - a; });
        var best = keys.filter(function (k) { return votes[k] + (votes[k + 100] || 0) + (votes[k - 100] || 0) >= 3; })[0] || keys[0];
        if (best) {
          var k1000 = Math.round(best / 1000) * 1000;
          if (Math.abs(best - k1000) <= 150) best = k1000;
          c.limit = best; c.limitEstimated = true;
        }
      }
      c.debt = (c.limit && c.available != null) ? Math.max(0, Math.round((c.limit - c.available) * 100) / 100) : null;
      c.usedPct = (c.limit && c.debt != null) ? Math.min(100, c.debt / c.limit * 100) : null;
      var st = c.statement;
      if (st) {
        c.paidSinceStatement = c.txs.filter(function (t) { return t.kind === 'card_payment' && t.time >= st.stmtDate; })
          .reduce(function (a, t) { return a + t.egp; }, 0);
        c.spentSinceStatement = c.txs.filter(function (t) { return t.kind === 'purchase' && t.time >= st.stmtDate && !t.hidden; })
          .reduce(function (a, t) { return a + t.egp; }, 0);
        c.dueDate = st.due; c.dueTotal = st.total; c.dueMin = st.min;
        c.remainingDue = Math.max(0, st.total - c.paidSinceStatement);
        if (c.remainingDue <= 0.5) c.dueStatus = 'paid';
        else if (startOfDay(now) > st.due) c.dueStatus = 'overdue';
        else c.dueStatus = 'open';
        // after the due date is settled, show the next expected due date (same day next month)
        if ((c.dueStatus === 'paid' && startOfDay(now) > st.due)) { c.nextDue = addMonths(st.due, 1); c.nextDueEstimated = true; }
      } else if (c.dueDay) {
        var d = new Date(now); var due = new Date(d.getFullYear(), d.getMonth(), c.dueDay).getTime();
        if (due < startOfDay(now)) due = addMonths(due, 1);
        c.nextDue = due; c.nextDueEstimated = true; c.dueStatus = 'manual';
      }
      var dueRef = c.dueStatus === 'open' || c.dueStatus === 'overdue' ? c.dueDate : c.nextDue;
      c.daysLeft = dueRef ? Math.round((startOfDay(dueRef) - startOfDay(now)) / DAY) : null;
      c.dueRef = dueRef || null;

      // ---- Monthly bills: everything spent 1st..end of a month is due on the due day of the next month ----
      c.dueDayEff = c.dueDay || (st ? new Date(st.due).getDate() : 26);
      var byMonth = {};
      c.txs.forEach(function (t) {
        if (t.kind !== 'purchase' || t.hidden) return;
        var d = new Date(t.txDate || t.time), k = d.getFullYear() * 12 + d.getMonth();
        (byMonth[k] = byMonth[k] || { k: k, amount: 0, count: 0 }); byMonth[k].amount += t.egp; byMonth[k].count++;
      });
      var nowD = new Date(now), curK = nowD.getFullYear() * 12 + nowD.getMonth();
      if (!byMonth[curK]) byMonth[curK] = { k: curK, amount: 0, count: 0 };
      var bills = Object.keys(byMonth).map(Number).sort(function (a, b) { return a - b; }).map(function (k) {
        var b = byMonth[k], y = Math.floor(k / 12), m = k % 12;
        var lastDay = new Date(y, m + 2, 0).getDate();
        b.monthStart = new Date(y, m, 1).getTime();
        b.stmt = new Date(y, m + 1, 1).getTime();                                   // bill closes on the 1st of next month
        b.due = new Date(y, m + 1, Math.min(c.dueDayEff, lastDay)).getTime();       // pay by the due day of next month
        b.amount = Math.round(b.amount * 100) / 100; b.paid = 0; b.current = k === curK;
        return b;
      });
      // Anchor on the bank's latest statement SMS: it is the official amount for everything before it.
      var lastSt = c.statement;
      if (lastSt) {
        var cut = lastSt.stmtDate - 5 * DAY;
        bills = bills.filter(function (b) { return b.monthStart > cut; });
        var sm = new Date(lastSt.stmtDate - 5 * DAY);
        bills.unshift({ k: -1, monthStart: new Date(sm.getFullYear(), sm.getMonth(), 1).getTime(), stmt: lastSt.stmtDate, due: lastSt.due,
          amount: lastSt.total, min: lastSt.min, paid: 0, current: false, count: 0, fromStatement: true });
      } else {
        // no statement message: only the last 3 closed months are tracked (older ones are assumed settled)
        var keepFrom = new Date(nowD.getFullYear(), nowD.getMonth() - 3, 1).getTime();
        bills = bills.filter(function (b) { return b.monthStart >= keepFrom; });
      }
      // payments (and cashback) pay the oldest closed bill first; extra is kept for the next bill
      var firstStmt = lastSt ? lastSt.stmtDate - DAY : (bills.length ? bills[0].stmt : 0), pool = 0;
      var applyPool = function (upto) {
        bills.forEach(function (b) {
          if (b.stmt <= upto && pool > 0 && b.paid < b.amount) { var x = Math.min(b.amount - b.paid, pool); b.paid += x; pool -= x; }
        });
      };
      c.txs.filter(function (t) { return t.kind === 'card_payment' && !t.hidden; }).forEach(function (p) {
        if (p.time < firstStmt) return; // paid a bill from before the messages we have
        pool += p.egp; applyPool(p.time);
      });
      applyPool(now);
      bills.forEach(function (b) {
        if (b.current && pool > 0) { var x = Math.min(b.amount, pool); b.paid += x; pool -= x; }
        b.remaining = Math.max(0, Math.round((b.amount - b.paid) * 100) / 100);
        b.daysLeft = Math.round((startOfDay(b.due) - startOfDay(now)) / DAY);
        b.status = b.remaining < 1 ? 'paid' : b.current ? 'running' : (b.daysLeft < 0 ? 'overdue' : 'open');
      });
      c.credit = Math.round(pool * 100) / 100;
      // Match the bills to what the bank says you owe (limit − available): this covers payments,
      // fees and small charges that never sent an SMS.
      if (c.limit && c.available != null) {
        var owed = Math.max(0, c.limit - c.available);
        var lastAvail = c.availTime;
        c.txs.forEach(function (t) { if (t.time > lastAvail && t.kind === 'purchase' && !t.hidden && t.available == null) owed += t.egp; });
        var cur = bills.filter(function (b) { return b.current; })[0];
        var curOwed = cur ? Math.min(cur.amount, owed) : 0;
        if (cur) { cur.paid = cur.amount - curOwed; }
        var rest = owed - curOwed;
        var closed = bills.filter(function (b) { return !b.current; });
        var noise = c.limit * 0.02;   // small gaps come from the estimated limit or unannounced fees
        for (var bi = closed.length - 1; bi >= 0; bi--) {
          var bb = closed[bi];
          if (bi < closed.length - 1 && rest < noise) { bb.paid = bb.amount; continue; }
          var part = Math.min(bb.amount, rest);
          bb.paid = bb.amount - part; rest -= part;
        }
        if (rest > 1 && closed.length) { var nb = closed[closed.length - 1]; nb.extra = Math.round(rest * 100) / 100; nb.amount += rest; }
        else if (rest > 1 && cur) { cur.extra = Math.round(rest * 100) / 100; cur.amount += rest; }
        c.credit = owed < 1 ? Math.max(0, c.available - c.limit) : 0;
        c.reconciled = true;
        bills.forEach(function (b) {
          b.remaining = Math.max(0, Math.round((b.amount - b.paid) * 100) / 100);
          b.status = b.remaining < 1 ? 'paid' : b.current ? 'running' : (b.daysLeft < 0 ? 'overdue' : 'open');
        });
      }
      c.bills = bills;
      c.currentBill = bills.filter(function (b) { return b.current; })[0];
      c.openBills = bills.filter(function (b) { return b.status === 'open' || b.status === 'overdue'; });
      c.openBill = c.openBills[0] || null;
      if (c.openBill) {
        c.dueRef = c.openBill.due; c.daysLeft = c.openBill.daysLeft; c.dueStatus = c.openBill.status;
        c.billDueTotal = c.openBills.reduce(function (a, b) { return a + b.remaining; }, 0);
      } else if (c.currentBill) {
        c.dueRef = c.currentBill.due; c.daysLeft = c.currentBill.daysLeft; c.dueStatus = c.currentBill.remaining > 0 ? 'running' : 'paid';
      }
    });

    // ---- Shared people (partner / family): who a transaction belongs to ----
    var tools = moveTools(state);
    var people = state.people || [], pmap = {};
    people.forEach(function (p) { pmap[p.id] = p; });
    var byName = function (text) {
      var t = upper(text);
      if (!t) return null;
      return people.filter(function (p) { return (p.names || []).some(function (n) { return n && t.indexOf(upper(n)) >= 0; }); })[0] || null;
    };
    var byCard = function (k) { return k ? people.filter(function (p) { return (p.cards || []).indexOf(k) >= 0; })[0] || null : null; };
    var byApp = function (a) { a = upper(a); return a ? people.filter(function (p) { return (p.apps || []).some(function (x) { return upper(x) === a; }); })[0] || null : null; };
    var byRule = function (m) {
      return people.filter(function (p) { return (p.rules || []).some(function (r) { return r && m.indexOf(upper(r)) >= 0; }); })[0] || null;
    };
    txs.forEach(function (t) {
      var o = state.overrides[t.id] || {};
      t.person = null; t.purpose = null;
      if (t.kind === 'purchase') {
        var mm = upper(t.merchant);
        var tool = tools.filter(function (x) { return x.on && (x.match || []).some(function (r) { return r && mm.indexOf(upper(r)) >= 0; }); })[0] || null;
        t.isMove = o.move != null ? !!o.move : !!tool;
        if (t.isMove) {
          t.moveTool = tool ? tool.name : 'Money move';
          var pct = tool ? Number(tool.fee) || 0 : Number(state.moveFeePct) || 0;
          t.moveFee = Math.round((t.egp - t.egp / (1 + pct / 100)) * 100) / 100;
          t.moved = Math.round((t.egp - t.moveFee) * 100) / 100;
        }
        // who owns it: your choice on the charge > apps you gave them > their shop names; anything else is yours (cards are shared)
        // an app/subscription you assigned explicitly ("Whose subscription is this?") wins over cards and shop names, including "Me"
        var ao = (state.appOwner || {})[upper(t.app)];
        var rp = ao ? (ao === 'me' ? null : pmap[ao] || null) : (byApp(t.app) || byRule(mm));
        if (t.isMove) rp = null;   // money moves (Fawry, wallets) are yours unless you choose otherwise on the charge
        t.owner = o.owner || (rp ? rp.id : 'me');
        if (t.owner !== 'me' && !pmap[t.owner]) t.owner = 'me';
        t.autoOwner = !o.owner && t.owner !== 'me';
        if (t.owner !== 'me') t.person = t.owner;
        // one purchase split between you and a shared person: you keep the rest, their share goes on their balance
        t.split = null;
        var sp = o.split;
        if (sp && pmap[sp.person] && !t.isMove) {
          var share = sp.pct != null ? t.egp * Math.max(0, Math.min(100, +sp.pct)) / 100 : Math.max(0, Math.min(t.egp, +sp.amount || 0));
          share = Math.round(share * 100) / 100;
          if (share > 0 && share < t.egp) {
            t.split = { person: sp.person, egp: share, mine: Math.round((t.egp - share) * 100) / 100, pct: sp.pct != null ? +sp.pct : null };
            t.owner = 'me'; t.person = null; t.autoOwner = false;
          }
        }
      } else if (t.kind === 'acct_in' || t.kind === 'card_payment' || t.kind === 'acct_out') {
        var pp = o.person === 'none' ? null : (o.person ? pmap[o.person] : byName(t.party));
        if (pp) { t.person = pp.id; t.purpose = o.purpose || (t.kind === 'acct_out' ? 'review' : 'paid'); }
      }
      if (t.person) {
        var per = pmap[t.person], from = parseYmd(per.from);
        if (from && t.time < from) t.beforeFrom = true;
        // many people repay a month's charges during the next month: their payments in the first month settle older charges
        if (from && per.payLag && (t.kind === 'acct_in' || t.kind === 'card_payment') && t.time < addMonths(from, 1)) t.beforeFrom = true;
      }
    });

    // ---- Gam'eya (rotating savings group): yours, or run through you for a shared person ----
    // g = {id, name, amount (monthly installment), months, start:'yyyy-mm', dueDay, turns:[1-based month numbers you/they get paid],
    //      owner:'me'|personId, payTo:'name on your transfers', ticks:{'yyyy-mm':{paid:bool, got:bool}}}
    var nowT = Date.now();
    var gameyas = (state.gameyas || []).map(function (g) {
      var st = /^(\d{4})-(\d{2})/.exec(g.start || ''), n = Math.max(1, +g.months || 10), amt = +g.amount || 0;
      if (!st) return null;
      var turns = (g.turns || []).map(Number).filter(function (x) { return x >= 1 && x <= n; });
      var payout = turns.length ? amt * n / turns.length : 0;
      var payRe = g.payTo ? new RegExp(String(g.payTo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
      var sched = [], ticks = g.ticks || {};
      for (var i = 0; i < n; i++) {
        var d = new Date(+st[1], +st[2] - 1 + i, Math.min(+g.dueDay || 1, 28));
        var ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        var tk = ticks[ym] || {}, auto = null;
        if (payRe && tk.paid == null) {
          var ms = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), me = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
          auto = txs.filter(function (t) { return t.kind === 'acct_out' && !t.hidden && t.time >= ms && t.time < me && payRe.test(t.party || '') && t.egp >= amt * 0.95; })[0] || null;
        }
        var isTurn = turns.indexOf(i + 1) >= 0;
        // on a payout month the member doesn't pay: that month's installment is taken out of the payout (unless switched off)
        var covered = isTurn && g.netTurn !== false;
        sched.push({ i: i + 1, ym: ym, time: d.getTime(), due: covered ? 0 : amt, past: d.getTime() <= nowT, paid: covered ? true : tk.paid != null ? !!tk.paid : !!auto, auto: auto, turn: isTurn, covered: covered, payout: isTurn ? payout : 0, handed: isTurn ? (covered ? payout - amt : payout) : 0, got: !!tk.got });
      }
      var paidSum = sched.filter(function (x) { return x.paid && !x.covered; }).length * amt;
      var dueSum = sched.filter(function (x) { return x.past && !x.covered; }).length * amt;
      var gotSum = sched.filter(function (x) { return x.turn && x.got; }).reduce(function (a, x) { return a + (x.handed || x.payout); }, 0);
      var next = sched.filter(function (x) { return !x.past || (!x.paid); })[0] || null;
      var nextTurn = sched.filter(function (x) { return x.turn && !x.got; })[0] || null;
      return { g: g, id: g.id, name: g.name || "Gam'eya", owner: g.owner || 'me', amount: amt, months: n, total: amt * n, payout: payout, sched: sched,
        paidSum: paidSum, dueSum: dueSum, gotSum: gotSum, behind: Math.max(0, dueSum - paidSum), next: next, nextTurn: nextTurn, done: sched.every(function (x) { return x.past; }), netted: 0, payoutTxs: [] };
    }).filter(Boolean);
    // a payout you hand to a shared person (their turn): find your transfer to them around that month —
    // the full payout, or the payout minus that month's installment (they keep it instead of paying it)
    gameyas.forEach(function (G) {
      if (G.owner === 'me' || !pmap[G.owner]) return;
      var near = function (v, target) { return target > 0 && Math.abs(v - target) <= Math.max(50, target * 0.03); };
      G.sched.forEach(function (x) {
        if (!x.turn) return;
        var cand = txs.filter(function (t) {
          var o = state.overrides[t.id] || {};
          return t.kind === 'acct_out' && !t.hidden && t.person === G.owner && !t.gamPayout && (!o.purpose || o.purpose === 'payout') &&
            Math.abs(t.time - x.time) <= 35 * DAY && (near(t.egp, x.payout) || near(t.egp, x.payout - G.amount));
        }).sort(function (p1, p2) { return Math.abs(p1.time - x.time) - Math.abs(p2.time - x.time); })[0];
        if (!cand) return;
        cand.purpose = 'payout'; cand.gamPayout = G.id; G.payoutTxs.push(cand);
        if ((G.g.ticks || {})[x.ym] == null || (G.g.ticks[x.ym] || {}).got == null) x.got = true;
        // paying the full pot while the installment is "covered" means they did pay that month's installment separately: nothing to net
        if (!x.covered && near(cand.egp, x.payout - G.amount) && !near(cand.egp, x.payout)) { x.netted = G.amount; G.netted += G.amount; }
      });
      G.gotSum = G.sched.filter(function (x) { return x.turn && x.got; }).reduce(function (a, x) { return a + (x.handed || x.payout); }, 0);
      G.nextTurn = G.sched.filter(function (x) { return x.turn && !x.got; })[0] || null;
    });
    // manual "Gam'eya payout" label on a transfer
    txs.forEach(function (t) { if (t.kind === 'acct_out' && t.person && t.purpose === 'payout' && !t.gamPayout) t.gamPayout = 'manual'; });


    // ---- Ledger per person ----
    var ledgers = people.map(function (p) {
      return { person: p, id: p.id, charges: [], payments: [], sent: [], manual: [], chargesTotal: 0, paid: 0, lent: 0, review: 0 };
    });
    var lmap = {};
    ledgers.forEach(function (l) { lmap[l.id] = l; });
    txs.forEach(function (t) {
      if (t.split && !t.hidden) {
        var ls = lmap[t.split.person], fs = ls && parseYmd(ls.person.from);
        if (ls && !(fs && t.time < fs)) { var part = Object.create(t); part.egp = t.split.egp; part.isSplitPart = true; ls.charges.push(part); ls.chargesTotal += part.egp; }
      }
      if (!t.person || t.hidden || t.beforeFrom) return;
      var l = lmap[t.person]; if (!l) return;
      if (t.kind === 'purchase') { l.charges.push(t); l.chargesTotal += t.egp; return; }
      if (t.kind === 'acct_out') {
        l.sent.push(t);
        if (t.purpose === 'lent') l.lent += t.egp;
        if (t.purpose === 'review') l.review++;
        return;
      }
      l.payments.push(t);
      if (t.purpose === 'paid' || t.purpose === 'card') l.paid += t.egp;
    });
    (state.manual || []).forEach(function (m) {
      var l = lmap[m.person]; if (!l) return;
      var from = parseYmd(l.person.from);
      if (from && parseYmd(m.date) < from) return;
      l.manual.push(m);
      if (m.kind === 'charge' || m.kind === 'adjust') l.chargesTotal += m.amount;   // adjust: balance you set by hand (can be negative)
      else if (m.kind === 'lent') l.lent += m.amount;
      else if (m.kind === 'payment') l.paid += m.amount;
    });
    // a gam'eya you run for a shared person: each installment due is something they owe you
    gameyas.forEach(function (G) {
      var l = lmap[G.owner]; if (!l) return;
      l.gam = (l.gam || []).concat([G]);
      var from = parseYmd(l.person.from);
      var due = G.sched.filter(function (x) { return x.past && !x.covered && (!from || x.time >= from); }).length * G.amount;
      l.gamDue = (l.gamDue || 0) + due;
      l.chargesTotal += due;
      // installments they kept out of their payout count as paid
      var net = G.sched.filter(function (x) { return x.netted && (!from || x.time >= from); }).length * G.amount;
      l.netted = (l.netted || 0) + net; l.paid += net;
    });

    // ---- Installment plans on your card (banks often send no SMS for each installment) ----
    var plans = (state.plans || []).map(function (pl) {
      var st = /^(\d{4})-(\d{2})/.exec(pl.start || ''), n = Math.max(1, +pl.months || 1), amt = +pl.amount || 0;
      if (!st) return null;
      var sched = [];
      for (var i = 0; i < n; i++) { var d = new Date(+st[1], +st[2] - 1 + i, Math.min(+pl.dueDay || 1, 28)); sched.push({ i: i + 1, time: d.getTime(), ym: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), past: d.getTime() <= nowT }); }
      var done = sched.filter(function (x) { return x.past; }).length;
      return { p: pl, id: pl.id, owner: pl.owner || 'me', name: pl.name || 'Installment', amount: amt, months: n, sched: sched, done: done, left: (n - done) * amt, finished: done >= n, next: sched.filter(function (x) { return !x.past; })[0] || null };
    }).filter(Boolean);
    plans.forEach(function (P) {
      var l = lmap[P.owner]; if (!l) return;
      var from = parseYmd(l.person.from);
      var due = P.sched.filter(function (x) { return x.past && (!from || x.time >= from); }).length * P.amount;
      l.plans = (l.plans || []).concat([P]); l.planDue = (l.planDue || 0) + due; l.chargesTotal += due;
    });

    ledgers.forEach(function (l) {
      l.balance = Math.round((Number(l.person.opening || 0) + l.chargesTotal + l.lent - l.paid) * 100) / 100;
      var last = l.payments.slice().sort(function (a, b) { return b.time - a.time; })[0];
      l.lastPayment = last || null;
    });
    var sharedTotal = ledgers.reduce(function (a, l) { return a + l.balance; }, 0);

    // Spending by app + subscriptions
    var apps = {};
    var moves = [];
    txs.forEach(function (t) {
      if (t.kind !== 'purchase' || t.hidden) return;
      if (t.isMove) { moves.push(t); return; }
      (apps[t.app] = apps[t.app] || []).push(t);
      t.subKey = t.app + '|' + t.cur + ' ' + t.amount.toFixed(2);
    });
    // ---- Subscription detection (re-done against real history) ----
    // Charges of one app on about the same day each month (or each year) are one subscription, even when the price changes.
    var SUBBRANDS = /apple|google|chatgpt|openai|claude|anthropic|cursor|netflix|spotify|anghami|shahid|osn|youtube|disney|watch ?it|^ea$|electronic arts|playstation|xbox|github|notion|canva|adobe|linkedin|microsoft|icloud|dropbox|duolingo|prime|deezer|starz|tod\b|coursera|midjourney|perplexity|gemini|copilot/i;
    var subs = [];
    var dayDiff = function (a, b) { var d = Math.abs(a - b); return Math.min(d, 31 - d); };
    Object.keys(apps).forEach(function (app) {
      var list = apps[app].slice().sort(function (a, b) { return a.time - b.time; });
      var known = SUBBRANDS.test(app);
      var forced = {};
      list.forEach(function (t) { var m = state.subs[t.subKey]; if (m) forced[t.subKey] = m; });
      // cluster charges by day of month (and by amount for apps that are not known subscription services)
      var clusters = [];
      list.forEach(function (t) {
        if (forced[t.subKey] === 'none') return;
        var dom = new Date(t.txDate || t.time).getDate();
        var c = clusters.filter(function (c) {
          var lastT = c.list[c.list.length - 1];
          if (t.time - lastT.time < 15 * DAY && !forced[t.subKey]) return false;   // two charges the same fortnight: not one monthly plan
          return dayDiff(dom, c.dom) <= 4 && (known || forced[t.subKey] || (t.cur === lastT.cur && Math.abs(t.amount - lastT.amount) <= lastT.amount * 0.01));
        })[0];
        if (c) { c.list.push(t); c.dom = dom; } else clusters.push({ dom: dom, list: [t] });
      });
      clusters.forEach(function (c) {
        var L = c.list, gaps = [];
        for (var i = 1; i < L.length; i++) gaps.push((L[i].time - L[i - 1].time) / DAY);
        var med = gaps.slice().sort(function (a, b) { return a - b; })[Math.floor(gaps.length / 2)];
        var forcedP = null;
        L.forEach(function (t) { if (forced[t.subKey] && forced[t.subKey] !== 'none') forcedP = forced[t.subKey]; });
        var period = forcedP;
        if (!period && gaps.length) {
          if (med >= 26 && med <= 35 && L.length >= (known ? 2 : 3)) period = 'monthly';
          else if (med >= 340 && med <= 390 && (known || L.length >= 2)) period = 'yearly';
          else if (med >= 85 && med <= 98 && L.length >= 3 && known) period = 'quarterly';
        }
        if (!period) return;
        var last = L[L.length - 1], pd = PERIODS[period];
        var step = function (t) { return period === 'monthly' ? addMonths(t, 1) : period === 'yearly' ? addMonths(t, 12) : period === 'quarterly' ? addMonths(t, 3) : t + 7 * DAY; };
        var next = step(startOfDay(last.time));
        var active = (now - last.time) <= (pd + Math.min(45, pd * 0.5)) * DAY;
        while (next < startOfDay(now)) next = step(next);
        L.forEach(function (t) { t.isSub = true; t.subPeriod = period; t.subId = app + '#' + c.dom + period; });
        var paidTotal = L.reduce(function (a2, t) { return a2 + t.egp; }, 0);
        subs.push({ key: last.subKey, id: app + '#' + c.dom + period, app: app, period: period, auto: !forcedP, last: last, first: L[0], count: L.length,
          amount: last.amount, cur: last.cur, egp: last.egp, perMonth: active ? last.egp * PERIODS.monthly / pd : 0, perYear: active ? last.egp * PERIODS.yearly / pd : 0,
          next: next, active: active, owner: last.owner, card: last.cardKey, paidTotal: paidTotal, txs: L,
          priceChanged: L.some(function (t) { return t.amount !== last.amount; }) });
      });
    });
    // several active plans of the same app: tell them apart by price
    subs.forEach(function (x) {
      var same = subs.filter(function (y) { return y.app === x.app && y.active === x.active; });
      x.label = same.length > 1 ? x.app + ' ' + fmtNum(x.amount) + (x.cur !== 'EGP' ? ' ' + x.cur : '') : x.app;
    });
    subs.sort(function (a, b) { return (b.active - a.active) || (a.active ? a.next - b.next : b.last.time - a.last.time); });

    // ---- Possible duplicates: one charge reported twice a few minutes apart ----
    var dupOk = state.dupOk || {}, dups = [], DUPWIN = 10 * 60000;
    for (var di = 0; di < txs.length; di++) {
      var da = txs[di]; if (da.hidden) continue;
      for (var dj = di + 1; dj < txs.length && txs[dj].time - da.time <= DUPWIN; dj++) {
        var db = txs[dj];
        if (db.hidden || db.kind !== da.kind || (db.cardKey || db.bank) !== (da.cardKey || da.bank) || db.cur !== da.cur || Math.abs(db.amount - da.amount) > 0.005) continue;
        if (upper(db.merchant || db.party) !== upper(da.merchant || da.party)) continue;
        var va = da.available != null ? da.available : da.balance, vb = db.available != null ? db.available : db.balance;
        if (va != null && vb != null && Math.abs(va - vb) > 0.5) continue;   // the limit or balance moved twice: two real charges
        var dk = da.id + '|' + db.id; if (dupOk[dk]) continue;
        dups.push({ key: dk, a: da, b: db, sameText: String(da.raw).replace(/\s+/g, ' ').trim() === String(db.raw).replace(/\s+/g, ' ').trim() });
      }
    }

    // Totals
    var cardList = Object.keys(cards).map(function (k) { return cards[k]; })
      .sort(function (a, b) { return a.bank === b.bank ? a.last4.localeCompare(b.last4) : a.bank.localeCompare(b.bank); });
    // how many messages each card had and when the last one came; a card that went quiet may mean the bank changed its wording
    var quietOk = state.quietOk || {};
    cardList.forEach(function (c) {
      var times = c.txs.map(function (t) { return t.time; }).concat((c.statements || []).map(function (st) { return st.time; }));
      c.msgCount = times.length;
      c.lastMsg = times.reduce(function (a, x) { return x > a ? x : a; }, 0);
      c.silentDays = c.lastMsg ? Math.round((startOfDay(now) - startOfDay(c.lastMsg)) / DAY) : null;
      c.silent = c.bank !== 'INSTAPAY' && c.msgCount >= 3 && c.silentDays >= 21 && c.silentDays <= 180 && !(quietOk[c.key] >= c.lastMsg);
    });
    var totals = {
      debt: cardList.reduce(function (a, c) { return a + (c.debt || 0); }, 0),
      knownLimits: cardList.every(function (c) { return c.debit || c.limit; }),
      nextDue: cardList.filter(function (c) { return c.dueRef && c.dueStatus !== 'paid'; }).sort(function (a, b) { return a.dueRef - b.dueRef; })[0] || null
    };

    // ---- Money trail: where did moved money go? ----
    // Cash-outs close together (Fawry, wallets…) form one session; then follow the cash: deposits to a card
    // (e.g. BM HUB cash machines), ATM / branch cash deposits, wallet top-ups to your account, within 3 days.
    var trail = [];
    if (state.trackTrail !== false) {
      var mvs = txs.filter(function (t) { return t.isMove && !t.hidden; }).sort(function (a, b) { return a.time - b.time; });
      mvs.forEach(function (t) {
        var last = trail[trail.length - 1];
        if (last && t.time - last.end <= 3 * 3600000) { last.moves.push(t); last.end = t.time; }
        else trail.push({ id: t.id, start: t.time, end: t.time, moves: [t] });
      });
      var used = {}, links = state.moveLinks || {};
      Object.keys(links).forEach(function (k) { (links[k] || []).forEach(function (id) { used[id] = k; }); });
      var salaryRe = new RegExp((state.incomeNames || []).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') || '^$', 'i');
      var cashLike = function (t) {
        if (t.hidden || t.person || t.refund) return false;
        if (t.kind === 'acct_in') return /(\bATM\b|CASH|DEPOSIT|ايداع|إيداع|نقد|BRANCH|فرع|FAWRY|فوري|WALLET|محفظة|VODAFONE|ETISALAT|ORANGE|WE PAY)/i.test(t.party || '') && !salaryRe.test(t.party || '');
        if (t.kind === 'card_payment') return !/(FROM YOUR .*ACCOUNT|حسابك|REFUND|CASHBACK)/i.test(t.party || '');
        return false;
      };
      var byId = {}; txs.forEach(function (t) { byId[t.id] = t; });
      trail.forEach(function (S) {
        S.total = S.moves.reduce(function (a, t) { return a + t.egp; }, 0);
        S.fee = S.moves.reduce(function (a, t) { return a + (t.moveFee || 0); }, 0);
        S.net = S.total - S.fee;
        S.tools = S.moves.map(function (t) { return t.moveTool; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        S.from = S.moves.map(function (t) { return t.cardKey; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        S.left = S.net; S.dest = [];
        if (links[S.id]) { S.manual = true; links[S.id].forEach(function (id) { var t = byId[id]; if (t) { S.dest.push({ t: t, amount: t.egp }); S.left -= t.egp; } }); }
      });
      // follow the cash first-in-first-out: a deposit takes from the oldest open cash-out made within the 3 days before it
      // (cash from several sessions is often deposited together, and one session can be split over several deposits)
      var deps = txs.filter(function (t) { return !used[t.id] && cashLike(t); }).sort(function (a, b) { return a.time - b.time; });
      var chrono = trail.filter(function (S) { return !S.manual; });
      deps.forEach(function (t) {
        var need = t.egp;
        chrono.forEach(function (S) {
          if (need <= 0.5 || S.left <= 0.5) return;
          if (t.time < S.start - 1800000 || t.time - S.end > 72 * 3600000) return;
          var take = Math.min(need, S.left);
          S.dest.push({ t: t, amount: take, part: take < t.egp - 0.5 }); S.left -= take; need -= take;
        });
      });
      trail.forEach(function (S) {
        S.dest.forEach(function (d) { d.t.trailOf = S.id; });
        S.landed = S.dest.reduce(function (a, d) { return a + d.amount; }, 0);
        S.untraced = Math.max(0, Math.round((S.net - S.landed) * 100) / 100);
        S.moves.forEach(function (t) { t.trail = S; });
      });
      trail.reverse();
    }

    return { trail: trail, txs: txs.slice().reverse(), apps: apps, subs: subs, moves: moves, cards: cardList, cardMap: cards, people: ledgers, peopleMap: lmap, gameyas: gameyas, plans: plans, sharedTotal: sharedTotal, unknown: unknown, declined: declined, totals: totals, dups: dups };
  }

  var api = { upper: upper, BANK_NAMES: BANK_NAMES, parseEgypt: parseEgypt, moveTools: moveTools, MOVE_TOOLS: MOVE_TOOLS, parseCustom: parseCustom, appName: appName, parseSms: parseSms, compute: compute, defaultState: defaultState, mergeState: mergeState, hash: hash, parseYmd: parseYmd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CT = api;
})(this);
