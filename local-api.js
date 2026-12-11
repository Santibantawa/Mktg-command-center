// In-browser implementation of the server's /api routes for the hosted demo.
// Mirrors server/index.js using the same engine modules. Template mode only:
// no AI keys, no network calls, data stays in this browser.
import { store } from './store.js?v=mxipq5ye';
import { catalog, BRAND_DEFAULTS, FUNNEL_ASSUMPTIONS } from './engine/knowledge.js?v=mxipq5ye';
import { generateCampaignTemplate } from './engine/campaign.js?v=mxipq5ye';
import { generateContentTemplate, repurposeTemplate, lintBrandVoice, CONTENT_TYPES } from './engine/content.js?v=mxipq5ye';
import * as research from './engine/research.js?v=mxipq5ye';
import { WORKFLOW_LIBRARY, recommendAutomations, toNodes, toN8n } from './engine/automation.js?v=mxipq5ye';
import { summary, answerQuestion } from './engine/analytics.js?v=mxipq5ye';
import { tasksFromCampaign, wrikeExport, wrikeCsv, LAUNCH_CHECKLIST, POST_LAUNCH_CHECKLIST, APPROVAL_STAGES, TASK_STATUSES } from './engine/project.js?v=mxipq5ye';
import { accountPlan, priorityScore, DEMO_ACCOUNTS } from './engine/abm.js?v=mxipq5ye';
import { renderMarkdown } from './markdown.js?v=mxipq5ye';
import { registerHub } from './engine/hub.js?v=mxipq5ye';
import { registerSources } from './engine/sources.js?v=mxipq5ye';
import { registerWorkspace, dataFor, isLive } from './engine/workspace.js?v=mxipq5ye';
import SEED from './data/research_seed.js?v=mxipq5ye';
import TRENDS from './data/trends.js?v=mxipq5ye';
import INNOVATION from './data/innovation.js?v=mxipq5ye';

const AI = { enabled: false, provider: null, model: null, mode: 'template' };
const VALUE = [
  ['Market Intelligence', 'Weekly research & competitor monitoring', 32, 0.5, 'Hours to produce weekly report; # opportunities actioned'],
  ['Campaign Planner', 'Campaign briefs & strategy docs', 40, 0.6, 'Brief turnaround days; campaigns launched per quarter'],
  ['Content Studio', 'First drafts, variations, repurposing', 80, 0.45, 'Assets per month; time to approval; brand-voice score'],
  ['ABM Intelligence', 'Account research & plans', 30, 0.4, 'Accounts with plans; meetings with target accounts'],
  ['Automation Builder', 'Workflow specs & documentation', 16, 0.5, 'Speed-to-lead; handoff error rate'],
  ['Project Manager', 'Project setup, task lists, status chasing', 24, 0.35, 'On-time launches; slipped tasks'],
  ['Revenue Analytics', 'Monthly reporting & ad-hoc analysis', 28, 0.5, 'Report prep hours; campaigns optimised'],
  ['Innovation Lab', 'Tool/vendor scanning & evaluation', 10, 0.4, 'Pilots started; value delivered'],
].map(([module, task, hoursPerMonth, savingPct, metric]) => ({ module, task, hoursPerMonth, savingPct, metric }));
const INTEGRATIONS = [
  ['ai', 'AI provider (OpenAI / Anthropic)', 'Campaign strategy, content and analysis generation', 'OPENAI_API_KEY / ANTHROPIC_API_KEY', true, 'Marketing Ops'],
  ['hubspot', 'HubSpot Marketing Hub', 'System of record for marketing contacts, campaigns, forms, emails, lifecycle up to SQL handoff', 'HUBSPOT_PRIVATE_APP_TOKEN', true, 'Marketing Ops'],
  ['bullhorn', 'Bullhorn', 'System of record for client companies, contacts (post-handoff), opportunities, placements, revenue', 'BULLHORN_CLIENT_ID, BULLHORN_CLIENT_SECRET, BULLHORN_USERNAME, BULLHORN_PASSWORD', false, 'Sales Ops'],
  ['n8n', 'n8n', 'Integration/orchestration layer (HubSpot↔Bullhorn, Teams, schedules)', 'N8N_BASE_URL, N8N_API_KEY', false, 'Marketing Ops / IT'],
  ['teams', 'Microsoft Teams', 'Notifications (MQL alerts, account alerts, weekly digest)', 'TEAMS_WEBHOOK_URL', true, 'Marketing Ops'],
  ['powerbi', 'Power BI', 'Executive revenue/attribution reporting across HubSpot + Bullhorn', 'POWERBI_TENANT_ID, POWERBI_CLIENT_ID, POWERBI_CLIENT_SECRET', false, 'Marketing Analytics'],
  ['wrike', 'Wrike', 'Campaign project execution (tasks, approvals)', 'WRIKE_ACCESS_TOKEN', false, 'Campaign Ops'],
  ['sharepoint', 'SharePoint', 'Approved asset storage and brand library', 'SHAREPOINT_SITE_ID', false, 'Content'],
  ['zoominfo', 'ZoomInfo', 'Firmographic/contact enrichment for ABM (verified data)', 'ZOOMINFO_CLIENT_ID, ZOOMINFO_PRIVATE_KEY', false, 'Sales Ops'],
  ['canva', 'Canva', 'Design production from approved copy', 'CANVA_CLIENT_ID', false, 'Design'],
  ['search', 'Live web search (Tavily)', 'Live research in Market Intelligence', 'TAVILY_API_KEY', true, 'Marketing Ops'],
].map(([id, name, purpose, env, implemented, owner]) => ({ id, name, purpose, owner, envVars: env.split(', '), credentialsPresent: false, implemented, status: implemented ? 'mock' : 'design-only', lastTest: null, fallback: id === 'wrike' ? 'JSON (API-shaped) and CSV export available in Project Manager' : implemented ? 'Runs on the server version only' : 'Demo data / design documentation' }));

