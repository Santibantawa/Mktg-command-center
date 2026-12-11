import { localApi } from './local-api.js?v=mxipq5ye';
import { renderMarkdown as __md } from './markdown.js?v=mxipq5ye';
// Shared UI helpers: API client, escaping, toasts, modal, formatters, SVG charts.
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export async function api(path, opts = {}) { return localApi(path, opts); }

let metaCache = null;
export async function meta() { return (metaCache ??= await api('/meta')); }
export const nameOf = (list, id) => (list.find((x) => x.id === id) || {}).name || id;

export function toast(msg, isErr = false) {
  const t = document.createElement('div'); t.className = `t${isErr ? ' err' : ''}`; t.textContent = msg;
  const box = document.getElementById('toast'); while (box.children.length >= 3) box.firstChild.remove(); box.append(t); setTimeout(() => t.remove(), isErr ? 6000 : 3200);
}
export function modal(html, onMount) {
  const m = document.getElementById('modal'); document.getElementById('modalBody').innerHTML = html; m.classList.remove('hidden');
  const close = () => m.classList.add('hidden');
  m.querySelector('.modal-x').onclick = close; m.onclick = (e) => { if (e.target === m) close(); };
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  onMount?.(document.getElementById('modalBody'), close);
  return close;
}
export const loading = (msg = 'Loading…') => `<div class="loading"><span class="spinner"></span> ${esc(msg)}</div>`;
export const errorBox = (e) => `<div class="error-box"><strong>Something went wrong.</strong> ${esc(e.message || e)} <br><span class="small">Check that the server is running, then retry.</span></div>`;

export const fmt = {
  n: (x) => Math.round(x || 0).toLocaleString('en-US'),
  money: (x, cur = 'USD') => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(x || 0); } catch { return `${cur} ${Math.round(x)}`; } },
  short: (x) => { const a = Math.abs(x); return a >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : a >= 1e4 ? `${(x / 1e3).toFixed(0)}k` : a >= 1e3 ? `${(x / 1e3).toFixed(1)}k` : String(Math.round(x)); },
  pct: (x, d = 1) => `${((x || 0) * 100).toFixed(d)}%`,
  date: (d) => (d ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'),
};

export function download(filename, content) { showExport(filename, content); }
export function showExport(filename, content, html) {
  modal(`<h2>${esc(filename)}</h2><p class="small muted">Downloads are disabled in this hosted demo. Copy the content below, or run the server version for file exports.</p><div class="row mb"><button class="btn primary" id="cpy">Copy to clipboard</button></div>${html ? `<div class="card md mb" style="max-height:50vh;overflow:auto">${html}</div>` : ''}<textarea id="exp" style="min-height:${html ? 160 : 420}px;font-family:ui-monospace,monospace;font-size:12px" readonly>${esc(content)}</textarea>`, (b) => { b.querySelector('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(content); toast('Copied'); } catch { b.querySelector('#exp').select(); toast('Select all and copy (Ctrl/Cmd+C)'); } }; });
}
document.addEventListener('click', async (ev) => {
  const a = ev.target.closest('a[href^="/api/"]'); if (!a) return; ev.preventDefault();
  try { const r = await localApi(a.getAttribute('href').slice(4)); showExport(r.__name || 'export', r.__text, r.__html); } catch (err) { toast(err.message, true); }
});
window.confirm = () => true;
window.prompt = (msg, def) => def;
window.print = () => toast('Printing is disabled in the hosted demo. Use the server version or copy the export.');
export function options(list, selected, placeholder) {
  return (placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : '') + list.map((o) => { const id = typeof o === 'string' ? o : o.id; const nm = typeof o === 'string' ? o : o.name; return `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(nm)}</option>`; }).join('');
}
export function chips(name, list, selected = []) {
  return `<div class="chips" data-chips="${esc(name)}">${list.map((o) => `<span class="chip ${selected.includes(o.id) ? 'on' : ''}" data-id="${esc(o.id)}" role="checkbox" tabindex="0" aria-checked="${selected.includes(o.id)}">${esc(o.name)}</span>`).join('')}</div>`;
}
export function bindChips(root) {
  root.querySelectorAll('.chip').forEach((c) => { const t = () => { c.classList.toggle('on'); c.setAttribute('aria-checked', c.classList.contains('on')); }; c.onclick = t; c.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); t(); } }; });
}
export const chipValues = (root, name) => [...root.querySelectorAll(`[data-chips="${name}"] .chip.on`)].map((c) => c.dataset.id);
export const statusBadge = (s) => { const m = { Approved: 'good', Published: 'good', Done: 'good', Live: 'good', connected: 'good', Complete: 'good', 'In review': 'warn', 'In progress': 'info', configured: 'info', Blocked: 'bad', error: 'bad', mock: 'warn', 'design-only': '' }; return `<span class="badge ${m[s] ?? ''}">${esc(s)}</span>`; };
export const sampleBanner = (txt = 'SAMPLE DATA — synthetic figures for demonstration. Not connected to HubSpot, Bullhorn or Power BI.') => `<div class="banner sample"><strong>⚠</strong><span>${esc(txt)}</span></div>`;

