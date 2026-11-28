/* HomeLedger store: state, localStorage persistence and every calculation.
   All totals are computed from the transaction list — nothing is hard-coded. */
'use strict';

const LS_KEY = 'homeledger-v1';
const FIRST_MONTH = '2026-06';
const LAST_MONTH = '2026-11'; /* today is 28 Nov 2026 */

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const Store = {
  data: null,
  month: LAST_MONTH,

  load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.version === 1 && Array.isArray(d.transactions)) { this.data = d; return; }
      }
    } catch (e) { /* corrupted storage: reseed below */ }
    this.data = buildSeed();
    this.save();
  },

  save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.data)); } catch (e) { /* storage full/blocked: keep in-memory */ }
  },

  reset() {
    this.data = buildSeed();
    this.month = LAST_MONTH;
    this.save();
  },

  /* ---- months ---- */
  monthLabel(ym) {
    const [y, m] = ym.split('-').map(Number);
    return MONTH_NAMES[m - 1] + ' ' + y;
  },
  monthShort(ym) {
    const [y, m] = ym.split('-').map(Number);
    return MONTH_NAMES[m - 1].slice(0, 3) + ' ' + String(y).slice(2);
  },
  monthsUpTo(ym) {
    const out = [];
    let cur = FIRST_MONTH;
    while (cur <= ym) {
      out.push(cur);
      const [y, m] = cur.split('-').map(Number);
      cur = m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0');
    }
    return out;
  },
  stepMonth(dir) {
    const [y, m] = this.month.split('-').map(Number);
    let nm = dir > 0 ? m + 1 : m - 1;
    let ny = y;
    if (nm === 13) { nm = 1; ny++; }
    if (nm === 0) { nm = 12; ny--; }
    const next = ny + '-' + String(nm).padStart(2, '0');
    if (next >= FIRST_MONTH && next <= LAST_MONTH) this.month = next;
  },

  /* ---- queries ---- */
  txForMonth(ym) {
    return this.data.transactions
      .filter(t => t.date.slice(0, 7) === ym)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  },
  totals(ym) {
    let income = 0, expense = 0;
    for (const t of this.data.transactions) {
      if (t.date.slice(0, 7) !== ym) continue;
      if (t.amount > 0) income += t.amount; else expense += -t.amount;
    }
    income = Math.round(income * 100) / 100;
    expense = Math.round(expense * 100) / 100;
    return { income, expense, remaining: Math.round((income - expense) * 100) / 100 };
  },
  byCategory(ym, kind) {
    const sums = {};
    for (const t of this.data.transactions) {
      if (t.date.slice(0, 7) !== ym) continue;
      if (CATEGORIES[t.cat].kind !== kind) continue;
      sums[t.cat] = Math.round(((sums[t.cat] || 0) + Math.abs(t.amount)) * 100) / 100;
    }
    return Object.entries(sums).sort((a, b) => b[1] - a[1]);
  },
  budgetStatus(ym) {
    const spent = {};
    for (const t of this.data.transactions) {
      if (t.date.slice(0, 7) !== ym || t.amount >= 0) continue;
      spent[t.cat] = Math.round(((spent[t.cat] || 0) + -t.amount) * 100) / 100;
    }
    return EXPENSE_CATS.map(cat => {
      const limit = this.data.budgets[cat] || 0;
      const s = spent[cat] || 0;
      return { cat, limit, spent: s, left: Math.round((limit - s) * 100) / 100,
        pct: limit > 0 ? Math.round((s / limit) * 100) : 0 };
    }).sort((a, b) => b.spent - a.spent);
  },

  /* ---- mutations ---- */
  addTx(tx) {
    const id = 't' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    this.data.transactions.push({ id, date: tx.date, desc: tx.desc.trim(), cat: tx.cat,
      amount: tx.kind === 'income' ? Math.abs(tx.amount) : -Math.abs(tx.amount) });
    this.save();
    return id;
  },
  updateTx(id, tx) {
    const t = this.data.transactions.find(x => x.id === id);
    if (!t) return false;
    t.date = tx.date; t.desc = tx.desc.trim(); t.cat = tx.cat;
    t.amount = tx.kind === 'income' ? Math.abs(tx.amount) : -Math.abs(tx.amount);
    this.save();
    return true;
  },
  deleteTx(id) {
    const i = this.data.transactions.findIndex(x => x.id === id);
    if (i < 0) return false;
    this.data.transactions.splice(i, 1);
    this.save();
    return true;
  },
  setBudget(cat, limit) {
    this.data.budgets[cat] = Math.max(0, Math.round(limit * 100) / 100);
    this.save();
  },
  toggleBill(id) {
    const b = this.data.bills.find(x => x.id === id);
    if (!b) return;
    b.paid = !b.paid;
    this.save();
  },
  addToGoal(amount) {
    this.data.goal.saved = Math.round((this.data.goal.saved + amount) * 100) / 100;
    this.save();
  },

  /* ---- export ---- */
  toCSV() {
    const rows = [['Date', 'Description', 'Category', 'Type', 'Amount (USD)']];
    const all = this.data.transactions.slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    for (const t of all) {
      const q = s => '"' + String(s).replace(/"/g, '""') + '"';
      rows.push([t.date, q(t.desc), t.cat, t.amount > 0 ? 'Income' : 'Expense',
        Math.abs(t.amount).toFixed(2)]);
    }
    return rows.map(r => r.join(',')).join('\n');
  },
};

/* ---- formatting helpers (shared by the views) ---- */
const fmtMoney = n => '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtSigned = n => (n < 0 ? '−' : '+') + fmtMoney(n);
const fmtDate = d => {
  const [y, m, day] = d.split('-').map(Number);
  return MONTH_NAMES[m - 1].slice(0, 3) + ' ' + day + ', ' + y;
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pctClass = p => (p >= 100 ? 'over' : p >= 85 ? 'warn' : '');