function seed() {
  if (store.isSeeded()) return;
  for (const r of SEED) store.insert('research', { ...r, origin: 'seed-library' });
  for (const i of INNOVATION) store.insert('innovation', i);
  for (const a of DEMO_ACCOUNTS) store.insert('accounts', a);
  store.setDoc('brand', BRAND_DEFAULTS);
  store.setDoc('valueModel', { hourlyCost: 65, currency: 'USD', rows: VALUE });
  store.setDoc('assumptions', FUNNEL_ASSUMPTIONS);
  const c = createCampaign({ name: 'SAP 2027 Countdown — UK & Europe (demo)', serviceLine: 'sap_btp', industry: 'manufacturing', geography: 'europe', companyProfile: 'Manufacturers with 2,000+ employees running SAP ECC, revenue €500m+', personas: ['cio', 'vp_it', 'cfo'], objective: 'pipeline', problem: 'S/4HANA migration timelines are at risk because experienced SAP S/4HANA and BTP consultants are scarce', budget: 120000, currency: 'EUR', durationWeeks: 14, startDate: '2027-01-11', availableContent: 'SAP practice capability deck; 2 anonymised S/4HANA project summaries', channels: ['linkedin_ads', 'linkedin_organic', 'email', 'webinar', 'events', 'abm_display', 'sales_outreach'] }, true);
  const p = createProject(c);
  store.update('projects', p.id, { tasks: p.tasks.map((t, i) => (i < 2 ? { ...t, status: 'Done', approval: t.approval ? 'Approved' : null } : i < 4 ? { ...t, status: 'In progress' } : t)) });
  store.setDoc('__seeded', true);
}
const ctx = () => ({ brand: store.getDoc('brand', BRAND_DEFAULTS), assumptions: store.getDoc('assumptions', FUNNEL_ASSUMPTIONS) });
function createCampaign(inputs, demo = false) {
  const c = ctx(); c.research = research.relevantFor({ serviceLine: inputs.serviceLine, geography: inputs.geography });
  const out = generateCampaignTemplate(inputs, c);
  return store.insert('campaigns', { name: out.inputs.name, status: 'Draft', approval: 'Draft', demo, ...out, meta: { mode: 'template', generatedAt: new Date().toISOString(), note: 'Browser demo — template mode.' }, researchIds: c.research.slice(0, 6).map((r) => r.id) }, 'cmp');
}
function createProject(c) {
  const plan = tasksFromCampaign(c);
  return store.insert('projects', { name: c.name, campaignId: c.id, serviceLine: c.inputs.serviceLine, region: c.inputs.geography, start: plan.start, launch: plan.launch, end: plan.end, status: 'Planning', tasks: plan.tasks, launchChecklist: LAUNCH_CHECKLIST.map((t) => ({ item: t, done: false })), postLaunchChecklist: POST_LAUNCH_CHECKLIST.map((t) => ({ item: t, done: false })), demo: !!c.demo }, 'prj');
}
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (c, m) => { if (!c) throw new HttpError(400, m); };
const found = (x, w = 'Item') => { if (!x) throw new HttpError(404, `${w} not found`); return x; };
const S = (v, n) => String(v ?? '').slice(0, n);

