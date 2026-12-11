// Source watchlist: the regular list of publications the team checks by hand,
// how often, and by whom. Items found are added to the research library
// manually (with a link back to the watchlist source).
// Shared by the server and the browser demo through the same `on(method, path, fn)` adapter.

export const FREQUENCIES = { Weekly: 7, Fortnightly: 14, Monthly: 30 };

// Suggested starter list: publishers already cited in the research library plus
// well-known official sources. Homepage/newsroom URLs only, no claims about
// content. Marked `starter: true` so the UI can label them as suggestions.
const STARTER = [
  ['Staffing Industry Analysts', 'https://www.staffingindustry.com/', 'Staffing Market', 'Weekly', 'Global', 'Staffing market news, MSP/VMS and rankings'],
  ['American Staffing Association', 'https://americanstaffing.net/', 'Staffing Market', 'Weekly', 'North America', 'ASA Staffing Index and US staffing trends'],
  ['Bullhorn blog', 'https://www.bullhorn.com/blog/', 'AI in Staffing', 'Fortnightly', 'Global', 'Staffing technology and AI adoption'],
  ['SAP News Center', 'https://news.sap.com/', 'SAP & Enterprise Tech', 'Weekly', 'Global', 'SAP/BTP product news, S/4HANA deadlines'],
  ['The Register', 'https://www.theregister.com/', 'SAP & Enterprise Tech', 'Weekly', 'Global', 'Enterprise IT, SAP and cloud news'],
  ['SiliconANGLE', 'https://siliconangle.com/', 'SAP & Enterprise Tech', 'Weekly', 'Global', 'Cloud, data and AI vendor news'],
  ['Gartner Newsroom', 'https://www.gartner.com/en/newsroom', 'Consulting & Digital Transformation', 'Fortnightly', 'Global', 'IT spending forecasts and surveys'],
  ['McKinsey Insights', 'https://www.mckinsey.com/featured-insights', 'Consulting & Digital Transformation', 'Monthly', 'Global', 'Workforce, AI and transformation research'],
  ['Forrester blogs', 'https://www.forrester.com/blogs/', 'B2B Marketing', 'Monthly', 'Global', 'B2B buying and marketing research'],
  ['HubSpot Marketing blog', 'https://blog.hubspot.com/marketing', 'B2B Marketing', 'Monthly', 'Global', 'Marketing tactics and HubSpot features'],
  ['US BLS Employment Situation', 'https://www.bls.gov/news.release/empsit.toc.htm', 'Skills & Labor Data', 'Monthly', 'North America', 'Monthly jobs report, temp help employment'],
  ['Jobs and Skills Australia', 'https://www.jobsandskills.gov.au/', 'Skills & Labor Data', 'Monthly', 'Australia', 'Skills shortages and labour market data'],
  ['Randstad', 'https://www.randstadusa.com/', 'Competitor Activity', 'Monthly', 'North America', 'Competitor: offers, campaigns, positioning'],
  ['The Adecco Group', 'https://www.adeccogroup.com/', 'Competitor Activity', 'Monthly', 'Global', 'Competitor: results, acquisitions, Akkodis'],
  ['Insight Global', 'https://insightglobal.com/', 'Competitor Activity', 'Monthly', 'North America', 'Competitor: IT staffing and consulting moves'],
  ['TEKsystems', 'https://www.teksystems.com/', 'Competitor Activity', 'Monthly', 'Global', 'Competitor: IT services and research reports'],
];

const S = (v, n) => String(v ?? '').trim().slice(0, n);
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

function clean(b, prev = {}) {
  const r = { ...prev };
  if (b.name !== undefined) r.name = S(b.name, 120);
  if (b.url !== undefined) r.url = S(b.url, 500);
  if (b.topic !== undefined) r.topic = S(b.topic, 60) || 'Staffing Market';
  if (b.region !== undefined) r.region = S(b.region, 40) || 'Global';
  if (b.frequency !== undefined) r.frequency = FREQUENCIES[b.frequency] ? b.frequency : 'Weekly';
  if (b.owner !== undefined) r.owner = S(b.owner, 80);
  if (b.notes !== undefined) r.notes = S(b.notes, 300);
  if (!r.name) throw bad('Source name is required');
  if (!/^https?:\/\/[^\s]+$/i.test(r.url || '')) throw bad('A valid http(s) URL is required');
  return r;
}

