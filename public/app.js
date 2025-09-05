// Minimal, local-only. Refresh every 2 minutes.
const API = '';
const REFRESH_MS = 120000;

const els = {
  asset: document.getElementById('asset'),
  currency: document.getElementById('currency'),
  days: document.getElementById('days'),
  chart: document.getElementById('chart'),
  spot: document.getElementById('spot'),
  last: document.getElementById('last-update')
};

const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const fmt0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function tsToLabel(ts, days) {
  const d = new Date(ts);
  if (days <= 1) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (days <= 7) return d.toLocaleString([], { month: '2-digit', day: '2-digit', hour: '2-digit' });
  return d.toLocaleDateString();
}

function scaleCanvas(canvas) {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const rect = canvas.getBoundingClientRect();
  // Utiliser la hauteur CSS réelle (rect.height), pas canvas.height (bitmap)
  const cssW = rect.width;
  // Si aucune hauteur CSS n’est définie, on prend l’attribut height (ex: 220)
  const cssH = rect.height || canvas.clientHeight || canvas.height;

  // Ajuster le bitmap une seule fois par draw
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function drawLineChart(canvas, labels, values, currency) {
  const ctx = scaleCanvas(canvas);
  const w = canvas.getBoundingClientRect().width;
  const h = canvas.height / (window.devicePixelRatio || 1);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 12, t: 10, b: 26 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = (max - min) || 1;

  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (plotH * i) / 4;
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
  }
  ctx.stroke();

  // Y ticks
  ctx.fillStyle = '#9aa0aa';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const val = max - (range * i) / 4;
    const y = pad.t + (plotH * i) / 4;
    const sym = currency === 'eur' ? '€' : '$';
    ctx.fillText(sym + fmt0.format(val), pad.l - 6, y);
  }

  // Line
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = pad.l + (plotW * i) / (values.length - 1);
    const y = pad.t + plotH * (1 - (v - min) / range);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#4c8bf5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fill under
  const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  grad.addColorStop(0, 'rgba(76,139,245,0.25)');
  grad.addColorStop(1, 'rgba(76,139,245,0.02)');
  ctx.lineTo(pad.l + plotW, pad.t + plotH);
  ctx.lineTo(pad.l, pad.t + plotH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // X ticks
  ctx.fillStyle = '#9aa0aa';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const step = Math.max(1, Math.ceil(labels.length / 8));
  for (let i = 0; i < labels.length; i += step) {
    const x = pad.l + (plotW * i) / (labels.length - 1);
    ctx.fillText(labels[i], x, pad.t + plotH + 6);
  }
}

async function fetchJSON(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

async function refresh() {
  const id = els.asset.value;
  const vs = els.currency.value;
  const days = parseInt(els.days.value, 10);

  // History
  const hist = await fetchJSON(`${API}/v1/price/history?id=${encodeURIComponent(id)}&vs=${encodeURIComponent(vs)}&days=${days}`);
  const labels = hist.prices.map(p => tsToLabel(p[0], days));
  const values = hist.prices.map(p => p[1]);
  drawLineChart(els.chart, labels, values, vs);

  // Spot
  const spot = await fetchJSON(`${API}/v1/price?id=${encodeURIComponent(id)}&vs=${encodeURIComponent(vs)}`);
  const price = spot[id]?.[vs];
  const sym = vs === 'eur' ? '€' : '$';
  els.spot.textContent = price ? `${id} = ${sym}${fmt.format(price)}` : '—';

  els.last.textContent = new Date().toLocaleString();
}

let timer;
async function loop() {
  try { await refresh(); } catch (e) { console.error('refresh error', e); }
  timer = setTimeout(loop, REFRESH_MS);
}

// UI changes trigger immediate refresh
[els.asset, els.currency, els.days].forEach(el => el.addEventListener('change', () => { clearTimeout(timer); loop(); }));

loop();