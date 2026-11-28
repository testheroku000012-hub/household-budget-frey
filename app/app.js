/* HomeLedger app: hash router + the actions the pages call. */
'use strict';

const App = {
  route: 'dashboard',
  ui: { type: 'all', cat: 'all', q: '', editing: null },

  init() {
    Store.load();
    document.getElementById('monthPrev').addEventListener('click', () => { Store.stepMonth(-1); this.render(); });
    document.getElementById('monthNext').addEventListener('click', () => { Store.stepMonth(1); this.render(); });
    window.addEventListener('hashchange', () => this.render());
    this.render();
  },

  parseHash() {
    const h = (location.hash || '#/').replace(/^#\/?/, '');
    return ['dashboard', 'transactions', 'budgets', 'reports'].includes(h) ? h : 'dashboard';
  },

  render() {
    this.route = this.parseHash();
    const view = document.getElementById('view');
    if (this.route === 'transactions') view.innerHTML = Views.transactions(this.ui);
    else if (this.route === 'budgets') view.innerHTML = Views.budgets();
    else if (this.route === 'reports') view.innerHTML = Views.reports();
    else view.innerHTML = Views.dashboard();

    document.querySelectorAll('[data-nav]').forEach(a =>
      a.classList.toggle('active', a.dataset.nav === this.route));

    document.getElementById('monthLabel').textContent = Store.monthLabel(Store.month);
    document.getElementById('monthPrev').disabled = Store.month <= FIRST_MONTH;
    document.getElementById('monthNext').disabled = Store.month >= LAST_MONTH;

    if (this.route === 'dashboard') {
      const donut = document.getElementById('donut');
      if (donut) Charts.donut(donut, Store.byCategory(Store.month, 'expense'));
      const trend = document.getElementById('trend');
      if (trend) Charts.trend(trend, Store.monthsUpTo(Store.month).map(m => {
        const t = Store.totals(m);
        return { label: Store.monthShort(m), income: t.income, expense: t.expense };
      }));
    }
    const txForm = document.getElementById('txForm');
    if (txForm) txForm.addEventListener('submit', e => { e.preventDefault(); this.submitTx(); });
    const goalForm = document.getElementById('goalForm');
    if (goalForm) goalForm.addEventListener('submit', e => {
      e.preventDefault();
      const amt = parseFloat(document.getElementById('goalAmt').value);
      if (amt > 0) { Store.addToGoal(amt); this.render(); }
    });
  },

  /* ---- transactions ---- */
  submitTx() {
    const date = document.getElementById('fDate').value;
    const amount = parseFloat(document.getElementById('fAmount').value);
    const desc = document.getElementById('fDesc').value;
    const cat = document.getElementById('fCat').value;
    const kind = document.querySelector('input[name="fKind"]:checked').value;
    if (!date || !(amount > 0) || !desc.trim()) return;
    const tx = { date, amount, desc, cat, kind };
    if (this.ui.editing) Store.updateTx(this.ui.editing, tx);
    else Store.addTx(tx);
    this.ui.editing = null;
    this.render();
    const body = document.getElementById('txBody');
    if (body) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  editTx(id) {
    this.ui.editing = id;
    this.render();
    const f = document.getElementById('fDesc');
    if (f) { f.focus(); f.select(); }
  },
  cancelEdit() { this.ui.editing = null; this.render(); },
  deleteTx(id) {
    const t = Store.data.transactions.find(x => x.id === id);
    if (!t) return;
    if (window.confirm('Delete "' + t.desc + '" (' + fmtMoney(Math.abs(t.amount)) + ')?')) {
      Store.deleteTx(id);
      if (this.ui.editing === id) this.ui.editing = null;
      this.render();
    }
  },
  setFilter(key, value) {
    this.ui[key] = value;
    if (key === 'q') { /* live search: filter rows without losing focus */
      const rows = document.querySelectorAll('#txBody tr');
      const q = value.trim().toLowerCase();
      rows.forEach(tr => { tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? '' : 'none'; });
      return;
    }
    this.render();
  },
  clearFilters() {
    this.ui.type = 'all'; this.ui.cat = 'all'; this.ui.q = '';
    this.render();
  },

  /* ---- bills & budgets ---- */
  toggleBill(id) { Store.toggleBill(id); this.render(); },
  saveBudget(cat) {
    const input = document.getElementById('budget-' + cat);
    if (!input) return;
    const v = parseFloat(input.value);
    if (!isNaN(v) && v >= 0) { Store.setBudget(cat, v); this.render(); }
  },

  /* ---- reports ---- */
  exportCSV() {
    const blob = new Blob([Store.toCSV()], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'homeledger-transactions.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  resetData() {
    if (window.confirm('Reset all data back to the original demo household? Your changes will be lost.')) {
      Store.reset();
      this.ui = { type: 'all', cat: 'all', q: '', editing: null };
      this.render();
    }
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
