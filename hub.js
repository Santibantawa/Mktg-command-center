// "Marketing Hub": HubSpot-style capabilities (contacts & smart lists, lead
// scoring, deal pipeline, email builder, form builder) running on SAMPLE data.
// Contacts and companies are fictional (example.com addresses). Routes are
// registered through a tiny adapter so the server and the browser demo share them.
import { PERSONAS, INDUSTRIES, SERVICE_LINES } from './knowledge.js?v=mxipq5ye';

export const LIFECYCLE = ['Subscriber', 'Lead', 'MQL', 'SQL', 'Opportunity', 'Customer'];
export const LEAD_STATUS = ['New', 'Attempting', 'Connected', 'Qualified', 'Unqualified', 'Nurture'];
export const DEAL_STAGES = ['Discovery', 'Qualified', 'Solution / proposal', 'Negotiation', 'Closed won', 'Closed lost'];
const REGIONS = ['North America', 'UK', 'Europe', 'India', 'APAC', 'Australia'];
const SOURCES = ['Organic search', 'Paid social', 'Email', 'Webinar', 'Events', 'Referral', 'Direct', 'Paid search'];
const OWNERS = ['SDR — East', 'SDR — West', 'SDR — UK/EU', 'SDR — India', 'SDR — APAC'];
const FIRST = ['Alex', 'Sam', 'Jordan', 'Priya', 'Arjun', 'Mei', 'Chris', 'Taylor', 'Nina', 'Ravi', 'Emma', 'Liam', 'Aisha', 'Kenji', 'Sofia', 'Daniel', 'Grace', 'Omar', 'Hannah', 'Vikram'];
const LAST = ['Reyes', 'Patel', 'Chen', 'Morgan', 'Singh', 'Walker', 'Kim', 'Novak', 'Iyer', 'Brooks', 'Tanaka', 'Fischer', 'Okafor', 'Shah', 'Murphy', 'Larsen'];
const CO_A = ['Northwind', 'Bluecrest', 'Ironbridge', 'Lakeside', 'Summit', 'Harbor', 'Redwood', 'Silverline', 'Crescent', 'Oakmont', 'Brightpath', 'Keystone'];
const CO_B = { bfsi: 'Financial', healthcare: 'Health', manufacturing: 'Industries', technology: 'Systems', retail: 'Retail Group', energy: 'Energy', public: 'Agency', telecom: 'Telecom', prof_services: 'Partners', cross: 'Group' };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pickR = (r, a) => a[Math.floor(r() * a.length)];

export const DEFAULT_SCORING = {
  mqlThreshold: 75, minFit: 35,
  fit: [
    { id: 'f1', label: 'Title in buying group (CIO, CTO, VP IT, CHRO, TA, Procurement)', field: 'persona', op: 'in', value: 'cio,cto,vp_it,chro,ta_leader,procurement,workforce_mgmt,cfo', points: 20 },
    { id: 'f2', label: 'Company size 1,000+', field: 'employees', op: 'gte', value: '1000', points: 15 },
    { id: 'f3', label: 'Target industry (BFSI, Healthcare, Manufacturing, Technology)', field: 'industry', op: 'in', value: 'bfsi,healthcare,manufacturing,technology', points: 10 },
    { id: 'f4', label: 'Target account list', field: 'targetAccount', op: 'is', value: 'true', points: 15 },
    { id: 'f5', label: 'Job seeker / candidate', field: 'contactType', op: 'is', value: 'candidate', points: -50 },
  ],
  engagement: [
    { id: 'e1', label: 'Downloaded content (per download, max 2)', field: 'downloads', op: 'per', value: '2', points: 15 },
    { id: 'e2', label: 'Attended webinar', field: 'webinarAttended', op: 'is', value: 'true', points: 20 },
    { id: 'e3', label: 'Visited pricing/contact page', field: 'pricingVisit', op: 'is', value: 'true', points: 15 },
    { id: 'e4', label: 'Email clicks (per click, max 3)', field: 'emailClicks', op: 'per', value: '3', points: 5 },
    { id: 'e5', label: 'Meeting booked', field: 'meetingBooked', op: 'is', value: 'true', points: 30 },
    { id: 'e6', label: 'Inactive 30+ days', field: 'daysInactive', op: 'gte', value: '30', points: -10 },
  ],
};

