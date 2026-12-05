// Replays an export file through the parser: node tools/replay.js export.txt
const fs = require('fs'), CT = require('../assets/logic.js');
const L = fs.readFileSync(process.argv[2] || process.env.EXPORT, 'utf8').split('\n');
const msgs = [];
let settings = null;
for (let i = 0; i < L.length; i++) {
  if (L[i].startsWith('Settings: ')) settings = JSON.parse(L[i].slice(10));
  if (/^#\d+ \| /.test(L[i])) {
    const p = L[i].split(' | ');
    const [d, t] = p[1].split(' '); const [Y, M, D] = d.split('-').map(Number); const [h, m] = t.split(':').map(Number);
    msgs.push({ address: p[2], body: L[i + 1], date: new Date(Y, M - 1, D, h, m).getTime() });
  }
}
module.exports = { msgs, settings };
if (require.main === module) {
  const st = CT.mergeState(Object.assign(CT.defaultState(), settings || {}));
  const bankish = msgs.filter(m => CT.parseSms(m.body));
  const kinds = {};
  bankish.forEach(m => { const p = CT.parseSms(m.body); const k = p.kind + ' ' + (p.bank || ''); kinds[k] = (kinds[k] || 0) + 1; });
  console.log(kinds);
  const r = CT.compute(st, bankish, new Date(2026, 11, 5, 4).getTime());
  r.cards.forEach(c => {
    console.log(c.key, c.debit ? 'DEBIT' : '', 'avail', c.available, 'limit', c.limit, 'debt', c.debt, 'credit', c.credit);
    (c.bills || []).slice(-6).forEach(b => console.log('   ', (new Date(b.monthStart).getFullYear()+'-'+(new Date(b.monthStart).getMonth()+1)+(b.fromStatement?' STMT':'')), 'spent', b.amount.toFixed(0), 'paid', b.paid.toFixed(0), 'left', b.remaining.toFixed(0), b.status));
    if (c.openBills && c.openBills.length) console.log('   OPEN:', c.openBills.map(b => (new Date(b.monthStart).getFullYear()+'-'+(new Date(b.monthStart).getMonth()+1)+(b.fromStatement?' STMT':'')) + ':' + b.remaining.toFixed(0)).join(' '));
  });
  console.log('unknown', r.unknown.length); r.unknown.slice(0, 15).forEach(u => console.log('  ?', u.raw.slice(0, 160)));
}
