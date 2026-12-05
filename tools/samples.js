// Made-up demo messages in real Egyptian bank formats (no real person's data). Used for the browser demo and tests.
var D = function (s) { var p = s.split(/[ /:]/).map(Number); return new Date(p[2], p[1] - 1, p[0], p[3] || 12, p[4] || 0).getTime(); };
var now = new Date(); var M = now.getMonth() + 1, Y = now.getFullYear();
var pm = function (back) { var d = new Date(Y, M - 1 - back, 1); return { m: String(d.getMonth() + 1).padStart(2, '0'), y: d.getFullYear() }; };
var a = pm(3), b = pm(2), c = pm(1);
var d = function (day, mo, hh) { return day + '/' + mo.m + '/' + mo.y + ' ' + (hh || '12:00'); };
var dd = function (day, mo) { return String(day).padStart(2, '0') + '/' + mo.m + '/' + mo.y; };
var dash = function (day, mo) { return String(day).padStart(2, '0') + '-' + mo.m + '-' + mo.y; };
var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
var tt = function (day, mo) { return String(day).padStart(2, '0') + MON[+mo.m - 1] + String(mo.y).slice(2); };
var SAMPLES = [];
var add = function (when, body) { SAMPLES.push({ address: 'demo', date: D(when), body: body }); };
[a, b, c].forEach(function (mo, i) {
  var lim = 120000 - i * 900;
  add(d(3, mo, '09:10'), 'Your Credit Card ending with *** 1234 has been used for EGP 49.99 on ' + dd(3, mo) + ' at APPLE.COM/BILL. Your available limit is EGP ' + (lim - 50).toFixed(2));
  add(d(5, mo, '20:15'), 'Your Credit Card ending with *** 1234 has been used for EGP ' + (640 + i * 35).toFixed(2) + ' on ' + dd(5, mo) + ' at TALABAT. Your available limit is EGP ' + (lim - 690).toFixed(2));
  add(d(9, mo, '10:00'), 'Your Credit Card ending with *** 1234 has been used for USD 20.00 on ' + dd(9, mo) + ' at OPENAI *CHATGPT SUBSCR. Your available limit is EGP ' + (lim - 1690).toFixed(2));
  add(d(12, mo, '18:30'), 'Thank you for using BM credit card*****5678 now debited by EGP' + (1250 + i * 110) + ' at CARREFOUR on ' + dd(12, mo) + ', available now EGP' + (48750 - i * 300).toFixed(2) + ',available inter.limit EGP 20000.00For more call 19888');
  add(d(14, mo, '21:00'), 'Your Credit Card ending with *** 1234 has been used for EGP ' + (380 - i * 40).toFixed(2) + ' on ' + dd(14, mo) + ' at UBER. Your available limit is EGP ' + (lim - 2070).toFixed(2));
  add(d(15, mo, '13:00'), 'Your Credit Card ending with *** 1234 has been used for EGP ' + (2200 + i * 150).toFixed(2) + ' on ' + dd(15, mo) + ' at ZARA EGYPT. Your available limit is EGP ' + (lim - 4270).toFixed(2));
  add(d(19, mo, '11:00'), 'Thank you for using BM credit card*****5678 now debited by EGP339 at EA *ELECTRONIC ARTS on ' + dd(19, mo) + ', available now EGP' + (48411 - i * 300).toFixed(2) + ',available inter.limit EGP 19661.00For more call 19888');
  add(d(22, mo, '08:00'), 'From HSBC: ' + tt(22, mo) + ' TT Payment to 012-345***-001 EGP 45,000.00+ Your available balance is EGP ' + (52000 + i * 1000).toLocaleString('en-US', { minimumFractionDigits: 2 }));
  add(d(23, mo, '19:00'), 'Your HSBC Account ********9001 was debited with IPN outward transfer for EGP 8,005.00 on ' + dash(23, mo) + ' 19:00 to LANDLORD RENT with reference ab12cd34. For further details, please contact HSBC call centre');
  add(d(25, mo, '10:00'), 'Your HSBC Account ********9001 was credited with IPN inward transfer for EGP 2,000.00 on ' + dash(25, mo) + ' 10:00 from SARA AHMED MOHAMED with reference ef56ab78. For further details, please contact HSBC call centre');
  add(d(26, mo, '09:00'), 'Your HSBC Card *********1234 was credited with IPN inward transfer for EGP 4500.00 on ' + dash(26, mo) + ' 09:00 from YOUR NAME HERE with reference 11aa22bb. For further details, please contact HSBC Call Centre');
});
add(d(2, b, '15:00'), 'HSBC Credit Card ending *** 1234 Statement Date 01/' + b.m + '/' + b.y + '. Total Amt Due EGP 4,210.50, Due Date 26/' + b.m + '/' + b.y + '. Min. Amt Due EGP 210.52. Please ignore if paid.');
add(d(7, c, '16:00'), 'Your Credit Card ending with *** 1234 has been used for EGP 4040.00 on ' + dd(7, c) + ' at MY FAWRY. Your available limit is EGP 112000.00');
// the cash from that Fawry cash-out, deposited at an ATM into the bank account the next day
add(d(8, c, '11:30'), 'From HSBC: ' + tt(8, c) + ' ATM Cash Deposit to 012-345***-001 EGP 3,000.00+ Your available balance is EGP 61,500.00');
add(d(10, c, '12:00'), 'Your HSBC Account ********9001 was debited with IPN outward transfer for EGP 1,500.00 on ' + dash(10, c) + ' 12:00 to OMAR AHMED with reference 9f8e7d6c. For further details, please contact HSBC call centre');
if (typeof module !== 'undefined') module.exports = SAMPLES;