function matchRule(c, r) {
  const v = c[r.field];
  if (r.op === 'in') return r.value.split(',').map((s) => s.trim()).includes(String(v));
  if (r.op === 'is') return String(v) === String(r.value);
  if (r.op === 'gte') return Number(v) >= Number(r.value);
  if (r.op === 'per') return Math.min(Number(v) || 0, Number(r.value));
  return false;
}
export function scoreContact(c, rules = DEFAULT_SCORING) {
  const part = (arr) => arr.reduce((s, r) => { const m = matchRule(c, r); return s + (r.op === 'per' ? m * r.points : m ? r.points : 0); }, 0);
  const fit = part(rules.fit); const engagement = part(rules.engagement);
  const score = Math.max(0, fit + engagement);
  const isMql = score >= rules.mqlThreshold && fit >= rules.minFit && c.contactType !== 'candidate';
  return { fit, engagement, score, isMql };
}

export function sampleContacts(n = 160) {
  const r = rng(7); const out = [];
  const inds = Object.keys(INDUSTRIES); const pers = Object.keys(PERSONAS); const sls = Object.keys(SERVICE_LINES);
  const seen = new Set();
  const companies = Array.from({ length: 36 }, (_, i) => {
    const ind = pickR(r, inds); let name = `${CO_A[i % CO_A.length]} ${CO_B[ind]}`;
    for (const sfx of [' International', ' Holdings', ' Global']) { if (!seen.has(name)) break; name = `${CO_A[i % CO_A.length]} ${CO_B[ind]}${sfx}`; }
    seen.add(name);
    return { name, industry: ind, employees: pickR(r, [250, 800, 1500, 4000, 12000, 30000]), region: pickR(r, REGIONS), targetAccount: r() < 0.3 };
  });
  for (let i = 0; i < n; i++) {
    const co = pickR(r, companies); const fn = pickR(r, FIRST); const ln = pickR(r, LAST);
    const candidate = r() < 0.08;
    const c = {
      id: `ct_${(i + 1).toString().padStart(4, '0')}`, firstName: fn, lastName: ln,
      email: `${fn}.${ln}${i}@example.com`.toLowerCase(), company: co.name, industry: co.industry, employees: co.employees, region: co.region, targetAccount: co.targetAccount,
      persona: candidate ? 'exec_dm' : pickR(r, pers), contactType: candidate ? 'candidate' : 'client', serviceInterest: pickR(r, sls),
      source: pickR(r, SOURCES), owner: pickR(r, OWNERS), downloads: Math.floor(r() * 3), emailClicks: Math.floor(r() * 5), webinarAttended: r() < 0.25, pricingVisit: r() < 0.2, meetingBooked: r() < 0.08,
      daysInactive: Math.floor(r() * 60), createdAt: `2026-${String(1 + Math.floor(r() * 11)).padStart(2, '0')}-${String(1 + Math.floor(r() * 27)).padStart(2, '0')}`, sample: true,
    };
    out.push(c);
  }
  return out;
}

function withLifecycle(c, rules) {
  const s = scoreContact(c, rules);
  let lifecycle = c.lifecycleOverride || ((c.meetingBooked || c.pricingVisit) && s.isMql ? 'SQL' : s.isMql ? 'MQL' : c.downloads || c.webinarAttended ? 'Lead' : 'Subscriber');
  if (c.contactType === 'candidate') lifecycle = 'Subscriber';
  const leadStatus = c.leadStatus || (lifecycle === 'SQL' ? 'Qualified' : lifecycle === 'MQL' ? 'New' : c.contactType === 'candidate' ? 'Unqualified' : 'Nurture');
  return { ...c, ...s, lifecycle, leadStatus, name: `${c.firstName} ${c.lastName}`, personaName: PERSONAS[c.persona]?.title || c.persona, industryName: INDUSTRIES[c.industry]?.name || c.industry };
}

