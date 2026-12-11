// Revenue & campaign performance analytics.
// SAMPLE DATA ONLY until HubSpot/Bullhorn/Power BI are connected. Every
// response carries dataSource:'sample' so the UI can label it.

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const CAMPAIGNS = [
  { id: 'sc1', name: 'SAP 2027 Countdown', serviceLine: 'SAP & SAP BTP', industry: 'Manufacturing', region: 'Europe', channel: 'LinkedIn + Events', cost: 85000, quality: 1.25, volume: 0.9 },
  { id: 'sc2', name: 'Cloud Talent Gap Report', serviceLine: 'Cloud', industry: 'Technology', region: 'North America', channel: 'Content syndication', cost: 60000, quality: 0.7, volume: 1.6 },
  { id: 'sc3', name: 'MSP Maturity Assessment', serviceLine: 'MSP & Workforce', industry: 'Financial Services', region: 'North America', channel: 'Webinar + Email', cost: 70000, quality: 1.35, volume: 0.7 },
  { id: 'sc4', name: 'GCC Scale-Up India', serviceLine: 'IT Staffing', industry: 'Technology', region: 'India', channel: 'LinkedIn + Events', cost: 40000, quality: 1.05, volume: 1.3 },
  { id: 'sc5', name: 'AI Pilot to Production', serviceLine: 'AI Services', industry: 'Cross-industry', region: 'UK', channel: 'Webinar + LinkedIn', cost: 55000, quality: 0.95, volume: 1.0 },
  { id: 'sc6', name: 'Finance Interim Talent', serviceLine: 'Professional Staffing', industry: 'Financial Services', region: 'UK', channel: 'Paid search', cost: 35000, quality: 0.8, volume: 1.1 },
  { id: 'sc7', name: 'Healthcare IT Staffing', serviceLine: 'IT Staffing', industry: 'Healthcare', region: 'North America', channel: 'ABM', cost: 50000, quality: 1.15, volume: 0.6 },
  { id: 'sc8', name: 'APAC Digital Transformation', serviceLine: 'Digital Transformation', industry: 'Retail', region: 'APAC', channel: 'Events + Partner', cost: 45000, quality: 0.6, volume: 0.8 },
];
const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];

let cache = null;
export function sampleData() {
  if (cache) return cache;
  const r = rng(42);
  const rows = [];
  for (const c of CAMPAIGNS) {
    MONTHS.forEach((m, mi) => {
      const ramp = [0.6, 0.9, 1.1, 1.15, 1.05, 0.7][mi];
      const sessions = Math.round((2200 + r() * 1400) * c.volume * ramp);
      const lpConv = 0.035 + r() * 0.03;
      const leads = Math.round(sessions * lpConv);
      const emailsSent = Math.round(3000 * c.volume * ramp);
      const opens = Math.round(emailsSent * (0.32 + r() * 0.12));
      const clicks = Math.round(opens * (0.07 + r() * 0.06));
      const downloads = Math.round(leads * (0.55 + r() * 0.2));
      const registrations = /Webinar|Events/.test(c.channel) ? Math.round(leads * (0.3 + r() * 0.3)) : Math.round(leads * 0.05);
      const mqls = Math.round(leads * (0.22 + r() * 0.1) * c.quality);
      const sqls = Math.round(mqls * (0.22 + r() * 0.12) * c.quality);
      const meetings = Math.round(sqls * (0.75 + r() * 0.2));
      const opps = Math.round(meetings * (0.3 + r() * 0.15) * c.quality);
      const avgDeal = 60000 + r() * 90000; // first-year contract value
      const sourcedPipeline = Math.round(opps * avgDeal);
      const influencedPipeline = Math.round(sourcedPipeline * (1.6 + r() * 0.9));
      const wonDeals = mi < 2 ? 0 : opps * (0.10 + r() * 0.08) * c.quality * c.quality; // expected value of deals won
      const closedWon = Math.round(wonDeals * avgDeal * 0.6);
      rows.push({ campaignId: c.id, month: m, sessions, lpConversions: leads, emailsSent, opens, clicks, downloads, registrations, leads, mqls, sqls, meetings, opps, sourcedPipeline, influencedPipeline, closedWon, cost: Math.round((c.cost / MONTHS.length) * ramp) });
    });
  }
  cache = { campaigns: CAMPAIGNS, months: MONTHS, rows };
  return cache;
}

const SUM_KEYS = ['sessions', 'lpConversions', 'emailsSent', 'opens', 'clicks', 'downloads', 'registrations', 'leads', 'mqls', 'sqls', 'meetings', 'opps', 'sourcedPipeline', 'influencedPipeline', 'closedWon', 'cost'];
function sum(rows) { const o = Object.fromEntries(SUM_KEYS.map((k) => [k, 0])); for (const r of rows) for (const k of SUM_KEYS) o[k] += r[k]; return derive(o); }
function derive(o) {
  return { ...o,
    lpConversionRate: o.sessions ? o.lpConversions / o.sessions : 0,
    openRate: o.emailsSent ? o.opens / o.emailsSent : 0,
    ctr: o.opens ? o.clicks / o.opens : 0,
    mqlRate: o.leads ? o.mqls / o.leads : 0,
    sqlRate: o.mqls ? o.sqls / o.mqls : 0,
    oppRate: o.sqls ? o.opps / o.sqls : 0,
    cpl: o.leads ? o.cost / o.leads : 0,
    costPerOpp: o.opps ? o.cost / o.opps : 0,
    roi: o.cost ? (o.closedWon - o.cost) / o.cost : 0,
    pipelineToCost: o.cost ? o.sourcedPipeline / o.cost : 0,
  };
}

