// Flosna end-to-end tests. They open the app in a headless browser with made-up demo data.
// Run:  npm install && npx playwright install chromium && npm test
// Each test is named after a test case in README.md (TC-xx).
const path = require('path');
const { chromium } = require('playwright');
const fs = require('fs');
const ago = (days, min) => { const d = new Date(Date.now() - days * 864e5); d.setHours(10, min || 0, 0, 0); return d.getTime(); };
const dmy = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
const st = p => p.evaluate(() => JSON.parse(localStorage.flosna_state));

const APP = 'file://' + path.resolve(__dirname, '../assets/index.html') + '?demo';
const results = [];
let browser;

async function open(state, opts) {
  const page = await browser.newPage({ viewport: { width: 400, height: 860 } });
  page.errors = [];
  page.requests = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) page.requests.push(r.url()); });
  await page.addInitScript(s => {
    if (!sessionStorage.flosnaTest) { localStorage.setItem('flosna_state', JSON.stringify(Object.assign({ onboarded: true, ratesAuto: false }, s))); sessionStorage.flosnaTest = 1; }
  }, state || {});
  await page.goto(APP);
  await page.waitForTimeout((opts && opts.wait) || 700);
  return page;
}
const text = async (page, sel) => (await page.textContent(sel || '#main')).replace(/\s+/g, ' ');
const tab = async (page, t) => { await page.click('nav button[data-tab=' + t + ']'); await page.waitForTimeout(250); };
function check(cond, msg) { if (!cond) throw new Error(msg); }

async function test(id, name, fn) {
  try { await fn(); results.push([id, 'ok', name]); console.log('ok    ' + id + '  ' + name); }
  catch (e) { results.push([id, 'FAIL', name]); console.log('FAIL  ' + id + '  ' + name + '\n        ' + e.message); }
}

