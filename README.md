# household-budget-frey

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/testheroku000012-hub/household-budget-frey/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/testheroku000012-hub/household-budget-frey/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

HomeLedger — a household budget site that runs entirely in the browser from static files, with no network requests. A family can track income and spending, keep a budget per category, tick off monthly bills, watch a savings goal grow, and read six months of reports — every figure computed live from its own transactions.

## What it does

- **Dashboard** — income, spending, money left and savings rate for the month; a donut chart of spending by category; a six-month income-vs-spending bar chart; budgets closest to their limit; bills with paid/overdue state; recent transactions.
- **Transactions** — add, edit and delete income and expenses, filter by type, category or search text; monthly totals follow every change.
- **Budgets** — a monthly limit per category with a progress bar, over-budget and near-limit warnings, and an editable limit for every category.
- **Reports** — month-by-month table with savings rates, category breakdown, plain-language insights (biggest expense, daily pace, what is over budget), a savings-goal tracker with contributions, CSV export and demo-data reset.

Data is stored in the browser's local storage, so it survives reloads and never leaves the device. The demo household (the Rivera family, June–November 2026) ships with the site; everything is editable.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no dependencies, no network requests — the site is plain HTML, CSS and JavaScript under `app/`.

## Layout

- `app/index.html` — page shell, navigation and month picker
- `app/style.css` — all styling, desktop and phone layouts
- `app/data.js` — categories, budgets, bills, savings goal and seed transactions
- `app/store.js` — state, localStorage persistence and every calculation
- `app/charts.js` — hand-drawn canvas charts (donut + trend bars)
- `app/views.js` — the four pages: dashboard, transactions, budgets, reports
- `app/app.js` — hash router and the actions the pages call
- `main.ts` — entrypoint: copies `app/` and `screenshots/` to the output and writes `dossier.json`
- `screenshots/` — renders of the site running (see `shots.json`)

## Screenshots

1. Dashboard (desktop) — 2. Transactions (desktop) — 3. Budgets (desktop) — 4. Dashboard (phone, 390×844).

---

<sub>Entered on [make.fun](https://make.fun/?ref=rcae6s1a&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