export const FIELDS = [
  ['lifecycle', 'Lifecycle stage', LIFECYCLE], ['leadStatus', 'Lead status', LEAD_STATUS], ['score', 'Lead score', null], ['fit', 'Fit score', null], ['engagement', 'Engagement score', null],
  ['persona', 'Persona', Object.keys(PERSONAS)], ['industry', 'Industry', Object.keys(INDUSTRIES)], ['region', 'Region', REGIONS], ['source', 'Original source', SOURCES],
  ['serviceInterest', 'Service line interest', Object.keys(SERVICE_LINES)], ['contactType', 'Contact type', ['client', 'candidate']], ['targetAccount', 'Target account', ['true', 'false']],
  ['webinarAttended', 'Attended webinar', ['true', 'false']], ['employees', 'Company employees', null], ['daysInactive', 'Days inactive', null], ['owner', 'Contact owner', OWNERS],
].map(([id, name, values]) => ({ id, name, values }));

export function applyFilters(contacts, conds = []) {
  return contacts.filter((c) => conds.every((f) => {
    const v = c[f.field];
    switch (f.op) {
      case 'is': return String(v) === String(f.value);
      case 'is_not': return String(v) !== String(f.value);
      case 'gte': return Number(v) >= Number(f.value);
      case 'lte': return Number(v) <= Number(f.value);
      case 'contains': return String(v ?? '').toLowerCase().includes(String(f.value).toLowerCase());
      default: return true;
    }
  }));
}

export function formEmbed(form, portal = 'YOUR_PORTAL_ID') {
  return `<!-- HubSpot form embed (replace IDs after creating the form in HubSpot) -->
<script charset="utf-8" type="text/javascript" src="//js.hsforms.net/forms/embed/v2.js"></script>
<script>
  hbspt.forms.create({
    region: "na1",
    portalId: "${portal}",
    formId: "FORM_ID_FOR_${form.name.replace(/[^a-z0-9]+/gi, '_').toUpperCase()}"
  });
</script>`;
}

