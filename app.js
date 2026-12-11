import { api, esc, errorBox, loading } from './ui.js?v=mxipq5ye';

const hub = async (mode) => { const m = await import('./views/hub.js?v=mxipq5ye'); return { render: (v, p) => m.render(v, p, mode) }; };
const ROUTES = {
  overview: ['Overview', () => import('./views/overview.js?v=mxipq5ye')],
  research: ['Market Intelligence', () => import('./views/research.js?v=mxipq5ye')],
  planner: ['Campaign Planner', () => import('./views/planner.js?v=mxipq5ye')],
  content: ['Content Studio', () => import('./views/content.js?v=mxipq5ye')],
  abm: ['ABM Intelligence', () => import('./views/abm.js?v=mxipq5ye')],
  automation: ['Automation Builder', () => import('./views/automation.js?v=mxipq5ye')],
  projects: ['Project Manager', () => import('./views/projects.js?v=mxipq5ye')],
  analytics: ['Revenue Analytics', () => import('./views/analytics.js?v=mxipq5ye')],
  innovation: ['Innovation Lab', () => import('./views/innovation.js?v=mxipq5ye')],
  contacts: ['Contacts', () => hub('contacts')],
  lists: ['Lists', () => hub('lists')],
  scoring: ['Lead Scoring', () => hub('scoring')],
  deals: ['Deals Pipeline', () => hub('deals')],
  emails: ['Marketing Email', () => hub('emails')],
  forms: ['Forms', () => hub('forms')],
  settings: ['Settings', () => import('./views/settings.js?v=mxipq5ye')],
};

async function route() {
  const [name = 'overview', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const r = ROUTES[name] || ROUTES.overview;
  document.getElementById('pageTitle').textContent = r[0];
  document.title = `${r[0]} · Marketing Command Center`;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === (ROUTES[name] ? name : 'overview')));
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('modal').classList.add('hidden');
  const view = document.getElementById('view');
  view.innerHTML = loading();
  try { const mod = await r[1](); await mod.render(view, params.map(decodeURIComponent)); }
  catch (e) { console.error(e); view.innerHTML = errorBox(e); }
  view.focus({ preventScroll: true });
}

async function modeBadge() {
  try {
    const m = await api('/meta');
    const ws = m.workspace === 'live' ? '<div class="small" style="margin-bottom:6px;color:#a5b4fc">● Live workspace (your data)</div>' : '<div class="small" style="margin-bottom:6px"><a href="#/settings/workspace" style="color:#f5c26b">● Sample data — start fresh</a></div>';
    document.getElementById('modeBadge').innerHTML = ws + (m.ai.enabled
      ? `<span class="badge good">AI mode</span><div class="small" style="margin-top:4px">${esc(m.ai.provider)} · ${esc(m.ai.model)}</div>`
      : `<span class="badge warn">Demo / template mode</span><div class="small" style="margin-top:6px;color:#a5b4fc">No AI key on server. Outputs are rule-based. <a href="#/settings" style="color:#a5b4fc">Activate AI</a></div>`);
  } catch { document.getElementById('modeBadge').innerHTML = '<span class="badge bad">Server offline</span>'; }
}

import('./illustrations.js?v=mxipq5ye').then(({ ICON }) => { document.getElementById('bell').innerHTML = ICON.bell + '<span class="bdot" id="bdot" hidden></span>'; notifications(); });
function initials(n) { return (n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?'; }
function userChip() {
  let me = {}; try { me = JSON.parse(localStorage.getItem('mcc_profile') || '{}'); } catch {}
  document.getElementById('userChip').innerHTML = `<span class="av">${esc(initials(me.name))}</span><span class="who"><b>${esc(me.name || 'Set up profile')}</b><small>${esc(me.role || 'Marketing team')}</small></span><span class="caret">▾</span>`;
}
let NOTES = [];
async function notifications() {
  try {
    const [o, content, src] = await Promise.all([api('/overview'), api('/content'), api('/sources').catch(() => null)]);
    NOTES = [...o.actions.filter((a) => a.type === 'Overdue task'), ...content.filter((c) => c.status === 'In review').map((c) => ({ type: 'Awaiting approval', text: c.title, link: '#/content' })), ...(src?.summary?.due ? [{ type: 'Sources to check', text: `${src.summary.due} watchlist source${src.summary.due === 1 ? ' is' : 's are'} due to check`, link: '#/research/watchlist' }] : [])];
    const dot = document.getElementById('bdot'); if (dot) { dot.hidden = !NOTES.length; dot.textContent = NOTES.length; }
  } catch {}
}
document.getElementById('bell').onclick = async () => {
  const { modal } = await import('./ui.js?v=mxipq5ye'); await notifications();
  modal(`<h2>Notifications</h2>${NOTES.length ? `<ul class="list">${NOTES.map((n) => `<li><span class="badge ${n.type === 'Overdue task' ? 'bad' : 'warn'}">${esc(n.type)}</span> <a href="${esc(n.link)}">${esc(n.text)}</a></li>`).join('')}</ul>` : '<div class="empty">You are all caught up. Overdue tasks, content awaiting approval and watchlist sources due to check appear here.</div>'}`);
};
document.getElementById('userChip').onclick = async () => { const m = await import('./views/overview.js?v=mxipq5ye'); m.editProfile(); };
window.addEventListener('profilechange', () => { userChip(); if (/^(#\/?(overview)?)?$/.test(location.hash)) route(); });
userChip();
document.getElementById('menuBtn').onclick = () => document.getElementById('sidebar').classList.toggle('open');
document.getElementById('globalSearch').onsubmit = (e) => { e.preventDefault(); const q = e.target.querySelector('input').value.trim(); location.hash = `#/research/search/${encodeURIComponent(q)}`; };
window.addEventListener('hashchange', () => { route(); notifications(); });
modeBadge();
route();