// Live dataset: results the team logs per campaign and month (no synthetic numbers).
export const RESULT_FIELDS = ['cost', 'sessions', 'emailsSent', 'opens', 'clicks', 'downloads', 'registrations', 'leads', 'mqls', 'sqls', 'meetings', 'opps', 'sourcedPipeline', 'influencedPipeline', 'closedWon'];
export function liveData(campaigns, results) {
  const camps = new Map(campaigns.map((c) => [c.id, c]));
  for (const r of results) if (!camps.has(r.campaignId)) camps.set(r.campaignId, { id: r.campaignId, name: r.campaignName || r.campaignId, serviceLine: 'Unassigned', industry: 'Unassigned', region: 'Unassigned', channel: '' });
  const rows = results.map((r) => ({ ...Object.fromEntries(RESULT_FIELDS.map((k) => [k, Number(r[k]) || 0])), lpConversions: Number(r.leads) || 0, campaignId: r.campaignId, month: r.month }));
  const used = new Set(rows.map((r) => r.campaignId));
  return { campaigns: [...camps.values()].filter((c) => used.has(c.id)), months: [...new Set(rows.map((r) => r.month))].sort(), rows, live: true };
}

export function summary(filters = {}, data) {
  const d = data || sampleData();
  const camps = d.campaigns.filter((c) => (!filters.region || c.region === filters.region) && (!filters.serviceLine || c.serviceLine === filters.serviceLine) && (!filters.industry || c.industry === filters.industry));
  const ids = new Set(camps.map((c) => c.id));
  const rows = d.rows.filter((r) => ids.has(r.campaignId) && (!filters.from || r.month >= filters.from) && (!filters.to || r.month <= filters.to));
  const totals = sum(rows);
  const byCampaign = camps.map((c) => ({ ...c, ...sum(rows.filter((r) => r.campaignId === c.id)) }));
  const byMonth = d.months.filter((m) => rows.some((r) => r.month === m)).map((m) => ({ month: m, ...sum(rows.filter((r) => r.month === m)) }));
  const group = (key) => [...new Set(camps.map((c) => c[key]))].map((v) => ({ key: v, ...sum(rows.filter((r) => camps.find((c) => c.id === r.campaignId)[key] === v)) }));
  return {
    dataSource: d.live ? 'live' : 'sample', empty: !rows.length,
    note: d.live ? 'Results logged by your team in Revenue Analytics → Log results.' : 'Synthetic sample data generated for demonstration. Not connected to HubSpot, Bullhorn or Power BI.',
    filtersApplied: filters, totals, byCampaign, byMonth,
    byServiceLine: group('serviceLine'), byIndustry: group('industry'), byRegion: group('region'),
    dimensions: { regions: [...new Set(d.campaigns.map((c) => c.region))], serviceLines: [...new Set(d.campaigns.map((c) => c.serviceLine))], industries: [...new Set(d.campaigns.map((c) => c.industry))], months: d.months },
    funnel: ['leads', 'mqls', 'sqls', 'meetings', 'opps'].map((k) => ({ stage: k, value: totals[k] })),
  };
}

const pct = (x) => `${(x * 100).toFixed(1)}%`;
const money = (x) => `$${Math.round(x).toLocaleString('en-US')}`;

