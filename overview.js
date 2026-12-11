// Overview dashboard: welcome, KPI cards with period-over-period change,
// performance, pipeline mix, insight, market insights, upcoming, actions, tools.
// Every figure comes from the analytics engine (sample or your logged results).
import { api, esc, fmt, lineChart, meta, nameOf, modal, toast } from '../ui.js?v=mxipq5ye';
import { renderMarkdown } from '../markdown.js?v=mxipq5ye';
import { mediaThumb, hydrateThumbs, bulb, targetArt, ICON } from '../illustrations.js?v=mxipq5ye';

const RANGES = [['3', 'Last 3 months'], ['6', 'Last 6 months'], ['12', 'Last 12 months'], ['all', 'All time']];
export const profile = () => { try { return JSON.parse(localStorage.getItem('mcc_profile') || '{}'); } catch { return {}; } };

export async function render(el) {
  const range = localStorage.getItem('mcc_ov_range') || '3';
  const region = localStorage.getItem('mcc_ov_region') || '';
  const [d, m, all, trends] = await Promise.all([api('/overview'), meta(), api('/analytics/summary'), api('/research/trends')]);
  const months = all.dimensions.months; const live = all.dataSource === 'live';
  const n = range === 'all' ? months.length : Number(range);
  const cur = months.slice(-n); const prev = range === 'all' ? [] : months.slice(-2 * n, -n);
  const q = (ms) => `/analytics/summary?${new URLSearchParams({ ...(region ? { region } : {}), ...(ms.length ? { from: ms[0], to: ms[ms.length - 1] } : {}) })}`;
  const [s, p, ins] = await Promise.all([api(q(cur)), prev.length ? api(q(prev)) : null, api('/analytics/ask', { method: 'POST', body: { question: 'Which campaign performed best?', filters: { region, ...(cur.length ? { from: cur[0], to: cur[cur.length - 1] } : {}) } } })]);
  const t = s.totals; const pt = p?.totals; const empty = s.empty;
  const me = profile();
  const hour = new Date().getHours(); const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  el.innerHTML = `
  ${live ? '' : `<div class="banner sample"><strong>⚠</strong><span>You're looking at <b>sample data</b> (demo campaigns, fictional contacts and synthetic figures).</span><a class="pill-btn" href="#/settings/workspace" style="margin-left:auto">Start fresh <span class="arr">→</span></a></div>`}
  <section class="hero hero-dash">
    <div class="welcome">
      <div><h2 class="welcome-h">${greet}${me.name ? `, <em>${esc(me.name.split(' ')[0])}</em>` : ''}!</h2>
        <p>Turn insights into impact. Plan smarter, market better, grow faster.${me.name ? '' : ' <a href="#" id="setName">Add your name</a>'}</p></div>
      <div class="row"><select id="ovRange" aria-label="Period">${RANGES.map(([v, l]) => `<option value="${v}" ${v === range ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select id="ovRegion" aria-label="Region"><option value="">Global</option>${all.dimensions.regions.map((r) => `<option ${r === region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
    </div>
    <div class="hero-tiles">
      ${heroTile('Active campaigns', d.activeCampaigns.length, 'In planning or in market')}
      ${heroTile(live ? 'Leads (logged)' : 'Leads', fmt.n(t.leads), `${fmt.n(t.mqls)} MQLs · ${fmt.n(t.sqls)} SQLs`)}
      ${heroTile('Sourced pipeline', '$' + fmt.short(t.sourcedPipeline), `Influenced $${fmt.short(t.influencedPipeline)}`)}
      ${heroTile('Campaign ROI', fmt.pct(t.roi, 0), `CPL ${fmt.money(t.cpl)}`)}
    </div>
  </section>
  <div class="band">
    <div class="band-card"><span>Need to reach the right buyers?</span><a class="pill-btn" href="#/planner">Plan a campaign <span class="arr">→</span></a></div>
    <div class="band-card"><span>Ready to nurture your contacts?</span><a class="pill-btn" href="#/emails">Build an email <span class="arr">→</span></a></div>
    <div class="band-card"><span>Who is ready for sales?</span><a class="pill-btn" href="#/contacts">View MQLs <span class="arr">→</span></a></div>
  </div>
  <h2 class="sec-title">How marketing is performing</h2>
  <div class="ov-row r1">
    <div class="card"><div class="card-h"><h3>Campaign performance</h3>${srcBadge(live)}</div><div id="ovLine"></div></div>
    <div class="card"><div class="card-h"><h3>Pipeline by service line</h3>${srcBadge(live)}</div><div id="ovDonut"></div></div>
    <div class="card insight"><div class="row between" style="align-items:flex-start"><div><span class="eyebrow">✦ Insight</span><div class="md insight-t">${renderMarkdown(empty ? (live ? 'Log your first campaign results and the strongest performer, biggest drop-off and optimisation flags will appear here.' : 'No data for this period.') : ins.answer)}</div></div><div class="bulb">${bulb}</div></div>
      <a class="btn primary" href="${empty && live ? '#/analytics/log' : '#/analytics'}">${empty && live ? 'Log results' : 'View analysis'} →</a>
      <p class="small muted mt-s">Rule-based analysis of ${live ? 'your logged results' : 'sample data'}; method shown in Revenue Analytics.</p></div>
  </div>

  <div class="ov-row">
    <div class="card"><div class="card-h"><h3>Latest market insights</h3><a class="link-arrow" href="#/research">View all →</a></div>
      <ul class="ins-list">${d.alerts.slice(0, 4).map((r) => `<li>${mediaThumb(r, 56)}<div><span class="tag ${tagOf(r).c}">${tagOf(r).t}</span><a class="item-title" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a><div class="small muted">Source: ${esc(r.source)} · ${r.date ? esc(r.date) : 'date unconfirmed'}</div></div></li>`).join('')}</ul></div>
    <div class="card"><div class="card-h"><h3>Upcoming campaigns & milestones</h3><a class="link-arrow" href="#/projects">View calendar →</a></div>${upcoming(d, m)}</div>
    <div class="card"><div class="card-h"><h3>Recommended actions</h3><a class="link-arrow" href="#/analytics">View all →</a></div>
      <ul class="act-list">${d.actions.slice(0, 4).map((a) => `<li><a href="${esc(a.link)}"><span class="ok">${ICON.ok}</span><span><span class="small muted">${esc(a.type)}</span><br>${esc(short(a.text, 95))}</span><span class="chev">›</span></a></li>`).join('')}</ul></div>
  </div>

  <div class="ov-row">
    <div class="card"><div class="card-h"><h3>Market intelligence hub</h3></div>
      <div class="tabs" id="tTabs"><button class="tab on" data-s="buzzing">What's buzzing</button><button class="tab" data-s="losing">What's losing momentum</button></div>
      <ul class="trend-list" id="tList"></ul><a class="link-arrow" href="#/research/trends">Explore more →</a></div>
    <div class="card promo"><div><h3>Campaign planner</h3><p>Generate a complete 25-section campaign strategy in minutes, ready to edit, approve and hand to your team.</p><a class="btn primary" href="#/planner">Plan a campaign →</a></div><div class="promo-art">${targetArt}</div></div>
    <div class="card"><div class="card-h"><h3>Quick tools</h3></div><div class="tools">
      ${[['pen', 'Create content', '#/content'], ['search', 'Research market', '#/research'], ['flow', 'Build automation', '#/automation'], ['mail', 'Build an email', '#/emails'], ['contacts', 'Contacts', '#/contacts'], ['report', 'View reports', '#/analytics']].map(([i, l, h]) => `<a class="tool" href="${h}">${ICON[i]}<span>${l}</span></a>`).join('')}</div></div>
  </div>`;

  // charts
  if (empty || !s.byMonth.length) el.querySelector('#ovLine').innerHTML = `<div class="empty">${live ? 'No results logged yet.<br><a class="btn sm primary mt" href="#/analytics/log">Log campaign results</a>' : 'No data for this period.'}</div>`;
  else lineChart(el.querySelector('#ovLine'), { width: Math.max(320, el.querySelector('#ovLine').clientWidth), height: 300, labels: s.byMonth.map((x) => x.month.slice(5) + '/' + x.month.slice(2, 4)), series: [{ name: 'Leads', values: s.byMonth.map((x) => x.leads) }, { name: 'MQLs', values: s.byMonth.map((x) => x.mqls) }, { name: 'SQLs', values: s.byMonth.map((x) => x.sqls) }] });
  donut(el.querySelector('#ovDonut'), s.byServiceLine.filter((x) => x.sourcedPipeline > 0).sort((a, b) => b.sourcedPipeline - a.sourcedPipeline), live);

  const drawTrends = (st) => { el.querySelector('#tList').innerHTML = trends.filter((x) => x.status === st).slice(0, 4).map((x) => `<li><span class="fl ${st}">${st === 'buzzing' ? '▲' : '▼'}</span><span>${esc(x.title)}</span><span class="badge" title="Sources in the research library">${x.evidence.length} source${x.evidence.length === 1 ? '' : 's'}</span></li>`).join(''); };
  el.querySelectorAll('#tTabs .tab').forEach((b) => (b.onclick = () => { el.querySelectorAll('#tTabs .tab').forEach((x) => x.classList.toggle('on', x === b)); drawTrends(b.dataset.s); }));
  drawTrends('buzzing');
  hydrateThumbs(el);
  el.querySelector('#ovRange').onchange = (e) => { localStorage.setItem('mcc_ov_range', e.target.value); render(el); };
  el.querySelector('#ovRegion').onchange = (e) => { localStorage.setItem('mcc_ov_region', e.target.value); render(el); };
  el.querySelector('#setName')?.addEventListener('click', (e) => { e.preventDefault(); editProfile(() => render(el)); });
}

export function editProfile(done) {
  const me = profile();
  modal(`<h2>Your profile</h2><p class="small muted">Saved in this browser only. Used for the welcome message and your avatar.</p>
  <div class="field"><label>Name</label><input id="pn" value="${esc(me.name || '')}" placeholder="e.g. Priya Sharma"></div>
  <div class="field"><label>Role</label><input id="pr" value="${esc(me.role || '')}" placeholder="e.g. Marketing Lead"></div><button class="btn primary" id="ok">Save</button>`, (mm, close) => {
    mm.querySelector('#ok').onclick = () => { localStorage.setItem('mcc_profile', JSON.stringify({ name: mm.querySelector('#pn').value.trim().slice(0, 60), role: mm.querySelector('#pr').value.trim().slice(0, 60) })); close(); toast('Profile saved'); window.dispatchEvent(new Event('profilechange')); done?.(); };
  });
}

const srcBadge = (live) => (live ? '<span class="badge good">Your data</span>' : '<span class="badge warn">Sample data</span>');
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
function delta(c, p) {
  if (p === undefined || p === null) return '';
  if (!p) return c ? '<span class="dl up">new this period</span>' : '';
  const v = (c - p) / p; const up = v >= 0;
  return `<span class="dl ${up ? 'up' : 'down'}">${up ? '↑' : '↓'} ${Math.abs(v * 100).toFixed(0)}%</span> <span class="muted">vs previous period</span>`;
}
function pts(c, p) { const v = (c - p) * 100; return `<span class="dl ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '↑' : '↓'} ${Math.abs(v).toFixed(0)} pts</span> <span class="muted">vs previous</span>`; }
function kpi(icon, label, value, d, empty) {
  return `<div class="hero-tile kpi"><span class="kpi-ic">${ICON[icon]}</span><div><div class="k">${label}</div><div class="v">${empty ? '0' : value}</div><div class="s">${empty ? '<span class="muted">—</span>' : d || '&nbsp;'}</div></div></div>`;
}
function tagOf(r) {
  if (r.topic === 'Competitor Activity') return { t: 'Watch', c: 'watch' };
  if (r.claim_type === 'forecast') return { t: 'Outlook', c: 'opp' };
  if (/rising|up|accelerat/i.test(r.momentum || '')) return { t: 'Trending', c: 'trnd' };
  return { t: r.topic, c: '' };
}
function upcoming(d, m) {
  const today = new Date().toISOString().slice(0, 10);
  const items = [
    ...d.activeCampaigns.filter((c) => c.start && c.start >= today).map((c) => ({ date: c.start, title: c.name, sub: `Campaign launch · ${nameOf(m.catalog.objectives, c.objective)}`, link: `#/planner/${c.id}` })),
    ...d.upcoming.map((u) => ({ date: u.due, title: u.title, sub: u.project, link: `#/projects/${u.projectId}` })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  if (!items.length) return `<div class="empty">Nothing scheduled.<br><a class="btn sm primary mt" href="#/planner">Plan a campaign</a></div>`;
  return `<ul class="up-list">${items.map((i) => { const dt = new Date(i.date + 'T00:00:00'); return `<li><a href="${esc(i.link)}"><span class="dbadge"><small>${dt.toLocaleString('en-US', { month: 'short' }).toUpperCase()}</small><b>${String(dt.getDate()).padStart(2, '0')}</b></span><span><span class="item-title">${esc(short(i.title, 60))}</span><br><span class="small muted">${esc(short(i.sub, 60))}</span></span></a></li>`; }).join('')}</ul>`;
}
function donut(box, items, live) {
  const total = items.reduce((a, x) => a + x.sourcedPipeline, 0);
  if (!total) { box.innerHTML = `<div class="empty">${live ? 'Pipeline by service line appears once you log results for planned campaigns.' : 'No pipeline in this period.'}</div>`; return; }
  const cols = ['var(--series-1)', 'var(--series-3)', 'var(--series-2)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)'];
  const top = items.slice(0, 5); const rest = items.slice(5).reduce((a, x) => a + x.sourcedPipeline, 0);
  const segs = [...top.map((x) => ({ k: x.key, v: x.sourcedPipeline })), ...(rest ? [{ k: 'Other', v: rest }] : [])];
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcs = segs.map((x, i) => { const len = (x.v / total) * C; const a = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${cols[i % cols.length]}" stroke-width="20" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${esc(x.k)}: $${fmt.short(x.v)}</title></circle>`; off += len; return a; }).join('');
  const lead = segs[0];
  box.innerHTML = `<div class="donut"><svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="Pipeline share by service line">${arcs}<text x="70" y="68" text-anchor="middle" class="dn-v">${Math.round((lead.v / total) * 100)}%</text><text x="70" y="86" text-anchor="middle" class="dn-l">${esc(short(lead.k, 13))}</text></svg>
  <ul class="dn-legend">${segs.map((x, i) => `<li><i style="background:${cols[i % cols.length]}"></i><span>${esc(x.k)}</span><b>${Math.round((x.v / total) * 100)}%</b></li>`).join('')}</ul></div>`;
}

function heroTile(k, v, sub) { return `<div class="hero-tile"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><div class="s">${esc(sub)}</div></div>`; }
