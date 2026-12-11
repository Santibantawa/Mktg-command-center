// Market intelligence: search/filter over the sourced library, weekly report,
// gap and opportunity analysis, and an optional live web-search adapter.
import { store } from '../store.js?v=mxipq5ye';

const TOPIC_TO_SL = {
  'IT Staffing': ['it_staffing', 'cloud'], 'MSP & Workforce Solutions': ['msp_workforce'], 'AI in Staffing': ['ai_services', 'talent_advisory'],
  'SAP & Enterprise Tech': ['sap_btp'], 'Consulting & Digital Transformation': ['tech_consulting', 'digital_transformation', 'ai_services'],
  'Skills & Labor Data': ['it_staffing', 'professional_staffing'], 'Staffing Market': ['it_staffing', 'professional_staffing', 'msp_workforce'],
};
const GEO_TO_REGION = { us: 'North America', uk: 'UK', europe: 'Europe', india: 'India', apac: 'APAC', australia: 'Australia' };

export function items() { return store.list('research'); }

export function searchResearch({ q = '', region = '', topic = '', industry = '', claimType = '', from = '', to = '', momentum = '' } = {}) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return items().filter((r) => {
    const hay = `${r.title} ${r.summary} ${r.source} ${r.topic} ${r.region} ${r.key_stat || ''} ${r.relevance || ''}`.toLowerCase();
    if (terms.length && !terms.every((t) => hay.includes(t))) return false;
    if (region && r.region !== region) return false;
    if (topic && r.topic !== topic) return false;
    if (industry && r.industry !== industry) return false;
    if (claimType && r.claim_type !== claimType) return false;
    if (momentum && r.momentum !== momentum) return false;
    if (from && (!r.date || r.date < from)) return false;
    if (to && (!r.date || r.date.slice(0, to.length) > to)) return false;
    return true;
  }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

// Items relevant to a campaign (service line + geography) for the strategy generator.
export function relevantFor({ serviceLine, geography }) {
  const region = GEO_TO_REGION[geography];
  return items()
    .map((r) => ({ r, s: ((TOPIC_TO_SL[r.topic] || []).includes(serviceLine) ? 2 : 0) + (r.region === region ? 1.5 : r.region === 'Global' ? 0.5 : 0) + (r.topic === 'B2B Marketing' ? 0.3 : 0) + (r.date && r.date >= '2026-09' ? 0.4 : 0) }))
    .filter((x) => x.s > 0.6).sort((a, b) => b.s - a.s).map((x) => x.r);
}

export function weeklyReport({ region = '', since = '' } = {}, trends = []) {
  const list = searchResearch({ region, from: since });
  const by = (k) => list.reduce((m, r) => ((m[r[k]] ??= []).push(r), m), {});
  const topics = by('topic');
  const cite = (r) => `${r.title} — *${r.source}*${r.date ? `, ${r.date}` : ', date unconfirmed'} [${r.claim_type}]${r.url ? ` ([link](${r.url}))` : ''}`;
  const md = [
    `# Weekly Industry Intelligence Report`,
    `**Generated:** ${new Date().toISOString().slice(0, 10)} · **Scope:** ${region || 'All regions'}${since ? ` · since ${since}` : ''} · **Items:** ${list.length}`,
    `> Items are from the verified source library (search-snippet or fetched). Labels: **fact** = reported data/event, **forecast** = projection, **opinion** = analyst/vendor view. "Implications" are internal analysis, not facts.`,
    `## Headlines`,
    list.slice(0, 5).map((r) => `- ${cite(r)}${r.key_stat ? ` — **${r.key_stat}**` : ''}`).join('\n'),
    ...Object.entries(topics).map(([t, rs]) => `## ${t}\n${rs.map((r) => `- ${cite(r)}\n  - ${r.summary}\n  - _Implication:_ ${r.relevance || '—'}`).join('\n')}`),
    `## What's buzzing`,
    trends.filter((t) => t.status === 'buzzing').map((t) => `- **${t.title}** — ${t.adopt}`).join('\n'),
    `## Losing momentum`,
    trends.filter((t) => t.status === 'losing').map((t) => `- **${t.title}** — ${t.adopt}`).join('\n'),
    `## Recommended campaign opportunities`,
    opportunities(trends).map((o) => `- **${o.title}** (${o.serviceLine}) — ${o.why}`).join('\n'),
    `## Marketing gaps to review`,
    gaps().map((g) => `- ${g}`).join('\n'),
  ].join('\n\n');
  return { markdown: md, count: list.length };
}

export function opportunities() {
  return [
    { title: 'SAP 2027 Countdown programme', serviceLine: 'SAP & SAP BTP', why: 'Sourced evidence of migration backlog and specialist shortage (r15, r16, r17); Sapphire 2027 timing (r31).', evidence: ['r15', 'r16', 'r17', 'r31'], objective: 'pipeline' },
    { title: 'GCC cross-region ABM (US/UK HQ + India centre)', serviceLine: 'IT Staffing / AI Services', why: 'India AI/ML and GCC hiring growth (r13).', evidence: ['r13'], objective: 'abm' },
    { title: 'Contingent workforce maturity assessment', serviceLine: 'MSP & Workforce', why: 'MSP spend and contingent workforce growth (r06, r07).', evidence: ['r06', 'r07'], objective: 'lead_gen' },
    { title: 'AEO refresh of service pages', serviceLine: 'All', why: 'Buyers use AI search; organic CTR falling where AI Overviews appear (r22, r24).', evidence: ['r22', 'r24'], objective: 'awareness' },
    { title: 'Responsible AI talent & delivery POV', serviceLine: 'AI Services', why: 'Agent adoption rising (r19); competitors launching AI practices (r10, r27).', evidence: ['r19', 'r10', 'r27'], objective: 'thought_leadership' },
  ];
}

export function gaps() {
  const counts = items().reduce((m, r) => ((m[r.topic] = (m[r.topic] || 0) + 1), m), {});
  const thin = Object.entries(counts).filter(([, n]) => n <= 2).map(([t]) => t);
  const g = [
    'Proof points: most service-line messaging relies on placeholders — collect time-to-submit, retention and case-study metrics from Bullhorn.',
    'AEO: add FAQ structured content to service pages (see trend t2).',
    'Competitor monitoring is manual; schedule monthly competitor review in Market Intelligence.',
  ];
  if (thin.length) g.push(`Research coverage is thin for: ${thin.join(', ')} — add sources or enable live search.`);
  return g;
}

// Optional live search (Tavily). Code path is implemented but NOT tested without a key.
export async function liveSearch(query) {
  if (typeof process === 'undefined' || !process.env.TAVILY_API_KEY) return { enabled: false, message: 'Live search not configured. Set TAVILY_API_KEY in .env to enable. Library search still works.' };
  const res = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: process.env.TAVILY_API_KEY, query, topic: 'news', days: 60, max_results: 8 }) });
  if (!res.ok) throw new Error(`Search HTTP ${res.status}`);
  const data = await res.json();
  return { enabled: true, results: (data.results || []).map((r) => ({ title: r.title, url: r.url, snippet: r.content, date: r.published_date || null, status: 'unreviewed' })) };
}
