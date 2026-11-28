/* HomeLedger seed data.
   The household is the Rivera family (two adults, one child, one dog) in
   November 2026. November's transactions are listed by hand; June-October
   are built by a fixed-seed generator so every run shows the same figures.
   All money is USD. Nothing here is fetched from a network. */

'use strict';

const CATEGORIES = {
  Housing:       { color: '#1e5b44', kind: 'expense' },
  Groceries:     { color: '#2f6f8f', kind: 'expense' },
  Utilities:     { color: '#7a5c2e', kind: 'expense' },
  Transport:     { color: '#5b7fa6', kind: 'expense' },
  'Dining Out':  { color: '#c96f2e', kind: 'expense' },
  Health:        { color: '#a03d5a', kind: 'expense' },
  Entertainment: { color: '#7d5ba6', kind: 'expense' },
  Shopping:      { color: '#4a7c59', kind: 'expense' },
  Education:     { color: '#2e7d6b', kind: 'expense' },
  Pets:          { color: '#8a6d3b', kind: 'expense' },
  Subscriptions: { color: '#6b7c93', kind: 'expense' },
  Other:         { color: '#8a8a7a', kind: 'expense' },
  Salary:        { color: '#1e5b44', kind: 'income' },
  Freelance:     { color: '#2f6f8f', kind: 'income' },
  Refund:        { color: '#5b7fa6', kind: 'income' },
  'Other income':{ color: '#8a8a7a', kind: 'income' },
};

const EXPENSE_CATS = Object.keys(CATEGORIES).filter(c => CATEGORIES[c].kind === 'expense');
const INCOME_CATS = Object.keys(CATEGORIES).filter(c => CATEGORIES[c].kind === 'income');

/* Monthly budget limits for November 2026. Dining is set tight on purpose:
   the household went slightly over it, which the Budgets page shows. */
const NOV_BUDGETS = {
  Housing: 1700, Groceries: 650, Utilities: 360, Transport: 220,
  'Dining Out': 150, Health: 150, Entertainment: 120, Shopping: 200,
  Education: 100, Pets: 80, Subscriptions: 60, Other: 100,
};

const BILLS = [
  { id: 'rent',       name: 'Rent — Maple Court Apt 4B', amount: 1450,   day: 1,  paid: true  },
  { id: 'gym',        name: 'Gym — CityFit',             amount: 35,     day: 5,  paid: true  },
  { id: 'electric',   name: 'Electric — City Power',     amount: 132.10, day: 12, paid: true  },
  { id: 'internet',   name: 'Internet — FiberOne',       amount: 65,     day: 15, paid: true  },
  { id: 'water',      name: 'Water — City Water',        amount: 48.25,  day: 18, paid: true  },
  { id: 'phone',      name: 'Phone — Tello Mobile',      amount: 85,     day: 20, paid: true  },
  { id: 'insurance',  name: 'Home insurance — HomeGuard', amount: 210,  day: 25, paid: false },
];

const GOAL = { name: 'Emergency fund', target: 10000, saved: 6400 };

/* November 2026, day by day, as the family actually spent it. */
const NOV_TX = [
  ['2026-11-01', 'Salary — Northwind Studio', 'Salary', 4850],
  ['2026-11-01', 'Rent — Maple Court Apt 4B', 'Housing', -1450],
  ['2026-11-02', 'Whole Foods Market', 'Groceries', -132.40],
  ['2026-11-03', 'Shell — fuel', 'Transport', -48.20],
  ['2026-11-04', 'Netflix', 'Subscriptions', -15.49],
  ['2026-11-05', 'Gym — CityFit', 'Health', -35],
  ['2026-11-06', "Trader Joe's", 'Groceries', -96.75],
  ['2026-11-07', 'Dinner — Osteria Bruno', 'Dining Out', -68.50],
  ['2026-11-08', 'Metro monthly pass', 'Transport', -72],
  ['2026-11-09', 'CVS pharmacy', 'Health', -24.60],
  ['2026-11-10', "Amazon — school supplies", 'Shopping', -54.90],
  ['2026-11-11', 'Electric — City Power', 'Utilities', -132.10],
  ['2026-11-12', 'Costco', 'Groceries', -187.30],
  ['2026-11-13', 'Spotify', 'Subscriptions', -11.99],
  ['2026-11-14', 'Freelance — logo design (Maya)', 'Freelance', 620],
  ['2026-11-14', 'Water — City Water', 'Utilities', -48.25],
  ['2026-11-15', 'Internet — FiberOne', 'Utilities', -65],
  ['2026-11-16', 'Lunch — taco truck', 'Dining Out', -18.75],
  ['2026-11-17', 'Petco — dog food', 'Pets', -42.80],
  ['2026-11-18', 'Movie night — AMC', 'Entertainment', -38],
  ['2026-11-19', 'Uber — airport', 'Transport', -22.40],
  ['2026-11-20', 'Phone — Tello Mobile', 'Utilities', -85],
  ['2026-11-21', 'Farmers market', 'Groceries', -54.20],
  ['2026-11-22', 'Barnes & Noble — workbooks', 'Education', -32.40],
  ['2026-11-23', 'Home Depot — light bulbs', 'Shopping', -27.85],
  ['2026-11-24', 'Dinner — Sushi Yama', 'Dining Out', -74.20],
  ['2026-11-25', 'Home insurance — HomeGuard', 'Housing', -210],
  ['2026-11-26', 'Chevron — fuel', 'Transport', -41.60],
  ['2026-11-27', 'Whole Foods — Thanksgiving', 'Groceries', -118.55],
  ['2026-11-28', 'Coffee — Blue Bottle', 'Dining Out', -12.40],
];