(async () => {
  browser = await chromium.launch();

  await test('TC-01', 'every tab opens without errors', async () => {
    const p = await open();
    for (const t of ['cards', 'spending', 'advisor', 'people', 'activity']) { await tab(p, t); check((await text(p)).length > 20, t + ' is empty'); }
    await p.click('#alyBtn'); await p.waitForTimeout(200);
    await p.click('#gearBtn'); await p.waitForTimeout(200);
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-02', 'demo cards are read from the sample messages', async () => {
    const p = await open();
    const t = await text(p);
    check(/Credit cards/.test(t) && /HSBC/.test(t), 'no credit cards shown');
    check(/Total owed on cards/.test(t), 'no total owed');
    await p.close();
  });

  await test('TC-03', 'every style applies and the home screen renders', async () => {
    const p = await open();
    const ids = await p.evaluate(() => THEMES.map(t => t.id));
    check(ids.length >= 100, 'only ' + ids.length + ' styles');
    for (const id of ids) {
      await p.evaluate(i => { const s = JSON.parse(localStorage.flosna_state); s.theme = i; localStorage.flosna_state = JSON.stringify(s); }, id);
      await p.reload(); await p.waitForTimeout(250);
      check((await text(p)).length > 20, id + ' renders nothing');
    }
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-04', 'BI & Analytics styles turn the home screen into a dashboard', async () => {
    for (const [id, want] of [['bidense', 'Statement'], ['biheat', 'heatmap'], ['bipredict', 'Forecast'], ['bicompare', 'this vs last month'], ['bisales', 'Targets']]) {
      const p = await open({ theme: id });
      const t = await text(p, '.kboard');
      check(t.indexOf(want) >= 0, id + ': no "' + want + '"');
      await p.close();
    }
  });

  await test('TC-05', 'style picker: Back keeps the old style, "Use this style" keeps the new one', async () => {
    const p = await open({ theme: 'glass' });
    await p.click('#gearBtn'); await p.waitForTimeout(200); await p.click('[data-act=styleOpen]'); await p.waitForTimeout(200);
    await p.click('[data-act=stylePreview][data-id=oled]'); await p.click('[data-act=styleBack]'); await p.waitForTimeout(200);
    check(await p.evaluate(() => JSON.parse(localStorage.flosna_state).theme) === 'glass', 'Back changed the style');
    await p.click('[data-act=styleOpen]'); await p.waitForTimeout(200);
    await p.click('[data-act=stylePreview][data-id=oled]'); await p.click('[data-act=styleUse]'); await p.waitForTimeout(200);
    check(await p.evaluate(() => JSON.parse(localStorage.flosna_state).theme) === 'oled', 'Use did not keep the style');
    await p.close();
  });

  await test('TC-06', 'bottom bar stays at the bottom while scrolling', async () => {
    const p = await open({ theme: 'victorian' });
    for (const y of [300, 99999]) {
      await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(150);
      const b = await p.evaluate(() => document.querySelector('nav').getBoundingClientRect().bottom);
      check(Math.abs(b - 860) < 2, 'nav bottom at ' + b + ' after scrolling to ' + y);
    }
    await p.close();
  });

  await test('TC-07', 'loan calculator gives the right monthly payment', async () => {
    const p = await open();
    await tab(p, 'advisor'); await p.click('[data-act=loanEdit] >> nth=0'); await p.waitForTimeout(200);
    await p.fill('#ln', 'Test car'); await p.fill('#lprin', '500000'); await p.fill('#lrate', '14'); await p.fill('#lyears', '5');
    await p.waitForTimeout(600);
    const r = 14 / 1200, n = 60, want = Math.round(500000 * r / (1 - Math.pow(1 + r, -n)));
    const shown = await text(p, '#loanres');
    check(shown.indexOf(want.toLocaleString('en-US')) >= 0, 'expected ' + want + ' in: ' + shown.slice(0, 120));
    check(await p.inputValue('#ln') === 'Test car', 'name was wiped while typing');
    await p.close();
  });

  await test('TC-08', 'a saved loan shows under Spending → Loans & installments, and can be paid off', async () => {
    const p = await open({ loans: [{ id: 'l1', name: 'Car', type: 'car', principal: 600000, rate: 14, rateType: 'reducing', years: 5, start: '2026-02', dueDay: 1, status: 'auto' }] });
    await tab(p, 'spending');
    check(/Loans & installments.*Car.*until/.test(await text(p)), 'loan not listed with an end month');
    await p.click('.item[data-act=loanEdit]'); await p.waitForTimeout(200);
    await p.click('[data-act=loanPayoff]'); await p.click('[data-act=loanPayoff]'); await p.waitForTimeout(250);
    check(await p.evaluate(() => JSON.parse(localStorage.flosna_state).loans[0].status) === 'done', 'not marked paid off');
    await p.close();
  });

  await test('TC-09', 'paying something off: transfers to a name count, the rest shows as monthly', async () => {
    const p = await open();
    await tab(p, 'people'); await p.click('#main .item[data-key="LANDLORD RENT"]'); await p.waitForTimeout(200);
    await p.click('[data-act=poNew]'); await p.waitForTimeout(200);
    await p.fill('#pon', 'Rent payoff'); await p.fill('#poamt', '20000'); await p.waitForTimeout(500);
    check(/Still to pay\s*EGP 20,000/.test(await text(p, '#pores')), 'left amount wrong');
    await p.click('[data-act=poSave]'); await p.waitForTimeout(250);
    await tab(p, 'spending');
    check(/Rent payoff.*20,000 left/.test(await text(p)), 'not in Spending');
    await p.close();
  });

  await test('TC-10', 'delete needs two taps (shared person, loan)', async () => {
    const p = await open({ people: [{ id: 'p1', name: 'Test person', names: ['TEST'] }], loans: [{ id: 'l1', name: 'Car', type: 'car', principal: 100000, rate: 10, years: 2, start: '2026-01' }] });
    await p.click('#alyBtn'); await p.waitForTimeout(200);
    const d = '.rowdel[data-kind=person][data-id=p1]';
    await p.click(d); check((await p.evaluate(() => JSON.parse(localStorage.flosna_state).people.length)) === 1, 'deleted after one tap');
    await p.click(d); await p.waitForTimeout(200);
    check((await p.evaluate(() => JSON.parse(localStorage.flosna_state).people.length)) === 0, 'not deleted after two taps');
    await tab(p, 'advisor');
    const l = '.rowdel[data-kind=loan][data-id=l1]'; await p.click(l); await p.click(l); await p.waitForTimeout(200);
    check((await p.evaluate(() => JSON.parse(localStorage.flosna_state).loans.length)) === 0, 'loan not deleted');
    await p.close();
  });

  await test('TC-11', 'nothing leaves the phone: no network requests in normal use', async () => {
    const p = await open({ ratesAuto: false });
    for (const t of ['cards', 'spending', 'advisor', 'people', 'activity']) await tab(p, t);
    check(!p.requests.length, 'requests: ' + p.requests.join(', '));
    await p.close();
  });

  await test('TC-12', 'first-run guide shows for a new user', async () => {
    const page = await browser.newPage({ viewport: { width: 400, height: 860 } });
    await page.goto(APP); await page.waitForTimeout(1200);
    check(await page.$('.sheet'), 'no guide sheet');
    await page.close();
  });

  await test('TC-19', 'backup to a file and restore it; a non-backup file is refused', async () => {
    const p0 = await open({ people: [{ id: 'p1', name: 'Backup person', names: [] }] });
    await p0.click('#gearBtn'); await p0.waitForTimeout(200);
    const [dl] = await Promise.all([p0.waitForEvent('download'), p0.click('[data-act=backup]')]);
    check(/^Flosna-backup-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), 'name ' + dl.suggestedFilename());
    const buf = fs.readFileSync(await dl.path()), j = JSON.parse(buf.toString());
    check(j.flosnaBackup === 1 && j.state.people[0].name === 'Backup person' && !('claudeKey' in j.state), 'content');
    check((await st(p0)).lastBackup > 0, 'last backup not saved');
    // simulate a new phone: close the app, empty the people list, open again (closing first so no late save can race the edit)
    const saved = JSON.parse(await p0.evaluate(() => localStorage.flosna_state)); await p0.close();
    saved.people = [];
    const p = await open(saved, { wait: 900 });
    check((await st(p)).people.length === 0, 'test setup: people not emptied');
    await p.click('#gearBtn'); await p.waitForTimeout(200);
    await p.setInputFiles('#restoreFile', { name: 'b.json', mimeType: 'application/json', buffer: buf }); await p.waitForTimeout(300);
    check(/Restore this backup/.test(await text(p, '.sheet')), 'no preview');
    await p.click('[data-act=restoreYes]'); await p.waitForTimeout(300);
    check((await st(p)).people.length === 1, 'not restored');
    await p.click('#undo [data-act=undo]'); await p.waitForTimeout(200);
    check((await st(p)).people.length === 0, 'restore could not be undone');
    await p.click('#gearBtn'); await p.waitForTimeout(200);
    await p.setInputFiles('#restoreFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') }); await p.waitForTimeout(300);
    check(!(await p.$('[data-act=restoreYes]')), 'accepted a non-backup');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-20', 'Erase all my data needs two taps and empties everything', async () => {
    const p = await open({ people: [{ id: 'p1', name: 'X', names: [] }], cards: { 'HSBC-1234': { limit: 120000 } } });
    await p.click('#gearBtn'); await p.waitForTimeout(200);
    await p.click('[data-act=reset]'); await p.waitForTimeout(200);
    await p.click('[data-act=resetYes]'); await p.waitForTimeout(100);
    check((await st(p)).people.length === 1, 'erased after one tap');
    await p.click('[data-act=resetYes]'); await p.waitForTimeout(300);
    const s = await st(p);
    check(s.people.length === 0 && !Object.keys(s.cards).length && s.onboarded === false, 'not erased');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-21', 'deleting can be undone; in-sheet delete needs two taps', async () => {
    const p = await open({ people: [{ id: 'p1', name: 'Test person', names: [] }] });
    await p.click('#alyBtn'); await p.waitForTimeout(200);
    const d = '.rowdel[data-kind=person][data-id=p1]'; await p.click(d); await p.click(d); await p.waitForTimeout(200);
    check((await st(p)).people.length === 0, 'not deleted');
    check(/Test person deleted/.test(await text(p, '#undo')) && await p.isVisible('#undo.show'), 'no undo bar');
    await p.click('#undo [data-act=undo]'); await p.waitForTimeout(200);
    check((await st(p)).people.length === 1, 'undo did not bring it back');
    await p.click('#main [data-act=openPerson][data-id=p1]'); await p.waitForTimeout(200);
    await p.click('[data-act=personEdit][data-id=p1]'); await p.waitForTimeout(200);
    await p.click('[data-act=personDel]'); await p.waitForTimeout(100);
    check((await st(p)).people.length === 1, 'removed after one tap');
    await p.click('[data-act=personDel]'); await p.waitForTimeout(200);
    check((await st(p)).people.length === 0, 'not removed after two taps');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-22', 'split one purchase: half goes to the person, my spending drops', async () => {
    const p = await open({ people: [{ id: 'p1', name: 'Sara', names: [] }] });
    await tab(p, 'spending'); await p.click('[data-act=range][data-f=all]'); await p.waitForTimeout(200);
    const total = async () => +(await text(p)).match(/Other spending by app \/ shop EGP ([\d,.]+)/)[1].replace(/,/g, '');
    const before = await total();
    await tab(p, 'activity'); await p.fill('#search', 'talabat'); await p.waitForTimeout(300);
    await p.click('#main .item[data-act=tx] >> nth=0'); await p.waitForTimeout(200);
    await p.click('[data-seg=owner] [data-v=split]'); await p.fill('#splitAmt', '50'); await p.waitForTimeout(100);
    check(/You: EGP .* Sara: EGP/.test(await text(p, '#splitHint')), 'no split hint');
    await p.click('[data-act=saveTx]'); await p.waitForTimeout(300);
    const ov = Object.values((await st(p)).overrides).find(o => o.split);
    check(ov && ov.split.person === 'p1' && ov.split.pct === 50, 'split not saved');
    await p.click('#alyBtn'); await p.click('#main [data-act=openPerson][data-id=p1]'); await p.waitForTimeout(200);
    check(/355/.test(await text(p)), 'Sara does not owe half of 710');
    await tab(p, 'spending'); await p.waitForTimeout(200);
    check(Math.abs(before - (await total()) - 355) < 1, 'my spending did not drop by 355');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-23', 'the same charge sent twice is flagged; Hide and Keep both work', async () => {
    const t = ago(2), b = av => 'Your Credit Card ending with *** 1234 has been used for EGP 300.00 on ' + dmy(t) + ' at TEST CAFE. Your available limit is EGP ' + av;
    const pasted = [{ body: b('90000.00'), date: t }, { body: b('90000.00'), date: t + 3 * 60000 }, { body: b('89700.00'), date: t + 5 * 60000 }];
    let p = await open({ pasted });
    await tab(p, 'activity');
    check(/1 charge may be counted twice/.test(await text(p)), 'not flagged (or the real second charge was flagged)');
    await p.click('[data-act=dupOpen]'); await p.waitForTimeout(200);
    check(/Same message twice/.test(await text(p, '.sheet')), 'pair not shown');
    await p.click('[data-act=dupHide]'); await p.waitForTimeout(300);
    check(Object.values((await st(p)).overrides).filter(o => o.hidden).length === 1, 'copy not hidden');
    check(!/may be counted twice/.test(await text(p)), 'still flagged');
    await p.close();
    p = await open({ pasted });
    await tab(p, 'activity'); await p.click('[data-act=dupOpen]'); await p.waitForTimeout(200);
    await p.click('[data-act=dupKeep]'); await p.waitForTimeout(300);
    check(Object.keys((await st(p)).dupOk).length === 1 && !/may be counted twice/.test(await text(p)), 'Keep both failed');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-24', 'a card that went quiet for 3+ weeks is flagged, and can be dismissed', async () => {
    const pasted = [40, 50, 60].map((d, i) => ({ address: 'CIB', date: ago(d),
      body: 'Your credit card ending with#8016 was charged for EGP ' + (118 + i) + '.00 at SPINNEYS on 24/11/25  at 18:27. Card available limit is EGP  ' + (10000 - i * 100) + '.21.' }));
    const p = await open({ pasted });
    await tab(p, 'advisor');
    check(/No messages from CIB •8016 for \d+ days/.test(await text(p)), 'no quiet-card tip');
    await p.click('.advice[data-act=coverage]'); await p.waitForTimeout(200);
    const sh = await text(p, '.sheet');
    check(/CIB •8016/.test(sh) && /3 messages/.test(sh) && await p.$('.sheet [data-act=unknown]') && await p.$('.sheet [data-act=parserEdit]'), 'coverage sheet incomplete');
    await p.click('[data-act=quietOk][data-key="CIB-8016"]'); await p.waitForTimeout(200);
    check((await st(p)).quietOk['CIB-8016'] > 0, 'dismiss not saved');
    await p.click('.sheet [data-act=close]').catch(() => {}); await p.evaluate(() => { const s = document.querySelector('.scrim'); if (s) s.click(); }); await p.waitForTimeout(300); await tab(p, 'advisor');
    check(!/No messages from CIB •8016/.test(await text(p)), 'still warned after dismiss');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await test('TC-25', '"Do the same for every Uber charge" gives all Uber charges to Sara', async () => {
    const p = await open({ people: [{ id: 'p1', name: 'Sara', names: [] }] });
    await tab(p, 'activity'); await p.fill('#search', 'uber'); await p.waitForTimeout(300);
    await p.click('#main .item[data-act=tx] >> nth=0'); await p.waitForTimeout(200);
    check(!(await p.isVisible('#alwaysRow')), 'offer shown before any change');
    await p.click('[data-seg=owner] [data-v=p1]');
    check(await p.isVisible('#alwaysRow'), 'offer not shown after change');
    await p.check('#alwaysOwner'); await p.click('[data-act=saveTx]'); await p.waitForTimeout(300);
    const s = await st(p);
    check(s.appOwner && s.appOwner.UBER === 'p1' && !(s.people[0].rules || []).length, 'not saved per app');
    await p.click('[data-act=filter][data-f=shared]'); await p.waitForTimeout(200);
    check((await p.$$('#main .item[data-act=tx]')).length === 3, 'not every Uber charge is Sara\'s');
    check(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await browser.close();
  const bad = results.filter(r => r[1] !== 'ok').length;
  console.log(bad ? bad + ' of ' + results.length + ' failed' : 'all ' + results.length + ' passed');
  process.exit(bad ? 1 : 0);
})();
