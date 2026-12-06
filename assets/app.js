/* Flosna - UI */
(function () {
  'use strict';
  var A = window.Android || null;
  var state, sms = [], data, tab = 'cards', filter = 'all', search = '', sheetOpen = null, sharedId = null, gamId = null, spendRange = 'month', spendWho = 'me';

  // ---------- storage ----------
  function load() {
    var raw = '';
    try { raw = A ? A.load() : localStorage.getItem('flosna_state'); } catch (e) {}
    var s = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) {}
    state = CT.mergeState(s);
    if (!state.mig_cards1) {
      state.mig_cards1 = true;
      var hadCards = (state.people || []).some(function (p) { return (p.cards || []).length; });
      (state.people || []).forEach(function (p) { p.cards = []; });
      if (hadCards) setTimeout(function () { toast('Cards are yours again — tick the apps that are theirs in Edit'); }, 1200);
    }
  }
  function save(bg) {
    if (undoSnap && !bg) hideUndo();   // background saves (rates, re-reading SMS) keep the Undo bar
    var raw = JSON.stringify(state);
    try { if (A) A.save(raw); else localStorage.setItem('flosna_state', raw); } catch (e) {}
  }

  // ---------- helpers ----------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n, dec) {
    if (n == null || isNaN(n)) return '—';
    var d = dec != null ? dec : (Math.abs(n) % 1 > 0.004 ? 2 : 0);
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function myPart(t) { return t.split ? t.split.mine : t.egp; }
  function money(n, cur, dec) { return (cur || 'EGP') + ' ' + fmt(n, dec); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dshort(t) { var d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function dlong(t) { var d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hm(t) { var d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  // undo: one step back after a delete (cleared by any later change)
  var undoSnap = null, undoT = 0;
  function hideUndo() { undoSnap = null; clearTimeout(undoT); var u = $('#undo'); if (u) u.classList.remove('show'); }
  function withUndo(msg, change) {
    var snap = JSON.stringify(state);
    change(); save();
    undoSnap = snap; $('#toast').classList.remove('show');
    var u = $('#undo'); if (!u) return;
    u.querySelector('span').textContent = msg; u.classList.add('show');
    clearTimeout(undoT); undoT = setTimeout(hideUndo, 8000);
  }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  // ---------- original app icons (initials + type symbol; not the apps' real logos) ----------
  var PAL = [['#3D8BFF', '#1B3FA8'], ['#8E5CFF', '#3B1F9E'], ['#00C2B8', '#06646B'], ['#FF7A45', '#B0300F'], ['#FF4D6D', '#8A1236'],
    ['#2ECC71', '#11683A'], ['#F5B544', '#9A5B00'], ['#5AC8FA', '#1F5F99'], ['#C86BFA', '#6A1E8F'], ['#7D8CA3', '#2E3A4F']];
  var CAT = [
    ['ai', /claude|chatgpt|openai|cursor|gemini|copilot|midjourney|perplexity/i],
    ['game', /steam|\bea\b|epic|playstation|xbox|nintendo|riot|game/i],
    ['video', /netflix|shahid|osn|youtube|disney|watch it|prime video|starz/i],
    ['music', /spotify|anghami|deezer|music/i],
    ['learn', /udemy|coursera|goethe|academy|course|duolingo|school|universit/i],
    ['cloud', /apple|google|microsoft|dropbox|icloud|notion|github|canva|adobe|linkedin/i],
    ['phone', /etisalat|vodafone|orange|\bwe\b|top-up|telecom/i],
    ['food', /talabat|breadfast|mcdonald|kfc|pizza|burger|kabab|cafe|coffee|beano/i],
    ['ride', /uber|careem|didi|swvl|indrive/i],
    ['shop', /amazon|noon|jumia|computer|store|mall|b tech|sales/i]];
  var GLYPH = {
    ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="18" cy="13.5" r="1"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    learn: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18z"/>',
    phone: '<path d="M5 20h2V14H5zM10 20h2V10h-2zM15 20h2V6h-2z"/>',
    food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 2-2 6 0 8v10"/>',
    ride: '<path d="M5 16l1.5-5a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16"/><rect x="3.5" y="15" width="17" height="4" rx="1.5"/><circle cx="7.5" cy="19.5" r="1"/><circle cx="16.5" cy="19.5" r="1"/>',
    shop: '<path d="M5 8h14l-1.2 11.5a1.5 1.5 0 0 1-1.5 1.5H7.7a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M9 8a3 3 0 0 1 6 0"/>'
  };
  function nameHash(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return h; }
  function initials(n) {
    var w = String(n).replace(/[^A-Za-z0-9؀-ۿ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!w.length) return '?';
    return w.length > 1 && w[1].length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : (w[0][0].toUpperCase() + (w[0][1] || '').toLowerCase());
  }
  function appCat(n) { for (var i = 0; i < CAT.length; i++) if (CAT[i][1].test(n)) return CAT[i][0]; return null; }
  function appGrad(n) { var c = PAL[nameHash(String(n)) % PAL.length]; return 'linear-gradient(145deg,' + c[0] + ',' + c[1] + ')'; }
  function glyph(cat) { return cat ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + GLYPH[cat] + '</svg>' : ''; }
  function pic(n) { return (state.icons || {})[n]; }
  function appIcon(n) {
    var p = pic(n);
    if (p) return '<div class="appicon" style="background:#fff url(' + p + ') center/cover"></div>';
    return '<div class="appicon" style="background:' + appGrad(n) + '">' + esc(initials(n)) + '</div>';
  }
  function appTile(x, dl) {
    var cat = appCat(x.app);
    var foot = x.active ? '<div class="dt">' + dshort(x.next) + ' · ' + daysText(dl) + '</div>' : '<div class="dt" style="color:var(--dim)">Last ' + dshort(x.last.time) + ' ' + String(new Date(x.last.time).getFullYear()).slice(2) + '</div>';
    var pp = pic(x.app);
    return '<button class="tile" data-act="sub" data-key="' + esc(x.id) + '"><div class="art" style="background:' + (pp ? '#fff url(' + pp + ') center/cover' : appGrad(x.app)) + '"><div class="shine"></div>' +
      '<span class="per">' + (PERIOD[x.period] || '').toUpperCase() + '</span>' +
      (pp ? '' : '<span class="mono">' + esc(initials(x.app)) + '</span>' + (cat ? '<span class="glyph">' + glyph(cat) + '</span>' : '')) + '</div>' +
      '<div class="nm">' + esc(x.app) + '</div>' +
      '<div class="pr num">' + fmt(x.amount) + ' ' + x.cur + '</div>' + foot +
      '<div class="pr num" style="font-size:11px">Paid ' + fmt(x.paidTotal, 0) + ' · ' + x.count + '×</div></button>';
  }

  function bankName(b) { return String((CT.BANK_NAMES && CT.BANK_NAMES[b]) || b).toUpperCase(); }
  function bankTitle(b) { return (CT.BANK_NAMES && CT.BANK_NAMES[b]) || b; }
  function cardLabel(c) { return (c.name ? c.name + ' · ' : '') + c.bank + ' •' + c.last4; }
  function daysText(n) { if (n == null) return ''; if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n < 0) return (-n) + ' days late'; return 'in ' + n + ' days'; }
  var PERIOD = { weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Every 3 months', yearly: 'Yearly' };
  var PURPOSE = { paid: 'Paid you back', card: 'Paid you back', lent: 'Money you lent', gift: 'Gift (not counted)', review: 'Needs a label', ignore: 'Not counted', payout: "Gam'eya payout" };

  // ---------- SMS ----------
  function readSms(showToast) {
    var btn = $('#syncBtn');
    btn.classList.add('spin');
    setTimeout(function () {
      if (A) {
        if (!A.hasPermission()) { sms = []; }
        else {
          try {
            var r = JSON.parse(A.getSms());
            if (r && r.error) toast('Could not read SMS: ' + r.error); else sms = r || [];
          } catch (e) { toast('Could not read SMS'); }
          state.lastSync = Date.now(); save(true);
        }
      } else if (window.SAMPLES) { sms = window.SAMPLES; state.lastSync = Date.now(); }
      btn.classList.remove('spin');
      render();
      if (showToast) toast(sms.length + ' bank messages read');
    }, 30);
  }
  window.onSmsPermission = function () { readSms(true); };
  window.onAppResume = function () { if (state && Date.now() - (state.lastSync || 0) > 60000) readSms(false); if (state) loadRates(false); };

  // ---------- Payment reminders (phone notifications) ----------
  function notifyCfg() { var n = state.notify || {}; return { on: n.on !== false, days: n.days || [3, 1, 0], hour: n.hour != null ? n.hour : 10, subs: !!n.subs }; }
  function buildReminders() {
    var cfg = notifyCfg(), out = [], now = Date.now();
    if (!cfg.on) return out;
    var at = function (due, daysBefore) { var d = new Date(due); d.setDate(d.getDate() - daysBefore); d.setHours(cfg.hour, 0, 0, 0); return d.getTime(); };
    var when = function (k) { return k === 0 ? 'today' : k === 1 ? 'tomorrow' : 'in ' + k + ' days'; };
    var push = function (id, due, title, textFor) {
      cfg.days.forEach(function (k) { var t = at(due, k); if (t > now) out.push({ id: id + '@' + k, at: t, title: title(k), text: textFor(k) }); });
      // already late: one reminder at the next reminder hour
      if (due < now - 86400000 && due > now - 30 * 86400000) { var n = new Date(); n.setHours(cfg.hour, 0, 0, 0); if (n.getTime() <= now) n.setDate(n.getDate() + 1); out.push({ id: id + '@late', at: n.getTime(), title: 'Overdue: ' + title(-1).replace(/^Pay /, ''), text: textFor(-1) }); }
    };
    data.cards.forEach(function (c) {
      if (c.debit || c.isAccount) return;
      (c.bills || []).forEach(function (b) {
        if (!(b.remaining > 1)) return;
        var nm = c.bank + ' •' + c.last4;
        push('bill:' + c.key + ':' + b.monthStart, b.due, function (k) { return k === 0 ? 'Pay ' + nm + ' today' : k < 0 ? 'Pay ' + nm : nm + ' bill due ' + when(k); },
          function (k) { return 'EGP ' + fmt(b.remaining, 0) + ' for ' + monthName(b) + ' spending' + (k < 0 ? ' was due ' + dshort(b.due) + '. Pay now to avoid interest and fees.' : ' — pay by ' + dshort(b.due) + '.'); });
      });
    });
    data.gameyas.forEach(function (G) {
      if (G.owner !== 'me') return;
      var nx = G.sched.filter(function (x) { return !x.paid; })[0];
      if (nx) push('gam:' + G.id + ':' + nx.ym, nx.time, function (k) { return k === 0 ? G.name + ' installment due today' : k < 0 ? 'Pay ' + G.name : G.name + ' installment ' + when(k); },
        function () { return 'EGP ' + fmt(G.amount, 0) + ' for month ' + nx.i + ' of ' + G.months + '.'; });
      var tn = G.nextTurn;
      if (tn && tn.time > now) out.push({ id: 'gamturn:' + G.id + ':' + tn.ym, at: at(tn.time, 0), title: G.name + ' payout this month', text: 'Your turn: EGP ' + fmt(tn.handed || tn.payout, 0) + (tn.covered ? ' (the ' + fmt(G.amount, 0) + ' installment comes out of it).' : '.') });
    });
    (state.loans || []).forEach(function (L) {
      var c = loanCalc(L); if (!L.start || c.done || !c.next) return;
      push('loan:' + L.id + ':' + c.paidN, c.next.getTime(), function (k) { return k === 0 ? (L.name || 'Loan') + ' installment today' : (L.name || 'Loan') + ' installment ' + when(k); }, function () { return 'EGP ' + fmt(c.pmt, 0) + ' — make sure the account has it.'; });
    });
    if (cfg.subs) data.subs.forEach(function (x) {
      if (!x.active || x.owner !== 'me' || !x.next) return;
      var t = at(x.next, 1); if (t > now) out.push({ id: 'sub:' + x.id, at: t, title: x.label + ' renews tomorrow', text: money(x.amount, x.cur) + ' on your card.' });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.slice(0, 40);
  }
  var lastRemJson = '';
  function syncReminders() {
    if (!A || !A.setReminders) return;
    var j = JSON.stringify(buildReminders());
    if (j !== lastRemJson) { lastRemJson = j; try { A.setReminders(j); } catch (e) {} }
  }

  // ---------- render ----------
  var subByKey = {};
  function render() {
    data = CT.compute(state, sms);
    syncReminders();
    subByKey = {}; data.subs.forEach(function (x) { subByKey[x.key] = x; });
    document.querySelectorAll('nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    $('#title').textContent = { cards: 'Cards', spending: 'Spending', advisor: 'Advisor', people: 'People', shared: 'Shared', activity: 'Activity', settings: 'Settings' }[tab];
    $('#alyBtn').classList.toggle('on', tab === 'shared');
    $('#syncInfo').textContent = state.lastSync ? 'Read ' + hm(state.lastSync) : '';
    var html = { cards: viewCards, spending: viewSpending, advisor: viewAdvisor, people: viewPeople, shared: viewShared, activity: viewActivity, settings: viewSettings }[tab]();
    $('#main').innerHTML = html;
  }

  var IOS = !!window.FLOSNA_IOS;
  function iosHelpSheet() {
    openSheet('<h2>Get bank messages on iPhone</h2><div class="subt">iPhones don\'t let apps read SMS. A Shortcuts automation hands each new bank SMS to Flosna instead — set it up once, it then runs by itself.</div>' +
      '<ol style="line-height:1.6;padding-left:20px;margin:0 0 12px">' +
      '<li>Open <b>Shortcuts</b> → <b>Automation</b> → <b>+</b> → <b>Message</b>.</li>' +
      '<li>Tap <b>Sender</b> and pick your bank (e.g. HSBC, CIB, NBE) — or use <b>Message Contains</b> with a word your bank always sends, like <b>EGP</b> or <b>جم</b>.</li>' +
      '<li>Choose <b>Run Immediately</b>, then <b>Next</b>.</li>' +
      '<li>Add the action <b>Add bank message</b> (Flosna). Set <b>Message</b> to <i>Shortcut Input</i>; tap <b>Show more</b> and set <b>Sender</b> to <i>Shortcut Input → Sender</i>.</li>' +
      '<li>Tap <b>Done</b>. Make one automation per bank.</li></ol>' +
      '<div class="muted" style="font-size:12.5px;margin-bottom:12px">Older messages: copy them in Messages and use “Add messages by paste”. Messages stay on your iPhone.</div>' +
      '<div class="btnrow"><button class="btn" data-act="perm">Open Shortcuts</button><button class="btn ghost" data-act="paste">Add messages by paste</button></div>');
  }
  function permissionNotice() {
    if (IOS) return sms.length ? '' : '<div class="notice blue"><span>Connect your bank messages with a Shortcuts automation — takes a minute, once.</span><button class="btn small" data-act="iosHelp">Show me</button></div>';
    if (!A || A.hasPermission()) return '';
    return '<div class="notice blue"><span>Allow SMS access so Flosna can read your bank messages. They never leave your phone.</span><button class="btn small" data-act="perm">Allow</button></div>';
  }

  // ----- Cards -----
  function viewCards() {
    var h = permissionNotice() + kitBoard();
    var t = data.totals;
    var nd = t.nextDue;
    h += '<div class="hero"><div class="label">Total owed on cards</div>' +
      '<div class="big num">' + (data.cards.some(function (c) { return c.limit; }) ? money(t.debt) : '—') + '</div>' +
      '<div class="sub">' + (t.knownLimits ? 'All card limits set' : 'Tap a card to set its limit, so debt can be worked out') + '</div>' +
      (nd ? '<div class="due" style="background:var(--panel2)"><span>Next payment: <b class="num">' + money(nd.openBill ? nd.openBill.remaining : (nd.currentBill ? nd.currentBill.remaining : 0)) + '</b> · ' + esc(nd.bank + ' •' + nd.last4) + '<br><small class="muted">pay by ' + dlong(nd.dueRef) + '</small></span>' + dueChip(nd) + '</div>' : '') +
      '</div>';
    var credit = data.cards.filter(function (c) { return !c.debit; });
    var debit = data.cards.filter(function (c) {
      if (!c.debit || c.bank === 'INSTAPAY') return false;
      if (c.available != null) return true;
      return c.txs.some(function (t) { return Date.now() - t.time < 60 * 86400000; });
    });
    if (debit.length) {
      h += '<div class="section-title">Debit cards</div>';
      debit.forEach(function (c) {
        var month = new Date(); month = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
        var mt = c.txs.filter(function (t) { return t.time >= month && !t.hidden; });
        var outM = mt.filter(function (t) { return t.kind === 'purchase' || t.kind === 'acct_out'; }).reduce(function (a, t) { return a + t.egp; }, 0);
        var inM = mt.filter(function (t) { return t.kind === 'acct_in' || t.kind === 'card_payment'; }).reduce(function (a, t) { return a + t.egp; }, 0);
        h += '<button class="ccard ' + c.bank + '" style="display:block;width:100%;text-align:left" data-act="card" data-key="' + c.key + '">' +
          '<div class="top"><div><div class="bank">' + bankName(c.bank) + '</div><div class="nick">' + esc(c.name || (c.bank === 'INSTAPAY' ? 'Bank not named in SMS' : 'Debit card')) + '</div></div></div>' +
          '<div class="digits num">' + (c.isAccount ? (c.acctNo ? 'Account ' + esc(c.acctNo) : 'Bank account') : '•••• •••• •••• ' + c.last4) + '</div>' +
          '<div class="row"><div><div class="l">Balance</div><div class="v num" style="font-size:24px">' + (c.available != null ? money(c.available) : '—') + '</div></div></div>' +
          (c.bankBalanceTime ? '<div class="due"><span style="opacity:.85">Bank said <b class="num">' + fmt(c.bankBalance) + '</b> on ' + dshort(c.bankBalanceTime) + (c.balanceAdjusted ? ' · ' + c.balanceAdjusted + ' transfer' + (c.balanceAdjusted === 1 ? '' : 's') + ' since then counted' : '') + '</span></div>' : '') + '</button>';
      });
    }
    h += '<div class="section-title">Credit cards</div>';
    if (!data.cards.length) h += '<div class="list"><div class="empty">No card messages found yet.' + (A ? '' : '<br>Open with ?demo to see sample data.') + '</div></div>';
    credit.forEach(function (c) {
      h += '<button class="ccard ' + c.bank + '" style="display:block;width:100%;text-align:left" data-act="card" data-key="' + c.key + '">' +
        '<div class="top"><div><div class="bank">' + bankName(c.bank) + '</div><div class="nick">' + esc(c.name || 'Credit card') + '</div></div></div>' +
        '<div class="digits num">•••• •••• •••• ' + c.last4 + '</div>' +
        '<div class="row"><div><div class="l">Available</div><div class="v num">' + (c.available != null ? fmt(c.available) : '—') + '</div></div>' +
        '<div style="text-align:center"><div class="l">Owed</div><div class="v num">' + (c.debt != null ? fmt(c.debt) : '?') + '</div></div>' +
        '<div style="text-align:right"><div class="l">Limit' + (c.limitEstimated ? ' ≈' : '') + '</div><div class="v num">' + (c.limit ? fmt(c.limit) : 'Set') + '</div></div></div>' +
        (c.limitEstimated ? '<div style="font-size:11px;opacity:.65;margin-top:6px;position:relative">Limit worked out from your messages · tap to correct</div>' : '') +
        (c.usedPct != null ? '<div class="bar"><i style="width:' + c.usedPct.toFixed(1) + '%;background:' + (c.usedPct > 85 ? '#FF7A7A' : '#fff') + '"></i></div>' : '') +
        dueBox(c) + '</button>';
    });
    if (data.unknown.length) h += '<div class="notice"><span>' + data.unknown.length + ' bank messages were not understood.</span><button class="btn small ghost" data-act="unknown">View</button></div>';
    return h;
  }
  function chipFor(days, status) {
    if (status === 'paid') return '<span class="pill good">Paid</span>';
    if (days < 0) return '<span class="pill bad">' + daysText(days) + '</span>';
    return '<span class="pill ' + (days <= 3 ? 'bad' : days <= 7 ? 'warn' : 'blue') + '">' + daysText(days) + '</span>';
  }
  function dueChip(c) { return chipFor(c.daysLeft, c.dueStatus === 'paid' ? 'paid' : ''); }
  function monthName(b) { var d = new Date(b.monthStart); return MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function dueBox(c) {
    if (!c.bills) return '';
    var h = '', cur = c.currentBill;
    if (c.openBill) {
      var b = c.openBill;
      h += '<div class="due"><span>Pay <b class="num">' + money(b.remaining) + '</b> by <b>' + dshort(b.due) + '</b><br><small style="opacity:.75">' + monthName(b) + ' spending' + (b.paid > 0 ? ' · ' + fmt(b.paid) + ' already paid' : '') + '</small></span>' + chipFor(b.daysLeft) + '</div>';
      if (c.openBills.length > 1) h += '<div class="due" style="margin-top:6px"><span><small>+ ' + (c.openBills.length - 1) + ' older bill(s) not paid: ' + money(c.billDueTotal - b.remaining) + '</small></span></div>';
    } else {
      var lastClosed = c.bills.filter(function (x) { return !x.current && x.amount > 0; }).slice(-1)[0];
      if (lastClosed) h += '<div class="due"><span>' + monthName(lastClosed) + ' bill paid ✓<br><small style="opacity:.75">' + money(lastClosed.amount) + ' was due ' + dshort(lastClosed.due) + '</small></span><span class="pill good">Paid</span></div>';
    }
    if (cur) h += '<div class="due" style="margin-top:6px;background:rgba(0,0,0,.18)"><span>This month so far <b class="num">' + money(cur.amount) + '</b><br><small style="opacity:.75">Pay by ' + dlong(cur.due) + (cur.paid > 0 ? ' · ' + fmt(cur.paid) + ' paid ahead' : '') + '</small></span>' + (cur.amount > 0 ? chipFor(cur.daysLeft, cur.remaining < 1 ? 'paid' : '') : '') + '</div>';
    return h;
  }

  // ----- Shared people (partner / family who use your cards) -----
  function personName(id) { var l = data.peopleMap[id]; return l ? l.person.name : 'Someone'; }
  function viewShared() {
    if (gamId) return viewGam(gamId);
    if (sharedId && data.peopleMap[sharedId]) return viewPerson(sharedId);
    var h = '<div class="hero"><div class="label">People who use your cards</div><div class="big num">' + (data.people.length ? money(Math.abs(data.sharedTotal)) : '—') + '</div>' +
      '<div class="sub">' + (data.people.length ? (data.sharedTotal >= 0 ? 'owed to you in total' : 'you owe them in total') : 'Add a partner, family member or friend who uses your credit cards. Flosna tracks their charges, what they paid you back, and what they owe.') + '</div></div>';
    h += '<div class="section-title">Shared people <button data-act="personEdit">+ Add person</button></div><div class="list">';
    if (!data.people.length) h += '<div class="empty">Nobody yet. Tap “+ Add person”.</div>';
    data.people.forEach(function (l) {
      var p = l.person;
      h += rowDel('<button class="item" data-act="openPerson" data-id="' + p.id + '"><div class="appicon" style="border-radius:50%;background:' + appGrad(p.name) + '">' + esc(initials(p.name)) + '</div>' +
        '<div class="mid"><div class="t">' + esc(p.name) + '</div><div class="s"><span>' + l.charges.length + ' charges · ' + l.payments.length + ' payments' + ((p.cards || []).length ? ' · ' + p.cards.length + ' card' + (p.cards.length > 1 ? 's' : '') : '') + ((p.apps || []).length ? ' · ' + p.apps.length + ' sub' + (p.apps.length > 1 ? 's' : '') : '') + '</span>' + (l.review ? '<span class="pill warn">' + l.review + ' to label</span>' : '') + '</div></div>' +
        '<div class="amt num ' + (l.balance < 0 ? 'plus' : '') + '">' + fmt(Math.abs(l.balance)) + '<small>' + (l.balance >= 0 ? 'owes you' : 'you owe') + '</small></div></button>', 'person', p.id);
    });
    h += '</div>' + gamSection(data.gameyas);
    return h;
  }
  function viewPerson(id) {
    var l = data.peopleMap[id], p = l.person, owes = l.balance >= 0;
    var h = '<button class="chip" data-act="closePerson" style="margin-bottom:12px">‹ All shared people</button>';
    h += '<div class="hero"><div style="display:flex;justify-content:space-between;align-items:center"><div class="label">' + esc(p.name) + (owes ? ' owes you' : ' — you owe') + '</div><span style="display:flex;gap:14px"><button class="muted" style="font-size:13px" data-act="setBalance" data-id="' + p.id + '">Set balance</button><button class="muted" style="font-size:13px" data-act="personEdit" data-id="' + p.id + '">Edit</button></span></div>' +
      '<div class="big num" style="color:' + (owes ? 'var(--aly)' : 'var(--good)') + '">' + money(Math.abs(l.balance)) + '</div>' +
      '<div class="sub">Charges on your cards + money you lent − what they paid back' + (p.from ? ' · since ' + dlong(CT.parseYmd(p.from)) : '') + (p.opening ? ' · opening ' + fmt(p.opening) : '') + '</div>' +
      '<div class="stats"><div class="stat"><div class="l">Charges + lent</div><div class="v num">' + money(l.chargesTotal + l.lent, 'EGP', 0) + '</div></div><div class="stat"><div class="l">Paid back</div><div class="v num" style="color:var(--good)">' + money(l.paid, 'EGP', 0) + '</div></div></div></div>';
    h += '<button class="due" data-act="trackApps" data-id="' + p.id + '" style="width:100%;text-align:left;margin-top:10px"><span>' + (p.from ? 'Tracking from <b>' + dlong(CT.parseYmd(p.from)) + '</b>' + (p.opening ? ' · owed you ' + fmt(p.opening, 0) + ' then' : '') : 'Tracking <b>everything</b> — set an exact start date') + '</span><span class="pill">Change</span></button>';
    h += '<button class="btn ghost mt" style="width:100%" data-act="reviewAsk" data-id="' + p.id + '">✨ Review ' + esc(p.name) + '\'s balance with Claude</button>';
    h += personMonths(l);
    if (l.review) h += '<div class="notice"><span>' + l.review + ' transfer(s) to ' + esc(p.name) + ' need a label.</span><button class="btn small ghost" data-act="reviewPerson" data-id="' + p.id + '">Review</button></div>';
    // what this person uses: tracked apps (Cursor, Apple…) — everything else stays yours
    var U = function (x) { return String(x).toUpperCase().replace(/\s+/g, ' '); };
    var tracked = {}; Object.keys(state.appOwner || {}).forEach(function (k) { if (state.appOwner[k] === p.id) tracked[k] = 1; }); (p.apps || []).forEach(function (a) { tracked[U(a)] = 1; });
    var trows = Object.keys(data.apps).filter(function (a) { return tracked[U(a)]; }).map(function (a) {
      var L = l.charges.filter(function (t) { return t.app === a; }); var sb = data.subs.filter(function (x) { return x.app === a && x.active; })[0];
      return { a: a, n: L.length, sum: L.reduce(function (x, t) { return x + t.egp; }, 0), last: L.length ? L[L.length - 1].time : 0, sub: sb };
    });
    h += '<div class="section-title">What ' + esc(p.name) + ' uses <button data-act="trackApps" data-id="' + p.id + '">+ Track an app</button></div><div class="list">';
    h += trows.length ? trows.map(function (r) {
      return '<div class="item"><div class="appicon" style="background:' + appGrad(r.a) + '">' + esc(initials(r.a)) + '</div><div class="mid"><div class="t">' + esc(r.a) + (r.sub ? ' <span class="pill">' + PERIOD[r.sub.period] + '</span>' : '') + '</div><div class="s"><span>' + r.n + ' charge' + (r.n === 1 ? '' : 's') + (r.last ? ' · last ' + dshort(r.last) : '') + '</span></div></div>' +
        '<div style="display:flex;gap:10px;align-items:center"><div class="amt num">' + fmt(r.sum, 0) + '</div><button class="muted" title="Stop tracking" data-act="untrack" data-app="' + esc(r.a) + '" data-id="' + p.id + '">✕</button></div></div>';
    }).join('') : '<div class="empty">Nothing tracked yet. Tap “+ Track an app” and tick what ' + esc(p.name) + ' uses — for example Cursor or Apple.</div>';
    h += '</div><div style="text-align:right;margin-top:6px"><button class="muted" style="font-size:12.5px;text-decoration:underline" data-act="pickCharges" data-id="' + p.id + '">or pick single charges</button></div>';
    h += '<div class="btnrow mt"><button class="btn small" data-act="addManual" data-kind="payment" data-person="' + p.id + '">+ Paid me</button><button class="btn small ghost" data-act="gamEdit" data-owner="' + p.id + '">+ Gam\'eya</button><button class="btn small ghost" data-act="planEdit" data-owner="' + p.id + '">+ Installment</button><button class="btn small ghost" data-act="addManual" data-kind="charge" data-person="' + p.id + '">+ Charge</button><button class="btn small ghost" data-act="addManual" data-kind="lent" data-person="' + p.id + '">+ Lent</button></div>';
    if (l.gam && l.gam.length) h += gamSection(l.gam, 'Their gam\'eya');
    h += planSection(l.plans || [], p.id);
    var pSubs = data.subs.filter(function (x) { return x.owner === p.id && x.active; });
    if (pSubs.length) {
      h += '<div class="section-title">Their subscriptions <span class="muted num" style="text-transform:none;letter-spacing:0">' + money(pSubs.reduce(function (a, x) { return a + x.perMonth; }, 0), 'EGP', 0) + ' / month</span></div>';
      h += '<div class="tilegrid">' + pSubs.map(function (x) { return appTile(x, Math.round((x.next - new Date().setHours(0, 0, 0, 0)) / 86400000)); }).join('') + '</div>';
    }
    var mine = function (k) { return l.manual.filter(function (m) { return m.kind === k; }).map(manualRow).join(''); };
    h += '<div class="section-title">Charges on your cards <span class="muted num">' + money(l.chargesTotal) + '</span></div><div class="list">' + ((l.charges.slice().reverse().map(txRow).join('') + mine('charge')) || '<div class="empty">None yet. In Edit, tick the cards and subscriptions that are theirs or add shop names — or open any purchase and choose “' + esc(p.name) + '”.</div>') + '</div>';
    h += '<div class="section-title">Paid you back <span class="muted num">' + money(l.paid) + '</span></div><div class="list">' + ((l.payments.slice().reverse().map(txRow).join('') + mine('payment')) || '<div class="empty">No payments found. Add the name their bank transfers show in Edit.</div>') + '</div>';
    var sent = l.sent.slice().reverse().map(txRow).join('') + mine('lent');
    if (sent) h += '<div class="section-title">Money you sent them</div><div class="list">' + sent + '</div>';
    return h;
  }
  function appChecklist(p) {
    var h = '';
    var ao = state.appOwner || {}, since = Date.now() - 183 * 86400000, rows = [];
    Object.keys(data.apps).forEach(function (a) {
      var L = data.apps[a].filter(function (t) { return t.kind === 'purchase' && !t.isMove && !t.hidden; });
      if (!L.length) return;
      var recent = L.filter(function (t) { return t.time >= since; });
      var up = a.toUpperCase().replace(/\s+/g, ' ');
      var mine = ao[up] === p.id || (p.apps || []).some(function (x) { return x.toUpperCase().replace(/\s+/g, ' ') === up; });
      rows.push({ a: a, n: L.length, sum: recent.reduce(function (x, t) { return x + t.egp; }, 0), mine: mine, other: ao[up] && ao[up] !== 'me' && ao[up] !== p.id ? personName(ao[up]) : '', sub: data.subs.some(function (x) { return x.app === a; }) });
    });
    rows.sort(function (x, y) { return (y.mine - x.mine) || (y.sub - x.sub) || (y.sum - x.sum); });
    h += '<div class="label" style="margin:14px 0 2px;font-size:13px">Apps and shops that are theirs</div><div class="muted" style="font-size:12px;margin-bottom:6px">Everything is yours unless you tick it. Ticked ones count as what ' + esc(p.name || 'they') + ' owes you.</div>';
    h += '<input id="pfilter" placeholder="Search apps and shops" style="margin-bottom:6px"><div class="list" id="papps" style="padding:2px 14px;max-height:340px;overflow:auto">' +
      (rows.length ? rows.map(function (r) { return '<label class="kv" data-name="' + esc(r.a.toLowerCase()) + '" style="cursor:pointer"><span>' + esc(r.a) + (r.sub ? ' <span class="pill">subscription</span>' : '') + '<br><span class="muted" style="font-size:12px">' + r.n + ' charge' + (r.n > 1 ? 's' : '') + (r.sum ? ' · ' + money(r.sum, 'EGP', 0) + ' in 6 months' : '') + (r.other ? ' · now ' + esc(r.other) : '') + '</span></span><input type="checkbox" style="width:auto" data-papp="' + esc(r.a) + '"' + (r.mine ? ' checked' : '') + '></label>'; }).join('') : '<div class="empty">No purchases yet.</div>') + '</div>';
    return h;
  }
  function trackSheet(pid) {
    var p = state.people.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    var h = '<h2>What does ' + esc(p.name) + ' use?</h2><div class="subt">Choose when to start counting, their gam\'eya, and the apps that are theirs. Everything else stays yours.</div>';
    // 1. exact start
    h += '<div class="list" style="padding:10px 14px;margin-bottom:12px"><div style="font-weight:600;margin-bottom:6px">Start tracking from</div>' +
      '<div class="stats">' + field('Exact date', '<input id="tfrom" type="date" value="' + esc(p.from || '') + '">') + field('On that day ' + esc(p.name) + ' owed you', '<input id="topen" type="number" inputmode="decimal" value="' + (p.opening || 0) + '">') + '</div>' +
      '<div class="muted" style="font-size:12px">Charges, payments and gam\'eya months before this date are ignored. Use a minus number if you owed them. Leave the date empty to count everything.</div></div>';
    // 2. gam'eya
    var gs = state.gameyas || [];
    h += '<div class="label" style="margin:4px 0 6px;font-size:13px">Gam\'eya</div><div class="list" style="padding:2px 14px">' +
      (gs.length ? gs.map(function (g) {
        var other = g.owner && g.owner !== 'me' && g.owner !== pid ? personName(g.owner) : g.owner === 'me' ? 'yours' : '';
        return '<label class="kv" style="cursor:pointer"><span>' + esc(g.name || "Gam'eya") + '<br><span class="muted" style="font-size:12px">' + fmt(g.amount, 0) + ' / month · ' + g.months + ' months from ' + esc(g.start) + (other && g.owner !== pid ? ' · now ' + esc(other) : '') + '</span></span><input type="checkbox" style="width:auto" data-pgam="' + g.id + '"' + (g.owner === pid ? ' checked' : '') + '></label>';
      }).join('') : '<div class="kv"><span class="muted">No gam\'eya yet</span></div>') + '</div>' +
      '<div class="btnrow mt"><button class="btn small ghost" data-act="gamEdit" data-owner="' + pid + '">+ New gam\'eya for ' + esc(p.name) + '</button><button class="btn small ghost" data-act="planEdit" data-owner="' + pid + '">+ Installment plan</button></div>';
    // 3. apps
    h += appChecklist(p) + '<div class="btnrow mt"><button class="btn" data-act="trackSave" data-id="' + pid + '">Save</button></div>';
    openSheet(h);
  }
  function setTracked(pid, apps) {
    var p = state.people.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    var U = function (x) { return x.toUpperCase().replace(/\s+/g, ' '); };
    state.appOwner = state.appOwner || {};
    Object.keys(state.appOwner).forEach(function (k) { if (state.appOwner[k] === pid && !apps.some(function (x) { return U(x) === k; })) delete state.appOwner[k]; });
    apps.forEach(function (x) { state.appOwner[U(x)] = pid; });
    state.people.forEach(function (o) { if (o.id !== pid) o.apps = (o.apps || []).filter(function (a) { return !apps.some(function (b) { return U(b) === U(a); }); }); });
    p.apps = apps;
  }

  // month by month: what they owed (tracked apps + gam'eya installments + money lent) and what they paid
  function personMonths(l) {
    var p = l.person, from = CT.parseYmd(p.from), M = {}, mk = function (t) { var d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
    var add = function (t, k, v) { var m = mk(t); M[m] = M[m] || { owed: 0, paid: 0, gam: 0, plan: 0 }; M[m][k] += v; };
    var fromOk = function (t) { return !from || t >= from; };
    l.charges.forEach(function (t) { add(t.time, 'owed', t.egp); });
    l.sent.forEach(function (t) { if (t.purpose === 'lent' && !t.beforeFrom && !t.hidden) add(t.time, 'owed', t.egp); });
    l.payments.forEach(function (t) { if ((t.purpose === 'paid' || t.purpose === 'card') && !t.hidden) add(t.time, 'paid', t.egp); });
    l.manual.forEach(function (m) { var t = CT.parseYmd(m.date); if (fromOk(t)) add(t, m.kind === 'payment' ? 'paid' : 'owed', m.amount); });
    (l.plans || []).forEach(function (P) { P.sched.forEach(function (x) { if (x.past && (!from || x.time >= from)) { add(x.time, 'owed', P.amount); add(x.time, 'plan', P.amount); } }); });
    (l.gam || []).forEach(function (G) { G.sched.forEach(function (x) { if (x.past && !x.covered && (!from || x.time >= from)) { add(x.time, 'owed', G.amount); add(x.time, 'gam', G.amount); } if (x.netted && (!from || x.time >= from)) add(x.time, 'paid', x.netted); }); });
    var keys = Object.keys(M).map(Number).sort(function (a, b) { return a - b; });
    if (!keys.length) return '';
    var h = '';
    // payments long before anything you track (they paid for other things back then): offer to start counting later
    var owedKeys = keys.filter(function (k) { return M[k].owed > 0; });
    if (!p.from && owedKeys.length && keys[0] < owedKeys[0]) {
      var early = keys.filter(function (k) { return k < owedKeys[0]; }).reduce(function (a, k) { return a + M[k].paid; }, 0);
      var fk = owedKeys[0], fd = new Date(Math.floor(fk / 12), fk % 12, 1);
      if (early > 0) h += '<div class="notice" style="margin-top:10px"><span>' + esc(p.name) + ' paid you <b class="num">' + money(early, 'EGP', 0) + '</b> before ' + MON[fd.getMonth()] + ' ' + fd.getFullYear() + ', when nothing tracked started. If those payments were for other things, count from ' + MON[fd.getMonth()] + ' ' + fd.getFullYear() + '.</span><button class="btn small ghost" data-act="setFrom" data-id="' + p.id + '" data-from="' + ymd(fd.getTime()) + '">Count from ' + MON[fd.getMonth()] + '</button></div>';
    }
    var bal = Number(p.opening || 0), rows = [];
    keys.forEach(function (k) { if (from && new Date(Math.floor(k / 12), k % 12 + 1, 1).getTime() <= from) return; bal += M[k].owed - M[k].paid; rows.push({ k: k, m: M[k], bal: bal }); });
    h += '<div class="section-title">Month by month</div><div class="list" style="padding:4px 10px"><table class="months"><tr><th>Month</th><th>Owed</th><th>Paid</th><th>Balance</th></tr>' +
      rows.slice(-12).reverse().map(function (r) { var d = new Date(Math.floor(r.k / 12), r.k % 12, 1); return '<tr data-act="monthOpen" data-id="' + p.id + '" data-k="' + r.k + '" style="cursor:pointer"><td>' + MON[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2) + '</td><td class="num">' + fmt(r.m.owed, 0) + (r.m.gam ? '<br><span class="muted" style="font-size:11px">incl. gam\'eya ' + fmt(r.m.gam, 0) + '</span>' : '') + (r.m.plan ? '<br><span class="muted" style="font-size:11px">incl. installments ' + fmt(r.m.plan, 0) + '</span>' : '') + '</td><td class="num" style="color:var(--good)">' + fmt(r.m.paid, 0) + '</td><td class="num">' + (r.bal >= 0 ? '' : '−') + fmt(Math.abs(r.bal), 0) + '</td></tr>'; }).join('') +
      '</table><div class="muted" style="font-size:12px;margin:6px 2px">Tap a month to see every message behind it, and add or remove items. Owed = tracked apps + gam\'eya + installment plans + money you lent. Balance above 0 = they owe you.</div></div>';
    return h;
  }
  // ----- Money trail: cash-outs (Fawry, wallets) and where the cash landed -----
  function destName(t) {
    if (t.kind === 'card_payment') return bankTitle(t.bank) + ' •' + t.last4 + ' card';
    return bankTitle(t.bank) + ' account' + (t.party ? ' · ' + t.party : '');
  }
  function trailRow(S) {
    var fromTxt = S.from.map(function (k) { var c = data.cardMap[k]; return c ? c.bank + ' •' + c.last4 : k; }).join(', ');
    var to = {}; S.dest.forEach(function (d) { var k = destName(d.t); to[k] = (to[k] || 0) + d.amount; });
    var toTxt = Object.keys(to).map(function (k) { return esc(k) + ' <b class="num">' + fmt(to[k], 0) + '</b>'; }).join(' · ');
    return '<button class="item" data-act="trailOpen" data-id="' + S.id + '" style="align-items:flex-start"><div class="appicon" style="background:linear-gradient(135deg,#f5c542,#c8901c);color:#111">⇄</div><div class="mid"><div class="t">' + esc(S.tools.join(' + ')) + ' ×' + S.moves.length + ' · from ' + esc(fromTxt) + '</div>' +
      '<div class="s" style="white-space:normal;display:block;line-height:1.5">' + dlong(S.start) + ' · got ' + fmt(S.net, 0) + ' (fee ' + fmt(S.fee, 0) + ')<br>' + (toTxt ? '→ ' + toTxt : '→ <span class="muted">no deposit found</span>') +
      (S.untraced > 1 ? ' <span class="pill warn">' + fmt(S.untraced, 0) + ' not traced</span>' : ' <span class="pill good">all traced</span>') + (S.manual ? ' <span class="pill">set by you</span>' : '') + '</div></div></button>';
  }
  function trailSheet(id) {
    var S = (data.trail || []).filter(function (x) { return x.id === id; })[0]; if (!S) return;
    var inS = {}; S.dest.forEach(function (d) { inS[d.t.id] = d; });
    var cand = data.txs.filter(function (t) { return (t.kind === 'acct_in' || t.kind === 'card_payment') && !t.hidden && t.time >= S.start - 3600000 && t.time <= S.end + 5 * 86400000; }).sort(function (a, b) { return a.time - b.time; });
    var h = '<h2>Where did it go?</h2><div class="subt">' + esc(S.tools.join(' + ')) + ' · ' + dlong(S.start) + ': ' + S.moves.length + ' cash-out' + (S.moves.length > 1 ? 's' : '') + ', ' + money(S.total, 'EGP', 0) + ' charged, ' + money(S.net, 'EGP', 0) + ' received after fees.</div>';
    h += '<div class="list" style="padding:2px 12px;margin-bottom:10px">' + S.moves.map(function (t) { return '<div class="kv"><span>' + esc(t.merchant) + '<br><span class="muted" style="font-size:12px">' + dshort(t.time) + ' ' + hm(t.time) + ' · ' + esc(t.bank) + ' •' + esc(t.last4) + '</span></span><b class="num">' + fmt(t.egp, 0) + '</b></div>'; }).join('') + '</div>';
    h += '<div class="label" style="font-size:13px;margin-bottom:4px">Money that came in over the next 5 days — tick where this cash went</div><div class="list" style="padding:2px 12px">' +
      (cand.length ? cand.map(function (t) { var d = inS[t.id]; return '<label class="kv" style="cursor:pointer"><span>' + esc(destName(t)) + '<br><span class="muted" style="font-size:12px">' + dshort(t.time) + ' ' + hm(t.time) + (d && d.part ? ' · ' + fmt(d.amount, 0) + ' of it from here' : '') + (t.trailOf && t.trailOf !== S.id ? ' · linked to another cash-out' : '') + '</span></span><span style="display:flex;gap:10px;align-items:center"><b class="num">' + fmt(t.egp, 0) + '</b><input type="checkbox" style="width:auto" data-trail="' + t.id + '"' + (d ? ' checked' : '') + '></span></label>'; }).join('') : '<div class="empty">Nothing came in.</div>') + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="trailSave" data-id="' + S.id + '">Save</button>' + (S.manual ? '<button class="btn ghost" data-act="trailAuto" data-id="' + S.id + '">Back to automatic</button>' : '') + '</div>';
    openSheet(h);
  }
  // ----- One month for one person: every message behind the numbers, add or remove items -----
  var monthQ = '';
  function monthSheet(pid, k) {
    var l = data.peopleMap[pid]; if (!l) return;
    var p = l.person, ms = new Date(Math.floor(k / 12), k % 12, 1).getTime(), me = new Date(Math.floor(k / 12), k % 12 + 1, 1).getTime();
    var inM = function (t) { return t >= ms && t < me; }, nm = esc(p.name);
    var row = function (title, sub, amt, btn, raw, cls) {
      return '<div class="kv" style="align-items:flex-start;padding:9px 0"><span style="min-width:0;flex:1"><span style="display:block">' + title + '</span><span class="muted" style="font-size:12px">' + sub + '</span>' +
        (raw ? '<details style="margin-top:4px"><summary class="muted" style="font-size:12px;cursor:pointer">Message</summary><div class="raw" style="font-size:12px">' + esc(raw) + '</div></details>' : '') + '</span>' +
        '<span style="display:flex;gap:8px;align-items:center;margin-left:8px"><b class="num ' + (cls || '') + '">' + amt + '</b>' + (btn || '') + '</span></div>';
    };
    var bx = function (act, id, label, extra) { return '<button class="chip" style="padding:4px 10px;font-size:12px" data-act="' + act + '" data-tx="' + id + '" data-id="' + pid + '" data-k="' + k + '"' + (extra || '') + '>' + label + '</button>'; };
    var owed = 0, paid = 0, ho = '', hp = '';
    l.charges.filter(function (t) { return inM(t.time); }).forEach(function (t) { owed += t.egp; ho += row(esc(txTitle(t)), dshort(t.time) + ' · ' + esc(t.bank) + ' •' + esc(t.last4) + ' · ' + (t.isSplitPart ? 'split · your part ' + fmt(t.split.mine, 0) : t.autoOwner ? 'tracked app' : 'picked by you'), fmt(t.egp, 0), bx('mRemove', t.id, '✕'), t.raw); });
    l.sent.filter(function (t) { return inM(t.time) && t.purpose === 'lent'; }).forEach(function (t) { owed += t.egp; ho += row('Money you lent', dshort(t.time) + ' · to ' + esc(t.party || ''), fmt(t.egp, 0), bx('mRemove', t.id, '✕'), t.raw); });
    (l.plans || []).forEach(function (P) { P.sched.forEach(function (x) { if (inM(x.time) && x.past) { owed += P.amount; ho += row(esc(P.name) + ' installment', x.i + ' of ' + P.months + ' · installment plan', fmt(P.amount, 0), '<button class="chip" style="padding:4px 10px;font-size:12px" data-act="planEdit" data-id="' + P.id + '">Edit</button>'); } }); });
    (l.gam || []).forEach(function (G) { G.sched.forEach(function (x) { if (inM(x.time) && x.past && x.covered) ho += row(esc(G.name) + ' — their payout month', 'no installment: it comes out of the payout (' + fmt(x.payout, 0) + ' − ' + fmt(G.amount, 0) + ' = ' + fmt(x.handed, 0) + ')', '0', ''); if (inM(x.time) && x.past && !x.covered) { owed += G.amount; ho += row(esc(G.name) + ' installment', 'month ' + x.i + ' of ' + G.months, fmt(G.amount, 0), '<button class="chip" style="padding:4px 10px;font-size:12px" data-act="openGam" data-id="' + G.id + '">Open</button>'); } if (inM(x.time) && x.netted) { paid += x.netted; hp += row('Kept from their gam\'eya payout', 'counts as this month\'s installment', fmt(x.netted, 0), '', '', 'plus'); } }); });
    l.manual.filter(function (m) { return inM(CT.parseYmd(m.date)); }).forEach(function (m) {
      var r = row(esc(m.note || ({ payment: 'Paid you', lent: 'Lent', charge: 'Charge', adjust: 'Balance set by you' })[m.kind]), dshort(CT.parseYmd(m.date)) + ' · added by hand', fmt(m.amount, 0), '<button class="chip" style="padding:4px 10px;font-size:12px" data-act="mManualDel" data-mid="' + m.id + '" data-id="' + pid + '" data-k="' + k + '">✕</button>', '', m.kind === 'payment' ? 'plus' : '');
      if (m.kind === 'payment') { paid += m.amount; hp += r; } else { owed += m.amount; ho += r; }
    });
    l.payments.filter(function (t) { return inM(t.time) && (t.purpose === 'paid' || t.purpose === 'card'); }).forEach(function (t) { paid += t.egp; hp += row(esc(t.party || 'Payment'), dshort(t.time) + ' ' + hm(t.time) + ' · ' + esc(bankTitle(t.bank)) + (t.via ? ' · ' + esc(t.via) : ''), fmt(t.egp, 0), bx('mRemove', t.id, '✕'), t.raw, 'plus'); });
    // messages this month that are not counted: add them
    var counted = {}; l.charges.concat(l.payments, l.sent).forEach(function (t) { if (t.purpose !== 'review' && t.purpose !== 'gift' && t.purpose !== 'ignore') counted[t.id] = 1; });
    var others = data.txs.filter(function (t) { return inM(t.time) && !t.hidden && !counted[t.id] && !t.isMove && (t.kind === 'purchase' || t.kind === 'acct_in' || t.kind === 'acct_out' || t.kind === 'card_payment'); })
      .filter(function (t) { return !monthQ || (txTitle(t) + ' ' + (t.party || '') + ' ' + (t.merchant || '')).toLowerCase().indexOf(monthQ) >= 0; })
      .sort(function (a, b) { return (b.person === pid) - (a.person === pid) || b.time - a.time; });
    var ha = others.slice(0, 60).map(function (t) {
      var btns = t.kind === 'purchase' ? bx('mAdd', t.id, 'Theirs', ' data-as="charge"') : t.kind === 'acct_out' ? bx('mAdd', t.id, 'Lent', ' data-as="lent"') + bx('mAdd', t.id, 'Payout', ' data-as="payout"') : bx('mAdd', t.id, 'Paid me', ' data-as="paid"');
      var what = t.kind === 'purchase' ? 'purchase · ' + esc(t.bank) + ' •' + esc(t.last4) : t.kind === 'acct_out' ? 'you sent' + (t.party ? ' to ' + esc(t.party) : '') : 'came in' + (t.party ? ' from ' + esc(t.party) : '');
      return row(esc(txTitle(t)), dshort(t.time) + ' · ' + what + (t.person === pid ? ' · <span style="color:var(--warn)">' + esc(PURPOSE[t.purpose] || 'not counted') + '</span>' : ''), fmt(t.egp, 0), btns, t.raw);
    }).join('');
    var d = new Date(ms), before = 0;
    var h = '<h2>' + nm + ' · ' + MON[d.getMonth()] + ' ' + d.getFullYear() + '</h2><div class="subt">Owed <b class="num">' + fmt(owed, 0) + '</b> · paid <b class="num" style="color:var(--good)">' + fmt(paid, 0) + '</b> · this month ' + (owed - paid >= 0 ? nm + ' owes ' : 'you owe ') + '<b class="num">' + fmt(Math.abs(owed - paid), 0) + '</b></div>';
    h += '<div class="label" style="font-size:13px;margin:6px 0 2px">What ' + nm + ' owed</div><div class="list" style="padding:0 12px">' + (ho || '<div class="empty">Nothing</div>') + '</div>';
    h += '<div class="label" style="font-size:13px;margin:12px 0 2px">What ' + nm + ' paid</div><div class="list" style="padding:0 12px">' + (hp || '<div class="empty">Nothing</div>') + '</div>';
    h += '<div class="label" style="font-size:13px;margin:12px 0 4px">Add from this month\'s messages</div><input id="monthq" data-id="' + pid + '" data-k="' + k + '" placeholder="Search name or shop" value="' + esc(monthQ) + '" style="margin-bottom:6px">' +
      '<div class="list" id="monthadd" style="padding:0 12px;max-height:380px;overflow:auto">' + (ha || '<div class="empty">No other messages</div>') + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="pickDone">Done</button></div>';
    var scrollTop = sheetOpen ? sheetOpen.sh.scrollTop : 0, reopen = sheetOpen && sheetOpen.monthKey === pid + ':' + k;
    openSheet(h);
    sheetOpen.monthKey = pid + ':' + k;
    if (reopen) { sheetOpen.sh.scrollTop = scrollTop; sheetOpen.sh.classList.add('show'); sheetOpen.scrim.classList.add('show'); }
  }
  // ----- Installment plans on your card (yours or a shared person's) -----
  function planSection(list, pid) {
    var h = '<div class="section-title">Installment plans <button data-act="planEdit" data-owner="' + (pid || 'me') + '">+ Add</button></div><div class="list">';
    if (!list.length) return h + '<div class="empty">Something bought on your card in installments (تقسيط)? Add it — banks often send no SMS for each installment.</div></div>';
    return h + list.map(function (P) {
      return '<button class="item" data-act="planEdit" data-id="' + P.id + '"><div class="appicon" style="background:' + appGrad(P.name) + '">÷</div><div class="mid"><div class="t">' + esc(P.name) + (P.owner !== 'me' && !pid ? ' <span class="pill aly">' + esc(personName(P.owner)) + '</span>' : '') + '</div><div class="s"><span>' + fmt(P.amount, 0) + ' / month · ' + (P.finished ? 'finished' : P.done + ' of ' + P.months + ' paid' + (P.next ? ' · next ' + dshort(P.next.time) : '')) + '</span></div></div><div class="amt num">' + fmt(P.left, 0) + '<small>left</small></div></button>';
    }).join('') + '</div>';
  }
  function planSheet(id, owner) {
    var g = id ? (state.plans.filter(function (x) { return x.id === id; })[0] || {}) : { name: '', amount: '', months: 12, start: ymd(Date.now()).slice(0, 7), dueDay: 1, owner: owner || 'me' };
    var h = '<h2>' + (id ? 'Edit installment plan' : 'Add an installment plan') + '</h2><div class="subt">A purchase on your card paid monthly (تقسيط). Each month that passes counts as owed by whoever it belongs to.</div>';
    h += field('What was bought', '<input id="pln" value="' + esc(g.name || '') + '" placeholder="e.g. Laptop, phone">');
    h += field('Whose is it?', seg('plow', [['me', 'Mine']].concat(state.people.map(function (p) { return [p.id, p.name]; })), g.owner || 'me'));
    h += '<div class="stats">' + field('Monthly installment (EGP)', '<input id="pla" type="number" inputmode="decimal" value="' + (g.amount || '') + '">') + field('Number of months', '<input id="plm" type="number" value="' + (g.months || 12) + '">') + '</div>';
    h += '<div class="stats">' + field('First installment month', '<input id="pls" type="month" value="' + esc(g.start || '') + '">') + field('Day of month', '<input id="pld" type="number" min="1" max="28" value="' + (g.dueDay || 1) + '">') + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="planSave" data-id="' + (id || '') + '">Save</button>' + (id ? '<button class="btn danger" data-act="planDel" data-id="' + id + '">Delete</button>' : '') + '</div>';
    openSheet(h);
  }

  // ----- Review a shared person's balance with Claude -----
  var reviewRefs = {}, review = null;
  function reviewData(pid) {
    var l = data.peopleMap[pid], p = l.person, from = CT.parseYmd(p.from) || 0, refs = {}, n = 0, items = [];
    var ref = function (t) { var r = 'i' + (++n); refs[r] = t.id; return r; };
    var counted = {};
    l.charges.forEach(function (t) { counted[t.id] = 1; items.push({ ref: ref(t), date: ymd(t.time), type: 'charge_counted', amount: Math.round(t.egp), shop: t.app || t.merchant, why: t.isSplitPart ? 'split' : t.autoOwner ? 'tracked app' : 'picked' }); });
    l.payments.forEach(function (t) { counted[t.id] = 1; items.push({ ref: ref(t), date: ymd(t.time), type: (t.purpose === 'paid' || t.purpose === 'card') ? 'payment_counted' : 'payment_not_counted', amount: Math.round(t.egp), from: t.party }); });
    l.sent.forEach(function (t) { counted[t.id] = 1; items.push({ ref: ref(t), date: ymd(t.time), type: 'sent_to_them:' + (t.purpose || 'review'), amount: Math.round(t.egp), to: t.party }); });
    // other transfers in the same period that might belong to them (not salary, not your own card payments)
    var salaryRe = new RegExp((state.incomeNames || []).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') || '^$', 'i');
    data.txs.filter(function (t) { return !counted[t.id] && !t.hidden && t.time >= from && (t.kind === 'acct_in' || t.kind === 'acct_out') && !salaryRe.test(t.party || '') && !t.trailOf; })
      .slice(0, 120).forEach(function (t) { items.push({ ref: ref(t), date: ymd(t.time), type: t.kind === 'acct_in' ? 'other_money_in' : 'other_money_out', amount: Math.round(t.egp), party: t.party || '' }); });
    // their apps' charges you did not track, if the shop looks like a tracked app
    var gams = (l.gam || []).map(function (G) { return { name: G.name, monthly: G.amount, months: G.months, start: G.g.start, payoutTurns: G.sched.filter(function (x) { return x.turn; }).map(function (x) { return x.ym; }), payoutEach: Math.round(G.payout) }; });
    reviewRefs = refs;
    return { person: p.name, namesOnTheirTransfers: p.names, trackingFrom: p.from || 'everything', openingBalance: p.opening || 0,
      trackedApps: Object.keys(state.appOwner || {}).filter(function (k) { return state.appOwner[k] === pid; }), gameya: gams,
      installmentPlans: (l.plans || []).map(function (P) { return { name: P.name, monthly: P.amount, months: P.months, start: P.p.start }; }),
      balanceNow: Math.round(l.balance), owedTotal: Math.round(l.chargesTotal + l.lent), paidTotal: Math.round(l.paid), items: items.sort(function (a, b) { return a.date < b.date ? -1 : 1; }) };
  }
  var REVIEW_SYS = 'You check a shared-money ledger in Flosna, a personal finance app in Egypt (amounts in EGP). The user lends their credit card to a person (partner, family or friend) ' +
    'for some apps/subscriptions, may run a gam\'eya (rotating savings group) for them (monthly installment; on their payout turn the user hands them the pot, sometimes minus that month\'s installment), ' +
    'may have bought things on the user\'s card in installments (installmentPlans; banks send no SMS for each installment), dollar subscriptions cost a bit more than the rate because of bank fees, ' +
    'and the person pays the user back by bank transfer, often one transfer that covers the gam\'eya installment plus subscriptions. ' +
    'Find mistakes: payments counted that are probably not from this person or not for this, payments from them that are missing (look at other_money_in for their name or regular amounts), ' +
    'transfers to them that should be a loan or a gam\'eya payout, duplicates, and months that do not add up. Be careful and only suggest changes you can justify from the data. ' +
    'Reply with JSON only, no other text: {"summary":"2-4 plain sentences in simple English: is the balance right, and why","suggestions":[{"ref":"i12","action":"remove|paid|charge|lent|payout|gift","reason":"short"}],"questions":["anything you need the user to confirm"]}. ' +
    'action meanings: remove = stop counting this item; paid = count this money_in as their payment; charge = count this purchase as theirs; lent/payout/gift = label this transfer to them. At most 15 suggestions.';
  function reviewAsk(pid) {
    var l = data.peopleMap[pid]; if (!l) return;
    if (!A || !A.askClaude) { toast('Ask Claude works in the phone app'); return; }
    if (!A.hasKey()) { toast('Add your Claude API key in Advisor → Ask Claude first'); return; }
    openSheet('<h2>Review ' + esc(l.person.name) + '\'s balance with Claude</h2><div class="subt">Claude checks every payment, charge and transfer and suggests fixes. You choose which to apply.</div>' +
      '<div class="notice" style="margin:8px 0"><span>This sends ' + esc(l.person.name) + '\'s items and your other transfers since ' + esc(l.person.from || 'the start') + ' — dates, amounts, names and shops (not the SMS text, not card or account numbers) — to Claude with your own key.</span></div>' +
      '<div class="btnrow mt"><button class="btn" data-act="reviewSend" data-id="' + pid + '">Review now</button></div>');
  }
  function reviewSend(pid) {
    var payload = reviewData(pid);
    review = { pid: pid, busy: true };
    var body = JSON.stringify({ model: state.claudeModel || MODELS[0][0], max_tokens: 2500, system: REVIEW_SYS, messages: [{ role: 'user', content: JSON.stringify(payload) }] });
    A.askClaude('rv' + Date.now(), body);
    openSheet('<h2>Claude is reviewing…</h2><div class="subt">This takes up to a minute.</div><div class="empty">⏳</div>');
  }
  function reviewResult(res) {
    var pid = review && review.pid; review = null;
    var out = null, err = '';
    try {
      var j = JSON.parse(res.body);
      if (res.status !== 200) err = (j.error && j.error.message) || ('Error ' + res.status);
      else { var txt = (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join(''); var m = txt.match(/\{[\s\S]*\}/); out = JSON.parse(m ? m[0] : txt); }
    } catch (e) { err = err || 'Could not read the answer — try again.'; }
    if (!pid) return;
    if (err || !out) { openSheet('<h2>Review failed</h2><div class="subt">' + esc(err) + '</div>'); return; }
    var byId = {}; data.txs.forEach(function (t) { byId[t.id] = t; });
    var NAMES = { remove: 'Stop counting', paid: 'Count as their payment', charge: 'Count as theirs', lent: 'Mark as money lent', payout: "Mark as gam'eya payout", gift: 'Mark as gift' };
    var sug = (out.suggestions || []).filter(function (x) { return reviewRefs[x.ref] && byId[reviewRefs[x.ref]] && NAMES[x.action]; });
    var h = '<h2>Claude\'s review</h2><div class="subt">' + esc(out.summary || '') + '</div>';
    if (sug.length) {
      h += '<div class="label" style="font-size:13px;margin:8px 0 4px">Suggested fixes</div><div class="list" style="padding:0 12px">' + sug.map(function (x, i) {
        var t = byId[reviewRefs[x.ref]];
        return '<div class="kv" style="align-items:flex-start;padding:10px 0"><span style="flex:1;min-width:0"><b>' + NAMES[x.action] + '</b>: ' + esc(txTitle(t)) + ' <span class="num">' + fmt(t.egp, 0) + '</span><br><span class="muted" style="font-size:12px">' + dshort(t.time) + ' ' + new Date(t.time).getFullYear() + ' · ' + esc(x.reason || '') + '</span></span>' +
          '<button class="chip" style="padding:4px 10px;font-size:12px;margin-left:8px" data-act="reviewApply" data-tx="' + t.id + '" data-as="' + x.action + '" data-id="' + pid + '">Apply</button></div>';
      }).join('') + '</div><button class="btn ghost mt" style="width:100%" data-act="reviewApplyAll" data-id="' + pid + '" data-all="' + esc(JSON.stringify(sug.map(function (x) { return [reviewRefs[x.ref], x.action]; }))) + '">Apply all ' + sug.length + '</button>';
    } else h += '<div class="empty">No changes suggested.</div>';
    if ((out.questions || []).length) h += '<div class="label" style="font-size:13px;margin:12px 0 4px">Claude asks</div><div class="list" style="padding:8px 14px">' + out.questions.map(function (q) { return '<div style="margin:4px 0">• ' + esc(q) + '</div>'; }).join('') + '</div>';
    h += '<div class="muted" style="font-size:12px;margin-top:8px">Claude can be wrong — check each fix. You can undo any of them from the month page (✕ or Add).</div><div class="btnrow mt"><button class="btn" data-act="pickDone">Done</button></div>';
    openSheet(h);
  }
  function applyFix(txId, action, pid) {
    var tx = data.txs.filter(function (x) { return x.id === txId; })[0]; if (!tx) return;
    var ov = state.overrides[tx.id] = state.overrides[tx.id] || {};
    if (action === 'remove') { if (tx.kind === 'purchase') ov.owner = 'me'; else if (tx.kind === 'acct_out') ov.purpose = 'gift'; else ov.purpose = 'ignore'; }
    else if (action === 'charge') ov.owner = pid;
    else { ov.person = pid; ov.purpose = action; }
  }
  // ----- First-run guide (also in Settings → How to use Flosna) -----
  function guideSheet() {
    var step = function (n, t, d, btn) { return '<div class="kv" style="align-items:flex-start;padding:10px 0"><span style="display:flex;gap:12px"><b style="min-width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px">' + n + '</b><span><b>' + t + '</b><br><span class="muted" style="font-size:12.5px">' + d + '</span></span></span>' + (btn || '') + '</div>'; };
    var b = function (act, label) { return '<button class="chip" style="padding:4px 10px;font-size:12px;margin-left:8px;white-space:nowrap" data-act="' + act + '">' + label + '</button>'; };
    openSheet('<h2>Welcome to Flosna · فلوسنا</h2><div class="subt">Everything is read and kept on your phone. Set it up once:</div><div class="list" style="padding:0 14px">' +
      step(1, IOS ? 'Connect your bank messages' : 'Allow SMS', IOS ? 'A Shortcuts automation hands each bank SMS to Flosna.' : 'Flosna reads only bank and payment messages. Cards, limits and bills appear by themselves.', b(IOS ? 'iosHelp' : 'perm', 'Do it')) +
      step(2, 'Add who uses your card', 'Your partner, family or a friend. Tap the <b>Shared</b> button at the top → <b>+ Add person</b>, with the name their bank transfers show.', b('guideShared', 'Open')) +
      step(3, 'Choose what is theirs', 'On their page: <b>Tracking from</b> an exact date, their <b>gam\'eya</b>, and <b>+ Track an app</b> for the apps they use (e.g. a subscription). Everything else stays yours.') +
      step(4, 'Check month by month', 'Tap any month to see the messages behind it, add or remove items, or <b>Set balance</b> if you agreed on a number.') +
      step(5, 'Optional: let Claude review it', 'Add your own Claude API key (from console.anthropic.com) in Advisor → Ask Claude. Then <b>✨ Review with Claude</b> suggests fixes; you decide what to apply. Each review is a small paid request on your key.', b('guideAdvisor', 'Open')) +
      step(6, 'Make it yours', 'Settings: your salary and bonuses, money-move apps (Fawry, wallets), payment reminders, other banks\' message formats, and 50 looks.') +
      '</div><div class="btnrow mt"><button class="btn" data-act="guideDone">Start</button></div>');
  }
  function balanceSheet(pid) {
    var l = data.peopleMap[pid]; if (!l) return;
    openSheet('<h2>Set ' + esc(l.person.name) + '\'s balance</h2><div class="subt">If you know the real number, set it. Flosna adds one “balance set by you” line today so the total matches; later messages keep counting from there.</div>' +
      '<div class="kv"><span>Flosna\'s balance now</span><b class="num">' + (l.balance >= 0 ? esc(l.person.name) + ' owes ' : 'you owe ') + fmt(Math.abs(l.balance), 2) + '</b></div>' +
      field('Right now, ' + esc(l.person.name) + ' owes you (use minus if you owe them)', '<input id="balv" type="number" inputmode="decimal" value="' + Math.round(l.balance * 100) / 100 + '">') +
      field('Note (optional)', '<input id="baln" placeholder="e.g. agreed on WhatsApp">') +
      '<div class="btnrow mt"><button class="btn" data-act="balSave" data-id="' + pid + '">Save</button></div>');
  }
  function personEditSheet(id) {
    var p = id ? (state.people.filter(function (x) { return x.id === id; })[0] || {}) : { name: '', names: [], rules: [], from: '', opening: 0, payLag: false };
    var h = '<h2>' + (id ? 'Edit ' + esc(p.name) : 'Add a shared person') + '</h2><div class="subt">A partner, family member or friend who uses your credit cards.</div>';
    h += field('Name', '<input id="pn" value="' + esc(p.name) + '" placeholder="e.g. Sara (wife)">');
    h += field('Names on their bank transfers (comma separated) — their payments to you are matched by these', '<input id="pnames" value="' + esc((p.names || []).join(', ')) + '" placeholder="e.g. SARA AHMED, سارة أحمد">');
    h += field('Other shop names that are always theirs (optional, comma separated)', '<input id="prules" value="' + esc((p.rules || []).join(', ')) + '" placeholder="e.g. APPLE.COM, NETFLIX">');
    var owners = {};
    state.people.forEach(function (o) { (o.cards || []).forEach(function (k) { owners['c:' + k] = o; }); (o.apps || []).forEach(function (a) { owners['a:' + a.toUpperCase()] = o; }); });
    var chk = function (attr, val, label, sub, on, taken) {
      return '<label class="kv" style="cursor:pointer"><span>' + label + (sub ? '<br><span class="muted" style="font-size:12px">' + sub + '</span>' : '') + '</span><input type="checkbox" style="width:auto" ' + attr + '="' + esc(val) + '" ' + (on ? 'checked' : '') + '></label>' + (taken ? '' : '');
    };
    h += appChecklist(p);
    h += '<div class="stats">' + field('Count from (optional)', '<input id="pfrom" type="date" value="' + esc(p.from || '') + '">') + field('They owed you then', '<input id="popen" type="number" inputmode="decimal" value="' + (p.opening || 0) + '">') + '</div>';
    h += '<label style="display:flex;gap:10px;align-items:center;margin:10px 0;font-size:14px"><input type="checkbox" id="plag" style="width:auto" ' + (p.payLag ? 'checked' : '') + '> They usually pay a month\'s charges during the next month</label>';
    h += '<div class="btnrow mt"><button class="btn" data-act="personSave" data-id="' + (id || '') + '">Save</button>' + (id ? '<button class="btn danger" data-act="personDel" data-id="' + id + '">Remove</button>' : '') + '</div>';
    openSheet(h);
  }

  // ----- Gam'eya (rotating savings group) -----
  function gamOwnerName(G) { return G.owner === 'me' ? 'You' : personName(G.owner); }
  function gamRow(G) {
    var nx = G.nextTurn, sub = G.done ? 'finished' : (G.behind && (G.owner === 'me' || G.g.payTo) ? '<span class="pill warn">' + fmt(G.behind, 0) + ' behind</span>' : G.owner === 'me' || G.g.payTo ? 'up to date' : 'month ' + Math.min(G.months, G.sched.filter(function (x) { return x.past; }).length) + ' of ' + G.months) + (nx ? ' · payout ' + MON[new Date(nx.time).getMonth()] + ' ' + new Date(nx.time).getFullYear() : '');
    return rowDel('<button class="item" data-act="openGam" data-id="' + G.id + '"><div class="appicon" style="border-radius:14px;background:' + appGrad(G.name) + '">🤝</div><div class="mid"><div class="t">' + esc(G.name) + ' <span class="pill' + (G.owner === 'me' ? '' : ' aly') + '">' + esc(gamOwnerName(G)) + '</span></div><div class="s"><span>' + fmt(G.amount, 0) + ' / month · ' + G.months + ' months · ' + sub + '</span></div></div><div class="amt num">' + fmt(G.payout, 0) + '<small>payout</small></div></button>', 'gam', G.id);
  }
  function gamSection(list, title) {
    var h = '<div class="section-title">' + (title || "Gam'eya") + ' <button data-act="gamEdit">+ New gam\'eya</button></div><div class="list">';
    return h + (list.length ? list.map(gamRow).join('') : '<div class="empty">A gam\'eya for you or for someone you pay it for. Tap “+ New gam\'eya”.</div>') + '</div>';
  }
  function viewGam(id) {
    var G = data.gameyas.filter(function (x) { return x.id === id; })[0];
    if (!G) { gamId = null; return viewShared(); }
    var h = '<button class="chip" data-act="closeGam" style="margin-bottom:12px">‹ Back</button>';
    h += '<div class="hero"><div style="display:flex;justify-content:space-between;align-items:center"><div class="label">' + esc(G.name) + ' · ' + esc(gamOwnerName(G)) + '</div><button class="muted" style="font-size:13px" data-act="gamEdit" data-id="' + G.id + '">Edit</button></div>' +
      '<div class="big num">' + money(G.payout, 'EGP', 0) + '</div><div class="sub">payout per turn · ' + fmt(G.amount, 0) + ' a month for ' + G.months + ' months (total ' + fmt(G.total, 0) + ')' + (G.g.netTurn !== false ? '<br>Handed over on a turn: <b>' + fmt(G.payout - G.amount, 0) + '</b> — that month\'s ' + fmt(G.amount, 0) + ' installment stays in the pot' : '') + '</div>' +
      (G.owner !== 'me' && !G.g.payTo
        ? '<div class="stats"><div class="stat"><div class="l">Installments due so far</div><div class="v num">' + money(G.dueSum, 'EGP', 0) + '</div></div><div class="stat"><div class="l">Payouts handed over</div><div class="v num" style="color:var(--good)">' + money(G.sched.filter(function (x) { return x.turn && x.got; }).reduce(function (a, x) { return a + x.handed; }, 0), 'EGP', 0) + '</div></div></div></div>'
        : '<div class="stats"><div class="stat"><div class="l">Paid so far</div><div class="v num">' + money(G.paidSum, 'EGP', 0) + '</div></div><div class="stat"><div class="l">' + (G.behind ? 'Behind' : 'Received') + '</div><div class="v num" style="color:' + (G.behind ? 'var(--bad)' : 'var(--good)') + '">' + money(G.behind || G.gotSum, 'EGP', 0) + '</div></div></div></div>');
    if (G.owner !== 'me') h += '<div class="muted" style="font-size:12.5px;margin:8px 2px">Each installment due is added to what ' + esc(personName(G.owner)) + ' owes you; their transfers to you pay it off.</div>';
    h += '<div class="section-title">Months</div><div class="list">';
    G.sched.forEach(function (x) {
      var d = new Date(x.time);
      h += '<div class="item"><div class="mid"><div class="t">' + x.i + '. ' + MON[d.getMonth()] + ' ' + d.getFullYear() + '</div><div class="s"><span>' + (x.auto ? 'found transfer ' + dshort(x.auto.time) : x.past ? 'due' : 'upcoming') + '</span>' + (x.turn ? '<span class="pill good">payout ' + fmt(x.payout, 0) + (x.covered ? ' → ' + fmt(x.handed, 0) + ' after this month\'s ' + fmt(G.amount, 0) : '') + '</span>' : '') + '</div></div>' +
        '<div style="display:flex;gap:6px">' + (x.covered ? '<span class="pill good" style="align-self:center">from payout</span>' : '<button class="chip' + (x.paid ? ' on' : '') + '" data-act="gamTick" data-id="' + G.id + '" data-ym="' + x.ym + '" data-f="paid">' + (x.paid ? '✓ paid' : 'paid?') + '</button>') +
        (x.turn ? '<button class="chip' + (x.got ? ' on' : '') + '" data-act="gamTick" data-id="' + G.id + '" data-ym="' + x.ym + '" data-f="got">' + (x.got ? '✓ received' : 'received?') + '</button>' : '') + '</div></div>';
    });
    return h + '</div>';
  }
  function gamSheet(id, owner) {
    var g = id ? (state.gameyas.filter(function (x) { return x.id === id; })[0] || {}) : { name: "Gam'eya", amount: '', months: 10, start: ymd(Date.now()).slice(0, 7), dueDay: 1, turns: [], owner: owner || 'me', payTo: '' };
    var h = '<h2>' + (id ? 'Edit gam\'eya' : 'New gam\'eya') + '</h2><div class="subt">Everyone pays the same amount each month; each month one member takes the whole pot.</div>';
    h += field('Name', '<input id="gn" value="' + esc(g.name || '') + '">');
    h += field('Whose gam\'eya is it?', seg('gown', [['me', 'Mine']].concat(state.people.map(function (p) { return [p.id, p.name]; })), g.owner || 'me'));
    h += '<div class="stats">' + field('Monthly installment (EGP)', '<input id="ga" type="number" inputmode="decimal" value="' + (g.amount || '') + '">') + field('Number of months', '<input id="gm" type="number" value="' + (g.months || 10) + '">') + '</div>';
    h += '<div class="stats">' + field('First month', '<input id="gs" type="month" value="' + esc(g.start || '') + '">') + field('Pay by day', '<input id="gd" type="number" min="1" max="28" value="' + (g.dueDay || 1) + '">') + '</div>';
    h += '<label style="display:flex;gap:10px;align-items:center;margin:8px 0;font-size:14px"><input type="checkbox" id="gnet" style="width:auto" ' + (g.netTurn !== false ? 'checked' : '') + '> On a payout month, no installment is paid — it comes out of the payout</label>';
    h += field('Payout turn(s) — month numbers, e.g. 5 or 5, 7 for two half turns', '<input id="gt" value="' + esc((g.turns || []).join(', ')) + '" placeholder="e.g. 5">');
    h += field('Name on your transfers to the organizer (optional — ticks months automatically)', '<input id="gp" value="' + esc(g.payTo || '') + '" placeholder="e.g. MOHAMED ALI">');
    h += '<div class="btnrow mt"><button class="btn" data-act="gamSave" data-id="' + (id || '') + '">Save</button>' + (id ? '<button class="btn danger" data-act="gamDel" data-id="' + id + '">Delete</button>' : '') + '</div>';
    openSheet(h);
  }

  // ----- Activity -----
  function txIcon(t) {
    if (t.kind === 'purchase' && t.isMove) return '<div class="ic" style="background:rgba(245,181,68,.14);color:var(--warn)">⇄</div>';
    if (t.kind === 'purchase') return appIcon(t.app || t.merchant);
    if (t.kind === 'card_payment' || t.kind === 'acct_in') return '<div class="ic in">↓</div>';
    return '<div class="ic out">↑</div>';
  }
  function txTitle(t) {
    if (t.kind === 'purchase') return t.merchant + (t.app && t.app.toUpperCase() !== String(t.merchant).toUpperCase() ? '' : '');
    if (t.cashback) return 'Cashback on card •' + t.last4;
    if (t.kind === 'card_payment') return 'Payment to card •' + t.last4;
    if (t.kind === 'acct_in') return 'From ' + (t.party || 'transfer');
    return 'To ' + (t.party || 'transfer');
  }
  function txRow(t) {
    var plus = t.kind === 'card_payment' || t.kind === 'acct_in';
    var chips = '';
    if (t.kind === 'purchase' || t.kind === 'card_payment') chips += '<span>' + t.bank + ' •' + t.last4 + '</span>';
    else chips += '<span>' + (t.instapay ? 'InstaPay' : t.last4 ? 'Account •' + t.last4 : 'Account') + '</span>';
    chips += '<span>' + dshort(t.time) + '</span>';
    if (t.person && t.kind === 'purchase') chips += '<span class="pill aly">' + esc(personName(t.person)) + (t.autoOwner ? ' · auto' : '') + '</span>';
    if (t.person && t.kind !== 'purchase') chips += '<span class="pill ' + (t.purpose === 'review' ? 'warn' : 'aly') + '">' + esc(personName(t.person)) + ' · ' + (PURPOSE[t.purpose] || '') + '</span>';
    if (t.split) chips += '<span class="pill aly">Split · ' + esc(personName(t.split.person)) + ' ' + fmt(t.split.egp, 0) + '</span>';
    if (t.isMove) chips += '<span class="pill warn">' + esc(t.moveTool || 'Money move') + ' · fee ' + fmt(t.moveFee) + '</span>';
    var lo = (state.loans || []).length ? loanOfTx(t.id) : null;
    if (lo) chips += '<span class="pill">loan · ' + esc(lo.name) + '</span>';
    if (t.trailOf && state.trackTrail !== false) chips += '<span class="pill">cash from a money move</span>';
    if (t.cashback) chips += '<span class="pill good">Cashback</span>';
    if (t.debit) chips += '<span class="pill">Debit</span>';
    if (t.isSub) chips += '<span class="pill blue">' + PERIOD[t.subPeriod] + '</span>';
    if (t.hidden) chips += '<span class="pill">Excluded</span>';
    var amt = (plus ? '+' : '') + fmt(t.amount) + (t.cur !== 'EGP' ? ' ' + t.cur : '');
    var sub = t.cur !== 'EGP' ? '<small>≈ EGP ' + fmt(t.egp) + '</small>' : '';
    return '<button class="item" data-act="tx" data-id="' + t.id + '">' + txIcon(t) + '<div class="mid"><div class="t">' + esc(txTitle(t)) + '</div><div class="s">' + chips + '</div></div><div class="amt num ' + (plus ? 'plus' : '') + '">' + amt + sub + '</div></button>';
  }
  function manualRow(m) {
    var plus = m.kind === 'payment';
    var nm = personName(m.person);
    var label = m.kind === 'payment' ? nm + ' paid you' : m.kind === 'lent' ? 'Lent to ' + nm : m.kind === 'adjust' ? 'Balance set by you' : 'Charge for ' + nm;
    return '<button class="item" data-act="manual" data-id="' + m.id + '"><div class="ic aly">✎</div><div class="mid"><div class="t">' + esc(m.note || label) + '</div><div class="s"><span>' + label + '</span><span>' + dshort(CT.parseYmd(m.date)) + '</span><span class="pill">Manual</span></div></div><div class="amt num ' + (plus ? 'plus' : '') + '">' + (plus ? '+' : '') + fmt(m.amount) + '</div></button>';
  }
  function viewActivity() {
    var banksSeen = {}; data.cards.forEach(function (c) { if (c.bank !== 'INSTAPAY') banksSeen[c.bank] = 1; });
    var chips = [['all', 'All'], ['me', 'Me'], ['shared', 'Shared people']].concat(Object.keys(banksSeen).map(function (b) { return [b, bankTitle(b)]; })).concat([['subs', 'Subscriptions'], ['moves', 'Money moves'], ['debit', 'Debit card'], ['in', 'Money in'], ['acct', 'Account']]);
    var h = '<input id="search" placeholder="Search shop or name" value="' + esc(search) + '" style="margin-bottom:10px">';
    h += '<div class="chips">' + chips.map(function (c) { return '<button class="chip ' + (filter === c[0] ? 'on' : '') + '" data-act="filter" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (data.dups && data.dups.length) h += '<button class="notice" data-act="dupOpen" style="width:100%;text-align:left;margin:2px 0 8px"><span>' + (dupCount() === 1 ? '1 charge may be counted twice' : dupCount() + ' charges may be counted twice') + '</span><span class="pill warn">Check ›</span></button>';
    var list = data.txs.filter(function (t) {
      if (search && (txTitle(t) + ' ' + (t.party || '')).toLowerCase().indexOf(search.toLowerCase()) < 0) return false;
      switch (filter) {
        case 'me': return t.kind === 'purchase' && t.owner === 'me' && !t.isMove;
        case 'shared': return !!t.person || !!t.split;

        case 'subs': return t.isSub;
        case 'moves': return t.isMove;
        case 'debit': return t.debit || /-ACCT$/.test(t.cardKey || '');
        case 'in': return t.kind === 'card_payment' || t.kind === 'acct_in';
        case 'acct': return t.kind === 'acct_in' || t.kind === 'acct_out';
        default: if (banksSeen[filter]) return t.bank === filter;
      }
      return true;
    });
    if (filter === 'me' || filter === 'shared' || (CT.BANK_NAMES[filter] || banksSeen[filter]) || filter === 'subs' || filter === 'moves') {
      var month = new Date(); month = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
      var spent = list.filter(function (t) { return t.kind === 'purchase' && t.time >= month && !t.hidden && (filter === 'moves' || !t.isMove); }).reduce(function (a, t) { return a + (filter === 'me' ? myPart(t) : filter === 'shared' && t.split ? t.split.egp : t.egp); }, 0);
      h += '<div class="notice blue" style="margin:2px 0 6px">Spent this month: <b class="num">' + money(spent) + '</b></div>';
    }
    if (!list.length) return h + '<div class="list"><div class="empty">Nothing here.</div></div>';
    var last = '';
    list.slice(0, 400).forEach(function (t) {
      var d = dlong(t.time);
      if (d !== last) { if (last) h += '</div>'; h += '<div class="datehdr">' + d + '</div><div class="list">'; last = d; }
      h += txRow(t);
    });
    return h + '</div>';
  }

  // ----- Spending by app + subscriptions -----
  function rangeStart() {
    var d = new Date();
    if (spendRange === 'month') return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    if (spendRange === 'last') return new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
    if (spendRange === '3m') return new Date(d.getFullYear(), d.getMonth() - 2, 1).getTime();
    if (spendRange === 'year') return new Date(d.getFullYear(), 0, 1).getTime();
    return 0;
  }
  function rangeEnd() { var d = new Date(); return spendRange === 'last' ? new Date(d.getFullYear(), d.getMonth(), 1).getTime() : Infinity; }
  function whoOk(t) { return spendWho === 'all' || (spendWho === 'shared' ? (t.owner !== 'me' || !!t.split) : t.owner === 'me'); }
  function whoAmt(t) { return spendWho === 'all' ? t.egp : spendWho === 'shared' ? (t.split ? t.split.egp : t.egp) : myPart(t); }

  function viewSpending() {
    var h = '<div class="chips">' + [['month', 'This month'], ['last', 'Last month'], ['3m', '3 months'], ['year', 'This year'], ['all', 'All']].map(function (c) {
      return '<button class="chip ' + (spendRange === c[0] ? 'on' : '') + '" data-act="range" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="seg" style="margin-bottom:12px">' + [['me', 'Me'], ['shared', 'Shared'], ['all', 'Everyone']].map(function (c) {
      return '<button data-act="who" data-f="' + c[0] + '" class="' + (spendWho === c[0] ? 'on' : '') + '" style="min-width:0">' + c[1] + '</button>'; }).join('') + '</div>';

    // subscriptions
    var whoSub = function (x) { return spendWho === 'all' || (spendWho === 'shared' ? x.owner !== 'me' : x.owner === 'me'); };
    var subs = data.subs.filter(function (x) { return x.active && whoSub(x); });
    var alySubs = spendWho === 'me' ? data.subs.filter(function (x) { return x.owner !== 'me' && x.active; }) : [];
    var perMonth = subs.reduce(function (a, x) { return a + x.perMonth; }, 0), perYear = subs.reduce(function (a, x) { return a + x.perYear; }, 0);
    h += '<div class="hero"><div class="label">' + (spendWho === 'shared' ? 'Shared people\'s subscriptions' : spendWho === 'all' ? 'All subscriptions' : 'Your subscriptions') + '</div><div class="big num">' + money(perMonth, 'EGP', 0) + '<span style="font-size:15px;color:var(--muted);font-weight:600"> / month</span></div>' +
      '<div class="sub">' + subs.length + ' subscription' + (subs.length === 1 ? '' : 's') + ' · about ' + money(Math.round(perYear)) + ' a year</div>' +
      (alySubs.length ? '<button class="due" data-act="goShared" style="width:100%;text-align:left;background:rgba(183,140,255,.12)"><span>Shared people\'s subscriptions on your cards: <b class="num">' + money(alySubs.reduce(function (a, x) { return a + x.perMonth; }, 0), 'EGP', 0) + '</b> / month</span><span class="pill aly">See ›</span></button>' : '') + '</div>';
    var mineSubs = data.subs.filter(whoSub);
    var act = mineSubs.filter(function (x) { return x.active; }), ended = mineSubs.filter(function (x) { return !x.active; });
    h += '<div class="section-title">' + (spendWho === 'shared' ? 'Shared people\'s subscriptions' : spendWho === 'all' ? 'All subscriptions' : 'Your subscriptions') + ' <span class="muted" style="text-transform:none;letter-spacing:0">' + act.length + ' active</span></div>';
    if (!act.length) h += '<div class="list"><div class="empty">No active subscriptions found. Open any charge and mark it Monthly or Yearly.</div></div>';
    else h += '<div class="tilegrid">' + act.map(function (x) { return appTile(x, Math.round((x.next - new Date().setHours(0, 0, 0, 0)) / 86400000)); }).join('') + '</div>';
    if (ended.length) {
      h += '<div class="section-title">Ended <span class="muted" style="text-transform:none;letter-spacing:0">no charge lately</span></div>';
      h += '<div class="tilegrid ended">' + ended.map(function (x) { return appTile(x, null); }).join('') + '</div>';
    }

    // loans and installment plans: monthly until they end
    if (spendWho !== 'shared') {
      var com = [];
      (state.loans || []).forEach(function (L) { var c = loanCalc(L); if (L.start && !c.done) com.push({ act: 'loanEdit', id: L.id, name: L.name || 'Loan', icon: L.mode === 'payoff' ? '🧾' : (LOAN_TYPES.filter(function (t) { return t[0] === L.type; })[0] || ['', '🏦'])[1].split(' ')[0], amt: c.monthlyAll, sub: c.mode === 'payoff' ? fmt(c.balance, 0) + ' left of ' + fmt(c.P, 0) : c.paidN + ' of ' + c.n + ' paid', end: c.end, next: c.next }); });
      data.plans.forEach(function (P) { if (P.owner === 'me' && !P.finished) { var e = P.sched[P.sched.length - 1]; com.push({ act: 'planEdit', id: P.id, name: P.name, icon: '÷', amt: P.amount, sub: P.done + ' of ' + P.months + ' paid', end: new Date(e.time), next: P.next ? new Date(P.next.time) : null }); } });
      {
        h += '<div class="section-title">Loans &amp; installments <span class="muted num" style="text-transform:none;letter-spacing:0">' + money(com.reduce(function (a, x) { return a + x.amt; }, 0), 'EGP', 0) + ' / month</span><button data-act="poNew" data-key="">+ Add</button></div>' + (com.length ? '<div class="list">' +
          com.map(function (x) { return rowDel('<button class="item" data-act="' + x.act + '" data-id="' + x.id + '"><div class="appicon" style="background:' + appGrad(x.name) + '">' + x.icon + '</div><div class="mid"><div class="t">' + esc(x.name) + ' <span class="pill">monthly</span></div><div class="s"><span>' + x.sub + (x.end ? ' · until ' + MON[x.end.getMonth()] + ' ' + x.end.getFullYear() : '') + (x.next ? ' · next ' + dshort(x.next.getTime()) : '') + '</span></div></div><div class="amt num">' + fmt(x.amt, 0) + '<small>/ month</small></div></button>', x.act === 'planEdit' ? 'plan' : 'loan', x.id); }).join('') + '</div>' : '<div class="list"><div class="empty">Paying something off by transfer — a club, school, a person? Tap + Add (or open them in People) and Flosna counts what is left each month.</div></div>');
      }
    }

    // by app
    var from = rangeStart(), to = rangeEnd(), rows = [], total = 0;
    // Money moved with Fawry etc. (not spending, but it is debt on the card)
    var mv = data.moves.filter(function (t) { return t.time >= from && t.time < to && whoOk(t); });
    if (mv.length) {
      var mvTot = mv.reduce(function (a, t) { return a + t.egp; }, 0), mvFee = mv.reduce(function (a, t) { return a + t.moveFee; }, 0);
      var byCard = {};
      mv.forEach(function (t) { byCard[t.cardKey] = (byCard[t.cardKey] || 0) + t.egp; });
      var byTool = {};
      mv.forEach(function (t) { var k = t.moveTool || 'Other'; byTool[k] = byTool[k] || { n: 0, sum: 0, fee: 0 }; byTool[k].n++; byTool[k].sum += t.egp; byTool[k].fee += t.moveFee; });
      h += '<div class="section-title">Money moved <span class="muted num" style="text-transform:none;letter-spacing:0">not spending</span></div>';
      h += '<button class="list" data-act="moves" style="display:block;width:100%;text-align:left;padding:4px 14px">' +
        '<div class="kv"><span>Charged to cards</span><b class="num">' + money(mvTot) + '</b></div>' +
        '<div class="kv"><span>Money you got out</span><b class="num">' + money(mvTot - mvFee) + '</b></div>' +
        '<div class="kv"><span>Fees paid</span><b class="num" style="color:var(--warn)">' + money(mvFee) + '</b></div>' +
        Object.keys(byTool).map(function (k) { var b = byTool[k]; return '<div class="kv"><span>' + esc(k) + ' · ' + b.n + '×</span><span class="num">' + money(b.sum, 'EGP', 0) + ' <span class="muted" style="font-size:12px">fee ' + fmt(b.fee, 0) + '</span></span></div>'; }).join('') +
        Object.keys(byCard).map(function (k) { var c = data.cardMap[k]; return '<div class="kv"><span>From ' + esc(c ? c.bank + ' •' + c.last4 : k) + '</span><span class="num">' + money(byCard[k]) + '</span></div>'; }).join('') +
        '<div class="kv"><span>' + mv.length + ' moves</span><span style="color:var(--accent)">See all ›</span></div></button>';
      if (state.trackTrail !== false && data.trail && data.trail.length) {
        var tr = data.trail.filter(function (S) { return S.start >= from && S.start < to; });
        if (tr.length) h += '<div class="section-title">Where the money went</div><div class="list">' + tr.slice(0, 12).map(trailRow).join('') + '</div>';
      }
    }

    Object.keys(data.apps).forEach(function (name) {
      var list = data.apps[name].filter(function (t) { return !t.isSub && t.time >= from && t.time < to && whoOk(t); });
      if (!list.length) return;
      var sum = list.reduce(function (a, t) { return a + whoAmt(t); }, 0);
      total += sum; rows.push({ name: name, sum: sum, n: list.length });
    });
    rows.sort(function (a, b) { return b.sum - a.sum; });
    h += '<div class="section-title">Other spending by app / shop <span class="muted num" style="text-transform:none;letter-spacing:0">' + money(total) + '</span></div><div class="list">';
    if (!rows.length) h += '<div class="empty">No purchases in this period.</div>';
    rows.forEach(function (r) {
      var pct = total ? r.sum / total * 100 : 0;
      h += '<button class="item" data-act="app" data-app="' + esc(r.name) + '">' + appIcon(r.name) + '<div class="mid"><div style="display:flex;justify-content:space-between;gap:10px"><span class="t">' + esc(r.name) + '</span><b class="num">' + money(r.sum) + '</b></div>' +
        '<div class="s" style="justify-content:space-between"><span>' + r.n + ' charge' + (r.n === 1 ? '' : 's') + '</span><span>' + pct.toFixed(0) + '%</span></div>' +
        '<div class="bar" style="background:var(--panel2);margin-top:6px"><i style="width:' + pct.toFixed(1) + '%;background:linear-gradient(90deg,#3D8BFF,#8fc0ff)"></i></div></div></button>';
    });
    return h + '</div>';
  }

  function appSheet(name, subOnly) {
    var list = (data.apps[name] || []).filter(function (t) { return !subOnly || t.isSub; }).slice().reverse();
    var total = list.reduce(function (a, t) { return a + t.egp; }, 0);
    var h = '<h2>' + esc(name) + (subOnly ? ' subscription' : '') + '</h2><div class="subt">' + list.length + ' charges · ' + money(total) + ' in total</div>';
    h += '<div class="muted" style="font-size:13px;margin-bottom:10px">Open a charge to rename the group or mark it as a subscription.</div>';
    h += '<div class="list">' + list.map(txRow).join('') + '</div>';
    openSheet(h);
  }

  // ----- People (CRM): everyone money moved with -----
  function normName(n) { return String(n || '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function buildPeople() {
    var P = {}, selfCount = {};
    data.txs.forEach(function (t) { if (t.kind === 'card_payment' && t.party && !t.cashback && !t.fromAccount) { var k = normName(t.party); selfCount[k] = (selfCount[k] || 0) + 1; } });
    var self = Object.keys(selfCount).sort(function (a, b) { return selfCount[b] - selfCount[a]; })[0] || '';
    data.txs.forEach(function (t) {
      if (t.kind !== 'acct_in' && t.kind !== 'acct_out') return;
      var k = normName(t.party);
      if (!k || /^(ATM|TT PAYMENT|CASH|INSTAPAY$)/.test(k) || /CASH (DEPOSIT|WITHDRAWAL)/.test(k)) return;
      var selfFirst = self.split(' ')[0];
      var isSelf = !!self && (k === self || k.indexOf(self.split(' ').slice(0, 3).join(' ')) === 0 ||
        (k.split(' ')[0] === selfFirst && /CR[EI]D|ADVANCE|CASH ?BACK|\bCARD\b|VISA|MY ACC/.test(k)));
      var p = P[k] || (P[k] = { key: k, name: t.party, txs: [], inn: 0, out: 0, last: 0, self: isSelf });
      p.txs.push(t);
      if (t.kind === 'acct_in') p.inn += t.egp; else p.out += t.egp;
      if (t.time > p.last) p.last = t.time;
      if (t.party.length > p.name.length && !/\*/.test(t.party)) p.name = t.party;
    });
    return Object.keys(P).map(function (k) {
      var p = P[k], c = (state.contacts || {})[k] || {};
      var sp = (state.people || []).filter(function (x) { return (x.names || []).some(function (n) { return n && k.indexOf(normName(n)) >= 0; }); })[0];
      p.tag = c.tag || (p.self ? 'Me' : sp ? 'Shared' : '');
      p.note = c.note || ''; p.net = p.inn - p.out; p.isAly = !!sp; p.sharedId = sp ? sp.id : null;
      return p;
    });
  }
  var peopleSort = 'recent', peopleSearch = '';
  function viewPeople() {
    var list = buildPeople();
    var yr = new Date(new Date().getFullYear(), 0, 1).getTime();
    var others = list.filter(function (p) { return !p.self; });
    var inY = 0, outY = 0;
    others.forEach(function (p) { p.txs.forEach(function (t) { if (t.time >= yr) { if (t.kind === 'acct_in') inY += t.egp; else outY += t.egp; } }); });
    var h = '<div class="hero"><div class="label">People you exchange money with</div><div class="big num">' + others.length + '</div>' +
      '<div class="stats"><div class="stat"><div class="l">Received this year</div><div class="v num" style="color:var(--good)">+' + fmt(inY, 0) + '</div></div><div class="stat"><div class="l">Sent this year</div><div class="v num">' + fmt(outY, 0) + '</div></div></div></div>';
    h += '<input id="psearch" placeholder="Search a name" value="' + esc(peopleSearch) + '" style="margin:14px 0 10px">';
    h += '<div class="chips">' + [['recent', 'Recent'], ['in', 'Sent me most'], ['out', 'I sent most'], ['tagged', 'Tagged']].map(function (c) {
      return '<button class="chip ' + (peopleSort === c[0] ? 'on' : '') + '" data-act="psort" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
    var L = list.filter(function (p) { return !p.self; }).filter(function (p) { return !peopleSearch || (p.name + ' ' + p.tag + ' ' + p.note).toUpperCase().indexOf(peopleSearch.toUpperCase()) >= 0; });
    if (peopleSort === 'tagged') L = L.filter(function (p) { return p.tag || p.note; });
    L.sort(function (a, b) { return peopleSort === 'in' ? b.inn - a.inn : peopleSort === 'out' ? b.out - a.out : b.last - a.last; });
    h += '<div class="list">';
    if (!L.length) h += '<div class="empty">Nobody found.</div>';
    L.slice(0, 300).forEach(function (p) {
      h += '<button class="item" data-act="person" data-key="' + esc(p.key) + '">' + appIcon(p.name) +
        '<div class="mid"><div class="t">' + esc(p.name) + '</div><div class="s">' + (p.tag ? '<span class="pill ' + (p.isAly ? 'aly' : 'blue') + '">' + esc(p.tag) + '</span>' : '') +
        '<span>' + p.txs.length + ' transfer' + (p.txs.length === 1 ? '' : 's') + '</span><span>last ' + dshort(p.last) + ' ' + String(new Date(p.last).getFullYear()).slice(2) + '</span>' + (p.note ? '<span>✎</span>' : '') + '</div></div>' +
        '<div class="amt num ' + (p.net >= 0 ? 'plus' : '') + '">' + (p.net >= 0 ? '+' : '−') + fmt(Math.abs(p.net), 0) + '<small>in ' + fmt(p.inn, 0) + ' · out ' + fmt(p.out, 0) + '</small></div></button>';
    });
    return h + '</div>';
  }
  function personSheet(key) {
    var p = buildPeople().filter(function (x) { return x.key === key; })[0];
    if (!p) return;
    var h = '<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px"><div style="width:60px;height:60px;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:700;background:' + appGrad(p.name) + '">' + esc(initials(p.name)) + '</div><div><h2>' + esc(p.name) + '</h2><div class="subt" style="margin:0">' + p.txs.length + ' transfers · since ' + dlong(p.txs[0].time) + '</div></div></div>';
    h += '<div class="stats" style="margin-bottom:12px"><div class="stat"><div class="l">They sent you</div><div class="v num" style="color:var(--good)">' + money(p.inn, 'EGP', 0) + '</div></div><div class="stat"><div class="l">You sent them</div><div class="v num">' + money(p.out, 'EGP', 0) + '</div></div></div>';
    h += '<div class="list" style="padding:2px 14px;margin-bottom:6px"><div class="kv"><span>Balance between you</span><b class="num" style="color:' + (p.net >= 0 ? 'var(--good)' : 'var(--text)') + '">' + (p.net >= 0 ? 'They sent ' + money(p.net, 'EGP', 0) + ' more' : 'You sent ' + money(-p.net, 'EGP', 0) + ' more') + '</b></div></div>';
    h += p.isAly ? '<button class="btn small mt" data-act="openPerson" data-id="' + p.sharedId + '" style="width:100%">Open their shared-card page</button>'
      : '<button class="btn ghost small mt" data-act="trackPerson" data-key="' + esc(p.key) + '" style="width:100%">Track as a shared person (uses your cards)</button>';
    var poL = (state.loans || []).filter(function (L) { return L.mode === 'payoff' && normName(L.match) && p.key.indexOf(normName(L.match)) >= 0; })[0];
    h += poL ? '<button class="btn small mt" data-act="loanEdit" data-id="' + poL.id + '" style="width:100%">🧾 ' + esc(poL.name) + ' — ' + (payoffCalc(poL).done ? 'finished' : money(payoffCalc(poL).balance, 'EGP', 0) + ' left') + '</button>'
      : (p.out ? '<button class="btn ghost small mt" data-act="poNew" data-key="' + esc(p.key) + '" style="width:100%">🧾 I\'m paying this off — track what is left</button>' : '');
    h += field('Tag', seg('ptag', [['', 'None'], ['Friend', 'Friend'], ['Family', 'Family'], ['Work', 'Work'], ['Shop', 'Shop / service'], ['Me', 'Me']], p.tag));
    h += field('Notes', '<textarea id="pnote" style="min-height:70px" placeholder="e.g. owes me for dinner, pays on the 1st">' + esc(p.note) + '</textarea>');
    h += '<div class="btnrow"><button class="btn" data-act="savePerson" data-key="' + esc(p.key) + '">Save</button></div>';
    h += '<div class="section-title">Timeline</div><div class="list">' + p.txs.slice().reverse().map(txRow).join('') + '</div>';
    openSheet(h);
  }

  // ---------- Ask Claude (uses your own API key; sends a summary, never the raw SMS) ----------
  var chat = [], chatBusy = false, chatSeq = 0;
  var MODELS = [['claude-sonnet-5-5', 'Sonnet 5.5 (default)'], ['claude-haiku-5-5', 'Haiku 5.5 (cheapest)'], ['claude-opus-5-5', 'Opus 5.5 (deepest)']];
  function finSummary() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var r2 = function (n) { return n == null ? null : Math.round(n); };
    var out = { date: ymd(Date.now()), currency: 'EGP', cards: [], debit: null, monthlySpending: {}, topApps3m: [], subscriptions: [], moneyMoves: {}, sharedPeople: [], income: {} };
    data.cards.forEach(function (c) {
      if (c.bank === 'INSTAPAY') return;
      if (c.debit) { if (c.isAccount) out.debit = { bank: c.bank, balanceNow: r2(c.available), lastBankBalance: r2(c.bankBalance), lastBankBalanceDate: c.bankBalanceTime ? ymd(c.bankBalanceTime) : null }; return; }
      out.cards.push({ card: c.bank + ' ' + c.last4, limit: r2(c.limit), available: r2(c.available), owed: r2(c.debt),
        bills: (c.bills || []).filter(function (b) { return b.remaining > 0 || b.current; }).map(function (b) { return { spentIn: ymd(b.monthStart).slice(0, 7), amount: r2(b.amount), left: r2(b.remaining), payBy: ymd(b.due), status: b.status }; }) });
    });
    var mS = function (b) { return new Date(today.getFullYear(), today.getMonth() - b, 1).getTime(); };
    for (var i = 0; i < 6; i++) {
      var f = mS(i), t2 = i ? mS(i - 1) : Infinity, k = ymd(f).slice(0, 7), sp = 0, mv = 0, al = 0;
      data.txs.forEach(function (t) { if (t.kind !== 'purchase' || t.hidden || t.time < f || t.time >= t2) return; if (t.isMove) mv += t.egp; else if (t.owner !== 'me') al += t.egp; else { sp += myPart(t); if (t.split) al += t.split.egp; } });
      out.monthlySpending[k] = { mine: r2(sp), sharedPeopleCharges: r2(al), moneyMoves: r2(mv) };
    }
    var apps = {}; data.txs.forEach(function (t) { if (t.kind === 'purchase' && !t.isMove && !t.hidden && t.owner === 'me' && t.time >= mS(3)) apps[t.app] = (apps[t.app] || 0) + myPart(t); });
    out.topApps3m = Object.keys(apps).map(function (k) { return [k, r2(apps[k])]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 12);
    out.subscriptions = data.subs.filter(function (x) { return x.active; }).map(function (x) { return { app: x.app, price: x.amount + ' ' + x.cur, period: x.period, next: ymd(x.next), owner: x.owner !== 'me' ? personName(x.owner) : 'me' }; });
    var mv12 = data.moves.filter(function (t) { return Date.now() - t.time < 365 * 86400000; });
    out.moneyMoves = { note: 'MY FAWRY charges used to take cash from a credit card (often to pay another card); 1% fee', last12mCharged: r2(mv12.reduce(function (a, t) { return a + t.egp; }, 0)), last12mFees: r2(mv12.reduce(function (a, t) { return a + t.moveFee; }, 0)) };
    out.gameyas = data.gameyas.map(function (G) { return { name: G.name, owner: G.owner === 'me' ? 'me' : personName(G.owner), monthly: G.amount, months: G.months, payoutPerTurn: r2(G.payout), payoutMonths: G.sched.filter(function (x) { return x.turn; }).map(function (x) { return x.ym; }), paidSoFar: G.paidSum, behind: G.behind }; });
    out.loans = (state.loans || []).map(function (L) { var c = loanCalc(L); return { name: L.name, kind: L.type, amount: Math.round(c.P), ratePct: L.rate, rateType: L.rateType, effectiveReducingPct: Math.round(c.eff * 10) / 10, months: c.n, monthly: Math.round(c.pmt), totalInterest: Math.round(c.totalInt), taken: !!L.start, paidMonths: c.paidN, balanceLeft: Math.round(c.balance) }; });
    out.sharedPeople = data.people.map(function (l) { return { name: l.person.name, owesMe: r2(l.balance), chargesOnMyCards: r2(l.chargesTotal), lent: r2(l.lent), paidBack: r2(l.paid), lastPayment: l.lastPayment ? ymd(l.lastPayment.time) : null }; });
    var incRe = new RegExp((state.incomeNames || ['TT Payment']).join('|'), 'i'), inc = {};
    data.txs.forEach(function (t) { if (t.kind === 'acct_in' && incRe.test(t.party || '') && t.time >= mS(5)) { var k2 = ymd(t.time).slice(0, 7); inc[k2] = (inc[k2] || 0) + t.egp; } });
    Object.keys(inc).forEach(function (k2) { inc[k2] = r2(inc[k2]); });
    out.income = { note: 'Monthly salary deposits into my bank account (matched by: ' + (state.incomeNames || []).join(', ') + ')', byMonth: inc };
    out.fixedExpenses = expensesThisMonth().map(function (x) { return { name: x.e.name, perMonth: x.e.amount, sentThisMonth: Math.round(x.paid) }; });
    return out;
  }
  var SYS = 'You are a careful personal-finance advisor inside Flosna, an Android app that reads the user\'s bank SMS on their phone. ' +
    'You get a JSON summary built on the phone from the user\'s bank messages (amounts in EGP unless stated). "sharedPeople" are people (partner, family, friends) who use the user\'s credit cards and pay them back. Use only those numbers; if something is missing, say what you would need. ' +
    'Be practical and specific: what to pay, when, how much, what to cut, risks (card utilisation, late fees, interest, cycling debt with Fawry cash-outs). ' +
    'Show short calculations. Keep answers short, with bullet points. Reply in the language the user writes in (English or Egyptian Arabic). ' +
    'You are not a licensed financial advisor; for big decisions (loans, investments) say so once, briefly.';
  function askClaude(q) {
    if (!A || !A.askClaude) { toast('Works in the phone app'); return; }
    if (!A.hasKey()) { tab = 'settings'; render(); toast('Add your Claude API key first'); return; }
    if (chatBusy || !q) return;
    chat.push({ role: 'user', text: q }); chatBusy = true; render();
    var msgs = [], first = true;
    chat.forEach(function (m) {
      if (m.err || m.failed) return;
      var text = m.text;
      if (first && m.role === 'user') { text = 'My finances right now (from my bank SMS):\n' + JSON.stringify(finSummary()) + '\n\nMy question: ' + m.text; first = false; }
      msgs.push({ role: m.role, content: text });
    });
    var body = JSON.stringify({ model: state.claudeModel || MODELS[0][0], max_tokens: 1500, system: SYS, messages: msgs });
    A.askClaude('q' + (++chatSeq), body);
  }
  window.onClaude = function (id, res) {
    if (String(id).indexOf('rv') === 0) { reviewResult(res); return; }
    if (String(id).indexOf('px') === 0) { parserAIResult(res); return; }
    chatBusy = false;
    var text = '', err = false;
    try {
      var j = JSON.parse(res.body);
      if (res.status === 200) text = (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n');
      else { err = true; text = (j.error && j.error.message) || ('Error ' + res.status); }
    } catch (e) { err = true; text = res.status ? 'Error ' + res.status : 'No connection: ' + res.body; }
    if (err) {
      for (var i = chat.length - 1; i >= 0; i--) if (chat[i].role === 'user') { chat[i].failed = true; break; }
      chat.push({ role: 'assistant', text: '⚠ ' + text, err: true });
    } else chat.push({ role: 'assistant', text: text });
    render();
    setTimeout(function () { var el = $('#chatEnd'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 50);
  };
  function mdLite(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n/g, '<br>');
  }
  function chatBox() {
    var h = '<div class="hero" style="margin-bottom:14px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div class="appicon" style="background:linear-gradient(145deg,#D97757,#9A3D22)">✦</div><div><div style="font-weight:600">Ask Claude</div><div class="muted" style="font-size:12px">Uses your numbers. ' + (A && A.hasKey && A.hasKey() ? 'Key saved.' : '<span style="color:var(--warn)">Add your API key in Settings.</span>') + '</div></div></div>';
    if (chat.length) {
      h += '<div style="max-height:52vh;overflow-y:auto;margin:6px 0 10px">';
      chat.forEach(function (m) {
        h += '<div style="margin:8px 0;display:flex;' + (m.role === 'user' ? 'justify-content:flex-end' : '') + '"><div style="max-width:88%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.5;' +
          (m.role === 'user' ? 'background:#3D8BFF;color:#fff' : m.err ? 'background:rgba(255,92,92,.12);color:#ffb3b3' : 'background:rgba(255,255,255,.07)') + '">' + mdLite(m.text) + '</div></div>';
      });
      if (chatBusy) h += '<div class="muted" style="font-size:13px;margin:8px 2px">Claude is thinking…</div>';
      h += '<div id="chatEnd"></div></div>';
    } else {
      h += '<div class="chips" style="flex-wrap:wrap">' + ['Make me a payment plan for this month', 'How do I stop using Fawry to pay my cards?', 'Where can I cut spending?', 'Can I afford a new 8,000 monthly payment?', 'اعملي خطة أسدد بيها الكريدت'].map(function (q) {
        return '<button class="chip" data-act="askQ" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>';
    }
    h += '<div style="display:flex;gap:8px;margin-top:8px"><input id="askIn" placeholder="Ask about your money…" ' + (chatBusy ? 'disabled' : '') + '><button class="btn" data-act="askGo" ' + (chatBusy ? 'disabled' : '') + ' style="padding:10px 16px">Ask</button></div>';
    h += '<div style="display:flex;justify-content:space-between;margin-top:8px"><button class="muted" style="font-size:12.5px" data-act="showSent">What is sent?</button>' + (chat.length ? '<button class="muted" style="font-size:12.5px" data-act="newChat">New chat</button>' : '') + '</div></div>';
    return h;
  }

  // ---------- Salary: EGP or linked to a foreign currency, with bonuses ----------
  // state.salary = { cur:'EGP'|'EUR'|..., base:<monthly amount in cur>, rateRule:'prev'|'same', payday:25,
  //   half:{on, months:[6,12], pct:50}, perf:{on, months:[3,9], kind:'pct'|'fixed', value} }
  function myTools() {
    if (!state.moveTools) state.moveTools = CT.moveTools({ moveRules: [] });
    // older Fawry entry matched every 'FAWRY' charge, including shop purchases paid through Fawry (FawryPF*…)
    state.moveTools.forEach(function (x) { if (x.id === 'fawry' && (x.match || []).indexOf('FAWRY') >= 0) { x.match = CT.MOVE_TOOLS[0].match.slice(); x.name = CT.MOVE_TOOLS[0].name; } });
    // add apps that were added to Flosna after you set yours up
    (CT.MOVE_TOOLS || []).forEach(function (t) { if (!state.moveTools.some(function (x) { return x.id === t.id; })) state.moveTools.push(JSON.parse(JSON.stringify(t))); });
    return state.moveTools;
  }
  function toolSheet(i) {
    var t = i != null && i !== '' ? myTools()[+i] : { name: '', match: [], fee: 1, on: true };
    var h = '<h2>' + (t.name ? esc(t.name) : 'Add a money-move app') + '</h2><div class="subt">Any app or service you use to take money out of a credit card or pay one card from another.</div>';
    h += field('Name', '<input id="tn" value="' + esc(t.name) + '" placeholder="e.g. InstaPay wallet, Bee, CIB Smart Wallet">');
    h += field('How it appears in your bank messages (comma separated)', '<input id="tm" value="' + esc((t.match || []).join(', ')) + '" placeholder="e.g. BEE, SMART WALLET">');
    h += field('Fee it takes (%)', '<input id="tf" type="number" inputmode="decimal" value="' + esc(t.fee) + '">');
    h += '<div class="btnrow mt"><button class="btn" data-act="toolSave" data-i="' + (i != null ? i : '') + '">Save</button>' + (i != null && i !== '' ? '<button class="btn danger" data-act="toolDel" data-i="' + i + '">Delete</button>' : '') + '</div>';
    openSheet(h);
  }

  function salCfg() {
    var s = state.salary || {};
    return { cur: s.cur || 'EGP', base: +s.base || 0, rateRule: s.rateRule || 'prev', payday: +s.payday || 25,
      half: s.half || { on: false, months: [6, 12], pct: 50 }, perf: s.perf || { on: false, months: [3, 9], kind: 'pct', value: 100 }, learnBonus: s.learnBonus !== false,
      raise: s.raise || { on: false, month: 7, pct: '' } };
  }
  function salaries() {
    var re = new RegExp((state.incomeNames || ['SALARY']).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'i');
    return data.txs.filter(function (t) { return t.kind === 'acct_in' && !t.hidden && re.test(t.party || '') && t.egp >= (state.salaryMin || 3000); })
      .slice().sort(function (a, b) { return a.time - b.time; });
  }
  function mkey(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function prevKey(t) { var d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() - 1); return mkey(d.getTime()); }
  var fxBusy = false;
  function loadFx(force) {
    var cfg = salCfg();
    if (cfg.cur === 'EGP') return;
    state.fx = state.fx && state.fx.cur === cfg.cur ? state.fx : { cur: cfg.cur, months: {}, latest: null, fetched: 0 };
    if (!A || !A.httpGet || fxBusy) return;
    if (!force && Date.now() - (state.fx.fetched || 0) < 6 * 3600000) return;
    fxBusy = true;
    var from = new Date(); from.setMonth(from.getMonth() - 26); from.setDate(1);
    A.httpGet('fxm', 'https://api.frankfurter.dev/v2/rates?base=' + cfg.cur + '&quotes=EGP&group=month&from=' + ymd(from.getTime()));
    A.httpGet('fxl', 'https://api.frankfurter.dev/v2/rate/' + cfg.cur + '/EGP');
  }
  // ---------- Live exchange rates (USD, GBP, EUR, SAR, AED → EGP) ----------
  var RATE_CURS = ['USD', 'EUR', 'GBP', 'SAR', 'AED'], ratesBusy = 0;
  function ratesAuto() { return state.ratesAuto !== false; }
  function gotRate(cur, j) {
    if (j && j.rate > 0) { state.rates[cur] = Math.round(j.rate * 100) / 100; state.ratesTime = Date.now(); state.ratesDate = j.date || ''; }
  }
  function loadRates(force) {
    if (!ratesAuto() || ratesBusy) return;
    if (!force && Date.now() - (state.ratesTime || 0) < 3 * 3600000) return;
    ratesBusy = RATE_CURS.length;
    RATE_CURS.forEach(function (c) {
      var url = 'https://api.frankfurter.dev/v2/rate/' + c + '/EGP';
      if (A && A.httpGet) A.httpGet('rate:' + c, url);
      else if (window.fetch) fetch(url).then(function (r) { return r.text().then(function (t) { window.onHttp('rate:' + c, { status: r.status, body: t }); }); }).catch(function () { window.onHttp('rate:' + c, { status: 0, body: '' }); });
      else ratesBusy = 0;
    });
  }
  window.onHttp = function (id, res) {
    if (String(id).indexOf('rate:') === 0) {
      try { gotRate(id.slice(5), JSON.parse(res.body)); } catch (e) {}
      if (--ratesBusy <= 0) { ratesBusy = 0; save(true); render(); }
      return;
    }
    try {
      var j = JSON.parse(res.body);
      if (id === 'fxm' && Array.isArray(j)) { j.forEach(function (r) { if (r.rate) state.fx.months[String(r.date).slice(0, 7)] = r.rate; }); state.fx.fetched = Date.now(); }
      if (id === 'fxl' && j && j.rate) state.fx.latest = { rate: j.rate, date: j.date };
      save();
    } catch (e) {}
    if (id === 'fxl') fxBusy = false;
    if (tab === 'advisor') render();
  };
  // what one month's salary should be (in EGP) — base + any bonus that falls in that month
  function salaryFor(y, m, cfg, rate, factor) {
    var mo = m + 1, b = cfg.base * (factor || 1), inCur = b, parts = [{ k: 'Salary', v: b }];
    if (cfg.half.on && cfg.half.months.indexOf(mo) >= 0) { var hv = b * cfg.halfPct / 100; inCur += hv; parts.push({ k: 'Half-month bonus', v: hv }); }
    if (cfg.perf.on && cfg.perf.months.indexOf(mo) >= 0) { var pv = cfg.perfFixed != null ? cfg.perfFixed : b * cfg.perfPct / 100; inCur += pv; parts.push({ k: 'Performance bonus', v: pv }); }
    var r = cfg.cur === 'EGP' ? 1 : rate;
    return { y: y, m: m, inCur: inCur, egp: r ? inCur * r : null, rate: r, parts: parts, bonus: parts.length > 1, raised: (factor || 1) > 1 };
  }
  function median(a) { a = a.filter(function (x) { return x != null && isFinite(x); }).sort(function (x, y) { return x - y; }); if (!a.length) return null; var k = Math.floor(a.length / 2); return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; }
  function salaryInfo() {
    var cfg = salCfg(), fx = state.fx || { months: {} }, S = salaries(), foreign = cfg.cur !== 'EGP';
    var rateFor = function (y, m) { // rate used for the salary paid in month m
      if (!foreign) return 1;
      var d = new Date(y, m, 1); if (cfg.rateRule === 'prev') d.setMonth(d.getMonth() - 1);
      var k = mkey(d.getTime());
      return fx.months[k] || (fx.latest ? fx.latest.rate : null);
    };
    var isHalf = function (mo) { return cfg.half.on && cfg.half.months.indexOf(mo) >= 0; };
    var isPerf = function (mo) { return cfg.perf.on && cfg.perf.months.indexOf(mo) >= 0; };
    // one main salary per month: the deposit closest to payday; any other deposit that month is an extra
    var byM = {};
    S.forEach(function (t) { var d = new Date(t.time), k = mkey(t.time), dist = Math.abs(d.getDate() - cfg.payday); if (!byM[k] || dist < byM[k].dist) byM[k] = { t: t, dist: dist }; });
    var rows = S.slice(-14).map(function (t) {
      var d = new Date(t.time), mo = d.getMonth() + 1, r = rateFor(d.getFullYear(), d.getMonth());
      var val = foreign ? (r ? t.egp / r : null) : t.egp;
      return { t: t, rate: foreign ? r : null, inCur: foreign && r ? t.egp / r : null, val: val, main: byM[mkey(t.time)].t === t, half: isHalf(mo), perf: isPerf(mo) };
    });
    var mains = rows.filter(function (r) { return r.main && r.val; });
    // usual salary = median of the last 4 months without bonuses (follows raises); typed amount wins
    var allNormals = mains.filter(function (r) { return !r.half && !r.perf; });
    // yearly raise: only months since the last raise describe today's salary; compare with the months before to learn its size
    var now0 = new Date(), R = cfg.raise, lastRaise = null, learnedRaise = null;
    if (R.on) {
      lastRaise = new Date(now0.getFullYear(), R.month - 1, 1);
      if (lastRaise > now0) lastRaise.setFullYear(lastRaise.getFullYear() - 1);
      var after = allNormals.filter(function (r) { return r.t.time >= lastRaise.getTime(); });
      var before = allNormals.filter(function (r) { return r.t.time < lastRaise.getTime() && r.t.time >= lastRaise.getTime() - 365 * 86400000; });
      if (after.length && before.length) learnedRaise = (median(after.map(function (r) { return r.val; })) / median(before.slice(-4).map(function (r) { return r.val; })) - 1) * 100;
      if (after.length) allNormals = after;
    }
    var normals = allNormals.slice(-4).map(function (r) { return r.val; });
    var learnedBase = median(normals);
    var base = cfg.base || learnedBase;
    cfg.learned = !cfg.base && !!learnedBase;
    // bonus sizes: learn them from past bonus months (net of tax, as it reaches your account) unless turned off
    var learnPct = function (pick) { var v = mains.filter(pick).map(function (r) { return base ? (r.val / base - 1) * 100 : null; }).filter(function (x) { return x > 0; }); return v.length ? { pct: median(v), n: v.length } : null; };
    var lh = cfg.learnBonus ? learnPct(function (r) { return r.half && !r.perf; }) : null;
    var lp = cfg.learnBonus ? learnPct(function (r) { return r.perf && !r.half; }) : null;
    cfg.halfPct = lh ? lh.pct : (+cfg.half.pct || 50);
    cfg.perfPct = lp ? lp.pct : (cfg.perf.kind === 'pct' ? +cfg.perf.value || 0 : 0);
    cfg.perfFixed = !lp && cfg.perf.kind === 'fixed' ? +cfg.perf.value || 0 : null;
    cfg.base = base;
    // months that came in clearly higher than usual but aren't marked as bonus months — maybe a bonus you haven't set
    var unexplained = base ? mains.filter(function (r) { return !r.half && !r.perf && r.val > base * 1.08; }) : [];
    var hintMonths = []; unexplained.forEach(function (r) { var m = new Date(r.t.time).getMonth() + 1; if (hintMonths.indexOf(m) < 0) hintMonths.push(m); });
    rows.forEach(function (r) { if (base) { var d = new Date(r.t.time); var e = salaryFor(d.getFullYear(), d.getMonth(), cfg, r.rate || 1); r.expected = r.main ? e.egp : null; r.bonus = r.main && e.bonus; } });
    // the next 12 paydays
    var now = new Date(), last = S[S.length - 1], start = new Date(now.getFullYear(), now.getMonth(), 1);
    if (last && byM[mkey(now.getTime())]) start.setMonth(start.getMonth() + 1);
    var plan = [];
    var raisePct = R.on ? (R.pct !== '' && R.pct != null && !isNaN(parseFloat(R.pct)) ? parseFloat(R.pct) : (learnedRaise > 0 ? learnedRaise : 0)) : 0;
    var nextRaise = null;
    if (R.on) { nextRaise = new Date(start.getFullYear(), R.month - 1, 1); if (nextRaise < start) nextRaise.setFullYear(nextRaise.getFullYear() + 1); }
    if (base) for (var i = 0; i < 12; i++) { var d = new Date(start.getFullYear(), start.getMonth() + i, 1); plan.push(salaryFor(d.getFullYear(), d.getMonth(), cfg, rateFor(d.getFullYear(), d.getMonth()), nextRaise && d >= nextRaise ? 1 + raisePct / 100 : 1)); }
    var nowRate = rateFor(now.getFullYear(), now.getMonth());
    var normal = base ? (foreign ? (nowRate ? base * nowRate : null) : base) : null;
    var yearTotal = plan.reduce(function (a, p) { return a + (p.egp || 0); }, 0);
    var ch = null;
    if (foreign && fx.latest && fx.months[prevKey(Date.now())]) ch = (fx.latest.rate - fx.months[prevKey(Date.now())]) / fx.months[prevKey(Date.now())] * 100;
    return { cfg: cfg, rows: rows, plan: plan, next: plan[0] || null, med: normal, yearTotal: yearTotal, last: last || null, foreign: foreign, latest: fx.latest, ch: ch, lh: lh, lp: lp, hintMonths: hintMonths, normals: normals.length, raisePct: raisePct, learnedRaise: learnedRaise, nextRaise: nextRaise, lastRaise: lastRaise };
  }
  function salaryPanel() {
    loadFx(false);
    var si = salaryInfo(), cfg = si.cfg, cur = cfg.cur;
    var h = '<div class="list mt" style="padding:14px 16px;border-left:3px solid var(--good)">';
    h += '<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:600">💼 Salary' + (si.foreign ? ' · linked to ' + cur : ' · EGP') + '</div><button class="muted" style="font-size:12.5px" data-act="salaryEdit">Set up</button></div>';
    if (!cfg.base) return h + '<div class="muted" style="font-size:13px;margin-top:8px">Tell Flosna your salary — in EGP or tied to a foreign currency — and your bonuses, and it shows what to expect each month.</div><button class="btn small mt" data-act="salaryEdit">Set up salary</button></div>';
    if (si.foreign) {
      h += '<div style="display:flex;gap:10px;margin:10px 0"><div class="stat" style="flex:1"><div class="l">' + cur + ' → EGP now</div><div class="v num">' + (si.latest ? fmt(si.latest.rate, 2) : '—') + '</div>' +
        (si.ch != null ? '<div class="muted" style="font-size:12px;color:' + (si.ch >= 0 ? 'var(--good)' : 'var(--bad)') + '">' + (si.ch >= 0 ? '▲ ' : '▼ ') + Math.abs(si.ch).toFixed(1) + '% vs last month</div>' : '') + '</div>';
    } else h += '<div style="display:flex;gap:10px;margin:10px 0">';
    var nx = si.next;
    h += '<div class="stat" style="flex:1"><div class="l">Next salary ≈ (' + (nx ? MON[nx.m] : '') + ')</div><div class="v num">' + (nx && nx.egp ? money(Math.round(nx.egp / 10) * 10, 'EGP', 0) : '—') + '</div><div class="muted" style="font-size:12px">' +
      (nx ? (si.foreign ? fmt(nx.inCur, 0) + ' ' + cur + ' × ' + (nx.rate ? fmt(nx.rate, 2) : '—') : '') + (nx.bonus ? (si.foreign ? ' · ' : '') + 'includes bonus' : '') : '') + '</div></div></div>';
    if (si.foreign) h += '<div class="muted" style="font-size:12.5px;line-height:1.5">Paid in EGP at the ' + (cfg.rateRule === 'prev' ? 'month-before-payday' : 'payday-month') + ' rate. ' + (si.ch == null ? '' : si.ch >= 0 ? 'The ' + cur + ' is stronger than last month, so the next salary should be higher.' : 'The ' + cur + ' is weaker than last month, so the next salary may be lower.') + (A && A.httpGet ? ' <button class="muted" style="font-size:12.5px;text-decoration:underline" data-act="fxRefresh">Refresh rates</button>' : '') + '</div>';
    var cfmt = function (v) { return si.foreign ? fmt(v, 0) + ' ' + cur : money(v, 'EGP', 0); };
    h += '<div class="list" style="padding:4px 12px;margin-top:8px;background:rgba(0,0,0,.12)">' +
      '<div class="kv"><span>Usual monthly salary' + (cfg.learned ? ' <span class="pill">learned</span>' : '') + '</span><b class="num">' + cfmt(cfg.base) + '</b></div>' +
      (cfg.half.on ? '<div class="kv"><span>Half-month bonus (' + cfg.half.months.map(function (m) { return MON[m - 1]; }).join(' & ') + ')' + (si.lh ? ' <span class="pill">learned</span>' : '') + '</span><b class="num">+' + Math.round(cfg.halfPct) + '% · ' + cfmt(cfg.base * cfg.halfPct / 100) + '</b></div>' : '') +
      (cfg.perf.on ? '<div class="kv"><span>Performance bonus (' + cfg.perf.months.map(function (m) { return MON[m - 1]; }).join(' & ') + ')' + (si.lp ? ' <span class="pill">learned</span>' : '') + '</span><b class="num">+' + (cfg.perfFixed != null ? cfmt(cfg.perfFixed) : Math.round(cfg.perfPct) + '% · ' + cfmt(cfg.base * cfg.perfPct / 100)) + '</b></div>' : '') +
      (cfg.raise.on ? '<div class="kv"><span>Annual increase (' + MON[cfg.raise.month - 1] + ')' + (cfg.raise.pct === '' && si.learnedRaise > 0 ? ' <span class="pill">last year\'s</span>' : '') + '</span><b class="num">' + (si.raisePct ? '+' + (Math.round(si.raisePct * 10) / 10) + '% from ' + MON[si.nextRaise.getMonth()] + ' ' + si.nextRaise.getFullYear() : 'set the %') + '</b></div>' : '') +
      '</div>';
    if (cfg.raise.on && si.learnedRaise != null) h += '<div class="muted" style="font-size:12px;margin-top:4px">Your last annual increase (' + MON[si.lastRaise.getMonth()] + ' ' + si.lastRaise.getFullYear() + ') looks like about <b>' + (si.learnedRaise >= 0 ? '+' : '') + (Math.round(si.learnedRaise * 10) / 10) + '%</b>' + (si.foreign ? ' in ' + cur : '') + '. The usual salary uses only the months since then.</div>';
    if (!cfg.raise.on) h += '<div class="muted" style="font-size:12px;margin-top:4px">Get an annual increase (in Egypt usually January, June or July)? Add it in <button class="muted" style="text-decoration:underline;font-size:12px" data-act="salaryEdit">Set up</button> so the forecast includes it.</div>';
    if (cfg.learned || si.lh || si.lp) h += '<div class="muted" style="font-size:12px;margin-top:4px">“Learned” = worked out from what actually reached your account (after tax). The usual salary is the middle of your last ' + si.normals + ' months without bonuses, so an increase shows up quickly.</div>';
    if (si.hintMonths.length) h += '<div class="notice" style="margin-top:8px"><span>Your salary was higher than usual in <b>' + si.hintMonths.map(function (m) { return MON[m - 1]; }).join(', ') + '</b>. That looks like a performance bonus.</span><button class="btn small" data-act="perfFromHint" data-m="' + si.hintMonths.join(',') + '">Add as performance bonus</button></div>';
    h += '<div class="kv" style="margin-top:8px"><span>Next 12 months ≈</span><b class="num">' + money(Math.round(si.yearTotal / 100) * 100, 'EGP', 0) + '</b></div>';
    h += '<table class="months" style="margin-top:6px"><tr><th>Month</th><th>Expected</th><th></th></tr>';
    si.plan.forEach(function (p) {
      h += '<tr><td>' + MON[p.m] + ' ' + String(p.y).slice(2) + '</td><td class="num">' + (p.egp ? fmt(Math.round(p.egp / 10) * 10, 0) : '—') + '</td><td>' + p.parts.slice(1).map(function (x) { return '<span class="pill good" style="font-size:10px;padding:1px 6px">' + (x.k === 'Half-month bonus' ? 'half-month' : 'performance') + '</span>'; }).join(' ') + (si.nextRaise && p.y === si.nextRaise.getFullYear() && p.m === si.nextRaise.getMonth() && si.raisePct ? ' <span class="pill" style="font-size:10px;padding:1px 6px">annual increase +' + Math.round(si.raisePct) + '%</span>' : '') + '</td></tr>';
    });
    h += '</table>';
    if (si.rows.length) {
      h += '<div class="muted" style="font-size:12px;margin:10px 0 2px">Received vs expected</div><table class="months"><tr><th>Paid</th><th>EGP</th><th>Expected</th>' + (si.foreign ? '<th>≈ ' + cur + '</th>' : '') + '</tr>';
      si.rows.slice().reverse().forEach(function (r) {
        var diff = r.expected ? (r.t.egp - r.expected) / r.expected * 100 : null;
        h += '<tr><td style="white-space:nowrap">' + dshort(r.t.time) + ' ' + String(new Date(r.t.time).getFullYear()).slice(2) + '</td><td class="num">' + fmt(r.t.egp, 0) +
          (r.bonus ? ' <span class="pill good" style="font-size:10px;padding:1px 6px">bonus</span>' : !r.main ? ' <span class="pill" style="font-size:10px;padding:1px 6px">extra</span>' : '') + '</td>' +
          '<td class="num">' + (r.expected ? fmt(Math.round(r.expected / 10) * 10, 0) + (diff != null && Math.abs(diff) >= 3 ? ' <span style="font-size:11px;color:' + (diff > 0 ? 'var(--good)' : 'var(--bad)') + '">' + (diff > 0 ? '+' : '') + Math.round(diff) + '%</span>' : '') : '—') + '</td>' +
          (si.foreign ? '<td class="num">' + (r.inCur ? fmt(r.inCur, 0) : '—') + '</td>' : '') + '</tr>';
      });
      h += '</table>';
    }
    return h + '</div>';
  }
  function salarySheet() {
    var c = salCfg(), months = function (id, sel) {
      return '<div class="chips" data-months="' + id + '" style="display:flex;flex-wrap:wrap;gap:6px">' + MON.map(function (m, i) { return '<button class="chip' + (sel.indexOf(i + 1) >= 0 ? ' on' : '') + '" data-act="toggleMonth" data-m="' + (i + 1) + '">' + m + '</button>'; }).join('') + '</div>';
    };
    var h = '<h2>Your salary</h2><div class="subt">Used only on your phone to show what to expect each month.</div>';
    h += field('Salary currency', seg('scur', [['EGP', 'EGP only'], ['EUR', 'EUR'], ['USD', 'USD'], ['GBP', 'GBP'], ['SAR', 'SAR'], ['AED', 'AED']], c.cur));
    h += field('Monthly salary (in that currency)', '<input id="sbase" type="number" inputmode="decimal" value="' + (state.salary && state.salary.base ? state.salary.base : '') + '" placeholder="leave empty to learn it from your deposits">');
    h += '<div id="sfx" style="' + (c.cur === 'EGP' ? 'display:none' : '') + '">' + field('Which exchange rate is used?', seg('srate', [['prev', 'Month before payday'], ['same', 'Payday month']], c.rateRule)) + '</div>';
    h += field('Payday (day of month)', '<input id="spay" type="number" min="1" max="31" value="' + c.payday + '">');
    h += '<div class="list" style="padding:10px 14px;margin:10px 0"><label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="shon" style="width:auto" ' + (c.half.on ? 'checked' : '') + '> Half-month bonus (twice a year)</label>' +
      field('Size (% of a month)', '<input id="shpct" type="number" value="' + (c.half.pct || 50) + '">') + '<div class="label" style="font-size:13px;margin-bottom:4px">Paid in</div>' + months('half', c.half.months) + '</div>';
    h += '<div class="list" style="padding:10px 14px;margin:10px 0"><label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="spon" style="width:auto" ' + (c.perf.on ? 'checked' : '') + '> Performance bonus (twice a year)</label>' +
      field('Amount is', seg('spk', [['pct', '% of a month'], ['fixed', 'Fixed amount']], c.perf.kind)) + field('Value', '<input id="spv" type="number" value="' + (c.perf.value || '') + '">') +
      '<div class="label" style="font-size:13px;margin-bottom:4px">Paid in</div>' + months('perf', c.perf.months) + '</div>';
    h += '<div class="list" style="padding:10px 14px;margin:10px 0"><label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="sron" style="width:auto" ' + (c.raise.on ? 'checked' : '') + '> Annual increase</label>' +
      '<div class="muted" style="font-size:12.5px;margin:4px 0 8px">In Egypt the annual increase usually starts in January, June or July.</div>' +
      '<div class="label" style="font-size:13px;margin-bottom:4px">Starts in</div><div class="chips" data-months1="raise" style="display:flex;flex-wrap:wrap;gap:6px">' + MON.map(function (m, i) { return '<button class="chip' + (c.raise.month === i + 1 ? ' on' : '') + '" data-act="pickMonth1" data-m="' + (i + 1) + '">' + m + '</button>'; }).join('') + '</div>' +
      field('Expected annual increase % (leave empty to use last year\'s, worked out from your salaries)', '<input id="srpct" type="number" inputmode="decimal" value="' + esc(c.raise.pct) + '" placeholder="e.g. 10">') + '</div>';
    h += '<label style="display:flex;gap:10px;align-items:center;margin:10px 0;font-size:14px"><input type="checkbox" id="slearn" style="width:auto" ' + (c.learnBonus ? 'checked' : '') + '> Learn bonus sizes from my past salaries (recommended — uses what really reached the account)</label>';
    h += '<div class="btnrow mt"><button class="btn" data-act="salarySave">Save</button></div>';
    openSheet(h);
  }

  // ---------- Fixed expenses & monthly budget ----------
  function expensesThisMonth() {
    var ms = new Date(); ms = new Date(ms.getFullYear(), ms.getMonth(), 1).getTime();
    return (state.expenses || []).map(function (e) {
      var re = e.match ? new RegExp('^\\s*(' + e.match.split(',').map(function (x) { return x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'i') : null;
      var paid = re ? data.txs.filter(function (t) { return t.kind === 'acct_out' && !t.hidden && t.time >= ms && re.test(t.party || ''); }).reduce(function (a, t) { return a + t.egp; }, 0) : 0;
      return { e: e, paid: paid, left: Math.max(0, e.amount - paid) };
    });
  }
  // ---------- Bank loans (car, home, personal…) with a calculator ----------
  // ----- "Paying off": something you already pay by transfer (a club, a person, school fees) — counts what is left -----
  function payoffTxs(L) {
    var k = normName(L.match), from = L.from ? new Date(L.from).getTime() : 0, skip = {}, seen = {}, out = [];
    (L.skip || []).forEach(function (x) { skip[x] = 1; });
    if (k.length >= 3) data.txs.forEach(function (t) {
      if ((t.kind === 'acct_out' || t.kind === 'purchase') && !t.hidden && !skip[t.id] && t.time >= from && t.party && normName(t.party).indexOf(k) >= 0) { seen[t.id] = 1; out.push(t); }
    });
    (L.txs || []).forEach(function (id) { if (!seen[id] && !skip[id]) { var t = txById(id); if (t) out.push(t); } });
    return out.sort(function (a, b) { return a.time - b.time; });
  }
  function payoffCalc(L) {
    var linked = payoffTxs(L), sum = linked.reduce(function (a, t) { return a + t.egp; }, 0);
    var total = +L.total || 0, paid = sum + (+L.paidBefore || 0), left = Math.max(0, total - paid);
    var med = (function () { var v = linked.slice(-6).map(function (t) { return t.egp; }).sort(function (a, b) { return a - b; }); return v.length ? v[Math.floor(v.length / 2)] : 0; })();
    var pmt = +L.monthly || med || left, mLeft = pmt ? Math.ceil(left / pmt - 0.001) : 0;
    var done = L.status === 'done' || (L.status !== 'active' && total > 0 && left <= Math.max(1, total * 0.001));
    var now = new Date(), day = Math.min(+L.dueDay || 1, 28), ms = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    var paidThis = linked.some(function (t) { return t.time >= ms; }), next = null, end = null;
    if (!done && left > 0) {
      next = new Date(now.getFullYear(), now.getMonth() + (paidThis ? 1 : 0), day);
      end = new Date(next.getFullYear(), next.getMonth() + Math.max(0, mLeft - 1), day);
    } else if (linked.length) end = new Date(linked[linked.length - 1].time);
    var income = (function () { try { return salaryInfo().med || 0; } catch (e) { return 0; } })(), m = done ? 0 : Math.min(pmt, left);
    return { mode: 'payoff', P: total, n: linked.length + (done ? 0 : mLeft), pmt: m, totalInt: 0, totalPaid: total, fees: 0, insYear: 0, eff: 0, flat: false, sched: [], totalCost: total,
      paidN: linked.length, left: done ? 0 : mLeft, balance: done ? 0 : left, paid: paid, next: next, done: done, linked: linked, linkedSum: sum, end: end, income: income,
      ratio: income ? m / income * 100 : null, monthlyAll: m, median: med };
  }
  function readPayoff(sh, old) {
    var v = function (id) { var e = sh.querySelector('#' + id); return e ? e.value : ''; };
    var L = JSON.parse(JSON.stringify(old || {}));
    L.mode = 'payoff'; L.type = 'payoff'; L.name = v('pon').trim(); L.match = v('pom').trim(); L.from = v('pofrom');
    L.monthly = parseFloat(v('pomon')) || ''; L.dueDay = parseInt(v('podue'), 10) || 1; L.paidBefore = parseFloat(v('pobef')) || 0; L.status = segVal(sh, 'lstatus') || 'auto';
    var amt = parseFloat(v('poamt')) || 0, how = segVal(sh, 'pohow') || 'left';
    if (how === 'left') { L.total = 0; var c0 = payoffCalc(L); L.total = Math.round((c0.paid + amt) * 100) / 100; } else L.total = amt;
    if (!L.start) { var lk = payoffTxs(L)[0]; L.start = ymd(lk ? lk.time : Date.now()).slice(0, 7); }
    return L;
  }
  function payoffResult(L) {
    var c = payoffCalc(L);
    if (!c.P) return '<div class="empty">Enter how much is left (or the total) to see when it ends.</div>';
    var p = Math.min(100, c.paid / c.P * 100);
    return '<div class="hero" style="margin:10px 0"><div class="label">' + (c.done ? 'Finished 🎉' : 'Still to pay') + '</div><div class="big num">' + money(c.balance, 'EGP', 0) + '</div>' +
      '<div class="bar" style="margin:10px 0 6px"><i style="width:' + p.toFixed(1) + '%;background:var(--good)"></i></div>' +
      '<div class="sub">Paid ' + money(c.paid, 'EGP', 0) + ' of ' + money(c.P, 'EGP', 0) + ' · ' + c.paidN + ' transfer' + (c.paidN === 1 ? '' : 's') + ' counted</div>' +
      (c.done ? '' : '<div class="stats"><div class="stat"><div class="l">Each month</div><div class="v num">' + fmt(c.pmt, 0) + '</div></div><div class="stat"><div class="l">Ends</div><div class="v">' + (c.end ? MON[c.end.getMonth()] + ' ' + c.end.getFullYear() : '—') + '</div></div></div>' +
        '<div class="sub" style="margin-top:8px">' + c.left + ' more payment' + (c.left === 1 ? '' : 's') + (c.next ? ' · next ' + dlong(c.next.getTime()) : '') + '</div>') + '</div>';
  }
  function payoffSheet(id, key) {
    var L = id ? (state.loans || []).filter(function (x) { return x.id === id; })[0] : null, fresh = !L;
    if (!L) {
      var p = key ? buildPeople().filter(function (x) { return x.key === key; })[0] : null, outs = p ? p.txs.filter(function (t) { return t.kind === 'acct_out'; }) : [];
      L = { mode: 'payoff', type: 'payoff', name: p ? p.name : '', match: p ? p.name : '', dueDay: outs.length ? new Date(outs[outs.length - 1].time).getDate() : 1, status: 'auto', txs: [], skip: [] };
    }
    var c = payoffCalc(L);
    var h = '<h2>' + (fresh ? 'Track what is left to pay' : esc(L.name || 'Paying off')) + '</h2><div class="subt">For something you already pay by transfer — a club, school, a person, an old loan. Your transfers to this name count automatically; it shows in Spending every month until it is done.</div>';
    h += field('Name', '<input id="pon" value="' + esc(L.name || '') + '" placeholder="e.g. Wadi Degla membership">');
    h += field('Transfers go to (name in the bank message)', '<input id="pom" value="' + esc(L.match || '') + '" placeholder="e.g. WADI DIGLA">');
    h += field('I know…', seg('pohow', [['left', 'What is left now'], ['total', 'The whole amount']], fresh ? 'left' : 'total'));
    h += field('Amount (EGP)', '<input id="poamt" type="number" inputmode="decimal" value="' + (fresh ? '' : esc(L.total)) + '" placeholder="' + (fresh ? 'e.g. 12000' : '') + '">');
    h += '<div class="stats">' + field('Each month (EGP)', '<input id="pomon" type="number" inputmode="decimal" value="' + esc(L.monthly || '') + '" placeholder="' + (c.median ? 'usual ' + fmt(c.median, 0) : 'e.g. 5000') + '">') +
      field('Day of month', '<input id="podue" type="number" min="1" max="28" value="' + (L.dueDay || 1) + '">') + '</div>';
    h += '<div class="stats">' + field('Count transfers from', '<input id="pofrom" type="date" value="' + esc(L.from || '') + '">') + field('Paid outside messages', '<input id="pobef" type="number" inputmode="decimal" value="' + esc(L.paidBefore || '') + '" placeholder="cash, older">') + '</div>';
    if (!fresh) h += field('Status', seg('lstatus', [['auto', 'Automatic'], ['active', 'Still going'], ['done', 'Finished']], L.status || 'auto'));
    h += '<div id="pores">' + payoffResult(L) + '</div>';
    var all = (function () { var tmp = JSON.parse(JSON.stringify(L)); tmp.skip = []; return payoffTxs(tmp); })(), sk = {}; (L.skip || []).forEach(function (x) { sk[x] = 1; });
    if (all.length) h += '<div class="label" style="font-size:13px;margin:10px 0 4px">Transfers counted — tap one to leave it out</div><div class="list" style="padding:2px 12px">' + all.slice().reverse().map(function (t) {
      return '<button class="kv" data-act="poTog" data-tx="' + t.id + '" style="width:100%;text-align:left;opacity:' + (sk[t.id] ? .45 : 1) + '"><span>' + (sk[t.id] ? '○ ' : '✓ ') + dshort(t.time) + ' ' + String(new Date(t.time).getFullYear()).slice(2) + ' · ' + esc(txTitle(t)) + '</span><b class="num">' + fmt(t.egp, 0) + '</b></button>'; }).join('') + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="poSave" data-id="' + (L.id || '') + '">' + (fresh ? 'Add to my monthly payments' : 'Save') + '</button></div>';
    if (!fresh && !c.done) h += '<div class="btnrow mt"><button class="btn ghost" data-act="loanPayoff" data-id="' + L.id + '">I paid the rest</button></div>';
    if (!fresh) h += '<div class="btnrow mt"><button class="btn danger" data-act="loanDel" data-id="' + L.id + '">Delete</button></div>';
    openSheet(h); sheetOpen.payoff = { L: L, fresh: fresh };
  }
  function payoffRefresh() {
    var so = sheetOpen && sheetOpen.payoff; if (!so) return;
    var L = readPayoff(sheetOpen.sh, so.L), r = sheetOpen.sh.querySelector('#pores'); if (r) r.innerHTML = payoffResult(L);
  }

  var LOAN_TYPES = [['car', '🚗 Car'], ['home', '🏠 Home'], ['personal', '💳 Personal'], ['other', '🏦 Other']];
  function loanCalc(L) {
    if (L.mode === 'payoff') return payoffCalc(L);
    var price = +L.price || 0, down = +L.down || 0, P = L.principal != null && L.principal !== '' ? +L.principal : Math.max(0, price - down);
    var n = Math.max(1, Math.round((+L.years || 0) * 12) || +L.months || 12), rate = +L.rate || 0, flat = L.rateType === 'flat';
    var pmt, sched = [], bal = P, totalInt = 0;
    if (flat) {
      // flat rate (common in Egyptian offers): interest on the full amount every year
      totalInt = P * rate / 100 * (n / 12); pmt = (P + totalInt) / n;
      // spread interest like a normal loan so the balance shrinks realistically (equivalent reducing rate)
    } else {
      var r = rate / 1200; pmt = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n; totalInt = pmt * n - P;
    }
    // equivalent yearly reducing rate (what a flat rate really costs) by bisection
    var eff = rate;
    if (flat && P > 0) { var lo = 0, hi = 2; for (var k = 0; k < 60; k++) { var mid = (lo + hi) / 2, m = mid / 12, p2 = m ? P * m / (1 - Math.pow(1 + m, -n)) : P / n; if (p2 > pmt) hi = mid; else lo = mid; } eff = lo * 100; }
    var re = eff / 1200;
    for (var i = 1; i <= n; i++) { var it = bal * re, pr = pmt - it; bal = Math.max(0, bal - pr); sched.push({ i: i, interest: it, principal: pr, balance: bal }); }
    var fees = P * (+L.feePct || 0) / 100, insYear = (L.insBase === 'loan' ? P : price || P) * (+L.insPct || 0) / 100;
    var st = /^(\d{4})-(\d{2})/.exec(L.start || ''), paidN = 0, next = null;
    if (st) for (var j = 0; j < n; j++) { var d = new Date(+st[1], +st[2] - 1 + j, Math.min(+L.dueDay || 1, 28)); if (d.getTime() <= Date.now()) paidN++; else { next = d; break; } }
    // payments you pointed to in your messages
    var linked = (L.txs || []).map(function (id) { return txById(id); }).filter(Boolean);
    var linkedSum = linked.reduce(function (a, t) { return a + t.egp; }, 0);
    if (!st && linked.length) paidN = linked.length;
    var finished = L.status === 'done' || (L.status !== 'active' && paidN >= n && (!!st || linked.length > 0));
    if (finished) { paidN = Math.max(paidN, n); next = null; }
    var income = (function () { try { return salaryInfo().med || 0; } catch (e) { return 0; } })();
    var monthlyAll = pmt + insYear / 12;
    return { P: P, n: n, pmt: pmt, totalInt: totalInt, totalPaid: pmt * n, fees: fees, insYear: insYear, eff: eff, flat: flat, sched: sched,
      totalCost: down + pmt * n + fees + insYear * (n / 12), paidN: paidN, left: Math.max(0, n - paidN), balance: finished ? 0 : paidN ? (sched[paidN - 1] || { balance: 0 }).balance : P,
      next: next, done: finished, linked: linked, linkedSum: linkedSum, end: st ? new Date(+st[1], +st[2] - 1 + n - 1, Math.min(+L.dueDay || 1, 28)) : null, income: income, ratio: income ? monthlyAll / income * 100 : null, monthlyAll: monthlyAll };
  }
  var txIndex = null, txIndexOf = null;
  function txById(id) { if (txIndexOf !== data) { txIndex = {}; data.txs.forEach(function (t) { txIndex[t.id] = t; }); txIndexOf = data; } return txIndex[id]; }
  function loanOfTx(id) { return (state.loans || []).filter(function (L) { return (L.txs || []).indexOf(id) >= 0 || (L.mode === 'payoff' && payoffTxs(L).some(function (t) { return t.id === id; })); })[0] || null; }
  function loanLinkSheet(id) {
    var L = (state.loans || []).filter(function (x) { return x.id === id; })[0]; if (!L) return;
    var c = loanCalc(L), mine = {}; (L.txs || []).forEach(function (x) { mine[x] = 1; });
    var near = function (t) { return !c.pmt || Math.abs(t.egp - c.pmt) <= Math.max(50, c.pmt * 0.15); };
    var cand = data.txs.filter(function (t) { return (t.kind === 'acct_out' || t.kind === 'purchase') && !t.hidden && (mine[t.id] || ((loanQ ? (txTitle(t) + ' ' + (t.party || '')).toLowerCase().indexOf(loanQ) >= 0 : near(t)))); }).slice(0, 200);
    var h = '<h2>Payments for ' + esc(L.name || 'this loan') + '</h2><div class="subt">Tick the installments you already paid (from your bank messages). ' + (c.pmt ? 'Showing amounts close to ' + fmt(c.pmt, 0) + ' — search to see others.' : '') + '</div>';
    h += '<input id="loanq" data-id="' + id + '" placeholder="Search name or shop" value="' + esc(loanQ) + '" style="margin-bottom:6px"><div class="list" id="loanlist" style="padding:0 12px">' +
      (cand.length ? cand.map(function (t) { var other = loanOfTx(t.id); return '<label class="kv" style="cursor:pointer;padding:9px 0"><span>' + esc(txTitle(t)) + '<br><span class="muted" style="font-size:12px">' + dshort(t.time) + ' ' + new Date(t.time).getFullYear() + ' · ' + esc(bankTitle(t.bank)) + (other && other.id !== id ? ' · in ' + esc(other.name) : '') + '</span></span><span style="display:flex;gap:10px;align-items:center"><b class="num">' + fmt(t.egp, 0) + '</b><input type="checkbox" style="width:auto" data-loantx="' + t.id + '"' + (mine[t.id] ? ' checked' : '') + '></span></label>'; }).join('') : '<div class="empty">Nothing found</div>') + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="loanLinkSave" data-id="' + id + '">Save</button></div>';
    openSheet(h);
  }
  var loanQ = '';
  function rowDel(html, kind, id) { return '<div class="rowwrap">' + html + '<button class="rowdel" data-act="quickDel" data-kind="' + kind + '" data-id="' + id + '" aria-label="Delete">✕</button></div>'; }
  function dupCount() { var b = {}; (data.dups || []).forEach(function (d) { b[d.b.id] = 1; }); return Object.keys(b).length; }
  function confirmTap(el, msg) { if (el.dataset.armed) return true; el.dataset.armed = '1'; var old = el.textContent; el.textContent = msg; setTimeout(function () { if (el.isConnected) { delete el.dataset.armed; el.textContent = old; } }, 3000); return false; }
  function loansPanel() {
    var loans = state.loans || [];
    var h = '<div class="list mt" style="padding:14px 16px;border-left:3px solid var(--accent)"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:600">🏦 Loans</div><button class="muted" style="font-size:12.5px" data-act="loanEdit">+ Add / calculate</button></div>';
    if (!loans.length) return h + '<div class="muted" style="font-size:13px;margin-top:6px">Car, home or personal loan? Work out the monthly payment, the real interest and the total cost — then save it so Flosna counts it every month.</div><button class="btn small mt" data-act="loanEdit">Calculate a loan</button></div>';
    var tot = 0;
    loans.forEach(function (L) {
      var c = loanCalc(L); if (!c.done) tot += c.monthlyAll;
      h += rowDel('<button class="kv" data-act="loanEdit" data-id="' + L.id + '" style="width:100%;text-align:left;align-items:flex-start;padding:10px 0"><span>' + esc((L.mode === 'payoff' ? '🧾' : (LOAN_TYPES.filter(function (t) { return t[0] === L.type; })[0] || ['', '🏦'])[1].split(' ')[0]) + ' ' + (L.name || 'Loan')) +
        '<br><span class="muted" style="font-size:12px">' + (c.done ? (L.mode === 'payoff' ? 'finished' : 'paid off') : c.paidN + ' of ' + c.n + ' paid · ' + fmt(c.balance, 0) + ' left' + (c.next ? ' · next ' + dshort(c.next.getTime()) : '')) + '</span></span><b class="num">' + fmt(c.monthlyAll, 0) + '<br><span class="muted" style="font-size:11px;font-weight:400">/ month</span></b></button>', 'loan', L.id);
    });
    h += '<button class="muted" style="font-size:12.5px;margin:6px 0" data-act="poNew" data-key="">+ Track something you are paying off by transfer</button>';
    return h + '<div class="kv" style="border-top:1px solid var(--line);margin-top:4px;padding-top:8px"><span>All loans each month</span><b class="num">' + money(tot, 'EGP', 0) + '</b></div></div>';
  }
  function loanResultHtml(L) {
    var c = loanCalc(L), f0 = function (v) { return fmt(Math.round(v), 0); };
    if (!c.P) return '<div class="empty">Enter the price or loan amount, the rate and the years.</div>';
    var warn = c.ratio == null ? '' : c.ratio > 50 ? 'bad' : c.ratio > 35 ? 'warn' : 'good';
    var h = '<div class="hero" style="margin:10px 0"><div class="label">Monthly payment</div><div class="big num">' + money(c.pmt, 'EGP', 0) + '</div>' +
      '<div class="sub">' + c.n + ' months · ' + (c.flat ? 'flat ' + (+L.rate || 0) + '% = about <b>' + c.eff.toFixed(1) + '%</b> on a normal (reducing) basis' : 'reducing rate ' + (+L.rate || 0) + '% a year') + '</div>' +
      '<div class="stats"><div class="stat"><div class="l">Loan amount</div><div class="v num">' + f0(c.P) + '</div></div><div class="stat"><div class="l">Total interest</div><div class="v num" style="color:var(--warn)">' + f0(c.totalInt) + '</div></div></div></div>';
    h += '<div class="list" style="padding:4px 14px">' +
      '<div class="kv"><span>You pay the bank in total</span><b class="num">' + f0(c.totalPaid) + '</b></div>' +
      (+L.down ? '<div class="kv"><span>Down payment (now)</span><b class="num">' + f0(+L.down) + '</b></div>' : '') +
      (c.fees ? '<div class="kv"><span>Admin fees (once)</span><b class="num">' + f0(c.fees) + '</b></div>' : '') +
      (c.insYear ? '<div class="kv"><span>Insurance per year</span><b class="num">' + f0(c.insYear) + ' <span class="muted" style="font-size:12px">(' + f0(c.insYear / 12) + '/month)</span></b></div>' : '') +
      '<div class="kv"><span><b>Everything it costs you</b></span><b class="num">' + f0(c.totalCost) + '</b></div>' +
      (+L.price ? '<div class="kv"><span>Extra over the cash price</span><b class="num" style="color:var(--warn)">+' + f0(c.totalCost - +L.price) + ' (' + Math.round((c.totalCost / +L.price - 1) * 100) + '%)</b></div>' : '') +
      (c.ratio != null ? '<div class="kv"><span>Share of your income</span><b class="num" style="color:var(--' + warn + ')">' + Math.round(c.ratio) + '%</b></div><div class="muted" style="font-size:12px;margin:-2px 0 8px">Of your usual income ' + f0(c.income) + '. Egyptian banks usually cap all installments at about 35–50% of income; under a third leaves room to live.</div>' : '<div class="muted" style="font-size:12px;margin:6px 0 8px">Set your salary in Advisor → Salary to see how much of your income this takes.</div>') +
      '</div>';
    // yearly summary
    var years = []; c.sched.forEach(function (x) { var y = Math.ceil(x.i / 12) - 1; years[y] = years[y] || { paid: 0, interest: 0, balance: 0 }; years[y].paid += c.pmt; years[y].interest += x.interest; years[y].balance = x.balance; });
    h += '<div class="label" style="font-size:13px;margin:12px 0 4px">Year by year</div><div class="list" style="padding:4px 10px"><table class="months"><tr><th>Year</th><th>Paid</th><th>Interest</th><th>Left</th></tr>' +
      years.map(function (y, i) { return '<tr><td>' + (i + 1) + '</td><td class="num">' + f0(y.paid) + '</td><td class="num">' + f0(y.interest) + '</td><td class="num">' + f0(y.balance) + '</td></tr>'; }).join('') + '</table></div>';
    if (L.paidOff) h += '<div class="notice" style="margin-top:8px"><span>Paid off on ' + esc(L.paidOff.date) + ' with ' + money(L.paidOff.amount, 'EGP', 0) + '.</span></div>';
    else if (c.paidN && L.start) h += '<div class="muted" style="font-size:12.5px;margin-top:8px">Paid so far: ' + c.paidN + ' of ' + c.n + ' · still owed to the bank ≈ ' + money(c.balance, 'EGP', 0) + '.</div>';
    return h;
  }
  function readLoan(sh) {
    var v = function (id) { var e = sh.querySelector('#' + id); return e ? e.value : ''; };
    return { name: v('ln').trim(), type: segVal(sh, 'ltype') || 'car', price: parseFloat(v('lprice')) || 0, down: parseFloat(v('ldown')) || 0, principal: v('lprin') === '' ? '' : parseFloat(v('lprin')),
      rate: parseFloat(v('lrate')) || 0, rateType: segVal(sh, 'lrt') || 'reducing', years: parseFloat(v('lyears')) || 0, feePct: parseFloat(v('lfee')) || 0, insPct: parseFloat(v('lins')) || 0,
      start: v('lstart'), dueDay: parseInt(v('ldue'), 10) || 1, status: segVal(sh, 'lstatus') || 'auto' };
  }
  function loanSheet(id) {
    var L = id ? (state.loans || []).filter(function (x) { return x.id === id; })[0] || {} : { type: 'car', rateType: 'reducing', years: 5, rate: '', price: '', down: '', feePct: 0, insPct: 0, start: '', dueDay: 1 };
    var h = '<h2>' + (id ? esc(L.name || 'Loan') : 'Loan calculator') + '</h2><div class="subt">Fill in the offer from the bank. The result updates as you type. Save it to count it every month.</div>';
    h += field('Kind', seg('ltype', LOAN_TYPES, L.type || 'car'));
    h += field('Name', '<input id="ln" value="' + esc(L.name || '') + '" placeholder="e.g. Renault Taliant, flat in October">');
    h += '<div class="stats">' + field('Price (cash)', '<input id="lprice" type="number" inputmode="decimal" value="' + esc(L.price) + '">') + field('Down payment', '<input id="ldown" type="number" inputmode="decimal" value="' + esc(L.down) + '">') + '</div>';
    h += field('Loan amount (leave empty = price − down payment)', '<input id="lprin" type="number" inputmode="decimal" value="' + esc(L.principal == null ? '' : L.principal) + '">');
    h += '<div class="stats">' + field('Interest % a year', '<input id="lrate" type="number" inputmode="decimal" value="' + esc(L.rate) + '" placeholder="e.g. 14">') + field('Years', '<input id="lyears" type="number" inputmode="decimal" value="' + esc(L.years) + '">') + '</div>';
    h += field('The rate is…', seg('lrt', [['reducing', 'Reducing (متناقصة)'], ['flat', 'Flat (ثابتة)']], L.rateType || 'reducing'));
    h += '<div class="stats">' + field('Admin fees % (once)', '<input id="lfee" type="number" inputmode="decimal" value="' + esc(L.feePct || 0) + '">') + field('Insurance % a year', '<input id="lins" type="number" inputmode="decimal" value="' + esc(L.insPct || 0) + '" placeholder="car ≈ 2–4%">') + '</div>';
    h += '<div class="stats">' + field('First installment (if you took it)', '<input id="lstart" type="month" value="' + esc(L.start || '') + '">') + field('Day of month', '<input id="ldue" type="number" min="1" max="28" value="' + (L.dueDay || 1) + '">') + '</div>';
    if (id) {
      var cc = loanCalc(L);
      h += field('Status', seg('lstatus', [['auto', 'Automatic'], ['active', 'Still going'], ['done', 'Paid off']], L.status || 'auto'));
      h += '<div class="label" style="font-size:13px;margin:10px 0 4px">Payments from your messages</div><div class="list" style="padding:2px 12px">' +
        (cc.linked.length ? cc.linked.slice().sort(function (a, b) { return a.time - b.time; }).map(function (t) { return '<div class="kv"><span>' + esc(txTitle(t)) + '<br><span class="muted" style="font-size:12px">' + dshort(t.time) + ' ' + new Date(t.time).getFullYear() + '</span></span><b class="num">' + fmt(t.egp, 0) + '</b></div>'; }).join('') + '<div class="kv"><span>' + cc.linked.length + ' payments</span><b class="num">' + fmt(cc.linkedSum, 0) + '</b></div>'
          : '<div class="kv"><span class="muted">None linked yet</span></div>') + '</div><button class="btn small ghost mt" data-act="loanLink" data-id="' + id + '">+ Link payments from messages</button>';
    }
    if (id && !loanCalc(L).done) {
      var cp = loanCalc(L);
      h += '<div class="list mt" style="padding:10px 14px"><div style="font-weight:600">Pay it off now?</div>' +
        '<div class="kv"><span>Still owed to the bank (≈)</span><b class="num">' + fmt(cp.balance, 0) + '</b></div>' +
        field('Early payoff fee % (ask the bank; often 0–5%)', '<input id="lpfee" type="number" inputmode="decimal" value="' + esc(L.payoffFee || 0) + '">') +
        '<div class="kv"><span>To close it today (≈)</span><b class="num" id="lpay">' + fmt(cp.balance * (1 + (+L.payoffFee || 0) / 100), 0) + '</b></div>' +
        '<div class="kv"><span>Interest you\'d save (≈)</span><b class="num" style="color:var(--good)">' + fmt(Math.max(0, cp.pmt * cp.left - cp.balance * (1 + (+L.payoffFee || 0) / 100)), 0) + '</b></div>' +
        '<button class="btn small mt" style="width:100%" data-act="loanPayoff" data-id="' + id + '">I paid it off</button></div>';
    }
    h += '<div id="loanres">' + loanResultHtml(L) + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="loanSave" data-id="' + (id || '') + '">' + (id ? 'Save' : 'Save as my loan') + '</button>' + (id ? '<button class="btn danger" data-act="loanDel" data-id="' + id + '">Delete</button>' : '') + '</div>';
    h += '<div class="muted" style="font-size:12px;margin-top:8px">Estimates from the numbers you enter — the bank\'s contract is what counts. Not financial advice.</div>';
    openSheet(h);
    sheetOpen.loanForm = true;
  }
  function loanRefresh() {
    var sh = sheetOpen && sheetOpen.loanForm && sheetOpen.sh; if (!sh) return;
    var L = readLoan(sh), r = sh.querySelector('#loanres'); if (r) r.innerHTML = loanResultHtml(L);
    var lp = sh.querySelector('#lpay'), fe = sh.querySelector('#lpfee');
    if (lp && fe) { var old = (state.loans || []).filter(function (x) { return x.id === (sh.querySelector('[data-act=loanSave]') || {}).dataset.id; })[0]; L.txs = old ? old.txs : []; var c = loanCalc(L); lp.textContent = fmt(c.balance * (1 + (parseFloat(fe.value) || 0) / 100), 0); }
  }

  function budgetPanel() {
    var si = salaryInfo(), ex = expensesThisMonth();
    var income = si.med || (si.last ? si.last.egp : 0);
    var myGam = data.gameyas.filter(function (G) { return G.owner === 'me' && !G.done; });
    var loanAmt = (state.loans || []).reduce(function (a, L) { var c = loanCalc(L); return a + (L.start && !c.done ? c.monthlyAll : 0); }, 0);
    var gamAmt = loanAmt + myGam.reduce(function (a, G) { return a + G.amount; }, 0) + data.plans.filter(function (P) { return P.owner === 'me' && !P.finished; }).reduce(function (a, P) { return a + P.amount; }, 0);
    var fixed = ex.reduce(function (a, x) { return a + x.e.amount; }, 0) + gamAmt;
    var subs = data.subs.filter(function (x) { return x.active && x.owner === 'me'; }).reduce(function (a, x) { return a + x.perMonth; }, 0);
    var today = new Date(), spend3 = 0;
    data.txs.forEach(function (t) { if (t.kind === 'purchase' && !t.isMove && !t.hidden && t.owner === 'me' && !t.isSub && t.time >= new Date(today.getFullYear(), today.getMonth() - 3, 1).getTime() && t.time < new Date(today.getFullYear(), today.getMonth(), 1).getTime()) spend3 += myPart(t); });
    var usual = spend3 / 3, left = income - fixed - subs - usual;
    var debt = data.cards.filter(function (c) { return !c.debit; }).reduce(function (a, c) { return a + (c.debt || 0); }, 0);
    var h = '<div class="list mt" style="padding:14px 16px;border-left:3px solid var(--accent)"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:600">🧾 Monthly budget</div><button class="muted" style="font-size:12.5px" data-act="editExp">Edit expenses</button></div>';
    h += '<div style="margin-top:8px">' +
      '<div class="kv"><span>Income (usual)</span><b class="num" style="color:var(--good)">+' + fmt(income, 0) + '</b></div>' +
      ex.map(function (x) { return '<div class="kv"><span>' + esc(x.e.name) + (x.e.match ? ' <span class="pill ' + (x.left < 1 ? 'good' : 'warn') + '">' + (x.left < 1 ? 'paid' : fmt(x.paid, 0) + ' sent') + '</span>' : '') + '</span><b class="num">−' + fmt(x.e.amount, 0) + '</b></div>'; }).join('') +
      (gamAmt ? '<div class="kv"><span>Loans, gam\'eya &amp; installments</span><b class="num">−' + fmt(gamAmt, 0) + '</b></div>' : '') +
      '<div class="kv"><span>Your subscriptions</span><b class="num">−' + fmt(subs, 0) + '</b></div>' +
      '<div class="kv"><span>Usual card spending (3-month average)</span><b class="num">−' + fmt(usual, 0) + '</b></div>' +
      '<div class="kv"><span><b>Left each month</b></span><b class="num" style="color:' + (left > 0 ? 'var(--good)' : 'var(--bad)') + '">' + (left >= 0 ? '' : '−') + fmt(Math.abs(left), 0) + '</b></div></div>';
    if (left > 0 && debt > 0) h += '<div class="muted" style="font-size:12.5px;margin-top:8px;line-height:1.5">If all of that went to the cards, the ' + money(debt, 'EGP', 0) + ' you owe would take about <b>' + Math.ceil(debt / left) + ' month' + (Math.ceil(debt / left) === 1 ? '' : 's') + '</b> to clear, without new money moves.</div>';
    return h + '</div>';
  }
  function expSheet() {
    var h = '<h2>Fixed monthly expenses</h2><div class="subt">“Transfer name” ticks it off when a transfer to that name arrives (comma-separated, e.g. MOM, LANDLORD).</div>';
    (state.expenses || []).forEach(function (e, i) {
      h += '<div class="list" style="padding:10px 12px;margin-bottom:10px"><div class="stats" style="margin:0"><input data-en="' + i + '" value="' + esc(e.name) + '" placeholder="Name"><input data-ea="' + i + '" type="number" value="' + e.amount + '" placeholder="EGP / month"></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px"><input data-em="' + i + '" value="' + esc(e.match || '') + '" placeholder="Transfer name (optional)"><button class="btn danger small" data-act="delExp" data-i="' + i + '">✕</button></div></div>';
    });
    h += '<div class="btnrow"><button class="btn ghost" data-act="addExp">+ Add expense</button><button class="btn" data-act="saveExp">Save</button></div>';
    openSheet(h);
  }
  function readExpSheet(sh) {
    var list = [];
    sh.querySelectorAll('[data-en]').forEach(function (n) {
      var i = n.dataset.en, a = parseFloat(sh.querySelector('[data-ea="' + i + '"]').value) || 0, m = sh.querySelector('[data-em="' + i + '"]').value.trim();
      if (n.value.trim() || a) list.push({ name: n.value.trim() || 'Expense', amount: a, match: m });
    });
    return list;
  }

  // ----- Advisor: reads your numbers and points out what needs attention -----
  function viewAdvisor() {
    var now = Date.now(), DAYMS = 86400000, today = new Date(); today.setHours(0, 0, 0, 0);
    var tips = [];
    var add = function (lvl, icon, title, body, act) { tips.push({ lvl: lvl, icon: icon, title: title, body: body, act: act }); };
    var credit = data.cards.filter(function (c) { return !c.debit; });
    var acct = data.cards.filter(function (c) { return c.isAccount; }).sort(function (a, b) { return b.availTime - a.availTime; })[0];
    var monthStart = function (back) { return new Date(today.getFullYear(), today.getMonth() - back, 1).getTime(); };

    // 1. What must be paid in the next 30 days vs money in the account
    var dues = [];
    credit.forEach(function (c) {
      (c.bills || []).forEach(function (b) {
        if (b.remaining > 1 && !b.current && b.due - today.getTime() <= 30 * DAYMS) dues.push({ c: c, b: b });
      });
    });
    var dueTotal = dues.reduce(function (a, d) { return a + d.b.remaining; }, 0);
    var overdue = dues.filter(function (d) { return d.b.due < today.getTime(); });
    if (overdue.length) add('bad', '!', 'Late payment', overdue.map(function (d) { return d.c.bank + ' •' + d.c.last4 + ': ' + money(d.b.remaining) + ' was due ' + dshort(d.b.due); }).join('<br>') + '<br>Pay it now: late payments bring a late fee and interest on the whole balance.');
    if (dueTotal > 0) {
      var bal = acct && acct.available != null ? acct.available : null;
      var body = dues.map(function (d) { return d.c.bank + ' •' + d.c.last4 + ': <b>' + money(d.b.remaining) + '</b> by ' + dshort(d.b.due); }).join('<br>');
      if (bal != null) {
        var gap = dueTotal - bal;
        body += '<br><br>Your HSBC account has about <b>' + money(bal) + '</b>. ' + (gap > 0 ? 'You need <b>' + money(gap) + '</b> more before the first due date.' : 'That covers it, with ' + money(-gap) + ' left.');
      }
      add(bal != null && dueTotal > bal ? 'warn' : 'good', '📅', 'Card payments in the next 30 days: ' + money(dueTotal), body + '<br>Paying the full amount (not just the minimum) means no interest.');
    } else add('good', '✓', 'No card bills due in the next 30 days', 'Everything closed so far is paid.');

    // 2. How much of each card limit is used
    credit.forEach(function (c) {
      if (!c.limit || c.debt == null) return;
      var u = c.debt / c.limit * 100;
      if (u >= 80) add('bad', '%', c.bank + ' •' + c.last4 + ' is ' + u.toFixed(0) + '% used', 'Owed ' + money(c.debt) + ' of ' + money(c.limit) + '. Only ' + money(c.available) + ' left, so a declined payment is likely. Banks see cards above 30% use as higher risk; bringing it down helps if you apply for a loan (for example a car loan).', { act: 'card', key: c.key });
      else if (u >= 30) add('warn', '%', c.bank + ' •' + c.last4 + ' is ' + u.toFixed(0) + '% used', 'Owed ' + money(c.debt) + ' of ' + money(c.limit) + '. Keeping each card under about 30% is healthier.', { act: 'card', key: c.key });
    });

    // 3. Fawry money moves: fees and the debt cycle
    var mv3 = data.moves.filter(function (t) { return t.time >= monthStart(3); });
    var mv12 = data.moves.filter(function (t) { return now - t.time < 365 * DAYMS; });
    if (mv3.length) {
      var f3 = mv3.reduce(function (a, t) { return a + t.moveFee; }, 0), s3 = mv3.reduce(function (a, t) { return a + t.egp; }, 0);
      var f12 = mv12.reduce(function (a, t) { return a + t.moveFee; }, 0), s12 = mv12.reduce(function (a, t) { return a + t.egp; }, 0);
      add('warn', '⇄', 'Money moves cost you ' + money(f12, 'EGP', 0) + ' in a year',
        'Since ' + dshort(monthStart(3)) + ': ' + mv3.length + ' Fawry moves, ' + money(s3, 'EGP', 0) + ' charged, ' + money(f3, 'EGP', 0) + ' in fees.<br>Last 12 months: ' + money(s12, 'EGP', 0) + ' moved.<br>Each time money goes from one card to pay another, the debt stays and 1% is added. Paying cards from your salary instead stops that cost.');
    }

    // 4. Income vs spending (last 3 full months)
    var incomeRe = new RegExp((state.incomeNames || ['TT Payment', 'SALARY', 'PAYROLL', 'راتب']).join('|'), 'i');
    var inc = 0, spend = 0, from3 = monthStart(3), to3 = monthStart(0);
    data.txs.forEach(function (t) {
      if (t.time < from3 || t.time >= to3 || t.hidden) return;
      if (t.kind === 'acct_in' && incomeRe.test(t.party || '')) inc += t.egp;
      if (t.kind === 'purchase' && !t.isMove && t.owner === 'me') spend += myPart(t);
    });
    if (inc > 0) {
      var mi = inc / 3, ms = spend / 3, rate = (mi - ms) / mi * 100;
      add(rate < 10 ? 'warn' : 'good', '💼', 'Income ' + money(mi, 'EGP', 0) + ' / month, card spending ' + money(ms, 'EGP', 0),
        'Average of the last 3 full months (your own card spending, without money moves or shared people\'s charges). ' +
        (rate >= 0 ? 'That leaves about <b>' + rate.toFixed(0) + '%</b> of income. ' : 'Card spending is <b>higher than income</b>. ') +
        'A common guide is to keep 20% or more aside each month.');
    }

    // 5. This month compared with usual
    var thisM = 0, prev = [0, 0, 0], dom = today.getDate();
    data.txs.forEach(function (t) {
      if (t.kind !== 'purchase' || t.isMove || t.hidden || t.owner !== 'me') return;
      if (t.time >= monthStart(0)) thisM += myPart(t);
      for (var i = 1; i <= 3; i++) if (t.time >= monthStart(i) && t.time < monthStart(i - 1) && new Date(t.time).getDate() <= dom) prev[i - 1] += myPart(t);
    });
    var avgPrev = (prev[0] + prev[1] + prev[2]) / 3;
    if (avgPrev > 0 && dom >= 7) {
      var ch = (thisM - avgPrev) / avgPrev * 100;
      add(ch > 25 ? 'warn' : 'good', '📈', 'This month so far: ' + money(thisM, 'EGP', 0), 'By day ' + dom + ' you usually spend about ' + money(avgPrev, 'EGP', 0) + '. ' + (ch > 25 ? 'You are <b>' + ch.toFixed(0) + '% higher</b> than usual.' : ch < -10 ? 'You are ' + (-ch).toFixed(0) + '% lower than usual.' : 'That is about normal.'));
    }

    // 6. Where the money went last month
    var lm = {}, lmFrom = monthStart(1), lmTo = monthStart(0);
    data.txs.forEach(function (t) { if (t.kind === 'purchase' && !t.isMove && !t.hidden && t.owner === 'me' && t.time >= lmFrom && t.time < lmTo) lm[t.app] = (lm[t.app] || 0) + myPart(t); });
    var top = Object.keys(lm).map(function (k) { return [k, lm[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
    if (top.length) add('info', '🏷', 'Biggest spending last month', top.map(function (x) { return esc(x[0]) + ': <b>' + money(x[1], 'EGP', 0) + '</b>'; }).join('<br>'));

    // 7. Subscriptions
    var ms2 = data.subs.filter(function (x) { return x.active && x.owner === 'me'; });
    if (ms2.length) {
      var pm = ms2.reduce(function (a, x) { return a + x.perMonth; }, 0);
      var soon = ms2.filter(function (x) { return x.next - today.getTime() <= 7 * DAYMS; });
      add('info', '↻', 'Subscriptions: ' + money(pm, 'EGP', 0) + ' / month (' + money(pm * 12, 'EGP', 0) + ' a year)',
        ms2.map(function (x) { return esc(x.app) + ' ' + fmt(x.amount) + ' ' + x.cur; }).join(' · ') + (soon.length ? '<br>Charging this week: ' + soon.map(function (x) { return esc(x.app) + ' (' + dshort(x.next) + ')'; }).join(', ') : '') + '<br>Cancel any you no longer use before the next charge.');
    }

    // 7b. Gam'eya
    data.gameyas.forEach(function (G) {
      var who = G.owner === 'me' ? '' : ' (' + esc(personName(G.owner)) + ')';
      if (G.behind) add('warn', '🤝', esc(G.name) + who + ': ' + money(G.behind, 'EGP', 0) + ' not marked paid', 'Tick the months you already paid, or pay before the ' + (G.g.dueDay || 1) + 'th.', { act: 'openGam', id: G.id });
      if (G.nextTurn && G.nextTurn.time - now < 45 * DAYMS && G.nextTurn.time > now - 30 * DAYMS) add('good', '💰', esc(G.name) + who + ' payout ' + money(G.nextTurn.payout, 'EGP', 0) + ' in ' + MON[new Date(G.nextTurn.time).getMonth()], G.owner === 'me' ? 'Plan where it goes — paying a card in full saves interest.' : 'It goes to ' + esc(personName(G.owner)) + '.', { act: 'openGam', id: G.id });
    });
    // 8. Shared people
    data.people.forEach(function (l) {
      var nm = esc(l.person.name);
      if (l.balance > 1) add('info', '🤝', nm + ' owes you ' + money(l.balance), 'Charges on your cards ' + money(l.chargesTotal, 'EGP', 0) + (l.lent ? ' + lent ' + money(l.lent, 'EGP', 0) : '') + ', paid back ' + money(l.paid, 'EGP', 0) + '.', { act: 'openPerson', id: l.id });
      if (l.lastPayment && now - l.lastPayment.time > 35 * DAYMS && l.balance > 1) add('warn', '🤝', 'No payment from ' + nm + ' for ' + Math.round((now - l.lastPayment.time) / DAYMS) + ' days', 'Last one: ' + money(l.lastPayment.egp) + ' on ' + dlong(l.lastPayment.time) + '.', { act: 'openPerson', id: l.id });
      if (l.review) add('warn', '🏷', l.review + ' transfer(s) to ' + nm + ' need a label', 'Mark each as money you lent or a gift so the balance is right.', { act: 'reviewPerson', id: l.id });
    });

    data.cards.filter(function (c) { return c.silent; }).slice(0, 3).forEach(function (c) {
      add('warn', '📭', 'No messages from ' + esc(cardLabel(c)) + ' for ' + c.silentDays + ' days',
        IOS ? 'If you still use this card, check that the Shortcuts automation still runs.'
          : 'If you still use this card, the bank may have changed its message. Check Not understood, or teach the new format.', { act: 'coverage' });
    });
    var order = { bad: 0, warn: 1, info: 2, good: 3 };
    tips.sort(function (p, q) { return order[p.lvl] - order[q.lvl]; });
    var col = { bad: 'var(--bad)', warn: 'var(--warn)', info: 'var(--accent)', good: 'var(--good)' };
    var h = chatBox() + '<div class="hero"><div class="label">Advisor</div><div class="big" style="font-size:26px">' +
      (tips.filter(function (t) { return t.lvl === 'bad'; }).length ? 'Needs attention' : tips.filter(function (t) { return t.lvl === 'warn'; }).length ? 'A few things to watch' : 'Looking good') + '</div>' +
      '<div class="sub">Worked out on your phone from your bank messages. General guidance, not professional financial advice.</div></div>' + budgetPanel() + loansPanel() + salaryPanel();
    tips.forEach(function (t) {
      var actAttr = t.act ? ' data-act="' + t.act.act + '"' + (t.act.key ? ' data-key="' + t.act.key + '"' : '') + (t.act.id ? ' data-id="' + t.act.id + '"' : '') : '';
      h += '<div class="list mt advice"' + actAttr + ' style="padding:14px 16px;border-left:3px solid ' + col[t.lvl] + '">' +
        '<div style="display:flex;gap:10px;align-items:flex-start"><div style="font-size:18px;line-height:1.2;width:24px;text-align:center;color:' + col[t.lvl] + '">' + t.icon + '</div>' +
        '<div style="flex:1"><div style="font-weight:600;margin-bottom:4px">' + t.title + '</div><div class="muted" style="font-size:13.5px;line-height:1.5">' + t.body + '</div></div></div></div>';
    });
    return h;
  }

  // ----- Settings -----
  function viewSettings() {
    var perm = IOS ? '<button class="btn small ghost" data-act="iosHelp">Set up</button>' : A ? (A.hasPermission() ? '<span class="pill good">Allowed</span>' : '<button class="btn small" data-act="perm">Allow</button>') : '<span class="pill">Browser preview</span>';
    var h = styleSection() + '<div class="section-title">App</div><div class="list" style="padding:4px 14px">' +
      '<div class="kv"><span>' + (IOS ? 'Bank messages from Shortcuts' : 'SMS access') + '</span>' + perm + '</div>' +
      '<div class="kv"><span>Bank messages found</span><b class="num">' + sms.length + '</b></div>' +
      '<div class="kv"><span>Transactions</span><b class="num">' + data.txs.length + '</b></div>' +
      '<div class="kv"><span>Declined (ignored)</span><b class="num">' + data.declined.length + '</b></div></div>';
    var covCards = data.cards.filter(function (c) { return c.bank !== 'INSTAPAY'; });
    if (covCards.length) h += '<div class="section-title">Banks and cards <button data-act="coverage">Details</button></div><div class="list" style="padding:4px 14px">' + covCards.map(function (c) {
      return '<div class="kv"><span>' + esc(cardLabel(c)) + '<br><small class="muted">' + (c.msgCount ? c.msgCount + ' messages · last ' + dshort(c.lastMsg) : 'No messages yet') + '</small></span>' + (c.silent ? '<span class="pill warn">Quiet ' + c.silentDays + ' days</span>' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="section-title">Ask Claude</div><div class="list" style="padding:4px 14px 14px">' +
      '<div class="muted" style="font-size:13px;margin:10px 0">Get an API key at console.anthropic.com → API keys (billed by Anthropic separately from a Claude subscription). The key is kept only in this app on this phone.</div>' +
      '<div class="kv"><span>Key</span><b>' + (A && A.hasKey && A.hasKey() ? '<span class="pill good">Saved</span>' : '<span class="pill warn">Not set</span>') + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><input id="claudeKey" type="password" placeholder="sk-ant-…  (leave empty and Save to remove)" autocomplete="off"><button class="btn small" data-act="saveKey">Save</button></div>' +
      field('Model', '<select data-set="claudeModel">' + MODELS.map(function (m) { return '<option value="' + m[0] + '"' + ((state.claudeModel || MODELS[0][0]) === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select>') + '</div>';
    h += '<div class="section-title">Shared people <button data-act="goShared">Manage</button></div><div class="list" style="padding:4px 14px">' +
      (state.people.length ? state.people.map(function (p) { return '<div class="kv"><span>' + esc(p.name) + '</span><button class="muted" data-act="personEdit" data-id="' + p.id + '">Edit</button></div>'; }).join('') : '<div class="kv"><span class="muted">Nobody yet</span><button style="color:var(--accent)" data-act="personEdit">+ Add</button></div>') + '</div>';
    h += gamSection(data.gameyas, "Gam'eya");
    h += planSection(data.plans);
    var fxBanks = {}; data.txs.forEach(function (t) { if (t.kind === 'purchase' && t.cur !== 'EGP') fxBanks[t.bank] = 1; });
    if (Object.keys(fxBanks).length) h += '<div class="section-title">Foreign purchase fee</div><div class="list" style="padding:4px 14px 12px"><div class="muted" style="font-size:12px;margin:6px 0">Dollar / euro purchases cost more than the exchange rate: banks add a fee. When the card limit doesn\'t show the real EGP amount, Flosna adds this %. Banks\' fees are often 3–10%; check your statement.</div><div class="stats">' +
      Object.keys(fxBanks).map(function (b) { return field(esc(bankTitle(b)) + ' (%)', '<input type="number" inputmode="decimal" data-set="fxFee:' + b + '" value="' + esc((state.fxFee || {})[b] || 0) + '">'); }).join('') + '</div></div>';
    h += '<div class="section-title">Income</div><div class="list" style="padding:4px 14px 14px">' +
      field('Sender names that mean salary / income (comma separated)', '<input data-set="incomeNames" value="' + esc((state.incomeNames || []).join(', ')) + '">') + '</div>';
    h += '<div class="section-title">Teach a new message format <button data-act="parserEdit">+ Add</button></div><div class="list" style="padding:4px 14px">' +
      ((state.customParsers || []).map(function (c, i) { return '<div class="kv"><span>' + esc(c.name || 'Format ' + (i + 1)) + ' <span class="pill">' + esc(c.kind) + '</span></span><button class="muted" data-act="parserEdit" data-i="' + i + '">Edit</button></div>'; }).join('') || '<div class="kv"><span class="muted">For banks Flosna doesn\'t read yet</span></div>') + '</div>';
    var nc = notifyCfg(), up = buildReminders().filter(function (r) { return r.id.indexOf('@late') < 0; });
    h += '<div class="section-title">Payment reminders</div><div class="list" style="padding:4px 14px 12px">' +
      '<label class="kv" style="cursor:pointer"><span>Notify me when a card bill or gam\'eya installment is due</span><input type="checkbox" style="width:auto" data-act="notifyOn" ' + (nc.on ? 'checked' : '') + '></label>' +
      '<div class="label" style="font-size:13px;margin:8px 0 4px">Remind me</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + [[7, '7 days before'], [3, '3 days before'], [1, '1 day before'], [0, 'On the day']].map(function (o) { return '<button class="chip' + (nc.days.indexOf(o[0]) >= 0 ? ' on' : '') + '" data-act="notifyDay" data-d="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      field('At (hour, 0–23)', '<input type="number" min="0" max="23" data-set="notifyHour" value="' + nc.hour + '">') +
      '<label class="kv" style="cursor:pointer"><span>Also the day before a subscription renews</span><input type="checkbox" style="width:auto" data-act="notifySubs" ' + (nc.subs ? 'checked' : '') + '></label>' +
      (A && A.canNotify && !A.canNotify() ? '<div class="notice" style="margin-top:8px"><span>Notifications are blocked for Flosna.</span><button class="btn small ghost" data-act="notifyAsk">Allow</button></div>' : '') +
      '<div class="muted" style="font-size:12.5px;margin-top:8px">' + (nc.on ? (up.length ? 'Next: <b>' + esc(up[0].title) + '</b> · ' + dlong(up[0].at) + ' ' + hm(up[0].at) + ' (' + up.length + ' planned)' : 'Nothing due soon.') : 'Off') + '</div>' +
      (A && A.testNotify ? '<button class="btn small ghost mt" data-act="notifyTest">Send a test notification</button>' : '') + '</div>';
    h += '<button class="btn ghost" style="width:100%;margin:6px 0 4px" data-act="guide">📖 How to use Flosna</button>';
    h += '<div class="section-title">Money trail</div><div class="list" style="padding:4px 14px 10px"><label class="kv" style="cursor:pointer"><span>Track where moved money goes<br><span class="muted" style="font-size:12px">Follows Fawry / wallet cash-outs to the card or account deposits made in the next 3 days. Shown under Spending → Where the money went.</span></span><input type="checkbox" style="width:auto" data-act="trailToggle" ' + (state.trackTrail !== false ? 'checked' : '') + '></label></div>';
    h += '<div class="section-title">Money-move apps <button data-act="toolEdit">+ Add app</button></div><div class="muted" style="font-size:12.5px;margin:-4px 2px 8px">Card charges to these apps move money (cash out, pay another card) — they are not counted as spending.</div><div class="list" style="padding:4px 14px">' +
      myTools().map(function (t, i) { return '<div class="kv"><label style="display:flex;gap:10px;align-items:center;flex:1"><input type="checkbox" style="width:auto" data-act="toolToggle" data-i="' + i + '" ' + (t.on ? 'checked' : '') + '><span>' + esc(t.name) + '<br><span class="muted" style="font-size:11.5px">' + esc((t.match || []).join(', ')) + '</span></span></label><span style="display:flex;gap:6px;align-items:center"><input type="number" inputmode="decimal" style="width:64px;padding:6px 8px" data-set="toolFee:' + i + '" value="' + esc(t.fee) + '"><span class="muted">%</span><button class="muted" data-act="toolEdit" data-i="' + i + '">✎</button></span></div>'; }).join('') + '</div>';
    var auto = ratesAuto();
    h += '<div class="section-title">Exchange rates <button data-act="ratesRefresh">Refresh</button></div><div class="list" style="padding:4px 14px 14px">' +
      '<label class="kv" style="cursor:pointer"><span>Update automatically (live rates)</span><input type="checkbox" style="width:auto" data-act="ratesAuto" ' + (auto ? 'checked' : '') + '></label>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr 1fr">' +
      RATE_CURS.map(function (c) { return field(c + ' → EGP', '<input type="number" inputmode="decimal" data-set="rate:' + c + '" value="' + (state.rates[c] || '') + '"' + (auto ? ' readonly style="opacity:.75"' : '') + '>'); }).join('') + '</div>' +
      '<div class="muted" style="font-size:12px">' + (auto ? (state.ratesTime ? 'Updated ' + dlong(state.ratesTime) + ' ' + hm(state.ratesTime) + (state.ratesDate ? ' · market rate of ' + esc(state.ratesDate) : '') : 'Not loaded yet — tap Refresh.') + ' Refreshes every 3 hours while the app is open.' : 'Typed by you. Turn on “Update automatically” for live rates.') +
      ' Used for foreign purchases when the change in your card limit can\'t tell the exact EGP amount.</div></div>';

    h += '<div class="section-title">Messages</div><div class="list" style="padding:14px"><div class="btnrow"><button class="btn ghost small" data-act="paste">Add messages by paste</button><button class="btn ghost small" data-act="unknown">Not understood (' + data.unknown.length + ')</button>' + (data.dups && data.dups.length ? '<button class="btn ghost small" data-act="dupOpen">Possible duplicates (' + data.dups.length + ')</button>' : '') + '</div><button class="btn small mt" style="width:100%" data-act="export">Export all messages (share to WhatsApp / Claude)</button>' +
      (state.pasted.length ? '<div class="muted mt" style="font-size:13px">' + state.pasted.length + ' pasted messages saved. <button style="color:var(--bad)" data-act="clearPasted">Remove them</button></div>' : '') + '</div>';
    h += '<div class="section-title">Backup</div><div class="list" style="padding:14px"><div class="muted" style="font-size:13px;margin-bottom:10px">Everything you set up (cards, people, labels, gam\'eya, loans) is saved only on this phone. Save a backup file and keep it somewhere safe, like Google Drive, before you change phones.</div>' +
      '<div class="kv"><span>Last backup</span><b>' + (state.lastBackup ? dlong(state.lastBackup) : 'Never') + '</b></div>' +
      '<div class="btnrow mt"><button class="btn small" data-act="backup">Save backup file</button><label class="btn ghost small" for="restoreFile" style="text-align:center">Restore from file</label></div>' +
      '<input type="file" id="restoreFile" accept=".json,application/json,text/plain" style="display:none">' +
      '<button class="muted mt" style="font-size:12.5px" data-act="restore">Restore from clipboard (older backups)</button>' +
      '<div class="muted mt" style="font-size:12px">The file has your shared people\'s names and notes' + (IOS ? ' and your bank messages' : '') + '. Your Claude key is not in it.</div></div>';
    h += '<div class="mt"><button class="btn danger small" data-act="reset" style="width:100%">Erase all my data</button></div>';
    return h;
  }
  // ----- backup file: read, preview, restore -----
  var pendingBackupTime = 0, pendingRestore = null;
  window.onFileSaved = function (ok, info) {
    if (ok) { state.lastBackup = pendingBackupTime || Date.now(); save(); render(); toast('Backup saved'); }
    else toast('Backup not saved' + (info ? ': ' + info : ''));
    pendingBackupTime = 0;
  };
  function readBackup(raw) {
    var j; try { j = JSON.parse(raw); } catch (e) { return null; }
    if (!j || typeof j !== 'object') return null;
    var s = j.flosnaBackup ? j.state : j;
    if (!s || typeof s.cards !== 'object' || !s.cards || typeof s.overrides !== 'object' || !s.overrides || !Array.isArray(s.people || [])) return null;
    return { state: s, made: j.flosnaBackup ? j.made : 0, messages: j.flosnaBackup && Array.isArray(j.messages) ? j.messages : null };
  }
  function restorePreview(raw) {
    var b = readBackup(String(raw || ''));
    if (!b) { toast('This file is not a Flosna backup'); return; }
    pendingRestore = b; var s = b.state;
    var row = function (l, v) { return '<div class="kv"><span>' + l + '</span><b class="num">' + v + '</b></div>'; };
    openSheet('<h2>Restore this backup?</h2><div class="subt">' + (b.made ? 'Made on ' + dlong(b.made) + ' ' + hm(b.made) : 'Older backup') + '</div>' +
      '<div class="list" style="padding:4px 14px">' + row('Shared people', (s.people || []).length) + row('Cards set up', Object.keys(s.cards || {}).length) +
      row('Your changes to charges', Object.keys(s.overrides || {}).length) + row("Gam'eya, plans, loans", (s.gameyas || []).length + (s.plans || []).length + (s.loans || []).length) +
      (b.messages ? row('Bank messages', b.messages.length) : '') + '</div>' +
      '<div class="muted mt" style="font-size:13px">It replaces what Flosna has on this phone now. You can undo right after.</div>' +
      '<div class="btnrow mt"><button class="btn" data-act="restoreYes">Restore</button><button class="btn ghost" data-act="close">Cancel</button></div>');
  }
  // ----- possible duplicates -----
  function dupSheet() {
    var dl = data.dups || [];
    if (!dl.length) { closeSheet(); return; }
    var row = function (t) { return '<div class="kv"><span>' + esc(txTitle(t)) + '<br><small class="muted">' + dlong(t.time) + ' ' + hm(t.time) + (t.cardKey ? ' · ' + esc(t.bank + ' •' + t.last4) : '') + '</small></span><b class="num">' + money(t.egp) + '</b></div>'; };
    openSheet('<h2>Possible duplicates</h2><div class="subt">Same card, amount and shop within 10 minutes. Hide the copy, or keep both if you really paid twice.</div>' +
      dl.map(function (d) {
        return '<div class="list" style="padding:6px 14px 12px;margin-bottom:12px">' + row(d.a) + row(d.b) +
          '<div style="margin:6px 0"><span class="pill ' + (d.sameText ? 'warn' : '') + '">' + (d.sameText ? 'Same message twice' : 'Two different messages') + '</span></div>' +
          '<div class="btnrow"><button class="btn ghost small" data-act="dupKeep" data-key="' + esc(d.key) + '">Keep both</button><button class="btn small" data-act="dupHide" data-id="' + esc(d.b.id) + '">Hide the second</button></div></div>';
      }).join(''));
  }
  // ----- which banks and cards send messages, and which went quiet -----
  function coverageSheet() {
    var cs = data.cards.filter(function (c) { return c.bank !== 'INSTAPAY'; }).slice().sort(function (a, b) { return (b.silent ? 1 : 0) - (a.silent ? 1 : 0) || (b.lastMsg || 0) - (a.lastMsg || 0); });
    var h = '<h2>Banks and cards</h2><div class="subt">How many messages Flosna read from each card, and when the last one came.</div>';
    if (A && A.hasPermission && !A.hasPermission()) h += '<div class="notice blue"><span>Flosna can\'t read SMS.</span><button class="btn small" data-act="perm">Allow</button></div>';
    h += '<div class="list" style="padding:4px 14px">' + (cs.length ? cs.map(function (c) {
      return '<div class="kv" style="align-items:center"><span>' + esc(cardLabel(c)) + '<br><small class="muted">' + (c.msgCount ? c.msgCount + ' messages · last ' + dlong(c.lastMsg) : 'No messages yet') + '</small></span>' +
        (c.silent ? '<span style="text-align:right"><span class="pill warn">Quiet ' + c.silentDays + ' days</span><br><button class="chip" style="margin-top:6px;padding:4px 10px;font-size:12px" data-act="quietOk" data-key="' + esc(c.key) + '">I stopped using it</button></span>' : '') + '</div>';
    }).join('') : '<div class="empty">No cards yet.</div>') + '</div>';
    h += '<div class="btnrow mt"><button class="btn ghost small" data-act="unknown">Not understood (' + data.unknown.length + ')</button><button class="btn ghost small" data-act="parserEdit">Teach a new format</button></div>' +
      '<div class="btnrow mt"><button class="btn ghost small" data-act="paste">Add messages by paste</button></div>';
    openSheet(h);
  }
  function field(label, input) { return '<div class="field"><label>' + label + '</label>' + input + '</div>'; }

  // ---------- export ----------
  function buildExport(months) {
    var since = months ? new Date(new Date().getFullYear(), new Date().getMonth() - months, new Date().getDate()).getTime() : 0;
    var out = [];
    out.push('Flosna export ' + dlong(Date.now()) + ' ' + hm(Date.now()));
    out.push('Bank SMS the app uses: ' + sms.length + ' (plus ' + state.pasted.length + ' pasted). Below: every SMS about money, cards, accounts or transfers.');
    out.push('');
    out.push('== What the app shows ==');
    data.cards.forEach(function (c) {
      var line = c.key + (c.debit ? ' (debit)' : '') + ' | available ' + fmt(c.available) + ' | limit ' + (c.limit ? fmt(c.limit) : 'not set') + ' | owed ' + (c.debt != null ? fmt(c.debt) : '-');
      if (c.openBill) line += ' | to pay ' + fmt(c.openBill.remaining) + ' by ' + dlong(c.openBill.due);
      if (c.currentBill) line += ' | this month ' + fmt(c.currentBill.amount);
      out.push(line);
    });
    data.people.forEach(function (l) { out.push(l.person.name + ' owes ' + fmt(l.balance)); });
    out.push('Settings: ' + JSON.stringify({ cards: state.cards, people: state.people, gameyas: state.gameyas, salary: state.salary, moveRules: state.moveRules, incomeNames: state.incomeNames, customParsers: state.customParsers, overrides: Object.keys(state.overrides).length, manual: state.manual.length }));
    out.push('');
    out.push('== Messages (oldest first) ==');
    var base = sms;
    if (A && A.getSmsAll) { try { var w = JSON.parse(A.getSmsAll()); if (Array.isArray(w)) base = w; } catch (e) {} }
    var all = base.concat(state.pasted.map(function (p) { return { address: 'pasted', body: p.body, date: p.date }; }));
    all = all.filter(function (m) { return m.date >= since; });
    all.sort(function (a, b) { return a.date - b.date; });
    out.push('Period: ' + (months ? 'last ' + months + ' months (from ' + dlong(since) + ')' : 'everything on the phone') + ' · ' + all.length + ' messages');
    out.push('');
    all.forEach(function (m, i) {
      var p = CT.parseSms(m.body), how = 'NOT READ';
      if (p) {
        how = p.kind + (p.bank ? ' ' + p.bank : '') + (p.last4 ? ' ' + p.last4 : '') + (p.amount != null ? ' ' + p.cur + ' ' + p.amount : '') +
          (p.available != null ? ' avail ' + p.available : '') + (p.merchant ? ' @ ' + p.merchant : '') + (p.party ? ' / ' + p.party : '');
      }
      if (!p && m.bank === false) how = 'other sender';
      out.push('#' + (i + 1) + ' | ' + ymd(m.date) + ' ' + hm(m.date) + ' | ' + (m.address || '') + ' | ' + how);
      out.push(String(m.body).replace(/\s+/g, ' ').trim());
      out.push('');
    });
    return out.join('\n');
  }

  // ---------- sheets ----------
  function openSheet(html, onMount) {
    closeSheet(true);
    var scrim = document.createElement('div'); scrim.className = 'scrim';
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="grab"></div>' + html;
    document.body.appendChild(scrim); document.body.appendChild(sh);
    scrim.onclick = function () { closeSheet(); };
    requestAnimationFrame(function () { scrim.classList.add('show'); sh.classList.add('show'); });
    sheetOpen = { scrim: scrim, sh: sh };
    sh.addEventListener('click', onClick);
    if (onMount) onMount(sh);
  }
  function closeSheet(instant) {
    if (!sheetOpen) return;
    var s = sheetOpen; sheetOpen = null;
    if (s.onClose) s.onClose();
    if (instant) { s.scrim.remove(); s.sh.remove(); return; }
    s.scrim.classList.remove('show'); s.sh.classList.remove('show');
    setTimeout(function () { s.scrim.remove(); s.sh.remove(); }, 250);
  }
  window.onBack = function () { if (sheetOpen) { closeSheet(); return true; } if (tab !== 'cards') { tab = 'cards'; render(); return true; } return false; };

  function seg(name, opts, val) {
    return '<div class="seg" data-seg="' + name + '">' + opts.map(function (o) { return '<button data-act="seg" data-v="' + o[0] + '" class="' + (o[0] === val ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function segVal(sh, name) { var b = sh.querySelector('[data-seg="' + name + '"] .on'); return b ? b.dataset.v : null; }

  function txSheet(id) {
    var t = data.txs.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var o = state.overrides[id] || {};
    var h = '<h2>' + esc(txTitle(t)) + '</h2><div class="subt">' + dlong(t.time) + ' · ' + hm(t.time) + '</div>';
    h += '<div class="list" style="padding:2px 14px;margin-bottom:6px"><div class="kv"><span>Amount</span><b class="num">' + money(t.amount, t.cur) + '</b></div>';
    if (t.cur !== 'EGP') h += '<div class="kv"><span>In EGP' + (o.egp == null ? ' (worked out)' : '') + '</span><b class="num">' + money(t.egp) + '</b></div>';
    if (t.available != null) h += '<div class="kv"><span>Available after</span><b class="num">' + money(t.available) + '</b></div>';
    if (t.cardKey) h += '<div class="kv"><span>Card</span><b>' + esc(cardLabel(data.cardMap[t.cardKey])) + '</b></div>';
    h += '</div>';
    if (t.kind === 'purchase') {
      h += field('What is this?', seg('move', [['spend', 'Spending'], ['move', 'Moving money (Fawry, wallet, cash out)']], t.isMove ? 'move' : 'spend'));
      if (t.isMove) h += '<div class="muted" style="font-size:12.5px;margin-top:-4px">About ' + money(t.moved) + ' taken out, ' + money(t.moveFee) + ' fee. Still owed on the card.</div>';
      if (state.people.length) {
        var cur0 = t.split ? 'split' : t.owner, spv = o.split || {};
        h += field('Whose purchase is this?', seg('owner', [['me', 'Me']].concat(state.people.map(function (p) { return [p.id, p.name]; })).concat(t.isMove ? [] : [['split', 'Split']]), cur0));
        if (t.autoOwner) h += '<div class="muted" style="font-size:12.5px;margin-top:-4px">Set by ' + esc(personName(t.owner)) + '\'s apps or shop list.</div>';
        if (!t.isMove) {
          var spUnit = spv.amount != null && spv.pct == null ? 'egp' : 'pct';
          h += '<div id="splitBox" style="display:' + (cur0 === 'split' ? 'block' : 'none') + '">' +
            field('Split with', seg('splitWho', state.people.map(function (p) { return [p.id, p.name]; }), (state.people.some(function (p) { return p.id === spv.person; }) ? spv.person : state.people[0].id))) +
            '<div style="display:flex;gap:10px;align-items:flex-end">' + field('Their part', '<input id="splitAmt" type="number" inputmode="decimal" value="' + (spUnit === 'egp' ? esc(spv.amount) : (spv.pct != null ? spv.pct : 50)) + '">') +
            field('&nbsp;', seg('splitUnit', [['pct', '%'], ['egp', 'EGP']], spUnit)) + '</div>' +
            '<div class="muted" id="splitHint" data-total="' + t.egp + '" style="font-size:13px;margin:-4px 0 10px"></div></div>';
        }
        h += '<label id="alwaysRow" data-orig="' + esc(cur0) + '" style="display:none;gap:10px;align-items:center;margin:6px 0 12px;font-size:14px"><input type="checkbox" id="alwaysOwner" style="width:auto"> Do the same for every "' + esc(t.app) + '" charge</label>';
      } else h += '<div class="muted" style="font-size:12.5px;margin:-2px 0 10px">Someone else uses your card? Add them under Shared.</div>';
      h += field('App / shop group (all charges from "' + esc(t.merchant) + '")', '<input id="appname" value="' + esc(t.app) + '">');
      var sv = state.subs[t.subKey] || 'auto';
      h += field('Is this a subscription? (' + esc(t.cur + ' ' + fmt(t.amount)) + ' from ' + esc(t.app) + ')', seg('sub', [['auto', 'Detect'], ['monthly', 'Monthly'], ['yearly', 'Yearly'], ['none', 'No']], sv));
      if (sv === 'auto') h += '<div class="muted" style="font-size:12.5px;margin-top:-4px">' + (t.isSub ? 'Detected as ' + PERIOD[t.subPeriod].toLowerCase() + '.' : 'Detected when the same app charges on about the same day every month or year.') + '</div>';
    } else {
      if (state.people.length) {
        h += field(t.kind === 'acct_out' ? 'Is this money to a shared person?' : 'Is this a payment from a shared person?', seg('tperson', [['none', 'No']].concat(state.people.map(function (p) { return [p.id, p.name]; })), t.person || 'none'));
        var opts = t.kind === 'acct_out' ? [['lent', 'Money I lent'], ['payout', "Gam'eya payout"], ['gift', 'Gift (not counted)'], ['review', 'Decide later']] : [['paid', 'Paying me back'], ['ignore', 'Not counted']];
        h += field('What is it?', seg('purpose', opts, t.purpose && t.purpose !== 'card' && opts.some(function (o2) { return o2[0] === t.purpose; }) ? t.purpose : opts[0][0]));
      }
    }
    if (t.cur !== 'EGP') h += field('Correct the EGP amount (optional)', '<input id="egp" type="number" inputmode="decimal" value="' + (o.egp != null ? o.egp : '') + '" placeholder="' + fmt(t.egpAuto) + '">');
    h += field('Note', '<input id="note" value="' + esc(o.note || '') + '" placeholder="Optional">');
    h += '<label style="display:flex;gap:10px;align-items:center;margin:12px 0;font-size:14px"><input type="checkbox" id="hidden" style="width:auto" ' + (o.hidden ? 'checked' : '') + '> Exclude from all totals</label>';
    if (t.kind === 'acct_out' || t.kind === 'purchase') {
      var inLoan = loanOfTx(t.id), openLoans = (state.loans || []).filter(function (x) { return x.status !== 'done'; });
      h += '<div class="field"><label>Loan installment?</label>' + (inLoan ? '<div class="kv"><span>Part of <b>' + esc(inLoan.name) + '</b></span><button class="chip" style="padding:4px 10px" data-act="txUnloan" data-id="' + t.id + '">Remove</button></div>' :
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' + openLoans.map(function (Lx) { return '<button class="chip" data-act="txLoan" data-id="' + t.id + '" data-loan="' + Lx.id + '">' + esc(Lx.name) + '</button>'; }).join('') + '<button class="chip" data-act="txLoan" data-id="' + t.id + '">+ New loan from this</button></div>') + '</div>';
    }
    h += '<div class="field"><label>Original message</label><div class="raw">' + esc(t.raw) + '</div></div>';
    h += '<div class="btnrow"><button class="btn" data-act="saveTx" data-id="' + id + '">Save</button></div>';
    openSheet(h, splitHint);
  }
  function splitHint(sh) {
    var hb = sh && sh.querySelector('#splitHint'); if (!hb) return;
    var total = +hb.dataset.total, v = parseFloat((sh.querySelector('#splitAmt') || {}).value), un = segVal(sh, 'splitUnit');
    var their = un === 'egp' ? v : total * v / 100, who = segVal(sh, 'splitWho');
    hb.textContent = their > 0 && their < total ? 'You: ' + money(Math.round((total - their) * 100) / 100) + ' · ' + personName(who) + ': ' + money(Math.round(their * 100) / 100)
      : 'Their part must be more than 0 and less than ' + money(total);
  }
  function saveTx(sh, id) {
    var t = data.txs.filter(function (x) { return x.id === id; })[0];
    var o = state.overrides[id] || {};
    if (t.kind === 'purchase') {
      var ow = segVal(sh, 'owner');
      var mvSel = segVal(sh, 'move') === 'move';
      var mvRule = state.moveRules.some(function (r) { return r && String(t.merchant).toUpperCase().indexOf(r.toUpperCase()) >= 0; });
      if (mvSel === mvRule) delete o.move; else o.move = mvSel;
      if (ow === 'split') {
        var who = segVal(sh, 'splitWho'), un = segVal(sh, 'splitUnit'), v = parseFloat(sh.querySelector('#splitAmt').value); if (!who) { toast('Choose who to split with'); return; }
        var their = un === 'egp' ? v : t.egp * v / 100;
        if (!(their > 0 && their < t.egp)) { toast('Their part must be more than 0 and less than ' + money(t.egp)); return; }
        o.split = un === 'egp' ? { person: who, amount: v } : { person: who, pct: v }; delete o.owner;
      } else if (ow) {
        delete o.split;
        var mUp = String(t.merchant).toUpperCase().replace(/\s+/g, ' ').trim();
        var ownerOf = function () {
          var ao = (state.appOwner || {})[CT.upper(t.app)]; if (ao) return ao;
          var byA = state.people.filter(function (pp) { return (pp.apps || []).some(function (a) { return CT.upper(a) === CT.upper(t.app); }); })[0]; if (byA) return byA.id;
          return (state.people.filter(function (pp) { return (pp.rules || []).some(function (r) { return r && mUp.indexOf(String(r).toUpperCase()) >= 0; }); })[0] || {}).id || 'me'; };
        var aw = sh.querySelector('#alwaysOwner');
        if (aw && aw.checked && aw.offsetParent !== null) {
          var ap = CT.upper(t.app), tgt = state.people.filter(function (pp) { return pp.id === ow; })[0];
          state.people.forEach(function (pp) { pp.apps = (pp.apps || []).filter(function (a) { return CT.upper(a) !== ap; }); });
          if (tgt) tgt.apps.push(t.app);
          state.appOwner = state.appOwner || {}; state.appOwner[ap] = tgt ? tgt.id : 'me';
          data.txs.forEach(function (x) { var ox = state.overrides[x.id]; if (ox && CT.upper(x.app) === ap) { delete ox.owner; delete ox.split; } });
          delete o.owner; delete o.split;
          sheetOpen.alwaysMsg = 'Every "' + t.app + '" charge is now ' + (tgt ? tgt.name + '\'s' : 'yours');
        } else { if (ow === ownerOf()) delete o.owner; else o.owner = ow; }
      }
    } else if (state.people.length) {
      var tp = segVal(sh, 'tperson'), pu = segVal(sh, 'purpose');
      var nameMatch = state.people.filter(function (pp) { return (pp.names || []).some(function (n) { return n && String(t.party || '').toUpperCase().indexOf(String(n).toUpperCase()) >= 0; }); })[0];
      if (tp === 'none') { if (nameMatch) o.person = 'none'; else delete o.person; delete o.purpose; }
      else { if (!nameMatch || nameMatch.id !== tp) o.person = tp; else delete o.person; o.purpose = pu; }
    }
    var an = sh.querySelector('#appname');
    if (an) {
      var mk = String(t.merchant).toUpperCase().replace(/\s+/g, ' ').trim(), nv = an.value.trim();
      delete state.groups[mk];
      if (nv && nv !== CT.appName(state, t.merchant)) state.groups[mk] = nv;
      var sv = segVal(sh, 'sub'), key = (nv || t.app) + '|' + t.subKey.split('|')[1];
      delete state.subs[t.subKey];
      if (sv && sv !== 'auto') state.subs[key] = sv; else delete state.subs[key];
    }
    var egp = sh.querySelector('#egp');
    if (egp) { if (egp.value !== '') o.egp = parseFloat(egp.value); else delete o.egp; }
    o.note = sh.querySelector('#note').value.trim(); if (!o.note) delete o.note;
    o.hidden = sh.querySelector('#hidden').checked; if (!o.hidden) delete o.hidden;
    if (Object.keys(o).length) state.overrides[id] = o; else delete state.overrides[id];
    var amsg = sheetOpen && sheetOpen.alwaysMsg;
    save(); closeSheet(); render(); toast(amsg || 'Saved');
  }

  function cardSheet(key) {
    var c = data.cardMap[key], cfg = state.cards[key] || {};
    var h = '<h2>' + esc(bankTitle(c.bank)) + (c.isAccount ? ' debit card / account' : ' •' + c.last4) + '</h2><div class="subt">' + (c.available != null ? 'Available ' + money(c.available) : 'No limit message yet') + '</div>';
    h += field('Card name (optional)', '<input id="cname" value="' + esc(cfg.name || '') + '" placeholder="e.g. Platinum">');
    h += field('Card type', seg('ctype', [['credit', 'Credit card'], ['debit', 'Debit card']], c.debit ? 'debit' : 'credit'));
    h += field('Credit limit (EGP, credit cards only) — the app works out what you owe from this', '<input id="climit" type="number" inputmode="decimal" value="' + (cfg.limit || '') + '" placeholder="' + (c.limitEstimated ? 'From messages: ' + fmt(c.limit) : 'e.g. 100000') + '">');
    h += field('Pay-by day in the next month (e.g. 26 or 28)', '<input id="cdue" type="number" min="1" max="31" value="' + (cfg.dueDay || '') + '" placeholder="' + (c.dueDayEff || 26) + '">');
    if (c.bills && c.bills.length) {
      h += '<div class="section-title">Monthly bills</div><div class="list"><table class="months"><tr><th>Spent in</th><th>Pay by</th><th>Amount</th><th>Left</th></tr>';
      c.bills.slice().reverse().slice(0, 12).forEach(function (b) {
        var cls = b.status === 'paid' ? 'color:var(--good)' : b.status === 'overdue' ? 'color:var(--bad)' : b.status === 'running' ? 'color:var(--muted)' : 'color:var(--warn)';
        h += '<tr><td>' + monthName(b) + (b.current ? ' <span class="pill">now</span>' : '') + '</td><td>' + dshort(b.due) + '</td><td class="num">' + fmt(b.amount, 0) + '</td><td class="num" style="' + cls + '">' + (b.status === 'paid' ? '✓' : fmt(b.remaining, 0)) + '</td></tr>';
      });
      h += '</table></div><div class="muted mt" style="font-size:12.5px">Spending from the 1st to the last day of a month is due by the ' + c.dueDayEff + 'th of the next month. Payments to the card pay the oldest bill first.</div>';
    }
    if (c.statement) {
      h += '<div class="list" style="padding:2px 14px;margin:12px 0"><div class="kv"><span>Last statement</span><b>' + dlong(c.statement.stmtDate) + '</b></div><div class="kv"><span>Total due</span><b class="num">' + money(c.statement.total) + '</b></div><div class="kv"><span>Minimum</span><b class="num">' + money(c.statement.min) + '</b></div><div class="kv"><span>Due date</span><b>' + dlong(c.statement.due) + '</b></div><div class="kv"><span>Paid since statement</span><b class="num">' + money(c.paidSinceStatement) + '</b></div><div class="kv"><span>Spent since statement</span><b class="num">' + money(c.spentSinceStatement) + '</b></div></div>';
    }
    if (c.interLimit) h += '<div class="muted" style="font-size:13px">International limit available: ' + money(c.interLimit) + '</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="saveCard" data-key="' + key + '">Save</button></div>';
    var recent = c.txs.slice().reverse().slice(0, 15);
    h += '<div class="section-title">Recent on this card</div><div class="list">' + (recent.map(txRow).join('') || '<div class="empty">None</div>') + '</div>';
    openSheet(h);
  }

  function manualSheet(kind, existing, person) {
    var m = existing || { kind: kind, amount: '', date: ymd(Date.now()), note: '', person: person };
    var nm = personName(m.person);
    var title = { payment: nm + ' paid me', charge: 'Charge for ' + nm, lent: 'Money I lent ' + nm, adjust: 'Balance change for ' + nm }[m.kind];
    var h = '<h2>' + title + '</h2><div class="subt">For things that are not in the SMS (cash, other cards…)</div>';
    h += field('Amount (EGP)', '<input id="mamount" type="number" inputmode="decimal" value="' + (m.amount || '') + '">');
    h += field('Date', '<input id="mdate" type="date" value="' + m.date + '">');
    h += field('Note', '<input id="mnote" value="' + esc(m.note || '') + '" placeholder="Optional">');
    h += '<div class="btnrow mt"><button class="btn" data-act="saveManual" data-kind="' + m.kind + '" data-person="' + esc(m.person || '') + '" data-id="' + (existing ? m.id : '') + '">Save</button>' + (existing ? '<button class="btn danger" data-act="delManual" data-id="' + m.id + '">Delete</button>' : '') + '</div>';
    openSheet(h);
  }

  function parserSheet(i) {
    var c = i != null && i !== '' ? state.customParsers[+i] : { name: '', bank: '', kind: 'purchase', regex: '' };
    var h = '<h2>Teach a message format</h2><div class="subt">For a bank Flosna doesn\'t read yet. Write a regular expression with named groups: <b>amount</b> (required), and any of <b>cur</b>, <b>last4</b>, <b>merchant</b>, <b>party</b>, <b>available</b>, <b>date</b> (DD/MM/YY).</div>';
    h += field('Name', '<input id="pname" value="' + esc(c.name) + '" placeholder="e.g. CIB purchase">');
    h += field('Bank short name', '<input id="pbank" value="' + esc(c.bank) + '" placeholder="e.g. CIB">');
    h += field('Type', seg('pkind', [['purchase', 'Card purchase'], ['card_payment', 'Card payment'], ['acct_in', 'Money in'], ['acct_out', 'Money out']], c.kind));
    h += field('Pattern', '<textarea id="pregex" rows="4" style="font-family:monospace;font-size:12.5px" placeholder="card (?<last4>\\d{4}) .*?(?<cur>EGP|USD) (?<amount>[\\d,.]+) at (?<merchant>.+?) on">' + esc(c.regex) + '</textarea>');
    h += field('Paste one real message to test', '<textarea id="psample" rows="3"></textarea>');
    h += '<button class="btn ghost small" data-act="parserAI" style="width:100%;margin:4px 0 8px">✨ Write the pattern with Claude</button><div class="muted" style="font-size:12px;margin-bottom:8px">Paste a message above first. Claude gets only that one message, with every digit changed to 0 (amounts, card and account numbers). It uses your API key. Flosna then tests the pattern on your real message before you save.</div>';
    h += '<div class="raw" id="ptout" style="min-height:20px"></div>';
    h += '<div class="btnrow mt"><button class="btn ghost" data-act="parserTest">Test</button><button class="btn" data-act="parserSave" data-i="' + (i != null ? i : '') + '">Save</button>' + (i != null && i !== '' ? '<button class="btn danger" data-act="parserDel" data-i="' + i + '">Delete</button>' : '') + '</div>';
    openSheet(h);
  }
  var PARSER_SYS = 'You write JavaScript regular expressions that read one kind of bank SMS. Every digit in the example was replaced with 0, so use \\d / [\\d,.]+ for numbers, never literal digits. ' +
    'Use named groups: amount (required), and when present cur (currency like EGP/USD or جم), last4 (last 4 digits of card or account), merchant (shop) or party (person/sender), available (available limit or balance), date (DD/MM/YY or DD/MM/YYYY). ' +
    'Match the fixed words literally, escape . ( ) * + ? [ ] | \\ and use .+? for text that changes. The regex is used with the i flag on the message with spaces collapsed to single spaces. ' +
    'Reply with JSON only: {"regex":"...","kind":"purchase|card_payment|acct_in|acct_out","name":"short name like CIB purchase","bank":"short bank name or empty"}. kind: purchase = card used to pay; card_payment = money paid into a credit card or a refund; acct_in = money into an account; acct_out = money out of an account.';
  var parserAsk = null;
  function parserAIResult(res) {
    var sh = sheetOpen && sheetOpen.sh, ask = parserAsk; parserAsk = null;
    if (!sh || !ask) return;
    var out = sh.querySelector('#ptout'), btn = sh.querySelector('[data-act=parserAI]'); if (btn) { btn.disabled = false; btn.textContent = '✨ Write the pattern with Claude'; }
    try {
      var j = JSON.parse(res.body);
      if (res.status !== 200) throw new Error((j.error && j.error.message) || ('Error ' + res.status));
      var txt = (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
      var m = txt.match(/\{[\s\S]*\}/), r = JSON.parse(m ? m[0] : txt);
      if (!r.regex) throw new Error('No pattern in the answer');
      sh.querySelector('#pregex').value = r.regex;
      if (!sh.querySelector('#pname').value && r.name) sh.querySelector('#pname').value = r.name;
      if (!sh.querySelector('#pbank').value && r.bank) sh.querySelector('#pbank').value = r.bank;
      if (r.kind) sh.querySelectorAll('[data-seg=pkind] button, [data-name=pkind] button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === r.kind || b.dataset.f === r.kind); });
      var cp = readParser(sh), got = null; try { got = CT.parseCustom({ customParsers: [cp] }, ask.sample); } catch (e) {}
      out.textContent = got ? '✓ Works on your message: ' + JSON.stringify({ kind: got.kind, amount: got.amount, cur: got.cur, last4: got.last4, merchant: got.merchant || got.party, available: got.available }) + ' — check it, then Save.'
        : '✗ Claude\'s pattern does not match your real message. Tap the button again, or edit the pattern.';
    } catch (e) { out.textContent = '⚠ ' + e.message; }
  }
  function readParser(sh) {
    return { name: sh.querySelector('#pname').value.trim(), bank: sh.querySelector('#pbank').value.trim().toUpperCase() || 'BANK', kind: segVal(sh, 'pkind'), regex: sh.querySelector('#pregex').value.trim() };
  }

  // Pick a person's charges one by one (cards are shared, so the user decides per charge)
  var pick = { card: 'all', months: 3, q: '' };
  function pickRows(pid) {
    var since = new Date(); since = new Date(since.getFullYear(), since.getMonth() - pick.months + 1, 1).getTime();
    return data.txs.filter(function (t) {
      return t.kind === 'purchase' && !t.isMove && !t.hidden && t.time >= since && (pick.card === 'all' || t.cardKey === pick.card) &&
        (!pick.q || (txTitle(t) + ' ' + (t.app || '')).toLowerCase().indexOf(pick.q) >= 0);
    });
  }
  function pickList(pid) {
    var rows = pickRows(pid), h = '', lastM = '';
    rows.slice(0, 400).forEach(function (t) {
      var d = new Date(t.time), mk = MON[d.getMonth()] + ' ' + d.getFullYear();
      if (mk !== lastM) { h += '<div class="muted" style="font-size:12px;margin:10px 2px 4px;text-transform:uppercase;letter-spacing:.06em">' + mk + '</div>'; lastM = mk; }
      var theirs = t.owner === pid, other = t.owner !== 'me' && !theirs;
      h += '<label class="kv" style="cursor:pointer;padding:9px 2px"><span style="min-width:0"><span style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(txTitle(t)) + '</span><span class="muted" style="font-size:12px">' + dshort(t.time) + ' · ' + esc(bankTitle(t.bank)) + ' •' + esc(t.last4) + (other ? ' · ' + esc(personName(t.owner)) : '') + (t.isSub ? ' · subscription' : '') + '</span></span>' +
        '<span style="display:flex;gap:10px;align-items:center"><b class="num">' + fmt(t.egp, 0) + '</b><input type="checkbox" style="width:auto" data-pick="' + t.id + '"' + (theirs ? ' checked' : '') + '></span></label>';
    });
    return h || '<div class="empty">No purchases here.</div>';
  }
  function pickTotal(pid) { return pickRows(pid).filter(function (t) { return t.owner === pid; }).reduce(function (a, t) { return a + t.egp; }, 0); }
  function pickSheet(pid) {
    var p = state.people.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    if (pick.card === 'all' && (p.cards || []).length && data.cardMap[p.cards[0]]) pick.card = p.cards[0];
    var cards = data.cards.filter(function (c) { return !c.isAccount; });
    var h = '<h2>' + esc(p.name) + '\'s charges</h2><div class="subt">Everything is yours until you tick it. Tick only what ' + esc(p.name) + ' bought.</div>';
    h += '<div class="chips" data-pickcard style="margin-bottom:6px"><button class="chip' + (pick.card === 'all' ? ' on' : '') + '" data-act="pickCard" data-k="all" data-id="' + pid + '">All cards</button>' +
      cards.map(function (c) { return '<button class="chip' + (pick.card === c.key ? ' on' : '') + '" data-act="pickCard" data-k="' + c.key + '" data-id="' + pid + '">' + esc(c.bank) + ' •' + esc(c.last4) + '</button>'; }).join('') + '</div>';
    h += '<div class="chips" style="margin-bottom:6px">' + [[1, 'This month'], [3, '3 months'], [6, '6 months'], [12, '12 months']].map(function (o) { return '<button class="chip' + (pick.months === o[0] ? ' on' : '') + '" data-act="pickMonths" data-m="' + o[0] + '" data-id="' + pid + '">' + o[1] + '</button>'; }).join('') + '</div>';
    h += '<input id="pickq" data-id="' + pid + '" placeholder="Search shop" value="' + esc(pick.q) + '" style="margin-bottom:6px">';
    h += '<div class="notice blue" style="margin:4px 0 8px"><span>Ticked in this list: <b class="num" id="picktot">' + money(pickTotal(pid), 'EGP', 0) + '</b></span></div>';
    h += '<div class="list" id="picklist" style="padding:2px 12px">' + pickList(pid) + '</div>';
    h += '<div class="muted" style="font-size:12px;margin-top:8px">For something they buy every time (a subscription, an app), tick it under Edit → Apps and shops instead.</div>';
    h += '<div class="btnrow mt"><button class="btn" data-act="pickDone">Done</button></div>';
    openSheet(h);
  }
  function refreshPick(pid) {
    var sh = sheetOpen && sheetOpen.sh; if (!sh) return;
    var L = sh.querySelector('#picklist'), T = sh.querySelector('#picktot');
    if (L) L.innerHTML = pickList(pid);
    if (T) T.textContent = money(pickTotal(pid), 'EGP', 0);
  }

  function listSheet(title, items) {
    openSheet('<h2>' + title + '</h2><div class="subt">' + items.length + ' messages</div>' + (items.map(function (u) { return '<div class="raw" style="margin-bottom:8px">' + esc(u.raw) + '<div style="color:var(--dim);margin-top:4px">' + dlong(u.time) + '</div></div>'; }).join('') || '<div class="empty">None</div>'));
  }

  // ---------- events ----------
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act, sh = sheetOpen && sheetOpen.sh;
    switch (act) {
      case 'perm': if (A) A.requestPermission(); break;
      case 'card': cardSheet(el.dataset.key); break;
      case 'tx': txSheet(el.dataset.id); break;
      case 'seg': el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); }); if (sheetOpen && sheetOpen.payoff) payoffRefresh();
        if (sheetOpen) { var sgn = el.parentNode.dataset.seg, ssh = sheetOpen.sh;
          if (sgn === 'owner') { var sb = ssh.querySelector('#splitBox'), ar = ssh.querySelector('#alwaysRow'), ov2 = el.dataset.v;
            if (sb) sb.style.display = ov2 === 'split' ? 'block' : 'none';
            if (ar) ar.style.display = ov2 !== 'split' && ov2 !== ar.dataset.orig ? 'flex' : 'none'; }
          if (sgn === 'splitUnit') { var sa = ssh.querySelector('#splitAmt'), tot = +(ssh.querySelector('#splitHint') || {}).dataset.total; if (sa) sa.value = el.dataset.v === 'pct' ? 50 : Math.round(tot / 2); }
          if (sgn === 'owner' || sgn === 'splitUnit' || sgn === 'splitWho') splitHint(ssh); }
        if (sheetOpen && sheetOpen.loanForm) setTimeout(loanRefresh, 0);
        if (el.parentNode.dataset.seg === 'scur') { var fxb = sh.querySelector('#sfx'); if (fxb) fxb.style.display = el.dataset.v === 'EGP' ? 'none' : ''; }
        break;
      case 'saveTx': saveTx(sh, el.dataset.id); break;
      case 'saveCard': {
        var k = el.dataset.key, cfg = state.cards[k] || {};
        cfg.name = sh.querySelector('#cname').value.trim();
        cfg.limit = parseFloat(sh.querySelector('#climit').value) || null;
        cfg.dueDay = parseInt(sh.querySelector('#cdue').value, 10) || null;
        cfg.debit = segVal(sh, 'ctype') === 'debit'; if (!cfg.debit) delete cfg.debit;
        state.cards[k] = cfg; save(); closeSheet(); render(); toast('Card saved'); break;
      }
      case 'filter': filter = el.dataset.f; render(); break;
      case 'psort': peopleSort = el.dataset.f; render(); break;
      case 'person': personSheet(el.dataset.key); break;
      case 'savePerson': {
        state.contacts = state.contacts || {};
        var tg = segVal(sh, 'ptag') || '', nt = sh.querySelector('#pnote').value.trim();
        if (tg || nt) state.contacts[el.dataset.key] = { tag: tg, note: nt }; else delete state.contacts[el.dataset.key];
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'goShared': tab = 'shared'; sharedId = null; gamId = null; window.scrollTo(0, 0); render(); break;
      case 'openPerson': gamId = null; sharedId = el.dataset.id; tab = 'shared'; window.scrollTo(0, 0); render(); break;
      case 'closePerson': sharedId = null; render(); break;
      case 'personEdit': personEditSheet(el.dataset.id); break;
      case 'personSave': {
        var nm = sh.querySelector('#pn').value.trim();
        if (!nm) { toast('Enter a name'); break; }
        var list = function (sel) { return sh.querySelector(sel).value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
        var pid = el.dataset.id || ('p' + Date.now().toString(36));
        var picked = function (attr) { return [].slice.call(sh.querySelectorAll('input[' + attr + ']')).filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute(attr); }); };
        var old = state.people.filter(function (x) { return x.id === pid; })[0] || {};
        var hasCardUI = !!sh.querySelector('input[data-pcard]'), hasAppUI = !!sh.querySelector('input[data-papp]');
        var rec = { id: pid, name: nm, names: list('#pnames'), rules: list('#prules'), cards: hasCardUI ? picked('data-pcard') : (old.cards || []), apps: hasAppUI ? picked('data-papp') : (old.apps || []), from: sh.querySelector('#pfrom').value, opening: parseFloat(sh.querySelector('#popen').value) || 0, payLag: sh.querySelector('#plag').checked };
        state.people.forEach(function (x) {
          if (x.id === pid) return;
          x.apps = (x.apps || []).filter(function (a) { return !rec.apps.some(function (b) { return b.toUpperCase() === a.toUpperCase(); }); });
        });
        state.appOwner = state.appOwner || {};
        Object.keys(state.appOwner).forEach(function (k) { if (state.appOwner[k] === pid && !rec.apps.some(function (x) { return x.toUpperCase().replace(/\s+/g, ' ') === k; })) delete state.appOwner[k]; });
        rec.apps.forEach(function (x) { state.appOwner[x.toUpperCase().replace(/\s+/g, ' ')] = pid; });
        state.people = state.people.filter(function (x) { return x.id !== pid; }).concat([rec]);
        save(); closeSheet(); sharedId = pid; tab = 'shared'; render(); toast('Saved'); break;
      }
      case 'personDel': { if (!confirmTap(el, 'Tap again to remove')) break; var pdn = ((state.people || []).filter(function (x) { return x.id === el.dataset.id; })[0] || {}).name;
        withUndo((pdn || 'Person') + ' removed', function () { state.people = state.people.filter(function (x) { return x.id !== el.dataset.id; }); }); closeSheet(); sharedId = null; render(); break; }
      case 'reviewPerson': filter = 'shared'; tab = 'activity'; render(); break;
      case 'trackPerson': {
        var pr = buildPeople().filter(function (x) { return x.key === el.dataset.key; })[0];
        closeSheet(true);
        var newId = 'p' + Date.now().toString(36);
        state.people.push({ id: newId, name: pr ? pr.name : el.dataset.key, names: [el.dataset.key], rules: [], cards: [], apps: [], from: '', opening: 0, payLag: false });
        save(); personEditSheet(newId); break;
      }
      case 'range': spendRange = el.dataset.f; render(); break;
      case 'who': spendWho = el.dataset.f; render(); break;
      case 'app': appSheet(el.dataset.app, el.dataset.subonly); break;
      case 'moves': {
        var f0 = rangeStart(), t0 = rangeEnd();
        var ml = data.moves.filter(function (t) { return t.time >= f0 && t.time < t0 && whoOk(t); }).slice().reverse();
        openSheet('<h2>Money moved</h2><div class="subt">Card charges used to take out money (e.g. to pay another card). They are debt on the card, not spending.</div><div class="list">' + (ml.map(txRow).join('') || '<div class="empty">None</div>') + '</div>');
        break;
      }
      case 'sub': {
        var sb = data.subs.filter(function (x) { return x.id === el.dataset.key; })[0];
        if (!sb) break;
        openSheet('<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px"><div style="width:64px;height:64px;border-radius:16px;display:grid;place-items:center;font-size:24px;font-weight:700;background:' + (pic(sb.app) ? '#fff url(' + pic(sb.app) + ') center/cover' : appGrad(sb.app)) + '">' + (pic(sb.app) ? '' : esc(initials(sb.app))) + '</div><div><h2>' + esc(sb.label) + '</h2><div class="subt" style="margin:0">' + PERIOD[sb.period] + (sb.active ? ' · next ' + dlong(sb.next) : ' · ended') + (sb.owner !== 'me' ? ' · ' + esc(personName(sb.owner)) : '') + '</div></div></div>' +
          '<div class="list" style="padding:2px 14px;margin-bottom:12px"><div class="kv"><span>Now</span><b class="num">' + money(sb.amount, sb.cur) + '</b></div><div class="kv"><span>Since ' + dlong(sb.first.time) + '</span><b class="num">' + money(sb.paidTotal) + ' · ' + sb.count + ' payments</b></div>' + (sb.priceChanged ? '<div class="kv"><span>Price changed over time</span><span>✓</span></div>' : '') + '</div>' +
          (state.people.length ? '<div class="label" style="font-size:13px;margin-bottom:4px">Whose subscription is this?</div><div class="seg" style="margin-bottom:12px">' + [['me', 'Me']].concat(state.people.map(function (pp) { return [pp.id, pp.name]; })).map(function (o) { return '<button class="' + (sb.owner === o[0] ? 'on' : '') + '" data-act="subOwner" data-app="' + esc(sb.app) + '" data-id="' + esc(o[0]) + '" data-key="' + esc(sb.id) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' : '') +
          '<div class="btnrow" style="margin-bottom:12px"><label class="btn ghost small" style="flex:1">Choose picture<input type="file" accept="image/*" data-iconfor="' + esc(sb.app) + '" style="display:none"></label>' + (pic(sb.app) ? '<button class="btn danger small" data-act="delIcon" data-app="' + esc(sb.app) + '">Remove picture</button>' : '') + '</div>' +
          '<div class="list">' + sb.txs.slice().reverse().map(txRow).join('') + '</div><div class="muted mt" style="font-size:12.5px">Not a subscription? Open a charge and choose “No”.</div>');
        break;
      }
      case 'subOwner': {
        var ap = el.dataset.app.toUpperCase();
        state.people.forEach(function (x) { x.apps = (x.apps || []).filter(function (a) { return a.toUpperCase() !== ap; }); });
        var tg = state.people.filter(function (x) { return x.id === el.dataset.id; })[0];
        if (tg) tg.apps.push(el.dataset.app);
        // this choice beats card and shop-name rules (so "Me" works even on their card or with a matching shop name)
        state.appOwner = state.appOwner || {};
        state.appOwner[CT.upper ? CT.upper(el.dataset.app) : ap.replace(/\s+/g, ' ')] = tg ? tg.id : 'me';
        // clear per-charge owner choices on this subscription so the new choice applies to every payment
        data.txs.forEach(function (t) { if (t.app && t.app.toUpperCase() === ap && state.overrides[t.id]) delete state.overrides[t.id].owner; });
        el.parentNode.querySelectorAll('button').forEach(function (b2) { b2.classList.toggle('on', b2 === el); });
        save(); render(); toast(tg ? 'Now ' + tg.name + '\'s' : 'Now yours'); break;
      }
      case 'salaryEdit': salarySheet(); break;
      case 'pickCharges': pick.q = ''; pickSheet(el.dataset.id); break;
      case 'trackApps': trackSheet(el.dataset.id); break;
      case 'trailOpen': trailSheet(el.dataset.id); break;
      case 'monthOpen': monthQ = ''; monthSheet(el.dataset.id, +el.dataset.k); break;
      case 'mRemove': case 'mAdd': {
        if (el.dataset.act === 'mRemove' && !confirmTap(el, 'Tap again')) break;
        var tx = data.txs.filter(function (x) { return x.id === el.dataset.tx; })[0]; if (!tx) break;
        var mrm = function () { var ov = state.overrides[tx.id] = state.overrides[tx.id] || {};
          if (el.dataset.act === 'mRemove') {
            if (tx.kind === 'purchase') { if (tx.split) delete ov.split; else ov.owner = 'me'; }
            else if (tx.kind === 'acct_out') ov.purpose = 'gift';
            else ov.purpose = 'ignore';
          } else {
            if (tx.kind === 'purchase') ov.owner = el.dataset.id;
            else { ov.person = el.dataset.id; ov.purpose = el.dataset.as; }
          } };
        if (el.dataset.act === 'mRemove') withUndo('Removed from this month', mrm); else { mrm(); save(); }
        data = CT.compute(state, sms); render(); monthSheet(el.dataset.id, +el.dataset.k); return;
      }
      case 'mManualDel': if (!confirmTap(el, 'Tap again')) break; withUndo('Entry deleted', function () { state.manual = state.manual.filter(function (m) { return m.id !== el.dataset.mid; }); }); data = CT.compute(state, sms); render(); monthSheet(el.dataset.id, +el.dataset.k); return;
      case 'setBalance': balanceSheet(el.dataset.id); break;
      case 'reviewAsk': reviewAsk(el.dataset.id); break;
      case 'quickDel': {
        if (!confirmTap(el, 'Delete?')) break;
        var qk = el.dataset.kind, qi = el.dataset.id, qn = '';
        withUndo('Deleted', function () {
        if (qk === 'person') { qn = ((state.people || []).filter(function (x) { return x.id === qi; })[0] || {}).name; state.people = state.people.filter(function (x) { return x.id !== qi; }); if (sharedId === qi) sharedId = null; }
        else if (qk === 'gam') { qn = ((state.gameyas || []).filter(function (x) { return x.id === qi; })[0] || {}).name; state.gameyas = state.gameyas.filter(function (x) { return x.id !== qi; }); }
        else if (qk === 'plan') { qn = ((state.plans || []).filter(function (x) { return x.id === qi; })[0] || {}).name; state.plans = state.plans.filter(function (x) { return x.id !== qi; }); }
        else { qn = ((state.loans || []).filter(function (x) { return x.id === qi; })[0] || {}).name; state.loans = (state.loans || []).filter(function (x) { return x.id !== qi; }); }
        });
        var ub = $('#undo span'); if (ub) ub.textContent = (qn || 'It') + ' deleted';
        render(); break;
      }
      case 'loanEdit': { var le = (state.loans || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (le && le.mode === 'payoff') payoffSheet(le.id); else loanSheet(el.dataset.id); break; }
      case 'poNew': closeSheet(true); payoffSheet(null, el.dataset.key); break;
      case 'poTog': { var so = sheetOpen.payoff, tx = el.dataset.tx; so.L.skip = so.L.skip || []; var ix = so.L.skip.indexOf(tx); if (ix >= 0) so.L.skip.splice(ix, 1); else so.L.skip.push(tx);
        el.style.opacity = ix >= 0 ? 1 : .45; el.firstChild.textContent = (ix >= 0 ? '✓ ' : '○ ') + el.firstChild.textContent.slice(2); payoffRefresh(); break; }
      case 'poSave': {
        var po = readPayoff(sh, sheetOpen.payoff.L); if (!po.match && !po.name) { toast('Enter a name'); break; } if (!po.total) { toast('Enter the amount'); break; }
        if (!po.name) po.name = po.match; if (!po.match) po.match = po.name;
        po.id = el.dataset.id || ('po' + Date.now().toString(36));
        state.loans = (state.loans || []).filter(function (x) { return x.id !== po.id; }).concat([po]); save(); closeSheet(); render();
        var cs = payoffCalc(po); toast(cs.done ? 'Already finished 🎉' : 'Added · ' + cs.left + ' payment' + (cs.left === 1 ? '' : 's') + ' left'); break;
      }
      case 'loanLink': loanQ = ''; loanLinkSheet(el.dataset.id); break;
      case 'loanPayoff': {
        var lp = (state.loans || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!lp) break;
        var cpo = loanCalc(lp), fee = parseFloat((sh.querySelector('#lpfee') || {}).value) || 0;
        if (!confirmTap(el, 'Tap again to mark it paid off')) break;
        lp.payoffFee = fee; lp.status = 'done'; lp.paidOff = { date: ymd(Date.now()), amount: Math.round(cpo.balance * (1 + fee / 100)) };
        save(); closeSheet(); render(); toast((lp.name || 'Loan') + ' marked paid off'); break;
      }
      case 'loanLinkSave': {
        var lk = (state.loans || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!lk) break;
        var shown = [].slice.call(sh.querySelectorAll('input[data-loantx]'));
        var keep = (lk.txs || []).filter(function (x) { return !shown.some(function (i) { return i.getAttribute('data-loantx') === x; }); });
        shown.forEach(function (i) { if (i.checked) keep.push(i.getAttribute('data-loantx')); });
        // a payment belongs to one loan
        state.loans.forEach(function (o) { if (o !== lk) o.txs = (o.txs || []).filter(function (x) { return keep.indexOf(x) < 0; }); });
        lk.txs = keep; save(); render(); loanSheet(lk.id); toast(keep.length + ' payments linked'); break;
      }
      case 'txLoan': {
        var lt = txById(el.dataset.id); if (!lt) break;
        var ex = (state.loans || []).filter(function (x) { return x.status !== 'done'; });
        if (el.dataset.loan) { var tl = state.loans.filter(function (x) { return x.id === el.dataset.loan; })[0]; state.loans.forEach(function (o) { o.txs = (o.txs || []).filter(function (x) { return x !== lt.id; }); }); tl.txs = (tl.txs || []).concat([lt.id]); save(); closeSheet(); render(); toast('Linked to ' + tl.name); break; }
        var d0 = new Date(lt.time);
        loanSheet(null); sheetOpen.loanFromTx = lt.id;
        var s2 = sheetOpen.sh; s2.querySelector('#lprin').value = ''; s2.querySelector('#lstart').value = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0'); s2.querySelector('#ldue').value = Math.min(28, d0.getDate());
        toast('Fill in the loan; this payment will be linked'); break;
      }
      case 'txUnloan': { state.loans.forEach(function (o) { o.txs = (o.txs || []).filter(function (x) { return x !== el.dataset.id; }); if (o.mode === 'payoff' && (o.skip || []).indexOf(el.dataset.id) < 0) o.skip = (o.skip || []).concat([el.dataset.id]); }); save(); closeSheet(); render(); break; }
      case 'loanSave': {
        var LL = readLoan(sh); if (!(LL.price || LL.principal) || !LL.years) { toast('Enter the amount and years'); break; }
        LL.id = el.dataset.id || ('ln' + Date.now().toString(36));
        var oldL = (state.loans || []).filter(function (x) { return x.id === LL.id; })[0]; LL.txs = oldL ? oldL.txs || [] : (sheetOpen.loanFromTx ? [sheetOpen.loanFromTx] : []); if (!LL.name) LL.name = (LOAN_TYPES.filter(function (t) { return t[0] === LL.type; })[0] || ['', 'Loan'])[1].replace(/^\S+\s/, '') + ' loan';
        state.loans = (state.loans || []).filter(function (x) { return x.id !== LL.id; }).concat([LL]); save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'loanDel': { if (!confirmTap(el, 'Tap again to delete')) break; var ldn = ((state.loans || []).filter(function (x) { return x.id === el.dataset.id; })[0] || {}).name;
        withUndo((ldn || 'Loan') + ' deleted', function () { state.loans = (state.loans || []).filter(function (x) { return x.id !== el.dataset.id; }); }); closeSheet(); render(); break; }
      case 'planEdit': planSheet(el.dataset.id, el.dataset.owner); break;
      case 'planSave': {
        var pa = parseFloat(sh.querySelector('#pla').value), ps = sh.querySelector('#pls').value;
        if (!pa || !ps) { toast('Enter the installment and first month'); break; }
        var plid = el.dataset.id || ('pl' + Date.now().toString(36));
        var prec = { id: plid, name: sh.querySelector('#pln').value.trim() || 'Installment', owner: segVal(sh, 'plow') || 'me', amount: pa, months: Math.max(1, parseInt(sh.querySelector('#plm').value, 10) || 1), start: ps, dueDay: +sh.querySelector('#pld').value || 1 };
        state.plans = (state.plans || []).filter(function (x) { return x.id !== plid; }).concat([prec]);
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'planDel': { if (!confirmTap(el, 'Tap again to delete')) break; var pln = ((state.plans || []).filter(function (x) { return x.id === el.dataset.id; })[0] || {}).name;
        withUndo((pln || 'Plan') + ' deleted', function () { state.plans = state.plans.filter(function (x) { return x.id !== el.dataset.id; }); }); closeSheet(); render(); break; }
      case 'fxFeeSet': return;
      case 'guide': guideSheet(); break;
      case 'guideDone': state.onboarded = true; save(); closeSheet(); break;
      case 'guideShared': state.onboarded = true; save(); closeSheet(true); tab = 'shared'; sharedId = null; gamId = null; render(); break;
      case 'guideAdvisor': state.onboarded = true; save(); closeSheet(true); tab = 'advisor'; render(); break;
      case 'reviewSend': reviewSend(el.dataset.id); break;
      case 'reviewApply': applyFix(el.dataset.tx, el.dataset.as, el.dataset.id); save(); data = CT.compute(state, sms); render(); el.textContent = '✓ Done'; el.disabled = true; return;
      case 'reviewApplyAll': { JSON.parse(el.dataset.all).forEach(function (x) { applyFix(x[0], x[1], el.dataset.id); }); save(); closeSheet(); render(); toast('Applied'); break; }
      case 'balSave': {
        var lb = data.peopleMap[el.dataset.id], want = parseFloat(sh.querySelector('#balv').value);
        if (!lb || isNaN(want)) { toast('Enter a number'); break; }
        var diff = Math.round((want - lb.balance) * 100) / 100;
        if (Math.abs(diff) >= 0.01) state.manual.push({ id: 'm' + Date.now().toString(36), kind: 'adjust', person: el.dataset.id, amount: diff, date: ymd(Date.now()), note: sh.querySelector('#baln').value.trim() || 'Balance set by you' });
        save(); closeSheet(); render(); toast('Balance set'); break;
      }
      case 'trailSave': { state.moveLinks = state.moveLinks || {}; state.moveLinks[el.dataset.id] = [].slice.call(sh.querySelectorAll('input[data-trail]')).filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-trail'); }); save(); closeSheet(); render(); toast('Saved'); break; }
      case 'trailAuto': if (state.moveLinks) delete state.moveLinks[el.dataset.id]; save(); closeSheet(); render(); break;
      case 'trailToggle': state.trackTrail = el.checked; save(); render(); return;
      case 'perfFromHint': {
        state.salary = state.salary || {};
        var pm = el.dataset.m.split(',').map(Number).filter(Boolean), cur = state.salary.perf || { kind: 'pct', value: 10, months: [] };
        cur.on = true; cur.months = (cur.on && cur.months && cur.months.length && state.salary.perf && state.salary.perf.on ? cur.months : []).concat(pm).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
        state.salary.perf = cur; state.salary.learnBonus = true; save(); render(); toast('Performance bonus added: ' + cur.months.map(function (m) { return MON[m - 1]; }).join(', ')); break;
      }
      case 'setFrom': { var pf = state.people.filter(function (x) { return x.id === el.dataset.id; })[0]; if (pf) { pf.from = el.dataset.from; save(); render(); toast('Counting from ' + el.dataset.from); } break; }
      case 'trackSave': {
        var tapps = [].slice.call(sh.querySelectorAll('input[data-papp]')).filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-papp'); });
        setTracked(el.dataset.id, tapps);
        var tp = state.people.filter(function (x) { return x.id === el.dataset.id; })[0];
        if (tp) { tp.from = sh.querySelector('#tfrom').value; tp.opening = parseFloat(sh.querySelector('#topen').value) || 0; }
        [].slice.call(sh.querySelectorAll('input[data-pgam]')).forEach(function (i) {
          var g = state.gameyas.filter(function (x) { return x.id === i.getAttribute('data-pgam'); })[0]; if (!g) return;
          if (i.checked) g.owner = el.dataset.id; else if (g.owner === el.dataset.id) g.owner = 'me';
        });
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'untrack': {
        var pp0 = state.people.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!pp0) break;
        var Uu = function (x) { return String(x).toUpperCase().replace(/\s+/g, ' '); };
        var keep = (pp0.apps || []).concat(Object.keys(data.apps).filter(function (a) { return (state.appOwner || {})[Uu(a)] === pp0.id; }));
        keep = keep.filter(function (a, i) { return Uu(a) !== Uu(el.dataset.app) && keep.map(Uu).indexOf(Uu(a)) === i; });
        setTracked(pp0.id, keep);
        state.appOwner[Uu(el.dataset.app)] = 'me';
        state.people.forEach(function (o) { o.rules = (o.rules || []).filter(function (r) { return Uu(el.dataset.app).indexOf(Uu(r)) < 0 && Uu(r).indexOf(Uu(el.dataset.app)) < 0; }); });
        save(); render(); toast(el.dataset.app + ' is yours again'); break;
      }
      case 'pickCard': pick.card = el.dataset.k; el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); }); refreshPick(el.dataset.id); break;
      case 'pickMonths': pick.months = +el.dataset.m; el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); }); refreshPick(el.dataset.id); break;
      case 'pickDone': closeSheet(); render(); break;
      case 'ratesAuto': state.ratesAuto = el.checked; save(); if (el.checked) loadRates(true); render(); return;
      case 'ratesRefresh': state.ratesAuto = true; loadRates(true); toast('Getting live rates…'); break;
      case 'iosHelp': iosHelpSheet(); break;
      case 'notifyOn': state.notify = notifyCfg(); state.notify.on = el.checked; if (el.checked && A && A.askNotify) A.askNotify(); save(); render(); return;
      case 'notifySubs': state.notify = notifyCfg(); state.notify.subs = el.checked; save(); render(); return;
      case 'notifyDay': { state.notify = notifyCfg(); var dd = +el.dataset.d, ix = state.notify.days.indexOf(dd); if (ix >= 0) state.notify.days.splice(ix, 1); else state.notify.days.push(dd); save(); render(); break; }
      case 'notifyAsk': if (A && A.askNotify) A.askNotify(); break;
      case 'notifyTest': { var r0 = buildReminders()[0]; A.testNotify(r0 ? r0.title : 'Flosna reminders are on', r0 ? r0.text : 'You will get a notice before card bills and gam\'eya installments are due.'); break; }
      case 'toolToggle': myTools()[+el.dataset.i].on = el.checked; save(); render(); return;
      case 'toolEdit': toolSheet(el.dataset.i); break;
      case 'toolSave': {
        var tn = sh.querySelector('#tn').value.trim(), tm = sh.querySelector('#tm').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        if (!tn || !tm.length) { toast('Enter a name and how it appears'); break; }
        var rec = { id: 't' + Date.now().toString(36), name: tn, match: tm, fee: parseFloat(sh.querySelector('#tf').value) || 0, on: true };
        var L = myTools();
        if (el.dataset.i !== '' && el.dataset.i != null) { rec.id = L[+el.dataset.i].id; rec.on = L[+el.dataset.i].on; L[+el.dataset.i] = rec; } else L.push(rec);
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'toolDel': if (!confirmTap(el, 'Tap again to delete')) break; withUndo('Deleted', function () { myTools().splice(+el.dataset.i, 1); }); closeSheet(); render(); break;
      case 'openGam': gamId = el.dataset.id; tab = 'shared'; window.scrollTo(0, 0); render(); break;
      case 'closeGam': gamId = null; render(); break;
      case 'gamEdit': gamSheet(el.dataset.id, el.dataset.owner); break;
      case 'gamSave': {
        var ga = parseFloat(sh.querySelector('#ga').value), gs = sh.querySelector('#gs').value;
        if (!ga || !gs) { toast('Enter the installment and first month'); break; }
        var gid = el.dataset.id || ('g' + Date.now().toString(36));
        var oldG = state.gameyas.filter(function (x) { return x.id === gid; })[0] || {};
        var rec = { id: gid, name: sh.querySelector('#gn').value.trim() || "Gam'eya", owner: segVal(sh, 'gown') || 'me', amount: ga, months: Math.max(1, parseInt(sh.querySelector('#gm').value, 10) || 10), start: gs, dueDay: +sh.querySelector('#gd').value || 1,
          turns: sh.querySelector('#gt').value.split(/[,\s]+/).map(Number).filter(function (x) { return x > 0; }), payTo: sh.querySelector('#gp').value.trim(), netTurn: sh.querySelector('#gnet').checked, ticks: oldG.ticks || {} };
        state.gameyas = state.gameyas.filter(function (x) { return x.id !== gid; }).concat([rec]);
        save(); closeSheet(); gamId = gid; tab = 'shared'; render(); toast('Saved'); break;
      }
      case 'gamDel': { if (!confirmTap(el, 'Tap again to delete')) break; var gdn = ((state.gameyas || []).filter(function (x) { return x.id === el.dataset.id; })[0] || {}).name;
        withUndo((gdn || "Gam'eya") + ' deleted', function () { state.gameyas = state.gameyas.filter(function (x) { return x.id !== el.dataset.id; }); }); closeSheet(); gamId = null; render(); break; }
      case 'gamTick': {
        var gg = state.gameyas.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!gg) break;
        gg.ticks = gg.ticks || {}; var tk = gg.ticks[el.dataset.ym] = gg.ticks[el.dataset.ym] || {};
        var cur = el.classList.contains('on'); tk[el.dataset.f] = !cur;
        save(); render(); break;
      }
      case 'toggleMonth': el.classList.toggle('on'); break;
      case 'pickMonth1': el.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === el); }); break;
      case 'fxRefresh': loadFx(true); toast('Loading rates…'); break;
      case 'salarySave': {
        var pickM = function (id) { return [].slice.call(sh.querySelectorAll('[data-months="' + id + '"] .on')).map(function (b) { return +b.dataset.m; }); };
        var cur0 = (state.salary || {}).cur;
        state.salary = { cur: segVal(sh, 'scur') || 'EGP', base: parseFloat(sh.querySelector('#sbase').value) || 0, rateRule: segVal(sh, 'srate') || 'prev', payday: +sh.querySelector('#spay').value || 25,
          half: { on: sh.querySelector('#shon').checked, pct: parseFloat(sh.querySelector('#shpct').value) || 50, months: pickM('half') },
          perf: { on: sh.querySelector('#spon').checked, kind: segVal(sh, 'spk') || 'pct', value: parseFloat(sh.querySelector('#spv').value) || 0, months: pickM('perf') }, learnBonus: sh.querySelector('#slearn').checked,
          raise: { on: sh.querySelector('#sron').checked, month: (function () { var b = sh.querySelector('[data-months1="raise"] .on'); return b ? +b.dataset.m : 7; })(), pct: sh.querySelector('#srpct').value.trim() } };
        if (state.salary.cur !== cur0) state.fx = null;
        save(); closeSheet(); loadFx(true); render(); toast('Saved'); break;
      }
      case 'addManual': manualSheet(el.dataset.kind, null, el.dataset.person); break;
      case 'manual': manualSheet(null, state.manual.filter(function (m) { return m.id === el.dataset.id; })[0]); break;
      case 'saveManual': {
        var amt = parseFloat(sh.querySelector('#mamount').value);
        if (!amt) { toast('Enter an amount'); break; }
        var m = { id: el.dataset.id || CT.hash(String(Date.now()) + Math.random()), kind: el.dataset.kind, amount: amt, date: sh.querySelector('#mdate').value || ymd(Date.now()), note: sh.querySelector('#mnote').value.trim(), person: el.dataset.person };
        state.manual = state.manual.filter(function (x) { return x.id !== m.id; }).concat([m]);
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'delManual': if (!confirmTap(el, 'Tap again')) break; withUndo('Entry deleted', function () { state.manual = state.manual.filter(function (x) { return x.id !== el.dataset.id; }); }); closeSheet(); render(); break;
      case 'parserEdit': parserSheet(el.dataset.i); break;
      case 'parserAI': {
        if (!A || !A.askClaude) { toast('Works in the phone app'); break; }
        if (!A.hasKey()) { toast('Add your Claude API key in Settings first'); break; }
        var smp = sh.querySelector('#psample').value.replace(/\s+/g, ' ').trim();
        if (!smp) { toast('Paste one message first'); break; }
        var masked = smp.replace(/\d/g, '0');
        parserAsk = { sample: smp }; el.disabled = true; el.textContent = 'Claude is writing it…';
        sh.querySelector('#ptout').textContent = 'Sent to Claude: ' + masked;
        A.askClaude('px' + Date.now(), JSON.stringify({ model: state.claudeModel || MODELS[0][0], max_tokens: 800, system: PARSER_SYS, messages: [{ role: 'user', content: 'Kind I think it is: ' + segVal(sh, 'pkind') + '\nMessage: ' + masked }] }));
        break;
      }
      case 'parserTest': {
        var cp = readParser(sh), out = sh.querySelector('#ptout');
        try { var r = CT.parseCustom({ customParsers: [cp] }, sh.querySelector('#psample').value.replace(/\s+/g, ' ').trim()); out.textContent = r ? JSON.stringify({ kind: r.kind, amount: r.amount, cur: r.cur, last4: r.last4, merchant: r.merchant || r.party, available: r.available }) : 'No match — check the pattern and the sender.'; }
        catch (x) { out.textContent = 'Pattern error: ' + x.message; }
        break;
      }
      case 'parserSave': {
        var cp2 = readParser(sh);
        try { new RegExp(cp2.regex); } catch (x) { toast('Pattern error'); break; }
        state.customParsers = state.customParsers || [];
        if (el.dataset.i !== '' && el.dataset.i != null) state.customParsers[+el.dataset.i] = cp2; else state.customParsers.push(cp2);
        save(); closeSheet(); render(); toast('Saved'); break;
      }
      case 'parserDel': if (!confirmTap(el, 'Tap again to delete')) break; withUndo('Deleted', function () { state.customParsers.splice(+el.dataset.i, 1); }); closeSheet(); render(); break;
      case 'unknown': listSheet('Not understood', data.unknown); break;
      case 'paste': {
        openSheet('<h2>Add messages by paste</h2><div class="subt">Paste one or more bank SMS. Separate messages with an empty line. Useful for old messages no longer on the phone.</div><textarea id="pasteBox" placeholder="Your Credit Card ending with *** 1234 has been used for EGP ..."></textarea>' + field('Date for these messages (if not inside the text)', '<input id="pasteDate" type="date" value="' + ymd(Date.now()) + '">') + '<div class="btnrow mt">' + (A ? '<button class="btn ghost" data-act="pasteClip">Paste from clipboard</button>' : '') + '<button class="btn" data-act="pasteSave">Add</button></div>');
        break;
      }
      case 'pasteClip': sh.querySelector('#pasteBox').value = A.paste(); break;
      case 'pasteSave': {
        var base = CT.parseYmd(sh.querySelector('#pasteDate').value) + 12 * 3600000;
        var parts = sh.querySelector('#pasteBox').value.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        var added = 0;
        parts.forEach(function (b, k) {
          var p = CT.parseSms(b); if (!p) return;
          var dt = p.txDate || p.stmtDate || base;
          state.pasted.push({ body: b, date: dt + 12 * 3600000 + k * 1000 }); added++;
        });
        save(); closeSheet(); render(); toast(added + ' messages added'); break;
      }
      case 'export': {
        openSheet('<h2>Export messages</h2><div class="subt">Saves a file to Downloads and opens the share menu (WhatsApp, Claude, Gmail…).</div>' +
          field('How far back?', seg('emonths', [['3', 'Last 3 months'], ['6', 'Last 6 months'], ['12', 'Last year'], ['0', 'Everything']], '3')) +
          '<div class="btnrow mt"><button class="btn" data-act="exportGo">Export and share</button></div>');
        break;
      }
      case 'exportGo': {
        var mo = parseInt(segVal(sh, 'emonths'), 10) || 0;
        closeSheet(true);
        var txt = buildExport(mo);
        var name = 'Flosna-sms-' + (mo ? mo + 'months-' : 'all-') + ymd(Date.now()) + '-' + hm(Date.now()).replace(':', '') + '.txt';
        if (A && A.exportText) {
          var res = A.exportText(name, txt);
          if (res.indexOf('ERROR') === 0) { A.share(txt); toast('Could not save file, sharing as text'); } else toast('Saved to ' + res);
        } else {
          var bl = new Blob([txt], { type: 'text/plain' }), u = URL.createObjectURL(bl), a2 = document.createElement('a');
          a2.href = u; a2.download = name; a2.click();
        }
        break;
      }
      case 'clearPasted': if (!confirmTap(el, 'Tap again to remove')) break; withUndo('Pasted messages removed', function () { state.pasted = []; }); render(); break;
      case 'backup': {
        var stamp = Date.now(), bst = JSON.parse(JSON.stringify(state)); bst.lastBackup = stamp;
        var bk = { flosnaBackup: 1, made: stamp, app: 'Flosna', state: bst };
        if (IOS) bk.messages = sms.map(function (m) { return { body: m.body, date: m.date, address: m.address || '' }; });
        var btxt = JSON.stringify(bk), bname = 'Flosna-backup-' + ymd(stamp) + '.json';
        if (A && A.saveFile) { pendingBackupTime = stamp; A.saveFile(bname, 'application/json', btxt); }
        else if (A && A.exportText) {
          var br = A.exportText(bname, btxt);
          if (String(br).indexOf('ERROR') === 0) toast('Could not save the backup');
          else { state.lastBackup = stamp; save(); render(); toast('Backup saved to ' + br); }
        } else {
          var bb = new Blob([btxt], { type: 'application/json' }), bu = URL.createObjectURL(bb), ba = document.createElement('a');
          ba.href = bu; ba.download = bname; document.body.appendChild(ba); ba.click(); ba.remove();
          state.lastBackup = stamp; save(); render(); toast('Backup saved');
        }
        break;
      }
      case 'restore': restorePreview(A ? A.paste() : prompt('Paste backup')); break;
      case 'restoreYes': {
        var b = pendingRestore; pendingRestore = null; if (!b) break;
        closeSheet(true);
        withUndo('Backup restored', function () {
          var ns = CT.mergeState(JSON.parse(JSON.stringify(b.state)));
          if (b.messages && b.messages.length) {
            var seen = {}, key = function (m) { return String(m.body || '').replace(/\s+/g, ' ').trim() + '|' + Math.floor((m.date || 0) / 60000); };
            sms.concat(ns.pasted || []).forEach(function (m) { seen[key(m)] = 1; });
            ns.pasted = ns.pasted || [];
            b.messages.forEach(function (m) { if (m && m.body && !seen[key(m)]) { seen[key(m)] = 1; ns.pasted.push({ body: m.body, date: m.date }); } });
          }
          state = ns;
        });
        applyTheme(); render(); break;
      }
      case 'reset': {
        openSheet('<h2>Erase all my data?</h2><div class="subt">Deletes everything you set up in Flosna on this phone: cards, shared people, labels, gam\'eya, loans, pasted messages and your Claude key. Your SMS inbox is not touched. This can\'t be undone.</div>' +
          '<div class="btnrow"><button class="btn ghost" data-act="backup">Save a backup first</button><button class="btn danger" data-act="resetYes">Erase everything</button></div>');
        break;
      }
      case 'resetYes': {
        if (!confirmTap(el, 'Tap again to erase')) break;
        hideUndo(); state = CT.defaultState(); state.mig_cards1 = true;
        if (A && A.setKey) A.setKey(''); if (A && A.clearMessages) { A.clearMessages(); sms = []; }
        save(); chat = []; tab = 'cards'; sharedId = null; gamId = null; filter = 'all'; search = '';
        closeSheet(true); applyTheme(); render(); toast('All Flosna data on this phone is erased'); setTimeout(guideSheet, 400);
        break;
      }
      case 'close': closeSheet(); break;
      case 'dupOpen': dupSheet(); break;
      case 'dupKeep': state.dupOk = state.dupOk || {}; state.dupOk[el.dataset.key] = 1; save(); render(); if (data.dups.length) dupSheet(); else closeSheet(); toast('Kept both'); break;
      case 'dupHide': { var dh = el.dataset.id; withUndo('Hidden', function () { (state.overrides[dh] = state.overrides[dh] || {}).hidden = true; }); render(); if (data.dups.length) dupSheet(); else closeSheet(); break; }
      case 'coverage': coverageSheet(); break;
      case 'quietOk': { var qc = data.cardMap[el.dataset.key]; if (!qc) break; state.quietOk = state.quietOk || {}; state.quietOk[el.dataset.key] = qc.lastMsg; save(); render(); coverageSheet(); toast('No more notes about this card until a new message comes'); break; }
      case 'undo': { if (!undoSnap) break; var us = undoSnap; hideUndo(); closeSheet(true); state = CT.mergeState(JSON.parse(us)); save(); applyTheme(); render(); toast('Undone'); break; }
      case 'setTheme': state.theme = el.dataset.id; save(); applyTheme(); render(); toast(themeById(state.theme).name); break;
      case 'styleOpen': styleSheet(); break;
      case 'styleCat': var sc = document.getElementById('stycat' + el.dataset.i); if (sc) sc.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
      case 'stylePreview': stylePick = el.dataset.id; state.theme = stylePick; applyTheme(); if (tab === 'cards') $('#main').innerHTML = viewCards(); el.parentNode.querySelectorAll('.stylebtn').forEach(function (b) { b.classList.toggle('on', b === el); }); return;
      case 'styleBack': closeSheet(); break;
      case 'styleUse': if (sheetOpen) sheetOpen.onClose = null; state.theme = stylePick || state.theme; save(); applyTheme(); closeSheet(); render(); toast(themeById(state.theme).name); break;
      case 'editExp': expSheet(); break;
      case 'addExp': { state.expenses = readExpSheet(sh); state.expenses.push({ name: '', amount: 0, match: '' }); expSheet(); break; }
      case 'delExp': { if (!confirmTap(el, 'Tap again')) break; var L = readExpSheet(sh); var keep = []; sh.querySelectorAll('[data-en]').forEach(function (n, j) { if (String(j) !== el.dataset.i) keep.push(j); }); state.expenses = L.filter(function (x, j) { return keep.indexOf(j) >= 0; }); save(); expSheet(); break; }
      case 'saveExp': state.expenses = readExpSheet(sh).filter(function (x) { return x.amount > 0; }); save(); closeSheet(); render(); toast('Saved'); break;
      case 'askQ': askClaude(el.dataset.q); break;
      case 'kitGo': tab = el.dataset.t; sharedId = null; gamId = null; window.scrollTo(0, 0); render(); break;
      case 'kitAsk': tab = 'advisor'; render(); askClaude(el.dataset.q); break;
      case 'askGo': { var qi = $('#askIn'); if (qi && qi.value.trim()) askClaude(qi.value.trim()); break; }
      case 'newChat': chat = []; render(); break;
      case 'showSent': openSheet('<h2>What is sent to Claude</h2><div class="subt">Only this summary and your question. No SMS text, no card numbers beyond the last 4 digits.</div><div class="raw" style="max-height:60vh;overflow:auto">' + esc(JSON.stringify(finSummary(), null, 2)) + '</div>'); break;
      case 'saveKey': { var ki = $('#claudeKey'); if (A && A.setKey && ki) { A.setKey(ki.value); ki.value = ''; toast(A.hasKey() ? 'Key saved' : 'Key removed'); render(); } break; }
      case 'delIcon': if (!confirmTap(el, 'Tap again to delete')) break; withUndo('Deleted', function () { delete state.icons[el.dataset.app]; }); closeSheet(); render(); break;
    }
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.sheet')) return;
    var nb = e.target.closest('nav button');
    if (nb) { tab = nb.dataset.tab; window.scrollTo(0, 0); render(); return; }
    if (e.target.closest('#syncBtn')) { readSms(true); return; }
    if (e.target.closest('#alyBtn')) { tab = 'shared'; sharedId = null; gamId = null; window.scrollTo(0, 0); render(); return; }
    if (e.target.closest('#gearBtn')) { tab = 'settings'; window.scrollTo(0, 0); render(); return; }
    onClick(e);
  });
  var loanT = null;
  document.addEventListener('compositionend', function (e) { try { e.target.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) {} });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'askIn' && e.target.value.trim()) askClaude(e.target.value.trim());
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'splitAmt' && sheetOpen && !e.isComposing) { splitHint(sheetOpen.sh); return; }
    if (e.isComposing) return;   // Android keyboards: changing the page mid-word can wipe what you typed
    if (sheetOpen && sheetOpen.loanForm && sheetOpen.sh.contains(e.target)) { if (e.target.id !== 'ln') { clearTimeout(loanT); loanT = setTimeout(loanRefresh, 350); } return; }
    if (sheetOpen && sheetOpen.payoff && sheetOpen.sh.contains(e.target)) { clearTimeout(loanT); loanT = setTimeout(payoffRefresh, 350); return; }
    if (e.target.id === 'kitWi') { kitWi = +e.target.value; $('#kitWiP').textContent = kitWi + '%'; $('#kitWiOut').innerHTML = kitWhatIf(kitNums()); return; }
    if (e.target.id === 'loanq') { loanQ = e.target.value.toLowerCase(); var lq = e.target.dataset.id, lpos = e.target.selectionStart; clearTimeout(loanT); loanT = setTimeout(function () { loanLinkSheet(lq); var q3 = document.querySelector('#loanq'); if (q3) { q3.focus(); try { q3.setSelectionRange(lpos, lpos); } catch (x) {} } }, 400); return; }
    if (e.target.id === 'monthq') { monthQ = e.target.value.toLowerCase(); var pidm = e.target.dataset.id, km = +e.target.dataset.k, pos = e.target.selectionStart; monthSheet(pidm, km); var q2 = document.querySelector('#monthq'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (x) {} } return; }
    if (e.target.id === 'pickq') { pick.q = e.target.value.toLowerCase(); refreshPick(e.target.dataset.id); return; }
    if (e.target.id === 'pfilter') { var q = e.target.value.toLowerCase(); document.querySelectorAll('#papps [data-name]').forEach(function (r) { r.style.display = r.dataset.name.indexOf(q) >= 0 ? '' : 'none'; }); return; }
    if (e.target.id === 'psearch') {
      peopleSearch = e.target.value; var pp = e.target.selectionStart; render();
      var ps = $('#psearch'); ps.focus(); ps.setSelectionRange(pp, pp); return;
    }
    if (e.target.id === 'search') {
      search = e.target.value;
      var pos = e.target.selectionStart; render();
      var s = $('#search'); s.focus(); s.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'restoreFile' && e.target.files && e.target.files[0]) {
      var rf = new FileReader(); rf.onload = function () { restorePreview(String(rf.result || '')); };
      rf.onerror = function () { toast('Could not read that file'); };
      rf.readAsText(e.target.files[0]); e.target.value = ''; return;
    }
    if (e.target.dataset && e.target.dataset.pick) {
      var tid = e.target.dataset.pick, pidp = (document.querySelector('#pickq') || {}).dataset;
      pidp = pidp ? pidp.id : null; if (!pidp) return;
      var o = state.overrides[tid] = state.overrides[tid] || {};
      o.owner = e.target.checked ? pidp : 'me'; delete o.split;
      save(); data = CT.compute(state, sms);
      var T = document.querySelector('#picktot'); if (T) T.textContent = money(pickTotal(pidp), 'EGP', 0);
      return;
    }
    var forApp = e.target.dataset && e.target.dataset.iconfor;
    if (forApp && e.target.files && e.target.files[0]) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var S = 160, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
          var cx = cv.getContext('2d'), m = Math.min(img.width, img.height);
          cx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
          state.icons = state.icons || {}; state.icons[forApp] = cv.toDataURL('image/png');
          save(); closeSheet(); render(); toast('Picture saved');
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(e.target.files[0]);
      return;
    }
    var k = e.target.dataset && e.target.dataset.set;
    if (!k) return;
    var v = e.target.value;
    if (k === 'incomeNames') state.incomeNames = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    else if (k === 'claudeModel') state.claudeModel = v;
    else if (k === 'notifyHour') { state.notify = notifyCfg(); state.notify.hour = Math.max(0, Math.min(23, parseInt(v, 10) || 0)); }
    else if (k.indexOf('fxFee:') === 0) { state.fxFee = state.fxFee || {}; state.fxFee[k.slice(6)] = parseFloat(v) || 0; }
    else if (k.indexOf('toolFee:') === 0) { myTools()[+k.slice(8)].fee = parseFloat(v) || 0; }
    else if (k === 'moveRules') state.moveRules = v.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    else if (k === 'moveFeePct') state.moveFeePct = parseFloat(v) || 0;

    else if (k.indexOf('rate:') === 0) state.rates[k.slice(5)] = parseFloat(v) || state.rates[k.slice(5)];
    save(); render(); toast('Saved');
  });

  // ---------- styles ----------
  function themeById(id) { return (window.THEMES || []).filter(function (t) { return t.id === id; })[0] || (window.THEMES || [])[0]; }
  function applyTheme() {
    if (!window.THEMES) return;
    var t = themeById(state.theme || 'glass');
    $('#themecss').textContent = window.themeCSS(t);
    kitClasses();
    document.documentElement.style.colorScheme = t.base || t.dark ? 'dark' : 'light';
    if (A && A.setBars) A.setBars(t.base ? '#0a1230' : (t.sw && !t.dark ? t.sw[0] : (t.sw ? t.sw[0] : '#000000')), !t.base && !t.dark);
  }
  function swatchBg(t) { var sw = t.sw || ['#333', '#666', '#999']; return 'linear-gradient(135deg,' + sw[0] + ' 0 45%,' + sw[1] + ' 45% 75%,' + sw[2] + ' 75%)'; }
  function styleSection() {
    var t = themeById(state.theme || 'glass');
    return '<div class="section-title">Style</div><button class="list" data-act="styleOpen" style="display:flex;width:100%;align-items:center;gap:14px;padding:14px 16px;text-align:left">' +
      '<span style="width:64px;height:40px;border-radius:10px;flex:none;background:' + swatchBg(t) + '"></span><span style="flex:1"><b>' + esc(t.name) + '</b><br><span class="muted" style="font-size:12.5px">' + (window.THEMES || []).length + ' styles</span></span><span class="muted">Change ›</span></button>';
  }
  // pick a style: tap to preview, "Use this style" keeps it, Back (or closing) restores the old one
  var stylePick = null;
  function styleSheet() {
    var orig = state.theme || 'glass';
    stylePick = orig;
    var cats = window.THEME_CATS || ['Styles'], grid = '';
    grid += '<div class="chips stycats">' + cats.map(function (c, i) { return '<button class="chip" data-act="styleCat" data-i="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    cats.forEach(function (c, i) {
      var list = (window.THEMES || []).filter(function (t) { return (t.cat || cats[0]) === c; });
      if (!list.length) return;
      grid += '<div class="section-title" id="stycat' + i + '">' + esc(c) + ' <span class="muted" style="text-transform:none;letter-spacing:0">' + list.length + '</span></div><div class="stylegrid">' + list.map(function (t) {
        var lay = t.k && (t.k.w || t.k.d || t.k.m || t.k.fx);
        return '<button class="stylebtn' + (t.id === orig ? ' on' : '') + '" data-act="stylePreview" data-id="' + t.id + '"><span class="swatch" style="background:' + swatchBg(t) + '">' + (lay ? '<em>' + (t.k.w ? 'Layout' : 'Feel') + '</em>' : '') + '</span><span class="sn">' + esc(t.name) + '</span>' + (t.desc ? '<span class="sd">' + esc(t.desc) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    });
    openSheet('<h2>Choose a style</h2><div class="subt">Tap one to try it — styles marked <b>Layout</b> also change your home screen (BI dashboards, story, chat…). Nothing is kept until you tap “Use this style”.</div>' + grid +
      '<div class="btnrow mt" style="position:sticky;bottom:-26px;margin:0 -18px -26px;padding:12px 18px 26px;background:var(--panel);box-shadow:0 -8px 18px rgba(0,0,0,.18)"><button class="btn ghost" data-act="styleBack">Back</button><button class="btn" data-act="styleUse">Use this style</button></div>');
    sheetOpen.onClose = function () { state.theme = orig; applyTheme(); render(); };
  }

  // ---------- UI kits: a style can change how the home screen is built, not only its colours ----------
  function curKit() { var t = themeById(state.theme || 'glass'); return (t && t.k) || {}; }
  function mStart(b) { var d = new Date(); return new Date(d.getFullYear(), d.getMonth() - b, 1).getTime(); }
  function isMine(t) { return t.kind === 'purchase' && !t.isMove && !t.hidden && t.owner === 'me'; }
  function sumMine(f, to) { var s = 0; data.txs.forEach(function (t) { if (isMine(t) && t.time >= f && t.time < to) s += myPart(t); }); return s; }
  function incomeIn(f, to) {
    var re = new RegExp((state.incomeNames || ['TT Payment']).join('|'), 'i'), s = 0;
    data.txs.forEach(function (t) { if (t.kind === 'acct_in' && re.test(t.party || '') && t.time >= f && t.time < to) s += t.egp; }); return s;
  }
  function kitNums() {
    var now = Date.now(), d = new Date(), day = d.getDate(), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    var spent = sumMine(mStart(0), Infinity), lastSame = sumMine(mStart(1), mStart(1) + (now - mStart(0))), last = sumMine(mStart(1), mStart(0));
    var usual = (sumMine(mStart(3), mStart(0))) / 3;
    var si = salaryInfo(), income = si.med || (si.last ? si.last.egp : 0);
    var fixed = expensesThisMonth().reduce(function (a, x) { return a + x.e.amount; }, 0) +
      (state.loans || []).reduce(function (a, L) { var c = loanCalc(L); return a + (L.start && !c.done ? c.monthlyAll : 0); }, 0) +
      data.gameyas.filter(function (G) { return G.owner === 'me' && !G.done; }).reduce(function (a, G) { return a + G.amount; }, 0) +
      data.plans.filter(function (P) { return P.owner === 'me' && !P.finished; }).reduce(function (a, P) { return a + P.amount; }, 0);
    var subs = data.subs.filter(function (x) { return x.active && x.owner === 'me'; }).reduce(function (a, x) { return a + x.perMonth; }, 0);
    var owed = data.cards.filter(function (c) { return !c.debit; }).reduce(function (a, c) { return a + (c.debt || 0); }, 0);
    var theyOwe = data.people.reduce(function (a, l) { return a + Math.max(0, l.balance || 0); }, 0);
    return { day: day, dim: dim, spent: spent, last: last, lastSame: lastSame, usual: usual, income: income, incomeNow: incomeIn(mStart(0), Infinity), fixed: fixed, subs: subs, owed: owed, theyOwe: theyOwe,
      left: income - fixed - subs - spent };
  }
  function pct(a, b) { if (!b) return ''; var p = Math.round((a - b) / b * 100); return '<span class="trend ' + (p > 0 ? 'up' : 'down') + '">' + (p > 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span>'; }
  function kt(label, val, sub, go) { return '<button class="kt" data-act="kitGo" data-t="' + go + '"><div class="l">' + label + '</div><div class="v num">' + val + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</button>'; }
  function kbox(title, body, cls) { return '<div class="list kbox ' + (cls || '') + '"><div class="kh">' + title + '</div>' + body + '</div>'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var kitWi = 15;
  function kitWhatIf(N) {
    var base = N.usual || N.spent, save = base * kitWi / 100, left = N.left + save;
    return '<b class="num">' + money(save, 'EGP', 0) + '</b> more each month · <b class="num">' + money(save * 12, 'EGP', 0) + '</b> a year' +
      (N.owed > 0 ? '<br>Cards cleared in about <b>' + (left > 0 ? Math.ceil(N.owed / left) + ' months' : 'never at this pace') + '</b>' + (N.left > 0 ? ' (now ' + Math.ceil(N.owed / N.left) + ')' : '') : '');
  }
  var W = {
    kpi: function (N) {
      return '<div class="kgrid">' + kt('Spent this month', fmt(N.spent, 0), pct(N.spent, N.lastSame) + ' vs same day last month', 'spending') +
        kt('Income this month', fmt(N.incomeNow, 0), N.income ? 'usual ' + fmt(N.income, 0) : 'set salary in Advisor', 'advisor') +
        kt('Owed on cards', fmt(N.owed, 0), data.totals.nextDue ? 'next due ' + dshort(data.totals.nextDue.dueRef) : '', 'cards') +
        kt('People owe you', fmt(N.theyOwe, 0), data.people.length + ' shared ' + (data.people.length === 1 ? 'person' : 'people'), 'shared') + '</div>';
    },
    kpiBig: function (N) {
      return '<div class="kgrid big1">' + kt('Spent this month', fmt(N.spent, 0), pct(N.spent, N.lastSame) + ' vs last month', 'spending') + kt('Owed on cards', fmt(N.owed, 0), '', 'cards') + '</div>';
    },
    bars: function () {
      var v = []; for (var i = 5; i >= 0; i--) v.push([MON[new Date(mStart(i)).getMonth()], sumMine(mStart(i), i ? mStart(i - 1) : Infinity)]);
      var mx = Math.max.apply(null, v.map(function (x) { return x[1]; })) || 1;
      return kbox('Your spending · 6 months', '<div class="kbars">' + v.map(function (x, i) {
        return '<div class="kb' + (i === 5 ? ' on' : '') + '"><span class="kv2 num">' + (x[1] >= 1000 ? Math.round(x[1] / 1000) + 'k' : Math.round(x[1])) + '</span><i style="height:' + Math.max(2, x[1] / mx * 100) + '%"></i><span class="km">' + x[0] + '</span></div>'; }).join('') + '</div>');
    },
    heat: function () {
      var d = new Date(), y = d.getFullYear(), m = d.getMonth(), dim = new Date(y, m + 1, 0).getDate(), by = {};
      data.txs.forEach(function (t) { if (isMine(t) && t.time >= mStart(0)) { var k = new Date(t.time).getDate(); by[k] = (by[k] || 0) + myPart(t); } });
      var mx = Math.max.apply(null, Object.keys(by).map(function (k) { return by[k]; }).concat([1])), off = (new Date(y, m, 1).getDay() + 6) % 7, h = '';
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (x) { h += '<span class="hd">' + x + '</span>'; });
      for (var i = 0; i < off; i++) h += '<span></span>';
      for (var k = 1; k <= dim; k++) { var v = by[k] || 0; h += '<span class="hc' + (k === d.getDate() ? ' today' : '') + '" style="--o:' + (v ? (0.18 + 0.82 * v / mx).toFixed(2) : 0) + '" title="' + fmt(v, 0) + '">' + k + '</span>'; }
      var top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0];
      return kbox('Spending heatmap · ' + MON[m], '<div class="heat">' + h + '</div>' + (top ? '<div class="s muted">Heaviest day: ' + MON[m] + ' ' + top + ' · ' + money(by[top], 'EGP', 0) + '</div>' : ''));
    },
    compare: function (N) {
      var a = {}, b = {}, cut = Date.now() - mStart(0);
      data.txs.forEach(function (t) { if (!isMine(t)) return; if (t.time >= mStart(0)) a[t.app] = (a[t.app] || 0) + myPart(t); else if (t.time >= mStart(1) && t.time < mStart(1) + cut) b[t.app] = (b[t.app] || 0) + myPart(t); });
      var keys = Object.keys(a).concat(Object.keys(b)).filter(function (k, i, s) { return s.indexOf(k) === i; }).sort(function (x, y) { return ((a[y] || 0) + (b[y] || 0)) - ((a[x] || 0) + (b[x] || 0)); }).slice(0, 6);
      var mx = Math.max.apply(null, keys.map(function (k) { return Math.max(a[k] || 0, b[k] || 0); }).concat([1]));
      return '<div class="kgrid">' + kt('This month', fmt(N.spent, 0), 'to day ' + N.day, 'spending') + kt('Last month', fmt(N.lastSame, 0), 'to day ' + N.day + ' ' + pct(N.spent, N.lastSame), 'spending') + '</div>' +
        kbox('Same days, this vs last month', keys.map(function (k) {
          return '<button class="crow" data-act="app" data-app="' + esc(k) + '"><span class="cn">' + esc(k) + '</span><span class="cb"><i class="a" style="width:' + ((a[k] || 0) / mx * 100) + '%"></i><i class="b" style="width:' + ((b[k] || 0) / mx * 100) + '%"></i></span><span class="num cv">' + fmt(a[k] || 0, 0) + '<br><small>' + fmt(b[k] || 0, 0) + '</small></span></button>'; }).join('') +
          '<div class="s muted"><i class="lg a"></i> this month <i class="lg b"></i> last month</div>');
    },
    forecast: function (N) {
      var ratios = [];
      for (var i = 1; i <= 3; i++) { var f = mStart(i), part = sumMine(f, f + (Date.now() - mStart(0))), all = sumMine(f, mStart(i - 1)); if (part > 0) ratios.push(all / part); }
      var r = ratios.length ? ratios : [N.dim / N.day], mid = N.spent * (r.reduce(function (a, x) { return a + x; }, 0) / r.length);
      var lo = N.spent * Math.min.apply(null, r), hi = N.spent * Math.max.apply(null, r);
      if (!N.spent && N.usual) { mid = N.usual; lo = N.usual * 0.8; hi = N.usual * 1.2; ratios = []; }
      var mx = Math.max(hi, N.usual, 1);
      return kbox('Forecast for end of ' + MON[new Date().getMonth()], '<div class="big num" style="font-size:30px">' + money(mid, 'EGP', 0) + '</div>' +
        '<div class="s muted">likely between ' + fmt(lo, 0) + ' and ' + fmt(hi, 0) + ' (' + (ratios.length ? 'from how your last ' + ratios.length + ' months ended' : 'no spending yet this month, so based on your usual month') + ')</div>' +
        '<div class="fband"><i class="rng" style="left:' + (lo / mx * 100) + '%;width:' + ((hi - lo) / mx * 100) + '%"></i><i class="now" style="width:' + (N.spent / mx * 100) + '%"></i>' + (N.usual ? '<i class="mk" style="left:' + (N.usual / mx * 100) + '%"></i>' : '') + '</div>' +
        '<div class="s muted">solid = spent so far · band = forecast range' + (N.usual ? ' · line = your usual ' + fmt(N.usual, 0) : '') + '</div>');
    },
    quota: function (N) {
      var tgt = N.usual || N.spent || 1, p = N.spent / tgt * 100, pace = N.day / N.dim * 100;
      var h = '<div class="kh2"><span>Spending vs target</span><b class="num">' + fmt(N.spent, 0) + ' / ' + fmt(tgt, 0) + '</b></div><div class="qbar"><i style="width:' + Math.min(100, p) + '%;background:' + (p > pace + 10 ? 'var(--bad)' : 'var(--good)') + '"></i><b style="left:' + pace + '%"></b></div>' +
        '<div class="s muted">' + Math.round(p) + '% used · ' + Math.round(pace) + '% of the month gone · target = your 3-month average</div>';
      data.cards.filter(function (c) { return !c.debit && c.usedPct != null; }).forEach(function (c) {
        h += '<div class="kh2"><span>' + bankName(c.bank) + ' •' + c.last4 + ' used</span><b class="num">' + Math.round(c.usedPct) + '%</b></div><div class="qbar"><i style="width:' + c.usedPct + '%;background:' + (c.usedPct > 85 ? 'var(--bad)' : c.usedPct > 50 ? 'var(--warn)' : 'var(--good)') + '"></i></div>';
      });
      return kbox('Targets', h);
    },
    leader: function () {
      var a = {}; data.txs.forEach(function (t) { if (isMine(t) && t.time >= mStart(2)) a[t.app] = (a[t.app] || 0) + myPart(t); });
      var top = Object.keys(a).sort(function (x, y) { return a[y] - a[x]; }).slice(0, 5), mx = top.length ? a[top[0]] : 1;
      return kbox('Top places · 3 months', top.map(function (k, i) { return '<button class="crow" data-act="app" data-app="' + esc(k) + '"><span class="rk">' + ['🥇', '🥈', '🥉', '4', '5'][i] + '</span><span class="cn">' + esc(k) + '</span><span class="cb"><i class="a" style="width:' + (a[k] / mx * 100) + '%"></i></span><span class="num cv">' + fmt(a[k], 0) + '</span></button>'; }).join('') || '<div class="s muted">No purchases yet.</div>');
    },
    funnel: function (N) {
      var inc = N.income || N.incomeNow; if (!inc) return kbox('Where your income goes', '<div class="s muted">Set your salary in Advisor to see this.</div>');
      var rows = [['Income', inc], ['After fixed costs', inc - N.fixed], ['After subscriptions', inc - N.fixed - N.subs], ['After spending so far', N.left]];
      return kbox('Where your income goes · this month', rows.map(function (r) { var w = Math.max(0, r[1]) / inc * 100; return '<div class="fn"><span>' + r[0] + '</span><i style="width:' + w + '%"></i><b class="num">' + (r[1] < 0 ? '(' + fmt(-r[1], 0) + ')' : fmt(r[1], 0)) + '</b></div>'; }).join(''));
    },
    feed: function () {
      var now = Date.now(), list = data.txs.filter(function (t) { return !t.hidden; }).slice().sort(function (a, b) { return b.time - a.time; }).slice(0, 6);
      var ago = function (t) { var m = Math.round((now - t) / 60000); return m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; };
      var alerts = '';
      data.cards.forEach(function (c) { if (!c.debit && c.usedPct > 85) alerts += '<div class="al bad">⚠ ' + bankName(c.bank) + ' •' + c.last4 + ' is ' + Math.round(c.usedPct) + '% used</div>'; (c.openBills || []).forEach(function (b) { var dl = Math.round((b.due - now) / 86400000); if (dl <= 5) alerts += '<div class="al warn">⏰ ' + money(b.remaining, 'EGP', 0) + ' due ' + (dl < 0 ? Math.abs(dl) + ' days ago' : dl === 0 ? 'today' : 'in ' + dl + ' days') + ' · •' + c.last4 + '</div>'; }); });
      return kbox('<span class="live"></span>Live', alerts + list.map(function (t) {
        var plus = t.kind === 'acct_in' || t.kind === 'card_payment';
        return '<button class="frow" data-act="tx" data-id="' + t.id + '"><span class="ft">' + ago(t.time) + '</span><span class="cn">' + esc(txTitle(t)) + '</span><b class="num' + (plus ? ' plus' : '') + '">' + (plus ? '+' : '−') + fmt(t.egp, 0) + '</b></button>'; }).join(''));
    },
    table: function () {
      var re = new RegExp((state.incomeNames || ['TT Payment']).join('|'), 'i'), h = '<table class="ktab"><tr><th>Month</th><th>Mine</th><th>Shared</th><th>Moves</th><th>In</th></tr>';
      for (var i = 0; i < 6; i++) {
        var f = mStart(i), to = i ? mStart(i - 1) : Infinity, s = [0, 0, 0, 0];
        data.txs.forEach(function (t) { if (t.hidden || t.time < f || t.time >= to) return; if (t.kind === 'purchase') { if (t.isMove) s[2] += t.egp; else if (t.owner !== 'me') s[1] += t.egp; else { s[0] += myPart(t); if (t.split) s[1] += t.split.egp; } } else if (t.kind === 'acct_in' && re.test(t.party || '')) s[3] += t.egp; });
        h += '<tr><td>' + MON[new Date(f).getMonth()] + ' ' + String(new Date(f).getFullYear()).slice(2) + '</td>' + s.map(function (v) { return '<td class="num">' + (v ? fmt(v, 0) : '–') + '</td>'; }).join('') + '</tr>';
      }
      return kbox('Statement · last 6 months', h + '</table>');
    },
    story: function (N) {
      var a = {}; data.txs.forEach(function (t) { if (isMine(t) && t.time >= mStart(0)) a[t.app] = (a[t.app] || 0) + myPart(t); });
      var top = Object.keys(a).sort(function (x, y) { return a[y] - a[x]; }).slice(0, 2), d = N.lastSame ? Math.round((N.spent - N.lastSame) / N.lastSame * 100) : null;
      var p1 = 'So far in ' + MON[new Date().getMonth()] + ' you have spent <b>' + money(N.spent, 'EGP', 0) + '</b>' + (d == null ? '.' : ', ' + (d > 0 ? '<b>' + d + '% more</b>' : '<b>' + Math.abs(d) + '% less</b>') + ' than by this day last month.');
      var p2 = top.length ? 'Most of it went to <b>' + esc(top[0]) + '</b> (' + fmt(a[top[0]], 0) + ')' + (top[1] ? ', then <b>' + esc(top[1]) + '</b> (' + fmt(a[top[1]], 0) + ')' : '') + '.' : '';
      var p3 = N.owed ? 'Your cards hold <b>' + money(N.owed, 'EGP', 0) + '</b>' + (data.totals.nextDue ? ', and the next payment is due <b>' + dlong(data.totals.nextDue.dueRef) + '</b>.' : '.') : 'Your cards are clear.';
      var p4 = N.theyOwe ? 'Shared people owe you <b>' + money(N.theyOwe, 'EGP', 0) + '</b>.' : '';
      return '<div class="list kbox story"><p>' + p1 + ' ' + p2 + '</p><p>' + p3 + ' ' + p4 + '</p></div>';
    },
    chat: function (N) {
      var k = curKit(), b = function (t) { return '<div class="bub">' + t + '</div>'; };
      var h = (k.orb ? '<div class="orb"><i></i><span class="muted">Ask me anything about your money</span></div>' : '');
      h += b('Hi! This month you have spent <b>' + money(N.spent, 'EGP', 0) + '</b>' + (N.lastSame ? ' — ' + (N.spent > N.lastSame ? 'more' : 'less') + ' than at this point last month' : '') + '.');
      if (N.owed) h += b('You owe <b>' + money(N.owed, 'EGP', 0) + '</b> on your cards' + (data.totals.nextDue ? '; the next payment is due ' + dlong(data.totals.nextDue.dueRef) : '') + '.');
      if (N.theyOwe) h += b('Shared people owe you <b>' + money(N.theyOwe, 'EGP', 0) + '</b>.');
      var qs = ['How much can I save this month?', 'Which card should I pay first?', 'What should I cut?'];
      return '<div class="kchat">' + h + '<div class="chips">' + qs.map(function (q) { return '<button class="chip" data-act="kitAsk" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div></div>';
    },
    hero1: function (N) {
      var hasInc = !!N.income, nd = data.totals.nextDue;
      return '<div class="hero hero1"><div class="label">' + (hasInc ? 'Left to spend this month' : 'Spent this month') + '</div><div class="big num">' + money(hasInc ? N.left : N.spent, 'EGP', 0) + '</div>' +
        '<div class="sub">' + (hasInc ? 'after fixed costs, subscriptions and what you spent' : 'set your salary in Advisor to see what is left') + '</div>' +
        (nd ? '<button class="btn mt" style="width:100%" data-act="card" data-key="' + nd.key + '">Next: pay ' + money(nd.openBill ? nd.openBill.remaining : (nd.currentBill ? nd.currentBill.remaining : 0), 'EGP', 0) + ' by ' + dshort(nd.dueRef) + '</button>' : '<button class="btn mt" style="width:100%" data-act="kitGo" data-t="spending">See spending</button>') + '</div>';
    },
    cta: function () {
      var now = Date.now(), rows = [];
      data.cards.forEach(function (c) { (c.openBills || []).forEach(function (b) { if (b.remaining > 0) rows.push({ c: c, b: b, dl: Math.round((b.due - now) / 86400000) }); }); });
      rows.sort(function (x, y) { return x.dl - y.dl; });
      if (!rows.length) return kbox('To pay', '<div class="s">Nothing due right now 🎉</div>');
      return kbox('To pay', rows.map(function (r) {
        var u = r.dl < 0 ? 'bad' : r.dl <= 3 ? 'warn' : 'good';
        return '<div class="ctarow"><div><b class="num">' + money(r.b.remaining, 'EGP', 0) + '</b><br><span class="pill ' + u + '">' + (r.dl < 0 ? Math.abs(r.dl) + ' days late' : r.dl === 0 ? 'due today' : r.dl + ' days left') + '</span> <span class="muted">' + bankName(r.c.bank) + ' •' + r.c.last4 + '</span></div><button class="btn" data-act="card" data-key="' + r.c.key + '">Pay now</button></div>'; }).join(''));
    },
    trust: function (N) {
      var under = 0, n = 0; for (var i = 1; i <= 6; i++) { var s = sumMine(mStart(i), mStart(i - 1)); if (s) { n++; if (N.usual && s <= N.usual) under++; } }
      var back = data.people.reduce(function (a, l) { return a + (l.paid || 0); }, 0);
      return '<div class="kgrid">' + kt('Months at or under your usual', under + ' / ' + n, 'last 6 months', 'spending') + kt('Paid back to you', fmt(back, 0), 'by shared people', 'shared') + '</div>' +
        '<div class="list kbox trustb"><span>🔒 ' + sms.length + ' bank messages read on this phone</span><span>📵 Nothing is uploaded</span><span>✅ Open source</span></div>';
    },
    whatif: function (N) {
      return kbox('Try it: what if I spend less?', '<div class="kh2"><span>Spend less by</span><b id="kitWiP">' + kitWi + '%</b></div><input type="range" id="kitWi" min="0" max="50" step="5" value="' + kitWi + '" style="width:100%">' +
        '<div class="s" id="kitWiOut" style="line-height:1.6">' + kitWhatIf(N) + '</div>');
    },
    drill: function () {
      var a = {}; data.txs.forEach(function (t) { if (isMine(t) && t.time >= mStart(0)) a[t.app] = (a[t.app] || 0) + myPart(t); });
      var top = Object.keys(a).sort(function (x, y) { return a[y] - a[x]; }).slice(0, 6), mx = top.length ? a[top[0]] : 1;
      return kbox('This month by place · tap to drill in', top.map(function (k) { return '<button class="crow" data-act="app" data-app="' + esc(k) + '"><span class="cn">' + esc(k) + '</span><span class="cb"><i class="a" style="width:' + (a[k] / mx * 100) + '%"></i></span><span class="num cv">' + fmt(a[k], 0) + ' ›</span></button>'; }).join('') || '<div class="s muted">No purchases this month.</div>');
    },
    hours: function () {
      var hr = []; for (var i = 0; i < 24; i++) hr.push(0);
      data.txs.forEach(function (t) { if (isMine(t) && t.time >= mStart(2)) hr[new Date(t.time).getHours()]++; });
      var mx = Math.max.apply(null, hr) || 1, pk = hr.indexOf(mx);
      return kbox('When you spend · 3 months', '<div class="kbars hrs">' + hr.map(function (v, i) { return '<div class="kb' + (i === pk ? ' on' : '') + '"><i style="height:' + Math.max(2, v / mx * 100) + '%"></i><span class="km">' + (i % 6 ? '' : i) + '</span></div>'; }).join('') + '</div>' +
        '<div class="s muted">Most purchases happen around <b>' + pk + ':00</b></div>');
    }
  };
  function kitBoard() {
    var k = curKit(); if (!k.w || !k.w.length || !data.cards.length && !data.txs.length) return '';
    var N = kitNums();
    return '<div class="kboard">' + k.w.map(function (w) { try { return W[w] ? W[w](N) : ''; } catch (e) { return ''; } }).join('') + '</div>';
  }
  function kitClasses() {
    var k = curKit(), c = [];
    if (k.d) c.push('d-' + k.d); if (k.m) c.push('m-' + k.m); if (k.n) c.push('n-' + k.n); if (k.l) c.push('l-' + k.l);
    (k.fx || '').split(' ').forEach(function (f) { if (f) c.push('fx-' + f); });
    document.body.className = c.join(' ');
  }
  document.addEventListener('pointerdown', function (e) {
    if (!document.body.classList.contains('fx-touch')) return;
    var g = document.createElement('i'); g.className = 'tglow'; g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
    document.body.appendChild(g); setTimeout(function () { g.remove(); }, 650);
  }, true);

  // ---------- start ----------
  load();
  applyTheme();
  if (!A && /demo/.test(location.search)) {
    var s = document.createElement('script'); s.src = '../tools/samples.js';
    s.onload = function () { readSms(false); };
    document.body.appendChild(s);
  }
  render();
  readSms(false);
  if (!state.onboarded) setTimeout(guideSheet, 700);
  loadRates(false);
  setInterval(function () { loadRates(false); }, 30 * 60000);
})();