function campaignMarkdown(c) {
  const i = c.inputs;
  return [`# Campaign brief: ${c.name}`, `**Theme:** ${c.theme} · **Status:** ${c.status} / ${c.approval} · **Generated:** ${c.meta?.generatedAt?.slice(0, 10)} (template mode)`, `| Input | Value |\n| --- | --- |\n${[['Service line', i.serviceLine], ['Industry', i.industry], ['Geography', i.geography], ['Personas', i.personas.join(', ')], ['Objective', i.objective], ['Budget', `${i.currency} ${i.budget.toLocaleString('en-US')}`], ['Duration', `${i.durationWeeks} weeks from ${i.startDate}`], ['Channels', i.channels.join(', ')], ['Problem', i.problem]].map((r) => `| ${r[0]} | ${String(r[1]).replace(/\|/g, '/')} |`).join('\n')}`, ...c.sections.map((s, n) => `## ${n + 1}. ${s.title}\n_Basis: ${s.basis}${s.edited ? ' · edited by team' : ''}_\n\n${s.content}`)].join('\n\n');
}
const rankScore = (s) => Math.round(((s.value * 0.4 + s.feasibility * 0.25 + s.cost * 0.15 + s.effort * 0.2) / 5) * 100);
function sanitizeAccount(b, partial = false) {
  const o = {};
  for (const k of ['name', 'website', 'industry', 'size', 'region', 'businessModel', 'signals', 'notes']) if (b[k] !== undefined) o[k] = S(b[k], 1000);
  for (const k of ['serviceLines', 'personas']) if (Array.isArray(b[k])) o[k] = b[k].map(String).slice(0, 10);
  if (b.scores) o.scores = Object.fromEntries(Object.entries(b.scores).map(([k, v]) => [k, Math.min(5, Math.max(0, Number(v) || 0))]));
  if (!partial) o.scores ??= { serviceFit: 3, companyFit: 3, buyingSignals: 2, engagement: 1, revenuePotential: 3, salesReadiness: 2 };
  return o;
}