/* Deterministic generator for June-October 2026. Same seed, same numbers,
   every load — the trend chart and the reports table always agree. */
function lcg(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rnd2 = (r, lo, hi) => Math.round((lo + r() * (hi - lo)) * 100) / 100;

function pastMonthTx(year, month) {
  const r = lcg(year * 100 + month);
  const ym = year + '-' + String(month).padStart(2, '0');
  const tx = [];
  const push = (day, desc, cat, amt) => tx.push([ym + '-' + String(day).padStart(2, '0'), desc, cat, amt]);
  push(1, 'Salary — Northwind Studio', 'Salary', 4850);
  push(1, 'Rent — Maple Court Apt 4B', 'Housing', -1450);
  push(4, 'Netflix', 'Subscriptions', -15.49);
  push(5, 'Gym — CityFit', 'Health', -35);
  push(8, 'Metro monthly pass', 'Transport', -72);
  push(11, 'Electric — City Power', 'Utilities', -rnd2(r, 108, 148));
  push(13, 'Spotify', 'Subscriptions', -11.99);
  push(14, 'Water — City Water', 'Utilities', -rnd2(r, 41, 56));
  push(15, 'Internet — FiberOne', 'Utilities', -65);
  push(15, 'Freelance — logo design (Maya)', 'Freelance', rnd2(r, 380, 720));
  push(20, 'Phone — Tello Mobile', 'Utilities', -85);
  push(25, 'Home insurance — HomeGuard', 'Housing', -210);
  const groc = ['Whole Foods Market', "Trader Joe's", 'Costco', 'Farmers market', 'Safeway'];
  for (let i = 0; i < 5; i++) push(2 + Math.floor(r() * 26), groc[i], 'Groceries', -rnd2(r, 72, 192));
  const din = ['Dinner — Osteria Bruno', 'Lunch — taco truck', 'Dinner — Sushi Yama', 'Pizza night', 'Coffee — Blue Bottle'];
  for (let i = 0; i < 4; i++) push(3 + Math.floor(r() * 25), din[i], 'Dining Out', -rnd2(r, 12, 78));
  push(6 + Math.floor(r() * 20), 'Shell — fuel', 'Transport', -rnd2(r, 38, 56));
  push(6 + Math.floor(r() * 20), 'Chevron — fuel', 'Transport', -rnd2(r, 38, 56));
  push(9 + Math.floor(r() * 15), 'CVS pharmacy', 'Health', -rnd2(r, 18, 64));
  push(10 + Math.floor(r() * 14), 'Amazon order', 'Shopping', -rnd2(r, 28, 118));
  push(12 + Math.floor(r() * 12), 'Movie night — AMC', 'Entertainment', -rnd2(r, 26, 54));
  push(16 + Math.floor(r() * 10), 'Petco — dog food', 'Pets', -rnd2(r, 34, 52));
  if (r() > 0.4) push(18 + Math.floor(r() * 8), 'Bookstore — workbooks', 'Education', -rnd2(r, 22, 46));
  if (r() > 0.5) push(20 + Math.floor(r() * 7), 'Refund — returned jacket', 'Refund', rnd2(r, 24, 68));
  tx.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return tx;
}

function buildSeed() {
  const tx = [];
  for (let m = 6; m <= 10; m++) tx.push(...pastMonthTx(2026, m));
  tx.push(...NOV_TX);
  return {
    version: 1,
    household: 'The Rivera family',
    transactions: tx.map((t, i) => ({ id: 't' + (i + 1), date: t[0], desc: t[1], cat: t[2], amount: t[3] })),
    budgets: Object.assign({}, NOV_BUDGETS),
    bills: BILLS.map(b => Object.assign({}, b)),
    goal: Object.assign({}, GOAL),
  };
}
