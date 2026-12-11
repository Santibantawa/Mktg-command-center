// Workspace mode ("sample" demo data vs "live" = your own data), start-fresh,
// backup/restore, and logged campaign results that drive analytics in live mode.
// Shared by the server and the browser demo through the same `on(method, path, fn)` adapter.
import { SERVICE_LINES, INDUSTRIES, GEOGRAPHIES } from './knowledge.js?v=mxipq5ye';
import { liveData, RESULT_FIELDS } from './analytics.js?v=mxipq5ye';

// Collections that hold demo/sample records. The sourced research library and
// the innovation backlog are reference material and are kept.
const CLEARED = ['campaigns', 'projects', 'content', 'accounts', 'contacts', 'deals', 'emails', 'lists', 'forms', 'results', 'workflows'];

export const isLive = (store) => store.getDoc('workspace', { mode: 'sample' }).mode === 'live';

// Analytics dataset for the current mode: undefined → engine uses its sample generator.
export function dataFor(store) {
  if (!isLive(store)) return undefined;
  const camps = store.list('campaigns').map((c) => ({
    id: c.id, name: c.name,
    serviceLine: SERVICE_LINES[c.inputs?.serviceLine]?.name || 'Unassigned',
    industry: INDUSTRIES[c.inputs?.industry]?.name || 'Unassigned',
    region: GEOGRAPHIES[c.inputs?.geography]?.name || 'Unassigned',
    channel: '',
  }));
  return liveData(camps, store.list('results'));
}

export function registerWorkspace(on, store) {
  const err = (status, msg) => Object.assign(new Error(msg), { status });
  on('GET', '/workspace', () => ({ mode: isLive(store) ? 'live' : 'sample', startedAt: store.getDoc('workspace', {}).startedAt || null }));
  on('POST', '/admin/start-fresh', () => {
    for (const name of CLEARED) for (const r of store.list(name)) store.remove(name, r.id);
    const ws = store.setDoc('workspace', { mode: 'live', startedAt: new Date().toISOString() });
    store.setDoc('__seeded', true);
    return { ok: true, ...ws };
  });
  on('POST', '/admin/import', (q, b) => {
    const db = b.db;
    if (!db || typeof db !== 'object' || typeof db.collections !== 'object' || typeof db.docs !== 'object') throw err(400, 'Not a workspace backup file');
    store.restore({ collections: db.collections, docs: db.docs });
    return { ok: true, mode: isLive(store) ? 'live' : 'sample' };
  });
  on('GET', '/results', () => store.list('results').sort((a, z) => z.month.localeCompare(a.month)));
  on('POST', '/results', (q, b) => {
    if (!/^\d{4}-\d{2}$/.test(String(b.month || ''))) throw err(400, 'Month is required (YYYY-MM)');
    let campaignId = b.campaignId; let campaignName = String(b.campaignName || '').trim().slice(0, 160);
    if (campaignId) { const c = store.get('campaigns', campaignId); if (!c) throw err(404, 'Campaign not found'); campaignName = c.name; }
    else if (campaignName) campaignId = 'ext_' + campaignName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
    else throw err(400, 'Pick a campaign or type a campaign name');
    const nums = Object.fromEntries(RESULT_FIELDS.map((k) => { const v = Number(b[k] ?? 0); if (!Number.isFinite(v) || v < 0) throw err(400, `${k} must be a number ≥ 0`); return [k, v]; }));
    // one row per campaign + month: logging again replaces it
    const existing = store.list('results').find((r) => r.campaignId === campaignId && r.month === b.month);
    if (existing) return store.update('results', existing.id, { ...nums, campaignName, source: String(b.source || 'manual').slice(0, 40) });
    return store.insert('results', { campaignId, campaignName, month: b.month, ...nums, source: String(b.source || 'manual').slice(0, 40) }, 'res');
  });
  on('DELETE', '/results/:id', (q, b, p) => ({ deleted: store.remove('results', p.id) }));
}