// ---------- charts (SVG, palette validated in dataviz reference) ----------
const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];
function attachTip(container) { const tip = document.createElement('div'); tip.className = 'tip'; tip.style.display = 'none'; container.append(tip); return tip; }

export function lineChart(el, { labels, series, format = fmt.short, height = 220, width }) {
  const W = width || 640, H = height, P = { l: 44, r: 16, t: 10, b: 26 };
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.1;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, labels.length - 1);
  const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);
  el.innerHTML = `${series.length > 1 ? `<div class="legend">${series.map((s, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}
  <div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((s) => s.name).join(', '))} by period">
    ${ticks.map((t) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" stroke="#eaecf0"/><text x="${P.l - 6}" y="${y(t) + 4}" text-anchor="end">${format(t)}</text>`).join('')}
    ${labels.map((l, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`).join('')}
    ${series.map((s, si) => `<polyline fill="none" stroke="${SERIES[si]}" stroke-width="2" stroke-linejoin="round" points="${s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>${s.values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${SERIES[si]}" stroke="#fff" stroke-width="2"/>`).join('')}`).join('')}
    <line class="xh" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" stroke="#98a2b3" stroke-dasharray="3 3" style="display:none"/>
    <rect x="${P.l}" y="0" width="${W - P.l - P.r}" height="${H}" fill="transparent" class="hit"/>
  </svg></div>`;
  const svg = el.querySelector('svg'); const tip = attachTip(el.querySelector('.chart')); const xh = svg.querySelector('.xh');
  svg.querySelector('.hit').addEventListener('mousemove', (e) => {
    const r = svg.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(labels.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (labels.length - 1))));
    xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.style.display = '';
    tip.innerHTML = `<b>${esc(labels[i])}</b><br>${series.map((s) => `${esc(s.name)}: ${esc(format(s.values[i]))}`).join('<br>')}`;
    tip.style.display = ''; tip.style.left = `${(x(i) / W) * 100}%`; tip.style.top = `${(y(Math.max(...series.map((s) => s.values[i]))) / H) * r.height}px`;
  });
  svg.querySelector('.hit').addEventListener('mouseleave', () => { tip.style.display = 'none'; xh.style.display = 'none'; });
}

export function hBarChart(el, { items, format = fmt.short, color = 'var(--series-1)', valueLabel = '' }) {
  const max = Math.max(1e-9, ...items.map((i) => i.value));
  el.innerHTML = `<div class="hbars" role="table" aria-label="${esc(valueLabel)} by category">${items.map((it, i) => `<div class="hb-row" role="row" data-i="${i}"><span class="hb-l" role="cell" title="${esc(it.label)}">${esc(it.label)}</span><span class="hb-t" role="cell"><span class="hb-b" style="width:${Math.max(0.5, (it.value / max) * 100)}%;background:${it.color || color}"></span></span><span class="hb-v" role="cell">${esc(format(it.value))}</span></div>`).join('')}</div>`;
  const tip = attachTip(el); el.style.position = 'relative';
  el.querySelectorAll('.hb-row').forEach((r) => { r.addEventListener('mousemove', (e) => { const it = items[r.dataset.i]; const b = el.getBoundingClientRect(); tip.innerHTML = `<b>${esc(it.label)}</b><br>${esc(valueLabel)}: ${esc(format(it.value))}${it.extra ? `<br>${esc(it.extra)}` : ''}`; tip.style.display = ''; tip.style.left = `${e.clientX - b.left}px`; tip.style.top = `${e.clientY - b.top}px`; }); r.addEventListener('mouseleave', () => (tip.style.display = 'none')); });
}

export function funnelChart(el, stages) {
  const colors = ['var(--seq-1)', 'var(--seq-2)', 'var(--seq-3)', 'var(--seq-4)', 'var(--seq-5)'];
  const max = Math.max(1, stages[0].value);
  el.innerHTML = `<div class="stack">${stages.map((s, i) => `<div><div class="row between small"><span><strong>${esc(s.label)}</strong></span><span>${fmt.n(s.value)}${i ? ` · <span class="muted">${fmt.pct(s.value / (stages[i - 1].value || 1))} from prev.</span>` : ''}</span></div><div style="background:#eef1f5;border-radius:4px;height:14px;margin-top:3px"><div style="width:${Math.max(1, (s.value / max) * 100)}%;height:100%;background:${colors[i % 5]};border-radius:4px" title="${esc(s.label)}: ${fmt.n(s.value)}"></div></div></div>`).join('')}</div>`;
}

export function groupedBars(el, { labels, series, format = fmt.short, height = 220 }) {
  const W = 640, H = height, P = { l: 44, r: 10, t: 10, b: 40 };
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.1;
  const gw = (W - P.l - P.r) / labels.length; const bw = Math.min(26, (gw - 10) / series.length - 2);
  const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  el.innerHTML = `<div class="legend">${series.map((s, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(s.name)}</span>`).join('')}</div><div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Campaign comparison">
    ${[0, 0.5, 1].map((f) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="#eaecf0"/><text x="${P.l - 6}" y="${y(max * f) + 4}" text-anchor="end">${format(max * f)}</text>`).join('')}
    ${labels.map((l, gi) => { const gx = P.l + gi * gw + (gw - series.length * (bw + 2)) / 2; return series.map((s, si) => `<rect class="gb" data-g="${gi}" data-s="${si}" x="${gx + si * (bw + 2)}" y="${y(s.values[gi])}" width="${bw}" height="${Math.max(1, H - P.b - y(s.values[gi]))}" rx="3" fill="${SERIES[si]}"/>`).join('') + `<text x="${P.l + gi * gw + gw / 2}" y="${H - P.b + 14}" text-anchor="middle">${esc(l.length > 16 ? l.slice(0, 15) + '…' : l)}</text>`; }).join('')}
  </svg></div>`;
  const tip = attachTip(el.querySelector('.chart'));
  el.querySelectorAll('.gb').forEach((b) => { b.addEventListener('mousemove', (e) => { const r = el.querySelector('.chart').getBoundingClientRect(); tip.innerHTML = `<b>${esc(labels[b.dataset.g])}</b><br>${esc(series[b.dataset.s].name)}: ${esc(format(series[b.dataset.s].values[b.dataset.g]))}`; tip.style.display = ''; tip.style.left = `${e.clientX - r.left}px`; tip.style.top = `${e.clientY - r.top}px`; }); b.addEventListener('mouseleave', () => (tip.style.display = 'none')); });
}