// Status for one source as of `now`: due when never checked or the interval has passed.
export function statusOf(s, now = new Date()) {
  const days = FREQUENCIES[s.frequency] || 7;
  if (!s.lastChecked) return { due: true, nextDue: null, label: 'Not checked yet' };
  const next = new Date(new Date(s.lastChecked).getTime() + days * 864e5);
  return { due: next <= now, nextDue: next.toISOString().slice(0, 10), label: next <= now ? 'Due' : 'Up to date' };
}

export function registerSources(on, store) {
  const ensure = () => {
    if (store.getDoc('__sources_seeded', false)) return;
    for (const [name, url, topic, frequency, region, notes] of STARTER)
      store.insert('sources', { name, url, topic, frequency, region, notes, owner: '', starter: true, lastChecked: null, checks: [] }, 'src');
    store.setDoc('__sources_seeded', true);
  };
  const itemsFrom = (id) => store.list('research').filter((r) => r.sourceId === id);
  const view = (s, now) => {
    const items = itemsFrom(s.id);
    return { ...s, ...statusOf(s, now), itemsAdded: items.length, lastItemAt: items.map((r) => r.createdAt || '').sort().pop() || null };
  };

  on('GET', '/sources', () => {
    ensure();
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString();
    const sources = store.list('sources').map((s) => view(s, now)).sort((a, b) => (b.due - a.due) || a.name.localeCompare(b.name));
    const research = store.list('research');
    return {
      sources,
      frequencies: Object.keys(FREQUENCIES),
      summary: {
        total: sources.length,
        due: sources.filter((s) => s.due).length,
        checkedThisWeek: sources.filter((s) => s.lastChecked && s.lastChecked >= weekAgo).length,
        itemsThisWeek: research.filter((r) => r.sourceId && (r.createdAt || '') >= weekAgo).length,
        unassigned: sources.filter((s) => !s.owner).length,
      },
    };
  });
  on('POST', '/sources', (q, b) => { ensure(); return store.insert('sources', { ...clean({ topic: '', region: '', frequency: 'Weekly', owner: '', notes: '', ...b }), starter: false, lastChecked: null, checks: [] }, 'src'); });
  on('PUT', '/sources/:id', (q, b, p) => {
    const s = store.get('sources', p.id); if (!s) throw Object.assign(new Error('Source not found'), { status: 404 });
    return store.update('sources', p.id, { ...clean(b, s), starter: false });
  });
  on('DELETE', '/sources/:id', (q, b, p) => ({ deleted: store.remove('sources', p.id) }));
  // Mark a source as checked (optionally with who checked it and a short note, e.g. "nothing new").
  on('POST', '/sources/:id/check', (q, b, p) => {
    const s = store.get('sources', p.id); if (!s) throw Object.assign(new Error('Source not found'), { status: 404 });
    const at = new Date().toISOString();
    const checks = [{ at, by: S(b.by, 80), note: S(b.note, 200) }, ...(s.checks || [])].slice(0, 20);
    return view(store.update('sources', p.id, { lastChecked: at, checks }), new Date());
  });
  on('POST', '/sources/restore-starter', () => {
    const have = new Set(store.list('sources').map((s) => s.url));
    let added = 0;
    for (const [name, url, topic, frequency, region, notes] of STARTER)
      if (!have.has(url)) { store.insert('sources', { name, url, topic, frequency, region, notes, owner: '', starter: true, lastChecked: null, checks: [] }, 'src'); added++; }
    store.setDoc('__sources_seeded', true);
    return { added };
  });
}