export function renderEmailHtml(e, brand) {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = esc(e.body).replace(/\{\{\s*contact\.firstname\s*\}\}/g, '<span style="background:#fff3c4">Alex</span>').replace(/\{\{\s*owner\.firstname\s*\}\}/g, '<span style="background:#fff3c4">Jordan</span>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
  const c = brand?.theme?.primary || '#111827';
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f5f7;padding:20px"><div style="max-width:600px;margin:0 auto;background:#fff;border-radius:6px;overflow:hidden"><div style="background:${c};color:#fff;padding:18px 24px;font-weight:700;font-size:18px">${esc(brand?.theme?.logoText || brand?.companyName || 'Your Company')}</div><div style="height:4px;background:linear-gradient(90deg,#6366f1,#3730a3)"></div><div style="padding:24px;color:#1d2433;font-size:15px;line-height:1.55"><p>${body}</p>${e.ctaText ? `<p style="margin-top:20px"><a style="background:${c};color:#fff;padding:12px 20px;border-radius:4px;text-decoration:none;display:inline-block;font-weight:700">${esc(e.ctaText)}</a></p>` : ''}</div><div style="padding:16px 24px;font-size:11px;color:#667085;border-top:1px solid #eee">Company address · <u>Unsubscribe</u> · <u>Manage preferences</u></div></div></div>`;
}

const LANDING_FIELDS = [
  { name: 'firstname', label: 'First name', type: 'text', required: true }, { name: 'lastname', label: 'Last name', type: 'text', required: true },
  { name: 'email', label: 'Business email', type: 'email', required: true }, { name: 'company', label: 'Company', type: 'text', required: true },
  { name: 'jobtitle', label: 'Job role', type: 'select', required: true, options: ['CIO / CTO', 'VP / Director of IT', 'HR / Talent Acquisition', 'Procurement', 'Finance', 'Other'] },
  { name: 'contact_type', label: 'I am…', type: 'radio', required: true, options: ['Hiring / looking for a partner', 'Looking for a job'] },
];

// ---------- routes (shared by server and browser demo) ----------
export function registerHub(on, store, getBrand) {
  const err = (status, msg) => Object.assign(new Error(msg), { status });
  const rules = () => store.getDoc('hubScoring', DEFAULT_SCORING);
  const live = () => store.getDoc('workspace', { mode: 'sample' }).mode === 'live';
  const src = () => (live() ? 'live' : 'sample');
  const ensure = () => {
    if (live()) return;
    if (!store.list('contacts').length) for (const c of sampleContacts()) store.insert('contacts', c);
    if (!store.list('deals').length) {
      const r = rng(11);
      const cs = store.list('contacts').map((c) => withLifecycle(c, rules())).filter((c) => c.lifecycle === 'SQL' || c.lifecycle === 'MQL').slice(0, 18);
      cs.forEach((c, i) => store.insert('deals', { name: `${c.company} — ${SERVICE_LINES[c.serviceInterest].short}`, company: c.company, contactId: c.id, amount: Math.round((40 + r() * 260) * 1000), stage: DEAL_STAGES[i % 6], owner: c.owner.replace('SDR', 'AE'), closeDate: `2027-0${1 + (i % 6)}-15`, serviceLine: c.serviceInterest, sample: true }, 'dl'));
    }
    if (!store.list('forms').length) store.insert('forms', { name: 'Campaign landing page — gated asset', fields: LANDING_FIELDS, hidden: ['utm_campaign', 'utm_source', 'service_line_interest'], consent: 'region', submitText: 'Get the guide', redirect: 'thank-you', sample: true }, 'frm');
  };
  const contacts = () => { ensure(); return store.list('contacts').map((c) => withLifecycle(c, rules())); };

  on('GET', '/hub/meta', () => ({ fields: FIELDS, lifecycle: LIFECYCLE, leadStatus: LEAD_STATUS, dealStages: DEAL_STAGES, dataSource: src() }));
  on('POST', '/hub/contacts/query', (q, b) => {
    const all = contacts(); const rows = applyFilters(all, Array.isArray(b.conditions) ? b.conditions : []);
    const s = String(b.search || '').toLowerCase();
    const filtered = s ? rows.filter((c) => `${c.name} ${c.email} ${c.company}`.toLowerCase().includes(s)) : rows;
    const sortKey = b.sort || 'score';
    filtered.sort((a, z) => (typeof a[sortKey] === 'number' ? z[sortKey] - a[sortKey] : String(a[sortKey]).localeCompare(String(z[sortKey]))));
    const byStage = Object.fromEntries(LIFECYCLE.map((l) => [l, all.filter((c) => c.lifecycle === l).length]));
    return { total: all.length, count: filtered.length, rows: filtered.slice(0, Number(b.limit) || 50), byStage, dataSource: src() };
  });
  const cleanContact = (b) => {
    const t = (v, n = 120) => String(v ?? '').trim().slice(0, n);
    const email = t(b.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw err(400, `Invalid email: ${email || '(blank)'}`);
    const keyOf = (map, v) => { const x = t(v).toLowerCase(); return Object.keys(map).find((k) => k === x || map[k].name?.toLowerCase() === x || map[k].title?.toLowerCase() === x || map[k].short?.toLowerCase() === x) || ''; };
    const bool = (v) => /^(true|yes|y|1)$/i.test(String(v ?? ''));
    const num = (v) => Math.max(0, Number(v) || 0);
    return {
      firstName: t(b.firstName ?? b.firstname, 60), lastName: t(b.lastName ?? b.lastname, 60), email, company: t(b.company),
      industry: keyOf(INDUSTRIES, b.industry) || 'cross', employees: num(b.employees), region: REGIONS.find((r) => r.toLowerCase() === t(b.region).toLowerCase()) || t(b.region, 40) || 'Unassigned',
      targetAccount: bool(b.targetAccount), persona: keyOf(PERSONAS, b.persona ?? b.jobtitle) || t(b.persona ?? b.jobtitle, 60) || 'Unknown', contactType: /candidate|job/i.test(String(b.contactType ?? '')) ? 'candidate' : 'client',
      serviceInterest: keyOf(SERVICE_LINES, b.serviceInterest) || Object.keys(SERVICE_LINES)[0], source: t(b.source, 40) || 'Manual entry', owner: t(b.owner, 60) || 'Unassigned',
      downloads: num(b.downloads), emailClicks: num(b.emailClicks), webinarAttended: bool(b.webinarAttended), pricingVisit: bool(b.pricingVisit), meetingBooked: bool(b.meetingBooked), daysInactive: num(b.daysInactive),
      ...(b.lifecycle && LIFECYCLE.includes(b.lifecycle) ? { lifecycleOverride: b.lifecycle } : {}),
    };
  };
  on('POST', '/hub/contacts', (q, b) => {
    const c = cleanContact(b); if (store.list('contacts').some((x) => x.email === c.email)) throw err(409, 'A contact with this email already exists');
    return withLifecycle(store.insert('contacts', c, 'ct'), rules());
  });
  on('POST', '/hub/contacts/import', (q, b) => {
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : []; if (!rows.length) throw err(400, 'No rows to import');
    const seen = new Set(store.list('contacts').map((x) => x.email)); let added = 0; const skipped = [];
    rows.forEach((r, i) => { try { const c = cleanContact(r); if (seen.has(c.email)) { skipped.push(`Row ${i + 2}: duplicate ${c.email}`); return; } seen.add(c.email); store.insert('contacts', c, 'ct'); added++; } catch (e) { skipped.push(`Row ${i + 2}: ${e.message}`); } });
    return { added, skipped: skipped.length, problems: skipped.slice(0, 20) };
  });
  on('DELETE', '/hub/contacts/:id', (q, b, p) => ({ deleted: store.remove('contacts', p.id) }));
  on('PUT', '/hub/contacts/:id', (q, b, p) => {
    const c = store.get('contacts', p.id); if (!c) throw err(404, 'Contact not found');
    const patch = {}; if (b.lifecycle && LIFECYCLE.includes(b.lifecycle)) patch.lifecycleOverride = b.lifecycle; if (b.leadStatus && LEAD_STATUS.includes(b.leadStatus)) patch.leadStatus = b.leadStatus; if (b.owner) patch.owner = String(b.owner).slice(0, 60);
    return withLifecycle(store.update('contacts', p.id, patch), rules());
  });
  on('GET', '/hub/lists', () => { const all = contacts(); return store.list('lists').map((l) => ({ ...l, size: l.type === 'active' ? applyFilters(all, l.conditions).length : (l.memberIds || []).length })); });
  on('POST', '/hub/lists', (q, b) => {
    if (!b.name) throw err(400, 'List name required');
    const conds = Array.isArray(b.conditions) ? b.conditions.slice(0, 20) : [];
    const rec = { name: String(b.name).slice(0, 120), type: b.type === 'static' ? 'static' : 'active', conditions: conds };
    if (rec.type === 'static') rec.memberIds = applyFilters(contacts(), conds).map((c) => c.id);
    return store.insert('lists', rec, 'lst');
  });
  on('DELETE', '/hub/lists/:id', (q, b, p) => ({ deleted: store.remove('lists', p.id) }));
  on('GET', '/hub/scoring', () => {
    const rl = rules(); const all = contacts().filter((c) => c.contactType === 'client');
    const bands = [0, 20, 40, 60, 80, 100].map((lo, i, a) => ({ band: i === a.length - 1 ? `${lo}+` : `${lo}–${a[i + 1] - 1}`, count: all.filter((c) => c.score >= lo && (i === a.length - 1 || c.score < a[i + 1])).length }));
    return { rules: rl, distribution: bands, mqls: all.filter((c) => c.isMql).length, clients: all.length };
  });
  on('PUT', '/hub/scoring', (q, b) => {
    const cur = rules(); const clean = (arr, old) => (Array.isArray(arr) ? arr : old).slice(0, 30).map((r, i) => ({ id: r.id || `r${i}`, label: String(r.label || '').slice(0, 160), field: String(r.field), op: ['in', 'is', 'gte', 'per'].includes(r.op) ? r.op : 'is', value: String(r.value ?? ''), points: Math.max(-100, Math.min(100, Number(r.points) || 0)) }));
    return store.setDoc('hubScoring', { mqlThreshold: Number(b.mqlThreshold ?? cur.mqlThreshold) || 60, minFit: Number(b.minFit ?? cur.minFit) || 0, fit: clean(b.fit, cur.fit), engagement: clean(b.engagement, cur.engagement) });
  });
  on('POST', '/hub/scoring/reset', () => store.setDoc('hubScoring', DEFAULT_SCORING));
  on('GET', '/hub/deals', () => { ensure(); const ds = store.list('deals'); return { stages: DEAL_STAGES.map((s) => ({ stage: s, deals: ds.filter((d) => d.stage === s), total: ds.filter((d) => d.stage === s).reduce((a, d) => a + d.amount, 0) })), dataSource: src() }; });
  on('PUT', '/hub/deals/:id', (q, b, p) => { if (!store.get('deals', p.id)) throw err(404, 'Deal not found'); if (b.stage && !DEAL_STAGES.includes(b.stage)) throw err(400, 'Unknown stage'); return store.update('deals', p.id, { ...(b.stage ? { stage: b.stage } : {}), ...(b.amount ? { amount: Number(b.amount) } : {}) }); });
  on('POST', '/hub/deals', (q, b) => { if (!b.name) throw err(400, 'Deal name required'); return store.insert('deals', { name: String(b.name).slice(0, 160), company: String(b.company || '').slice(0, 120), amount: Number(b.amount) || 0, stage: DEAL_STAGES.includes(b.stage) ? b.stage : 'Discovery', owner: String(b.owner || 'Unassigned').slice(0, 60), closeDate: b.closeDate || null }, 'dl'); });
  on('GET', '/hub/forms', () => { ensure(); return store.list('forms').map((f) => ({ ...f, embed: formEmbed(f) })); });
  on('POST', '/hub/forms', (q, b) => { if (!b.name) throw err(400, 'Form name required'); return store.insert('forms', { name: String(b.name).slice(0, 120), fields: (b.fields || []).slice(0, 30), hidden: (b.hidden || []).slice(0, 10), consent: b.consent || 'region', submitText: String(b.submitText || 'Submit').slice(0, 40), redirect: b.redirect || 'thank-you' }, 'frm'); });
  on('PUT', '/hub/forms/:id', (q, b, p) => { if (!store.get('forms', p.id)) throw err(404, 'Form not found'); return store.update('forms', p.id, { ...(b.name ? { name: String(b.name).slice(0, 120) } : {}), ...(Array.isArray(b.fields) ? { fields: b.fields.slice(0, 30) } : {}), ...(Array.isArray(b.hidden) ? { hidden: b.hidden.slice(0, 10) } : {}), ...(b.submitText ? { submitText: String(b.submitText).slice(0, 40) } : {}) }); });
  on('DELETE', '/hub/forms/:id', (q, b, p) => ({ deleted: store.remove('forms', p.id) }));
  on('GET', '/hub/emails', () => store.list('emails'));
  on('POST', '/hub/emails', (q, b) => { if (!b.name) throw err(400, 'Email name required'); return store.insert('emails', { name: String(b.name).slice(0, 120), subject: String(b.subject || '').slice(0, 150), subjectB: String(b.subjectB || '').slice(0, 150), preview: String(b.preview || '').slice(0, 150), body: String(b.body || '').slice(0, 20000), ctaText: String(b.ctaText || '').slice(0, 60), listId: b.listId || null, status: 'Draft' }, 'eml'); });
  on('PUT', '/hub/emails/:id', (q, b, p) => { const e = store.get('emails', p.id); if (!e) throw err(404, 'Email not found'); const patch = {}; for (const k of ['name', 'subject', 'subjectB', 'preview', 'body', 'ctaText', 'listId']) if (b[k] !== undefined) patch[k] = b[k] === null ? null : String(b[k]).slice(0, k === 'body' ? 20000 : 150); if (b.status && ['Draft', 'In review', 'Approved', 'Scheduled (mock)'].includes(b.status)) patch.status = b.status; return store.update('emails', p.id, patch); });
  on('POST', '/hub/emails/preview', (q, b) => ({ html: renderEmailHtml(b, getBrand()) }));
  on('POST', '/hub/emails/:id/send-test', (q, b, p) => { if (!store.get('emails', p.id)) throw err(404, 'Email not found'); return { sent: false, mode: 'mock', message: 'Mock test send. Nothing was emailed. With HubSpot connected this would call the marketing email API.' }; });
}
