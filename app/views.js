/* HomeLedger views: one render function per page. Every figure comes from
   Store, so the page always agrees with the data underneath it. */
'use strict';

const TODAY_DAY = 28; /* the demo household's "today": 28 Nov 2026 */

const Views = {
  /* ---------- shared bits ---------- */
  statCard(label, value, hint, cls, barPct, barCls) {
    return '<div class="card stat ' + (cls || '') + '">' +
      '<div class="label">' + label + '</div>' +
      '<div class="value">' + value + '</div>' +
      '<div class="hint">' + hint + '</div>' +
      (barPct !== undefined ? '<div class="bar"><i class="' + (barCls || '') + '" style="width:' + Math.min(100, barPct) + '%"></i></div>' : '') +
      '</div>';
  },

  txRows(list, withActions) {
    if (!list.length) return '<tr><td colspan="5" class="empty">No transactions match.</td></tr>';
    return list.map(t => {
      const cat = CATEGORIES[t.cat];
      return '<tr>' +
        '<td>' + fmtDate(t.date) + '</td>' +
        '<td>' + esc(t.desc) + '</td>' +
        '<td><span class="cat-chip"><span class="dot" style="background:' + cat.color + '"></span>' + esc(t.cat) + '</span></td>' +
        '<td class="num ' + (t.amount > 0 ? 'pos' : 'neg') + '">' + fmtSigned(t.amount) + '</td>' +
        (withActions
          ? '<td class="num row-actions">' +
            '<button type="button" class="mini-btn" onclick="App.editTx(\'' + t.id + '\')">Edit</button>' +
            '<button type="button" class="mini-btn danger" onclick="App.deleteTx(\'' + t.id + '\')">Delete</button>' +
            '</td>'
          : '') +
        '</tr>';
    }).join('');
  },

  budgetBar(pct) {
    return '<div class="pbar"><i class="' + pctClass(pct) + '" style="width:' + Math.min(100, pct) + '%"></i></div>';
  },

  /* ---------- Dashboard ---------- */
  dashboard() {
    const ym = Store.month;
    const t = Store.totals(ym);
    const rate = t.income > 0 ? Math.round(((t.income - t.expense) / t.income) * 100) : 0;
    const cats = Store.byCategory(ym, 'expense');
    const budgets = Store.budgetStatus(ym).slice().sort((a, b) => b.pct - a.pct).slice(0, 5);
    const recent = Store.txForMonth(ym).slice(-8).reverse();
    const unpaid = Store.data.bills.filter(b => !b.paid);
    const overdue = unpaid.filter(b => b.day < TODAY_DAY);
    const months = Store.monthsUpTo(ym).map(m => {
      const tot = Store.totals(m);
      return { label: Store.monthShort(m), income: tot.income, expense: tot.expense };
    });
    const totalBudget = Object.values(Store.data.budgets).reduce((s, v) => s + v, 0);

    let notice = '';
    if (overdue.length) {
      notice = '<div class="notice"><strong>Heads up:</strong> ' + overdue.length +
        ' bill' + (overdue.length > 1 ? 's are' : ' is') + ' overdue — ' +
        overdue.map(b => esc(b.name) + ' (' + fmtMoney(b.amount) + ')').join(', ') +
        '. Tick it paid on the list below once it is settled.</div>';
    }

    return '' +
    '<div class="page-head"><div><h1>Good evening, Rivera family</h1>' +
    '<p>Here is where ' + Store.monthLabel(ym) + ' stands. Everything below is live — change a number anywhere and it updates here too.</p></div>' +
    '<a class="btn" href="#/transactions">+ Add transaction</a></div>' +
    notice +
    '<div class="grid grid-4">' +
      this.statCard('Income', fmtMoney(t.income), Store.txForMonth(ym).filter(x => x.amount > 0).length + ' payments in', 'good') +
      this.statCard('Spending', fmtMoney(t.expense), 'across ' + cats.length + ' categories', 'bad') +
      this.statCard('Left to spend', fmtMoney(t.remaining), 'of ' + fmtMoney(t.income) + ' coming in', t.remaining >= 0 ? 'good' : 'bad') +
      this.statCard('Savings rate', rate + '%', fmtMoney(t.remaining) + ' kept of every ' + fmtMoney(t.income), rate >= 20 ? 'good' : '', rate, rate >= 20 ? '' : 'warn') +
    '</div>' +
    '<div class="grid grid-2" style="margin-top:16px">' +
      '<section class="card"><h2>Where the money went</h2>' +
        '<p class="sub">Spending by category, ' + Store.monthLabel(ym) + '.</p>' +
        '<div class="chart-wrap"><canvas id="donut" width="220" height="220" role="img" aria-label="Donut chart of spending by category"></canvas>' +
        '<ul class="legend">' + cats.map(([c, a]) =>
          '<li><span class="dot" style="background:' + CATEGORIES[c].color + '"></span>' + esc(c) +
          '<span class="amt">' + fmtMoney(a) + '</span><span class="pct">' + Math.round((a / t.expense) * 100) + '%</span></li>').join('') +
        '</ul></div></section>' +
      '<section class="card"><h2>Six months at a glance</h2>' +
        '<p class="sub">Income vs spending, ' + Store.monthShort(Store.monthsUpTo(ym)[0]) + ' – ' + Store.monthShort(ym) + '.</p>' +
        '<canvas id="trend" width="560" height="240" role="img" aria-label="Bar chart of income and spending over six months" style="width:100%"></canvas></section>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-top:16px">' +
      '<section class="card"><h2>Budgets to watch</h2>' +
        '<p class="sub">Closest to their limit this month. <a href="#/budgets">See all budgets &rsaquo;</a></p>' +
        budgets.map(b =>
          '<div class="budget-row"><div class="budget-top"><span>' + esc(b.cat) + '</span>' +
          '<span class="spent">' + fmtMoney(b.spent) + ' of ' + fmtMoney(b.limit) +
          (b.pct >= 100 ? ' <span class="over-tag">Over</span>' : b.pct >= 85 ? ' <span class="ok-tag" style="background:var(--amber-soft);color:#8a5a12">Near limit</span>' : '') +
          '</span></div>' + this.budgetBar(b.pct) +
          '<div class="budget-meta"><span>' + b.pct + '% used</span><span>' + (b.left >= 0 ? fmtMoney(b.left) + ' left' : fmtMoney(-b.left) + ' over') + '</span></div></div>').join('') +
        '<p class="sub" style="margin-top:12px">Total budget for the month: <b>' + fmtMoney(totalBudget) + '</b></p></section>' +
      '<section class="card"><h2>Bills — ' + Store.monthLabel(ym) + '</h2>' +
        '<p class="sub">Tick a bill when you pay it. ' + unpaid.length + ' still open, ' + fmtMoney(unpaid.reduce((s, b) => s + b.amount, 0)) + ' to go.</p>' +
        Store.data.bills.map(b => {
          const state = b.paid ? 'paid' : (b.day < TODAY_DAY ? 'late' : 'due');
          const pill = b.paid ? '<span class="pill paid">Paid</span>' : (b.day < TODAY_DAY ? '<span class="pill late">Overdue</span>' : '<span class="pill">Due ' + b.day + ' ' + Store.monthLabel(ym).split(' ')[0] + '</span>');
          return '<label class="bill ' + (b.paid ? 'paid' : '') + '">' +
            '<input type="checkbox" ' + (b.paid ? 'checked' : '') + ' onchange="App.toggleBill(\'' + b.id + '\')">' +
            '<span><span class="bill-name">' + esc(b.name) + '</span><br><span class="bill-due">Due ' + Store.monthLabel(ym) + ' ' + b.day + '</span></span>' +
            '<span class="bill-amt">' + fmtMoney(b.amount) + '</span>' + pill + '</label>';
        }).join('') +
      '</section>' +
    '</div>' +
    '<section class="card" style="margin-top:16px"><h2>Recent transactions</h2>' +
      '<p class="sub">Latest first. <a href="#/transactions">See them all &rsaquo;</a></p>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>' +
      '<tbody>' + this.txRows(recent, false) + '</tbody></table></div></section>';
  },

  /* ---------- Transactions ---------- */
  transactions(ui) {
    const ym = Store.month;
    let list = Store.txForMonth(ym);
    const t = Store.totals(ym);
    if (ui.type !== 'all') list = list.filter(x => (ui.type === 'income') === (x.amount > 0));
    if (ui.cat !== 'all') list = list.filter(x => x.cat === ui.cat);
    if (ui.q) list = list.filter(x => x.desc.toLowerCase().includes(ui.q.toLowerCase()));
    const shownIn = list.filter(x => x.amount > 0).reduce((s, x) => s + x.amount, 0);
    const shownOut = list.filter(x => x.amount < 0).reduce((s, x) => s + -x.amount, 0);
    const editing = ui.editing ? Store.data.transactions.find(x => x.id === ui.editing) : null;

    const catOptions = sel => '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>All categories</option>' +
      EXPENSE_CATS.concat(INCOME_CATS).map(c =>
        '<option value="' + esc(c) + '"' + (sel === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('');

    return '' +
    '<div class="page-head"><div><h1>Transactions</h1>' +
    '<p>Every dollar in and out for ' + Store.monthLabel(ym) + '. Add, edit or delete — the dashboard, budgets and reports all follow.</p></div></div>' +
    '<div class="grid grid-2">' +
    '<section class="card"><h2>' + (editing ? 'Edit transaction' : 'Add a transaction') + '</h2>' +
      '<form id="txForm">' +
      '<div class="form-row"><div class="field"><label for="fDate">Date</label>' +
      '<input id="fDate" type="date" required value="' + (editing ? editing.date : ym + '-28') + '" min="2026-06-01" max="2026-11-28"></div>' +
      '<div class="field"><label for="fAmount">Amount (USD)</label>' +
      '<input id="fAmount" type="number" min="0.01" step="0.01" required placeholder="0.00" value="' + (editing ? Math.abs(editing.amount).toFixed(2) : '') + '"></div></div>' +
      '<div class="field"><label for="fDesc">Description</label>' +
      '<input id="fDesc" type="text" required maxlength="80" placeholder="e.g. Whole Foods Market" value="' + (editing ? esc(editing.desc) : '') + '"></div>' +
      '<div class="form-row"><div class="field"><label for="fCat">Category</label>' +
      '<select id="fCat">' + EXPENSE_CATS.concat(INCOME_CATS).map(c =>
        '<option value="' + esc(c) + '"' + (editing && editing.cat === c ? ' selected' : '') + '>' + esc(c) + ' (' + CATEGORIES[c].kind + ')</option>').join('') + '</select></div>' +
      '<div class="field"><label>Type</label><div class="btn-row" style="padding-top:8px">' +
      '<label style="display:inline;font-weight:600"><input type="radio" name="fKind" value="expense" style="width:auto"' + (!editing || editing.amount < 0 ? ' checked' : '') + '> Expense</label>' +
      '<label style="display:inline;font-weight:600"><input type="radio" name="fKind" value="income" style="width:auto"' + (editing && editing.amount > 0 ? ' checked' : '') + '> Income</label>' +
      '</div></div></div>' +
      '<div class="btn-row"><button class="btn" type="submit">' + (editing ? 'Save changes' : 'Add transaction') + '</button>' +
      (editing ? '<button class="btn secondary" type="button" onclick="App.cancelEdit()">Cancel</button>' : '') + '</div>' +
      '</form></section>' +
    '<section class="card"><h2>This month so far</h2>' +
      '<div class="kv"><span>Income</span><b class="pos">' + fmtMoney(t.income) + '</b></div>' +
      '<div class="kv"><span>Spending</span><b class="neg">' + fmtMoney(t.expense) + '</b></div>' +
      '<div class="kv"><span>Left to spend</span><b>' + fmtMoney(t.remaining) + '</b></div>' +
      '<div class="kv"><span>Transactions</span><b>' + Store.txForMonth(ym).length + '</b></div>' +
      '<div class="kv"><span>Showing now</span><b>' + list.length + ' &middot; +' + fmtMoney(shownIn) + ' / −' + fmtMoney(shownOut) + '</b></div>' +
      '<p class="sub" style="margin-top:12px">Tip: use the filters to find a single shop or a whole category, then edit it in place — the totals above follow immediately.</p></section>' +
    '</div>' +
    '<section class="card" style="margin-top:16px"><h2>All transactions — ' + Store.monthLabel(ym) + '</h2>' +
      '<div class="filters">' +
      '<div class="field"><label for="fltType">Type</label><select id="fltType" onchange="App.setFilter(\'type\', this.value)">' +
        '<option value="all"' + (ui.type === 'all' ? ' selected' : '') + '>All</option>' +
        '<option value="income"' + (ui.type === 'income' ? ' selected' : '') + '>Income</option>' +
        '<option value="expense"' + (ui.type === 'expense' ? ' selected' : '') + '>Expenses</option></select></div>' +
      '<div class="field"><label for="fltCat">Category</label><select id="fltCat" onchange="App.setFilter(\'cat\', this.value)">' + catOptions(ui.cat) + '</select></div>' +
      '<div class="field"><label for="fltQ">Search</label><input id="fltQ" type="search" placeholder="Search descriptions…" value="' + esc(ui.q) + '" oninput="App.setFilter(\'q\', this.value)"></div>' +
      '<button class="btn secondary small" type="button" onclick="App.clearFilters()">Clear filters</button>' +
      '</div>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th class="num">Actions</th></tr></thead>' +
      '<tbody id="txBody">' + this.txRows(list, true) + '</tbody></table></div></section>';
  },

  /* ---------- Budgets ---------- */
  budgets() {
    const ym = Store.month;
    const rows = Store.budgetStatus(ym);
    const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
    const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
    const over = rows.filter(r => r.pct >= 100);
    const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

    return '' +
    '<div class="page-head"><div><h1>Budgets — ' + Store.monthLabel(ym) + '</h1>' +
    '<p>Set a monthly limit for each category and watch it fill up. Change any limit below and the dashboard follows at once.</p></div></div>' +
    (over.length
      ? '<div class="notice"><strong>Over budget:</strong> ' + over.map(r => esc(r.cat) + ' is ' + fmtMoney(-r.left) + ' over its ' + fmtMoney(r.limit) + ' limit').join('; ') + '.</div>'
      : '<div class="notice" style="background:var(--green-soft);border-color:#b8d4c5"><strong>On track:</strong> no category is over its limit this month.</div>') +
    '<div class="grid grid-4">' +
      this.statCard('Total budget', fmtMoney(totalLimit), 'across ' + rows.length + ' categories') +
      this.statCard('Spent so far', fmtMoney(totalSpent), totalPct + '% of the total budget', '', totalPct, pctClass(totalPct)) +
      this.statCard('Left in budget', fmtMoney(totalLimit - totalSpent), 'to spend before month end', totalLimit - totalSpent >= 0 ? 'good' : 'bad') +
      this.statCard('Categories over', String(over.length), over.length ? over.map(r => r.cat).join(', ') : 'none — nice work') +
    '</div>' +
    '<section class="card" style="margin-top:16px"><h2>Category budgets</h2>' +
      rows.map(r =>
        '<div class="budget-row"><div class="budget-top"><span><span class="cat-chip"><span class="dot" style="background:' + CATEGORIES[r.cat].color + '"></span>' + esc(r.cat) + '</span></span>' +
        '<span class="spent">' + fmtMoney(r.spent) + ' of ' + fmtMoney(r.limit) +
        (r.pct >= 100 ? ' <span class="over-tag">Over</span>' : r.pct >= 85 ? ' <span class="ok-tag" style="background:var(--amber-soft);color:#8a5a12">Near limit</span>' : ' <span class="ok-tag">On track</span>') +
        '</span></div>' + this.budgetBar(r.pct) +
        '<div class="budget-meta"><span>' + r.pct + '% used &middot; ' + (r.left >= 0 ? fmtMoney(r.left) + ' left' : fmtMoney(-r.left) + ' over') + '</span>' +
        '<span>Monthly limit: $<input type="number" min="0" step="1" value="' + r.limit + '" id="budget-' + esc(r.cat) + '" style="width:90px;display:inline;padding:4px 8px" aria-label="Monthly limit for ' + esc(r.cat) + '"> ' +
        '<button type="button" class="mini-btn" onclick="App.saveBudget(\'' + esc(r.cat) + '\')">Save</button></span></div></div>').join('') +
      '<p class="sub" style="margin-top:14px">Limits are monthly and reset with the month. Groceries and dining usually run closest to the line in this household — the bars above show it before the money runs out.</p></section>';
  },

  /* ---------- Reports ---------- */
  reports() {
    const ym = Store.month;
    const months = Store.monthsUpTo(ym);
    const rows = months.map(m => {
      const t = Store.totals(m);
      return { m, label: Store.monthLabel(m), income: t.income, expense: t.expense,
        remaining: t.remaining, rate: t.income > 0 ? Math.round(((t.income - t.expense) / t.income) * 100) : 0 };
    });
    const avgSpend = Math.round((rows.reduce((s, r) => s + r.expense, 0) / rows.length) * 100) / 100;
    const avgIncome = Math.round((rows.reduce((s, r) => s + r.income, 0) / rows.length) * 100) / 100;
    const best = rows.slice().sort((a, b) => b.rate - a.rate)[0];
    const worst = rows.slice().sort((a, b) => a.rate - b.rate)[0];
    const cats = Store.byCategory(ym, 'expense');
    const t = Store.totals(ym);
    const monthTx = Store.txForMonth(ym).filter(x => x.amount < 0);
    const biggest = monthTx.slice().sort((a, b) => a.amount - b.amount)[0];
    const daily = Math.round((t.expense / TODAY_DAY) * 100) / 100;
    const goal = Store.data.goal;
    const goalPct = Math.round((goal.saved / goal.target) * 100);
    const maxCat = cats.length ? cats[0][1] : 1;

    return '' +
    '<div class="page-head"><div><h1>Reports</h1>' +
    '<p>Six months of household money, side by side. Spot the pattern, then act on it — the insights below are computed from your real transactions.</p></div>' +
    '<div class="btn-row"><button class="btn" type="button" onclick="App.exportCSV()">Download CSV</button>' +
    '<button class="btn secondary" type="button" onclick="App.resetData()">Reset demo data</button></div></div>' +
    '<div class="grid grid-4">' +
      this.statCard('Average income / mo', fmtMoney(avgIncome), 'last ' + rows.length + ' months', 'good') +
      this.statCard('Average spending / mo', fmtMoney(avgSpend), 'last ' + rows.length + ' months', 'bad') +
      this.statCard('Best savings month', best.label, best.rate + '% saved (' + fmtMoney(best.remaining) + ')', 'good') +
      this.statCard('Tightest month', worst.label, worst.rate + '% saved (' + fmtMoney(worst.remaining) + ')') +
    '</div>' +
    '<div class="grid grid-2" style="margin-top:16px">' +
    '<section class="card"><h2>Month by month</h2>' +
      '<div class="table-wrap"><table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Left</th><th class="num">Saved</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + r.label + '</td><td class="num pos">' + fmtMoney(r.income) + '</td><td class="num neg">' + fmtMoney(r.expense) + '</td><td class="num">' + fmtMoney(r.remaining) + '</td><td class="num">' + r.rate + '%</td></tr>').join('') +
      '<tr class="total-row"><td>Average</td><td class="num">' + fmtMoney(avgIncome) + '</td><td class="num">' + fmtMoney(avgSpend) + '</td><td class="num">' + fmtMoney(Math.round((avgIncome - avgSpend) * 100) / 100) + '</td><td class="num">' + Math.round(((avgIncome - avgSpend) / avgIncome) * 100) + '%</td></tr>' +
      '</tbody></table></div></section>' +
    '<section class="card"><h2>Spending breakdown — ' + Store.monthLabel(ym) + '</h2>' +
      '<p class="sub">Share of ' + fmtMoney(t.expense) + ' spent this month.</p>' +
      cats.map(([c, a]) =>
        '<div class="budget-row"><div class="budget-top"><span>' + esc(c) + '</span><span class="spent">' + fmtMoney(a) + ' &middot; ' + Math.round((a / t.expense) * 100) + '%</span></div>' +
        '<div class="pbar"><i style="width:' + Math.round((a / maxCat) * 100) + '%;background:' + CATEGORIES[c].color + '"></i></div></div>').join('') +
      '</section>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-top:16px">' +
    '<section class="card"><h2>What the numbers say</h2>' +
      '<div class="insight"><span class="ico">$</span><div><b>Biggest single expense</b> this month: ' + (biggest ? esc(biggest.desc) + ' — ' + fmtMoney(-biggest.amount) + ' on ' + fmtDate(biggest.date) : 'none yet') + '.</div></div>' +
      '<div class="insight"><span class="ico">%</span><div><b>' + (cats.length ? esc(cats[0][0]) : '—') + '</b> is the biggest category at ' + (cats.length ? fmtMoney(cats[0][1]) : '$0.00') + ' — ' + (cats.length ? Math.round((cats[0][1] / t.expense) * 100) : 0) + '% of all spending.</div></div>' +
      '<div class="insight"><span class="ico">~</span><div>Average daily spending so far: <b>' + fmtMoney(daily) + ' a day</b>. At this pace the month ends near ' + fmtMoney(Math.round(daily * 30 * 100) / 100) + '.</div></div>' +
      '<div class="insight"><span class="ico">!</span><div><b>Dining Out is over budget</b> (' + fmtMoney(Store.budgetStatus(ym).find(b => b.cat === 'Dining Out').spent) + ' of ' + fmtMoney(Store.data.budgets['Dining Out']) + '). Cooking two more dinners at home this week would bring it back under the line.</div></div>' +
      '</section>' +
    '<section class="card"><h2>' + esc(goal.name) + '</h2>' +
      '<p class="sub">The household safety net: six months of essential spending, saved up month by month.</p>' +
      '<div class="goal-num">' + fmtMoney(goal.saved) + ' <span style="font-size:1rem;color:var(--ink-soft)">of ' + fmtMoney(goal.target) + '</span></div>' +
      '<div class="pbar" style="height:14px"><i style="width:' + Math.min(100, goalPct) + '%"></i></div>' +
      '<p>' + goalPct + '% there — ' + fmtMoney(goal.target - goal.saved) + ' to go. At the current savings rate (' + fmtMoney(t.remaining) + ' a month) the goal is reached in about ' + Math.max(1, Math.ceil((goal.target - goal.saved) / Math.max(1, t.remaining))) + ' months.</p>' +
      '<form id="goalForm" class="btn-row"><label for="goalAmt" style="margin:0">Add to the fund</label>' +
      '<input id="goalAmt" type="number" min="1" step="1" placeholder="100" style="width:110px" required>' +
      '<button class="btn small" type="submit">Add</button></form>' +
      '<p class="sub" style="margin-top:12px">CSV export downloads every transaction from June to November 2026. Reset restores the original demo data.</p></section>' +
    '</div>';
  },
};