// Rule-based question answering over the (sample) dataset. Returns the answer,
// the evidence table and the method, so users can check the reasoning.
export function answerQuestion(q, filters = {}, data) {
  const s = summary(filters, data);
  const t = (q || '').toLowerCase();
  const top = (arr, k, dir = -1) => [...arr].sort((a, b) => dir * (a[k] - b[k]));
  const res = (answer, method, table) => ({ question: q, answer, method, table, dataSource: s.dataSource });
  if (s.empty) return res('No results logged yet. Add monthly results per campaign in **Revenue Analytics → Log results** and ask again.', 'No data to analyse.', { columns: [], rows: [] });

  if (/drop|leak|funnel|stage/.test(t)) {
    const st = s.totals;
    const steps = [['Lead → MQL', st.mqls / st.leads, 0.35], ['MQL → SQL', st.sqls / st.mqls, 0.30], ['SQL → Meeting', st.meetings / st.sqls, 0.80], ['Meeting → Opportunity', st.opps / st.meetings, 0.50]];
    const worst = [...steps].sort((a, b) => a[1] / a[2] - b[1] / b[2])[0];
    return res(`The biggest drop-off relative to benchmark is **${worst[0]}** at ${pct(worst[1])} vs a ${pct(worst[2])} planning benchmark. Focus on qualification criteria and sales follow-up speed at this stage.`, 'Stage conversion rates across all filtered campaigns compared with planning benchmarks (editable assumptions).', { columns: ['Stage', 'Conversion', 'Benchmark'], rows: steps.map((x) => [x[0], pct(x[1]), pct(x[2])]) });
  }
  if (/service line/.test(t)) {
    const r = top(s.byServiceLine, 'sourcedPipeline');
    return res(`**${r[0].key}** generated the most marketing-sourced pipeline (${money(r[0].sourcedPipeline)}), followed by ${r[1]?.key} (${money(r[1]?.sourcedPipeline || 0)}).`, 'Sum of sourced pipeline by service line.', { columns: ['Service line', 'Sourced pipeline', 'Influenced pipeline', 'Cost'], rows: r.map((x) => [x.key, money(x.sourcedPipeline), money(x.influencedPipeline), money(x.cost)]) });
  }
  if (/industr/.test(t)) {
    const r = top(s.byIndustry.map((x) => ({ ...x, l2o: x.leads ? x.opps / x.leads : 0 })), 'l2o');
    return res(`**${r[0].key}** converted best: ${pct(r[0].l2o)} of leads became opportunities.`, 'Lead-to-opportunity rate by industry.', { columns: ['Industry', 'Leads', 'Opps', 'Lead→Opp'], rows: r.map((x) => [x.key, x.leads, x.opps, pct(x.l2o)]) });
  }
  if (/region|geograph|country/.test(t)) {
    const r = top(s.byRegion, 'sourcedPipeline');
    return res(`**${r[0].key}** leads on sourced pipeline (${money(r[0].sourcedPipeline)}).`, 'Sourced pipeline by region.', { columns: ['Region', 'Leads', 'Pipeline', 'ROI'], rows: r.map((x) => [x.key, x.leads, money(x.sourcedPipeline), pct(x.roi)]) });
  }
  if (/quality|qualified/.test(t)) {
    const r = top(s.byCampaign.map((x) => ({ ...x, q: x.leads ? x.sqls / x.leads : 0 })), 'q');
    return res(`**${r[0].name}** produced the highest-quality leads: ${pct(r[0].q)} of leads became SQLs (MQL→SQL ${pct(r[0].sqlRate)}).`, 'Lead quality = SQLs ÷ leads; ties broken by MQL→SQL rate.', { columns: ['Campaign', 'Leads', 'SQLs', 'Lead→SQL'], rows: r.map((x) => [x.name, x.leads, x.sqls, pct(x.q)]) });
  }
  if (/optimi|underperform|worst|fix|attention/.test(t)) {
    const avgCpl = s.totals.cpl;
    const flagged = s.byCampaign.map((x) => ({ ...x, issues: [x.roi < 0.5 && `ROI ${pct(x.roi)}`, x.cpl > avgCpl * 1.25 && `CPL ${money(x.cpl)} vs avg ${money(avgCpl)}`, x.sqlRate < 0.25 && `MQL→SQL ${pct(x.sqlRate)}`, x.lpConversionRate < 0.045 && `LP conversion ${pct(x.lpConversionRate)}`].filter(Boolean) })).filter((x) => x.issues.length).sort((a, b) => b.issues.length - a.issues.length);
    return res(flagged.length ? `${flagged.length} campaign(s) need optimisation. Top priority: **${flagged[0].name}** (${flagged[0].issues.join('; ')}).` : 'No campaigns breach the optimisation thresholds.', 'Flags: ROI < 50%, CPL > 125% of average, MQL→SQL < 25%, landing-page conversion < 4.5%.', { columns: ['Campaign', 'Issues'], rows: flagged.map((x) => [x.name, x.issues.join('; ')]) });
  }
  if (/cheap|cost per|cpl/.test(t)) {
    const r = top(s.byCampaign, 'cpl', 1);
    return res(`Lowest cost per lead: **${r[0].name}** (${money(r[0].cpl)}). Lowest cost per opportunity: **${top(s.byCampaign, 'costPerOpp', 1)[0].name}**.`, 'Cost ÷ leads and cost ÷ opportunities.', { columns: ['Campaign', 'CPL', 'Cost/Opp'], rows: r.map((x) => [x.name, money(x.cpl), money(x.costPerOpp)]) });
  }
  // default: best campaign
  const r = top(s.byCampaign, 'roi');
  return res(`**${r[0].name}** performed best on ROI (${pct(r[0].roi)}) with ${money(r[0].closedWon)} closed-won from ${money(r[0].cost)} spend. By sourced pipeline the leader is **${top(s.byCampaign, 'sourcedPipeline')[0].name}**.`, 'ROI = (closed-won revenue − cost) ÷ cost. Note: revenue, not gross margin — switch to margin when finance data is connected.', { columns: ['Campaign', 'Cost', 'Pipeline', 'Closed-won', 'ROI'], rows: r.map((x) => [x.name, money(x.cost), money(x.sourcedPipeline), money(x.closedWon), pct(x.roi)]) });
}
