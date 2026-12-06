// Flosna end-to-end tests. They open the app in a headless browser with made-up demo data.
// Run:  npm install && npx playwright install chromium && npm test
// Each test is named after a test case in README.md (TC-xx).
const path = require('path');
const { chromium } = require('playwright');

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
    if (!sessionStorage.flosnaTest) { localStorage.setItem('flosna_state', JSON.stringify(Object.assign({ onboarded: true }, s))); sessionStorage.flosnaTest = 1; }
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

  await browser.close();
  const bad = results.filter(r => r[1] !== 'ok').length;
  console.log(bad ? bad + ' of ' + results.length + ' failed' : 'all ' + results.length + ' passed');
  process.exit(bad ? 1 : 0);
})();
