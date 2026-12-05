// Example messages (made-up names, numbers and amounts) in the formats Egyptian banks use.
const CT = require('../assets/logic.js');
const T = [
 ['NBE', 'تم خصم 100.50 جم من بطاقة الائتمان رقم 1111 عند KASHIER PAY يوم 09-10 الساعة 10:11 المتاح 9000.00 جم للمزيد اتصل ب 19623.', 'purchase 1111 100.5 KASHIER PAY av9000 credit'],
 ['NBE', 'تم خصم 200 EGP من بطاقة الخصم المباشر رقم2222 عندNBE ATM546 يوم03/09/26 الساعة21:13 المتاح800.00EGP للمزيد اتصل ب 19623', 'acct_out ATM 200 bal800'],
 ['NBE', 'تم خصم 300 جم من بطاقة الائتمان رقم 3333 عند METRO MARKET يوم 08-31 الساعة 21:20 المتاح 7000.00 جم', 'purchase 3333 METRO MARKET'],
 ['NBE', 'تم إضافة تحويل لحظي لحسابكم رقم 4444 بمبلغ 400.00 جم من هاني سمير رقم مرجعي 123456789012 يوم 09-10 الساعة 20:11 للمزيد اتصل بـ 19623', 'acct_in 400 هاني سمير'],
 ['CIB', 'Your credit card ending with#8016 was charged for EGP 118.00 at SPINNEYS on 24/11/25  at 18:27. Card available limit is EGP  10000.21. For more details, please visit https://cib.eg/mb', 'purchase 8016 118 SPINNEYS av10000.21'],
 ['CIB', 'Your credit card ending with#5678 was charged for USD 99.99 at AMAZON on 05/01/26  at 09:15. Card available limit is EGP  15000.50.', 'purchase USD 99.99 AMAZON'],
 ['CIB', 'The transaction on your credit card#9876  from NETFLIX  with USD 15.99 on 20/11/25  at 12:00 has been refunded. Please try again. Thank you', 'card_payment refund NETFLIX'],
 ['CIB', 'Your CIB OTP is 123456. Do not share this code with anyone.', 'ignore'],
 ['CIB', 'يرجى العلم أنه تم خصم مبلغ EGP 2500.00 من حساب ********1234 عبر شبكة المدفوعات اللحظية (IPN) من خلال خدمات الإنترنت البنكية بتاريخ 05-01-2026 14:30 إلى AHMED ALI برقم مرجعي FT26005ABCD1 للمزيد، يرجي الاتصال بـ 19666.', 'acct_out 2500 AHMED ALI'],
 ['CIB', 'يرجى العلم انه تم تنفيذ تحويل لحظي بمبلغ 1500.00 جم إلى حسابك المنتهي بـ ********5678 من MONA SAMIR برقم مرجعي a1b2c3d4 بتاريخ 05-01-2026 18:21 للمزيد، برجاء الاتصال بـ 19666', 'acct_in 1500 MONA SAMIR'],
 ['CIB', 'يرجى العلم انه تم تنفيذ تحويل لحظي بمبلغ 3000.00 جم من حسابك المنتهي بـ ********1234 برقم مرجعي b2c3d4e5 بتاريخ 06-01-2026 21:30 للمزيد، برجاء الاتصال بـ 19666', 'acct_out 3000'],
 ['CIB', 'يرجى العلم انه تم تنفيذ عملية شراء لحظي من حسابك المنتهي بـ ********1234 بمبلغ 50.00 جم من Mobile Recharge برقم مرجعي c3d4e5f6 بتاريخ 07-01-2026 19:11 الرصيد المتاح 12500.75 جم للمزيد، برجاء الاتصال بـ 19666.', 'acct_out 50 Mobile Recharge bal12500.75'],
 ['CIB', 'لقد تم رد EGP450.00 على بطاقتكم الائتمانية المنتهية بـ# 4321 من Amazon Marketpl>  . يرجى ملاحظة أن هذا المبلغ سيتم إضافته إلى رصيد بطاقتك', 'card_payment refund 450'],
 ['CIB', 'تم سحب مبلغ  EGP 2000.00  من بطاقة الخصم المباشر المنتهية بـ **8765 من CIB NASR CITY BR في 08/01/26 20:49 ، الرصيد المتاح EGP 10500.50', 'acct_out ATM 2000 bal10500.5'],
 ['CIB', 'لم يتم خصم مبلغ EGP 100.00 من حساب ********1234 عبر شبكة المدفوعات اللحظية (IPN)', 'ignore'],
 ['CIB', 'لقد تم رفض المعاملة من AMAN ELECTRONIC على بطاقتكم الائتمانية المنتهية ب4321 بقيمة 250.00 EGP نظراً لوجود خطأ', 'declined'],
 ['CIB', 'CIB: Enjoy 10% cashback on all purchases this weekend! Terms and conditions apply.', 'ignore'],
 ['MASHREQ', 'Your Card ending with 1234 has been used at MY FAWRY for EGP 1,250.75', 'purchase 1234 MY FAWRY 1250.75'],
 ['MASHREQ', 'لقد استقبلت تحويل لحظي على  5678 بمبلغ 2,500.00 جم عبر IPN من AHMED ALI يوم  01-11-2026 الساعة  10:41 رقم المعاملة a1b2c3d4', 'acct_in 2500 AHMED ALI'],
 ['MASHREQ', 'قمت بتحويل لحظي من 5678  بمبلغ 750.50 جم عبر IPN يوم  22-06-2026 الساعة 20:36 رقم المعاملة 9f8e7d6c', 'acct_out 750.5'],
 ['MASHREQ', 'تم خصم مبلغ EGP 3000 من حسابك # ******123456. لمزيد من التفاصيل، يرجى تسجيل الدخول على تطبيق Mashreq Egypt', 'acct_out 3000'],
 ['MASHREQ', 'تمت إضافة مبلغ EGP 4500 إلى حسابك # ******123456. لمزيد من التفاصيل', 'acct_in 4500'],
 ['QNB', 'Your QNB debit card ending 4455 was used for EGP 320.00 at TALABAT on 12/11/2026. Available balance EGP 15,200.00', 'purchase debit 4455 TALABAT'],
 ['AAIB', 'Your account ****7788 has been credited with EGP 25,000.00 on 01/12/2026. Available balance EGP 40,000.00', 'acct_in 25000'],
 ['VF-Cash', 'تم استلام مبلغ 500 جنيه من رقم 01000000000', 'null (wallet, not a bank)'],
 ['01012345678', 'تم خصم 50 جم من بطاقة', 'null'],
 ['HSBC', 'Your Credit Card ending with *** 1234 has been used for EGP 4040.00 on 02/12/2026 at MY FAWRY. Your available limit is EGP 27146.79', 'HSBC purchase (unchanged)'],
];
// Run: node tools/test-banks.js   — each line: what was read  ⇐  what we expect
let bad = 0;
T.forEach(([a, m, want]) => {
  const r = CT.parseSms(m, a);
  const got = r ? [r.kind, r.bank, r.last4 || '', r.cur, r.amount, JSON.stringify(r.merchant || r.party || ''), r.available != null ? 'av' + r.available : '', r.balance != null ? 'bal' + r.balance : '', r.debit ? 'debit' : ''].join(' ') : 'null';
  const kind = want.split(' ')[0];
  const ok = kind === 'HSBC' ? r && r.bank === 'HSBC' : kind === 'null' ? !r : r && r.kind === kind;
  if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FAIL ') + got.padEnd(68), ' ⇐ ', want);
});
if (bad) { console.log(bad + ' failed'); process.exit(1); } else console.log('all ' + T.length + ' passed');
