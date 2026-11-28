/* HomeLedger charts: hand-drawn canvas, no library, no network. */
'use strict';

const Charts = {
  /* Fit the canvas to its CSS size at device pixel ratio so lines stay sharp. */
  setup(canvas, cssW, cssH) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  },

  /* Donut of spending by category. `rows` is [[category, amount], ...]. */
  donut(canvas, rows) {
    const W = 220, H = 220;
    const ctx = this.setup(canvas, W, H);
    const total = rows.reduce((s, r) => s + r[1], 0);
    const cx = W / 2, cy = H / 2, R = 96, r = 58;
    ctx.clearRect(0, 0, W, H);
    if (!total) {
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fillStyle = '#e5ddc8'; ctx.fill('evenodd');
      ctx.fillStyle = '#5c6b63'; ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('No spending', cx, cy + 4);
      return;
    }
    let a = -Math.PI / 2;
    for (const [cat, amt] of rows) {
      const sweep = (amt / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, a, a + sweep);
      ctx.arc(cx, cy, r, a + sweep, a, true);
      ctx.closePath();
      ctx.fillStyle = CATEGORIES[cat].color;
      ctx.fill();
      a += sweep;
    }
    ctx.fillStyle = '#22302a'; ctx.textAlign = 'center';
    ctx.font = '700 12px sans-serif';
    ctx.fillText('SPENT', cx, cy - 8);
    ctx.font = '800 19px sans-serif';
    ctx.fillText(fmtMoney(total), cx, cy + 14);
    ctx.font = '600 11px sans-serif'; ctx.fillStyle = '#5c6b63';
    ctx.fillText('this month', cx, cy + 32);
  },

  /* Vertical bars: one per month, income (green) behind expense (amber).
     `months` is [{label, income, expense}]. */
  trend(canvas, months) {
    const W = 560, H = 240;
    const ctx = this.setup(canvas, W, H);
    ctx.clearRect(0, 0, W, H);
    const max = Math.max(...months.map(m => Math.max(m.income, m.expense)), 1);
    const padL = 52, padB = 28, padT = 14;
    const plotW = W - padL - 8, plotH = H - padT - padB;
    const slot = plotW / months.length;
    const barW = Math.min(26, slot * 0.32);
    /* gridlines + y labels */
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#5c6b63'; ctx.textAlign = 'right';
    ctx.strokeStyle = '#e3dcc9'; ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const v = (max / 4) * g;
      const y = padT + plotH - (v / max) * plotH;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - 8, y); ctx.stroke();
      ctx.fillText('$' + Math.round(v).toLocaleString('en-US'), padL - 6, y + 4);
    }
    /* bars */
    ctx.textAlign = 'center';
    months.forEach((m, i) => {
      const x = padL + slot * i + slot / 2;
      const ih = (m.income / max) * plotH;
      const eh = (m.expense / max) * plotH;
      ctx.fillStyle = '#1e5b44';
      ctx.fillRect(x - barW - 3, padT + plotH - ih, barW, ih);
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(x + 3, padT + plotH - eh, barW, eh);
      ctx.fillStyle = '#22302a'; ctx.font = '600 11px sans-serif';
      ctx.fillText(m.label, x, H - 8);
    });
    /* legend */
    ctx.textAlign = 'left'; ctx.font = '600 12px sans-serif';
    ctx.fillStyle = '#1e5b44'; ctx.fillRect(padL, 2, 10, 10);
    ctx.fillStyle = '#22302a'; ctx.fillText('Income', padL + 15, 11);
    ctx.fillStyle = '#e8a33d'; ctx.fillRect(padL + 78, 2, 10, 10);
    ctx.fillStyle = '#22302a'; ctx.fillText('Spending', padL + 93, 11);
  },
};