const R = [];
const on = (m, p, fn) => R.push([m, new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn]);
on('GET', '/health', () => ({ ok: true }));
on('GET', '/meta', () => ({ catalog: catalog(), contentTypes: CONTENT_TYPES, ai: AI, approvalStages: APPROVAL_STAGES, taskStatuses: TASK_STATUSES, contentStatuses: ['Draft', 'In review', 'Approved', 'Published'], workspace: isLive(store) ? 'live' : 'sample' }));
on('GET', '/overview', () => {
  const s = summary({}, dataFor(store)); const campaigns = store.list('campaigns'); const projects = store.list('projects');
  const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const upcoming = projects.flatMap((p) => p.tasks.filter((t) => t.type === 'milestone' && t.due >= today).map((t) => ({ project: p.name, projectId: p.id, title: t.title, due: t.due }))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);
  const overdue = projects.flatMap((p) => p.tasks.filter((t) => t.due < today && t.status !== 'Done').map((t) => ({ project: p.name, title: t.title, due: t.due })));
  const opt = answerQuestion('which campaigns need optimization', {}, dataFor(store)); const op = research.opportunities()[0];
  return {
    activeCampaigns: campaigns.map((c) => ({ id: c.id, name: c.name, status: c.status, objective: c.inputs.objective, serviceLine: c.inputs.serviceLine, start: c.phases?.[0]?.start, demo: c.demo, mode: 'template' })),
    upcoming, alerts: research.searchResearch({}).filter((r) => r.topic !== 'Events').slice(0, 5), opportunities: research.opportunities().slice(0, 4),
    automationOpps: WORKFLOW_LIBRARY.slice(0, 4).map((w) => ({ id: w.id, name: w.name, platform: w.platform })),
    performance: { dataSource: s.dataSource, empty: s.empty, totals: s.totals, byMonth: s.byMonth, funnel: s.funnel },
    actions: [...opt.table.rows.slice(0, 2).map((r) => ({ type: 'Optimise', text: `${r[0]}: ${r[1]}`, link: '#/analytics' })), ...overdue.slice(0, 2).map((t) => ({ type: 'Overdue task', text: `${t.project}: ${t.title} (due ${t.due})`, link: '#/projects' })), { type: 'Opportunity', text: `${op.title} — ${op.why}`, link: '#/planner' }, { type: 'Automation', text: 'Design the HubSpot → Bullhorn SQL handoff (highest-value automation in backlog).', link: '#/automation' }],
    ai: AI,
  };
});
on('GET', '/research', (q) => ({ items: research.searchResearch(q), total: store.list('research').length }));
on('POST', '/research', (q, b) => { need(b.title && b.url && /^https?:\/\//.test(b.url) && b.source, 'title, source and a valid http(s) url are required'); return store.insert('research', { title: S(b.title, 300), summary: S(b.summary, 2000), source: S(b.source, 120), url: b.url, date: b.date || null, region: b.region || 'Global', topic: b.topic || 'Staffing Market', industry: b.industry || 'Cross-industry', claim_type: ['fact', 'forecast', 'opinion'].includes(b.claim_type) ? b.claim_type : 'fact', key_stat: b.key_stat || null, momentum: b.momentum || 'steady', relevance: b.relevance || '', verified_via: 'manual-entry', origin: 'team', sourceId: b.sourceId ? S(b.sourceId, 40) : null }, 'r'); });
on('GET', '/research/trends', () => { const byId = Object.fromEntries(store.list('research').map((r) => [r.id, r])); return TRENDS.map((t) => ({ ...t, evidenceItems: t.evidence.map((id) => byId[id]).filter(Boolean) })); });
on('GET', '/research/report', (q) => research.weeklyReport(q, TRENDS));
on('GET', '/research/opportunities', () => ({ opportunities: research.opportunities(), gaps: research.gaps() }));
on('POST', '/research/live', () => ({ enabled: false, message: 'Live search runs on the server version only (needs TAVILY_API_KEY). The research library still works here.' }));
on('GET', '/campaigns', () => store.list('campaigns').map(({ sections, ...c }) => c));
on('GET', '/campaigns/:id', (q, b, p) => found(store.get('campaigns', p.id), 'Campaign'));
on('POST', '/campaigns/generate', (q, b) => { need(b.name, 'Campaign name is required'); return createCampaign(b); });
on('PUT', '/campaigns/:id', (q, b, p) => {
  const c = found(store.get('campaigns', p.id), 'Campaign'); const patch = {};
  if (Array.isArray(b.sections)) patch.sections = c.sections.map((s) => { const n = b.sections.find((x) => x.key === s.key); return n && typeof n.content === 'string' ? { ...s, content: n.content.slice(0, 50000), edited: n.content !== s.content || s.edited } : s; });
  if (b.status) patch.status = S(b.status, 40);
  if (b.approval && APPROVAL_STAGES.includes(b.approval)) patch.approval = b.approval;
  return store.update('campaigns', c.id, patch);
});
on('GET', '/campaigns/:id/export', (q, b, p) => { const c = found(store.get('campaigns', p.id), 'Campaign'); return q.format === 'json' ? { __text: JSON.stringify(c, null, 2), __name: `${c.name}.json` } : q.format === 'html' ? { __html: renderMarkdown(campaignMarkdown(c)), __text: campaignMarkdown(c), __name: c.name } : { __text: campaignMarkdown(c), __name: `${c.name}.md` }; });
on('GET', '/content', () => store.list('content').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
on('POST', '/content/generate', (q, b) => ({ ...generateContentTemplate(b, ctx().brand), meta: { mode: 'template' } }));
on('POST', '/content/repurpose', (q, b) => { need(b.sourceText?.length > 40, 'Provide source text (40+ characters)'); need(Array.isArray(b.targets) && b.targets.length, 'Pick at least one target format'); return { ...repurposeTemplate(b, ctx().brand), meta: { mode: 'template' } }; });
on('POST', '/content/lint', (q, b) => lintBrandVoice(S(b.text, 60000), ctx().brand));
on('POST', '/content', (q, b) => { need(b.body && b.type, 'type and body required'); return store.insert('content', { title: S(b.title || CONTENT_TYPES[b.type], 200), type: b.type, body: S(b.body, 60000), status: 'Draft', campaignId: b.campaignId || null, angle: b.angle || null, mode: 'template', inputs: b.inputs || {} }, 'cnt'); });
on('PUT', '/content/:id', (q, b, p) => { const c = found(store.get('content', p.id), 'Content'); const patch = {}; if (typeof b.body === 'string') patch.body = b.body.slice(0, 60000); if (b.status && ['Draft', 'In review', 'Approved', 'Published'].includes(b.status)) { patch.status = b.status; patch.history = [...(c.history || []), { status: b.status, at: new Date().toISOString(), by: 'team member' }]; } return store.update('content', c.id, patch); });
on('DELETE', '/content/:id', (q, b, p) => ({ deleted: store.remove('content', p.id) }));
on('GET', '/accounts', () => store.list('accounts').map((a) => ({ ...a, priority: priorityScore(a.scores) })).sort((a, b) => b.priority.score - a.priority.score));
on('POST', '/accounts', (q, b) => { need(b.name, 'Account name required'); return store.insert('accounts', sanitizeAccount(b), 'acc'); });
on('PUT', '/accounts/:id', (q, b, p) => { found(store.get('accounts', p.id), 'Account'); return store.update('accounts', p.id, sanitizeAccount(b, true)); });
on('DELETE', '/accounts/:id', (q, b, p) => ({ deleted: store.remove('accounts', p.id) }));
on('GET', '/accounts/:id/plan', (q, b, p) => accountPlan(found(store.get('accounts', p.id), 'Account')));
on('GET', '/automation/library', () => WORKFLOW_LIBRARY.map((w) => ({ ...w, nodes: toNodes(w) })));
on('POST', '/automation/recommend', (q, b) => { let { objective, channels, processText, campaignId } = b; if (campaignId) { const c = store.get('campaigns', campaignId); if (c) { objective = c.inputs.objective; channels = c.inputs.channels; } } return recommendAutomations({ objective, channels, processText: S(processText, 2000) }).map((w) => ({ ...w, nodes: toNodes(w) })); });
on('GET', '/automation/workflows', () => store.list('workflows'));
on('POST', '/automation/workflows', (q, b) => { need(b.name && Array.isArray(b.nodes), 'name and nodes required'); return store.insert('workflows', { name: S(b.name, 160), baseId: b.baseId || null, nodes: b.nodes.slice(0, 60), status: 'design' }, 'wf'); });
on('PUT', '/automation/workflows/:id', (q, b, p) => { found(store.get('workflows', p.id), 'Workflow'); return store.update('workflows', p.id, { ...(b.name ? { name: S(b.name, 160) } : {}), ...(Array.isArray(b.nodes) ? { nodes: b.nodes.slice(0, 60) } : {}) }); });
on('POST', '/automation/n8n', (q, b) => { const base = WORKFLOW_LIBRARY.find((w) => w.id === b.baseId) || { name: b.name || 'Custom workflow' }; return toN8n({ ...base, name: b.name || base.name }, b.nodes || toNodes(base)); });
on('GET', '/projects', () => store.list('projects'));
on('POST', '/projects/from-campaign/:id', (q, b, p) => { const c = found(store.get('campaigns', p.id), 'Campaign'); return store.list('projects', (x) => x.campaignId === c.id)[0] || createProject(c); });
on('PUT', '/projects/:id', (q, b, p) => { const pr = found(store.get('projects', p.id), 'Project'); const patch = {}; for (const k of ['launchChecklist', 'postLaunchChecklist', 'tasks']) if (Array.isArray(b[k])) patch[k] = b[k]; if (b.status) patch.status = S(b.status, 40); return store.update('projects', pr.id, patch); });
on('PUT', '/projects/:id/tasks/:key', (q, b, p) => {
  const pr = found(store.get('projects', p.id), 'Project'); const t = found(pr.tasks.find((x) => x.key === p.key), 'Task');
  if (b.status === 'Done') { const bl = (t.dependsOn || []).map((d) => pr.tasks.find((x) => x.key === d)).filter((d) => d && d.status !== 'Done'); if (bl.length) throw new HttpError(409, `Blocked by unfinished dependencies: ${bl.map((x) => x.title).join(', ')}`); }
  const nt = { ...t, ...Object.fromEntries(Object.entries(b).filter(([k]) => ['status', 'owner', 'start', 'due', 'approval', 'title'].includes(k)).map(([k, v]) => [k, S(v, 200)])) };
  return store.update('projects', pr.id, { tasks: pr.tasks.map((x) => (x.key === t.key ? nt : x)) });
});
on('POST', '/projects/:id/tasks', (q, b, p) => { const pr = found(store.get('projects', p.id), 'Project'); need(b.title && b.due, 'title and due date required'); return store.update('projects', pr.id, { tasks: [...pr.tasks, { key: `u${Date.now().toString(36)}`, title: S(b.title, 200), owner: S(b.owner || 'Unassigned', 80), start: b.start || b.due, due: b.due, dependsOn: Array.isArray(b.dependsOn) ? b.dependsOn : [], status: 'Not started', approval: null, type: b.type === 'milestone' ? 'milestone' : 'task' }] }); });
on('GET', '/projects/:id/wrike.json', (q, b, p) => { const pr = found(store.get('projects', p.id), 'Project'); return { __text: JSON.stringify(wrikeExport(pr), null, 2), __name: `wrike-${pr.id}.json` }; });
on('GET', '/projects/:id/wrike.csv', (q, b, p) => { const pr = found(store.get('projects', p.id), 'Project'); return { __text: wrikeCsv(pr), __name: `wrike-${pr.id}.csv` }; });
on('GET', '/analytics/summary', (q) => summary(q, dataFor(store)));
on('POST', '/analytics/ask', (q, b) => answerQuestion(S(b.question, 300), b.filters || {}, dataFor(store)));
on('GET', '/innovation', () => store.list('innovation').map((i) => ({ ...i, rank: rankScore(i.scores) })).sort((a, b) => b.rank - a.rank));
on('POST', '/innovation', (q, b) => { need(b.title, 'title required'); return store.insert('innovation', { title: S(b.title, 200), category: b.category || 'Marketing tools', what: b.what || '', who: b.who || '', problem: b.problem || '', adopt: b.adopt || 'Evaluate', build: b.build || '', tools: String(b.tools || '').split(',').map((s) => s.trim()).filter(Boolean), implementation: b.implementation || '', benefit: b.benefit || '', next: b.next || '', scores: { value: 3, feasibility: 3, cost: 3, effort: 3 }, verification: 'Team submission — verify' }, 'i'); });
on('PUT', '/innovation/:id', (q, b, p) => { const i = found(store.get('innovation', p.id), 'Item'); return store.update('innovation', i.id, { scores: Object.fromEntries(Object.entries({ ...i.scores, ...(b.scores || {}) }).map(([k, v]) => [k, Math.min(5, Math.max(1, Number(v) || 1))])) }); });
on('GET', '/settings', () => ({ brand: store.getDoc('brand', BRAND_DEFAULTS), valueModel: store.getDoc('valueModel'), assumptions: store.getDoc('assumptions', FUNNEL_ASSUMPTIONS), ai: AI }));
on('PUT', '/settings/brand', (q, b) => { const cur = store.getDoc('brand', BRAND_DEFAULTS); return store.setDoc('brand', { ...cur, ...(b.companyName ? { companyName: S(b.companyName, 80) } : {}), ...(b.voice ? { voice: S(b.voice, 1000) } : {}), ...(b.ctaStyle ? { ctaStyle: S(b.ctaStyle, 500) } : {}), ...(Array.isArray(b.bannedPhrases) ? { bannedPhrases: b.bannedPhrases.map(String).slice(0, 100) } : {}), ...(b.tagline !== undefined ? { tagline: S(b.tagline, 200) } : {}), ...(b.profile !== undefined ? { profile: S(b.profile, 1500) } : {}) }); });
on('PUT', '/settings/value-model', (q, b) => store.setDoc('valueModel', { hourlyCost: Number(b.hourlyCost) || 65, currency: 'USD', rows: b.rows.map((r) => ({ ...r, hoursPerMonth: Number(r.hoursPerMonth) || 0, savingPct: Math.min(1, Math.max(0, Number(r.savingPct) || 0)), actualHoursSaved: r.actualHoursSaved === '' || r.actualHoursSaved == null ? null : Number(r.actualHoursSaved) })) }));
on('PUT', '/settings/assumptions', (q, b) => { const o = { ...store.getDoc('assumptions', FUNNEL_ASSUMPTIONS) }; for (const k of Object.keys(FUNNEL_ASSUMPTIONS)) if (b[k] !== undefined && !Number.isNaN(Number(b[k]))) o[k] = Number(b[k]); return store.setDoc('assumptions', o); });
on('GET', '/admin/export', () => ({ __text: JSON.stringify(store.dump(), null, 2), __name: `marketing-workspace-${new Date().toISOString().slice(0, 10)}.json` }));
registerWorkspace(on, store);
registerHub(on, store, () => store.getDoc('brand', BRAND_DEFAULTS));
registerSources(on, store);
on('GET', '/integrations', () => INTEGRATIONS);
on('POST', '/integrations/:id/test', () => ({ ok: false, message: 'Integration tests run on the server version only.' }));
on('POST', '/admin/reset', () => { store.reset(); seed(); return { ok: true }; });

let seeded = false;
export async function localApi(path, opts = {}) {
  if (!seeded) { seed(); seeded = true; }
  const [p, qs] = path.split('?'); const method = (opts.method || 'GET').toUpperCase();
  const q = Object.fromEntries(new URLSearchParams(qs || '')); for (const k of Object.keys(q)) if (q[k] === '') delete q[k];
  for (const [m, re, fn] of R) { if (m !== method) continue; const match = p.match(re); if (match) { try { return structuredClone(fn(q, opts.body || {}, match.groups || {})); } catch (e) { throw new Error(e.message || 'Request failed'); } } }
  throw new Error('Not found');
}
