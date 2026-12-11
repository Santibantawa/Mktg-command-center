// Template-mode campaign strategy generator.
// Produces the 25-section strategy deterministically from the inputs and the
// knowledge base. Used when no AI provider is configured, and as the fallback
// when an AI call fails or returns invalid output.
import { SERVICE_LINES, PERSONAS, INDUSTRIES, GEOGRAPHIES, OBJECTIVES, CHANNELS, FUNNEL_ASSUMPTIONS, pick } from './knowledge.js?v=mxipq5ye';

export const SECTION_DEFS = [
  ['market_research', 'Market research'],
  ['industry_opportunity', 'Industry opportunity'],
  ['competitor_analysis', 'Competitor analysis'],
  ['icp', 'Ideal customer profile'],
  ['buyer_personas', 'Buyer personas'],
  ['pain_points', 'Pain points'],
  ['value_proposition', 'Value proposition'],
  ['positioning', 'Positioning'],
  ['messaging', 'Campaign messaging'],
  ['theme', 'Campaign theme'],
  ['content_strategy', 'Content strategy'],
  ['landing_page', 'Landing page structure'],
  ['lead_magnets', 'Lead magnet ideas'],
  ['email_campaigns', 'Email campaigns'],
  ['nurture', 'Nurture sequences'],
  ['linkedin', 'LinkedIn content'],
  ['paid_ads', 'Paid advertising recommendations'],
  ['webinar_events', 'Webinar and event recommendations'],
  ['sales_enablement', 'Sales enablement materials'],
  ['hubspot_automation', 'HubSpot automation recommendations'],
  ['timeline', 'Campaign timeline'],
  ['budget', 'Budget allocation'],
  ['kpis', 'KPIs'],
  ['lead_qualification', 'Lead qualification strategy'],
  ['revenue_measurement', 'Revenue measurement strategy'],
];

const OBJECTIVE_MIX = {
  // share of paid budget by channel type, before normalising to the chosen channels
  awareness: { linkedin_ads: 40, abm_display: 15, content_syndication: 5, paid_search: 10, webinar: 10, events: 10, partner: 5, direct_mail: 5 },
  lead_gen: { linkedin_ads: 30, paid_search: 20, content_syndication: 20, webinar: 15, events: 5, partner: 5, abm_display: 5, direct_mail: 0 },
  pipeline: { linkedin_ads: 20, abm_display: 15, events: 25, webinar: 10, direct_mail: 15, paid_search: 10, partner: 5, content_syndication: 0 },
  abm: { abm_display: 25, linkedin_ads: 25, direct_mail: 20, events: 20, webinar: 5, partner: 5, paid_search: 0, content_syndication: 0 },
  launch: { linkedin_ads: 30, paid_search: 15, webinar: 20, events: 15, content_syndication: 10, partner: 10, abm_display: 0, direct_mail: 0 },
  reengage: { linkedin_ads: 20, webinar: 20, events: 25, direct_mail: 20, abm_display: 15, paid_search: 0, content_syndication: 0, partner: 0 },
  event: { linkedin_ads: 35, paid_search: 10, events: 25, webinar: 15, partner: 10, direct_mail: 5, content_syndication: 0, abm_display: 0 },
  thought_leadership: { linkedin_ads: 45, events: 25, webinar: 15, partner: 10, abm_display: 5, paid_search: 0, content_syndication: 0, direct_mail: 0 },
};

const fmtMoney = (n, cur = 'USD') => {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n); }
  catch { return `${cur} ${Math.round(n).toLocaleString('en-US')}`; }
};
const list = (arr) => arr.map((x) => `- ${x}`).join('\n');
const num = (arr) => arr.map((x, i) => `${i + 1}. ${x}`).join('\n');
const table = (head, rows) => `| ${head.join(' | ')} |\n| ${head.map(() => '---').join(' | ')} |\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

export function normaliseInputs(raw = {}) {
  const arr = (v) => (Array.isArray(v) ? v : v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);
  const personas = arr(raw.personas || raw.persona).filter((p) => PERSONAS[p]);
  const channels = arr(raw.channels).filter((c) => CHANNELS[c]);
  return {
    name: String(raw.name || 'Untitled campaign').slice(0, 140),
    serviceLine: SERVICE_LINES[raw.serviceLine] ? raw.serviceLine : 'it_staffing',
    industry: INDUSTRIES[raw.industry] ? raw.industry : 'cross',
    geography: GEOGRAPHIES[raw.geography] ? raw.geography : 'us',
    companyProfile: String(raw.companyProfile || 'Enterprises with 1,000+ employees').slice(0, 600),
    personas: personas.length ? personas : ['cio'],
    objective: OBJECTIVES[raw.objective] ? raw.objective : 'lead_gen',
    problem: String(raw.problem || '').slice(0, 1200),
    budget: Math.max(0, Number(raw.budget) || 0),
    currency: /^[A-Z]{3}$/.test(raw.currency || '') ? raw.currency : 'USD',
    durationWeeks: Math.min(52, Math.max(2, Number(raw.durationWeeks) || 12)),
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate || '') ? raw.startDate : new Date().toISOString().slice(0, 10),
    availableContent: String(raw.availableContent || '').slice(0, 1200),
    channels: channels.length ? channels : ['linkedin_ads', 'linkedin_organic', 'email', 'webinar', 'sales_outreach'],
  };
}

export function computeBudget(inp) {
  const mix = OBJECTIVE_MIX[inp.objective] || OBJECTIVE_MIX.lead_gen;
  const paid = inp.channels.filter((c) => CHANNELS[c].paid);
  const reserveShare = 0.10; // test & optimisation reserve
  const contentShare = 0.15; // content production / design
  const mediaBudget = inp.budget * (1 - reserveShare - contentShare);
  let weights = paid.map((c) => ({ c, w: mix[c] ?? 10 }));
  weights = weights.map((x) => ({ ...x, w: x.w || 5 }));
  const total = weights.reduce((s, x) => s + x.w, 0) || 1;
  const rows = weights.map(({ c, w }) => {
    const amount = paid.length ? (mediaBudget * w) / total : 0;
    const cpl = CHANNELS[c].cplAssumption;
    return { channel: c, name: CHANNELS[c].name, share: amount / (inp.budget || 1), amount, cplAssumption: cpl, estLeads: cpl ? Math.round(amount / cpl) : 0 };
  });
  if (!paid.length && inp.budget) {
    rows.push({ channel: 'organic_ops', name: 'Organic programme support (tools, freelance, promotion)', share: 1 - reserveShare - contentShare, amount: mediaBudget, cplAssumption: null, estLeads: 0 });
  }
  rows.push({ channel: 'content', name: 'Content production & design', share: contentShare, amount: inp.budget * contentShare, cplAssumption: null, estLeads: 0 });
  rows.push({ channel: 'reserve', name: 'Test & optimisation reserve', share: reserveShare, amount: inp.budget * reserveShare, cplAssumption: null, estLeads: 0 });
  return rows;
}

export function computeForecast(inp, budgetRows, assumptions = FUNNEL_ASSUMPTIONS) {
  const a = { ...FUNNEL_ASSUMPTIONS, ...assumptions };
  const paidLeads = budgetRows.reduce((s, r) => s + (r.estLeads || 0), 0);
  // organic channels add a modest planning uplift
  const organicCount = inp.channels.filter((c) => !CHANNELS[c].paid).length;
  const organicLeads = Math.round(paidLeads * 0.06 * organicCount) + organicCount * 5;
  const leads = paidLeads + organicLeads;
  const mqls = Math.round(leads * a.leadToMql);
  const sqls = Math.round(mqls * a.mqlToSql);
  const opps = Math.round(sqls * a.sqlToOpp);
  const won = Math.max(0, Math.round(opps * a.oppToWon));
  const pipeline = opps * a.avgDealSize;
  const revenue = won * a.avgDealSize;
  return { leads, mqls, sqls, opps, won, pipeline, revenue, cpl: leads ? inp.budget / leads : null, costPerOpp: opps ? inp.budget / opps : null, roi: inp.budget ? (revenue - inp.budget) / inp.budget : null, assumptions: a };
}

export function computeTimeline(inp) {
  const w = inp.durationWeeks;
  const prep = Math.max(2, Math.round(w * 0.2));
  const launch = 1;
  const optimise = Math.max(1, Math.round(w * 0.15));
  const run = Math.max(1, w - prep - launch - optimise);
  const phases = [
    { phase: 'Plan & build', weeks: prep, activities: ['Finalise brief and approvals', 'Produce lead magnet and landing page', 'Build HubSpot lists, forms, workflows and UTM plan', 'Sales enablement kit and briefing'] },
    { phase: 'Launch', weeks: launch, activities: ['Go-live checklist', 'Email 1 + LinkedIn launch posts', 'Paid campaigns live', 'SDR sequences start'] },
    { phase: 'In-market', weeks: run, activities: ['Nurture sequence running', 'Webinar / event', 'Weekly performance review and creative rotation', 'Account-level follow-up on engaged buying groups'] },
    { phase: 'Optimise & report', weeks: optimise, activities: ['Reallocate budget to best-performing channels', 'Post-campaign analysis and pipeline attribution', 'Retrospective and learnings log'] },
  ];
  let cursor = inp.startDate;
  return phases.map((p) => { const start = cursor; const end = addDays(start, p.weeks * 7 - 1); cursor = addDays(end, 1); return { ...p, start, end }; });
}

export function generateCampaignTemplate(rawInputs, ctx = {}) {
  const inp = normaliseInputs(rawInputs);
  const brand = ctx.brand?.companyName || 'Your Company';
  const sl = pick(SERVICE_LINES, inp.serviceLine);
  const ind = pick(INDUSTRIES, inp.industry);
  const geo = pick(GEOGRAPHIES, inp.geography);
  const obj = pick(OBJECTIVES, inp.objective);
  const personas = inp.personas.map((p) => ({ id: p, ...PERSONAS[p] }));
  const lead = personas[0];
  const problem = inp.problem || sl.problems[0];
  const research = (ctx.research || []).slice(0, 6);
  const budgetRows = computeBudget(inp);
  const forecast = computeForecast(inp, budgetRows, ctx.assumptions);
  const phases = computeTimeline(inp);
  const themeName = themeFor(inp, sl, ind);
  const cur = inp.currency;

  const s = {};
  s.market_research = [
    `**Scope:** ${sl.name} for ${ind.name} buyers in ${geo.name}.`,
    research.length
      ? `**Relevant intelligence from the Market Intelligence library** (verified sources; open each link before quoting):\n${research.map((r) => `- ${r.title} — *${r.source}${r.date ? `, ${r.date}` : ''}* [${r.claim_type}] ${r.url ? `([source](${r.url}))` : ''}`).join('\n')}`
      : '**No matching items in the intelligence library yet.** Run a search in Market Intelligence or add sources before finalising this section.',
    `**Industry drivers (planning context):**\n${list(ind.drivers)}`,
    `**Talent hotspots in this industry:** ${ind.hotSkills.join(', ')}.`,
    `**Regional considerations (${geo.name}):**\n${list(geo.notes)}`,
    '> _Label: Sources above are facts as published. Drivers and regional notes are analyst guidance — validate with sales and recent win/loss data._',
  ].join('\n\n');

  s.industry_opportunity = [
    `**Opportunity thesis (assumption to validate):** ${ind.name} organisations in ${geo.name} are under pressure from ${ind.drivers.slice(0, 2).map((d) => d.charAt(0).toLowerCase() + d.slice(1)).join(' and ').replace(/s\/4hana/i, 'S/4HANA')}. That creates demand for ${sl.short} where internal teams cannot hire or deliver fast enough.`,
    `**Why now:**\n${list([`${problem}`, `Regulatory and governance demands: ${ind.regulation.join(', ')}`, `Scarce skills: ${ind.hotSkills.slice(0, 3).join(', ')}`])}`,
    `**Where ${brand} can win:** mid-to-large accounts that need speed and specialist depth but find global SIs too slow or expensive for capacity and specialist roles.`,
    `**Validation steps:** pull last 12 months of ${sl.short} opportunities from Bullhorn for ${ind.name}; compare win rate, deal size and cycle time against other industries.`,
  ].join('\n\n');

  s.competitor_analysis = [
    `**Competitive set (${sl.competitorsCategory}):** ${sl.competitorExamples.join(', ')}.`,
    table(['Competitor type', 'Typical positioning (hypothesis)', 'Where they are strong', 'Our angle'], [
      ['Global staffing majors', 'Scale, coverage, preferred-supplier status', 'Volume, MSP programmes, brand', 'Specialist depth and speed on hard-to-fill roles'],
      ['Global SIs / Big-4', 'End-to-end transformation and strategy', 'C-suite access, large programmes', 'Practical delivery capacity at lower cost, flexible commercial models'],
      ['Niche specialists', 'Deep expertise in one skill set', 'Credibility with practitioners', 'Breadth across service lines + global delivery'],
      ['Offshore vendors', 'Lowest rate', 'Cost', 'Blended onshore/offshore with quality controls'],
    ]),
    '**Competitive messaging gaps to exploit (hypotheses):**\n' + list([
      'Most competitors talk about "talent" generically — few publish role-level evidence (time-to-submit, retention).',
      'Few connect staffing capacity to a named business outcome (e.g. a 2027 SAP deadline).',
      'Thought leadership is often trend summaries; practical tools (calculators, checklists) are rarer.',
    ]),
    '> _Label: Positioning entries are hypotheses. Verify against each competitor\'s current website, LinkedIn activity and recent campaigns (use Market Intelligence → Competitor Activity)._',
  ].join('\n\n');

  s.icp = table(['Attribute', 'Definition'], [
    ['Company profile', inp.companyProfile],
    ['Industry', ind.name],
    ['Geography', geo.name],
    ['Trigger events', `New CIO/CHRO, funding or budget cycle, major programme announced, ${inp.serviceLine === 'sap_btp' ? 'ECC 2027 deadline/RISE contract,' : ''} hiring spike for ${ind.hotSkills[0]}, supplier consolidation RFP`],
    ['Tech/talent signals', `Open roles in ${ind.hotSkills.slice(0, 3).join(', ')}; job postings re-posted >30 days; contractor-heavy teams`],
    ['Disqualifiers', 'No budget authority in region; exclusive MSP with no tail-spend access; roles outside our delivery footprint'],
    ['Buying group', personas.map((p) => `${p.title} (${p.role})`).join('; ')],
  ]) + '\n\n> _Signals should be checked in ZoomInfo / LinkedIn Sales Navigator once connected; until then label account data as unverified._';

  s.buyer_personas = personas.map((p) => `### ${p.title} — ${p.role}\n- **Priorities:** ${p.priorities.join('; ')}\n- **Measured on:** ${p.measuredOn.join('; ')}\n- **Pains:** ${p.pains.join('; ')}\n- **Likely objections:** ${p.objections.join('; ')}\n- **Content they consume:** ${p.content.join(', ')}\n- **Best channels:** ${p.channels.join(', ')}\n- **Message angle:** ${p.angle}`).join('\n\n');

  s.pain_points = table(['Pain point', 'Business impact', 'Who feels it', 'How we address it'], [
    [problem, 'Delayed programmes, revenue at risk, overtime cost', lead.title, sl.valueProps[0]],
    ...sl.problems.filter((p) => p !== problem).slice(0, 3).map((p, i) => [p, ['Cost overruns and rework', 'Compliance and delivery risk', 'Lost competitive position'][i] || 'Execution risk', personas[(i + 1) % personas.length].title, sl.valueProps[(i + 1) % sl.valueProps.length]]),
  ]);

  s.value_proposition = [
    `**Core value proposition:** For ${lead.title}s at ${ind.name.toLowerCase()} organisations who are dealing with ${problem.charAt(0).toLowerCase() + problem.slice(1)}, ${brand} provides ${sl.name.toLowerCase()} that ${sl.valueProps[0].charAt(0).toLowerCase() + sl.valueProps[0].slice(1)}. Unlike ${sl.competitorsCategory.toLowerCase()}, we ${sl.valueProps[1] ? sl.valueProps[1].charAt(0).toLowerCase() + sl.valueProps[1].slice(1) : 'combine speed with specialist depth'}.`,
    `**Supporting pillars:**\n${num(sl.valueProps)}`,
    `**Proof points to insert (do not publish without real data):**\n${list(sl.proof)}`,
  ].join('\n\n');

  s.positioning = [
    `**Positioning statement:** ${brand} is the ${sl.short} partner for ${ind.name.toLowerCase()} teams that cannot afford to wait — specialist talent and delivery capacity, matched to your programme, with evidence you can audit.`,
    `**Category:** ${sl.name} (with consulting-led delivery where needed).`,
    `**Primary differentiator:** speed with specialist depth. **Secondary:** flexible models across ${geo.name === 'Global (multi-region)' ? 'regions' : geo.name + ' and global delivery centres'}.`,
    `**What we will NOT claim:** "best-in-class", unverifiable percentages, partner tiers we do not hold.`,
  ].join('\n\n');

  s.messaging = table(['Audience', 'Headline', 'Supporting message', 'Proof / CTA'], personas.map((p) => [
    p.title,
    headlineFor(p.id, sl, inp),
    p.angle,
    `${sl.proof[0]} → CTA: ${sl.leadMagnets[0]}`,
  ])) + `\n\n**Message hierarchy:**\n1. Problem: ${problem}\n2. Cost of inaction: delayed programmes and rising cost of ${ind.hotSkills[0]} talent\n3. Our approach: ${sl.valueProps.slice(0, 2).join('; ')}\n4. Proof: ${sl.proof.slice(0, 2).join('; ')}\n5. Next step: ${sl.leadMagnets[0]}`;

  s.theme = `**Theme:** "${themeName}"\n\n**Creative idea:** Make the hidden cost of an unfilled ${ind.hotSkills[0]} or ${ind.hotSkills[1] || 'specialist'} role visible — every week a critical seat stays open has a measurable cost to the programme. Visuals use a "countdown / open-seat" motif; copy is concrete and role-specific.\n\n**Alternative themes for testing:**\n- "The ${ind.hotSkills[0]} talent gap, by the numbers"\n- "From open role to delivered outcome"\n- "${geo.name === 'India' ? 'Built for GCC scale' : 'Capacity without compromise'}"`;

  const existing = inp.availableContent ? `**Available content to reuse:** ${inp.availableContent}\n\n` : '';
  s.content_strategy = existing + table(['Stage', 'Asset', 'Format', 'Owner', 'Channel'], [
    ['Awareness', `${themeName} — POV article by ${lead.title === 'CIO' ? 'our CTO/practice head' : 'practice head'}`, 'LinkedIn article + blog', 'Content', 'LinkedIn organic, SEO'],
    ['Awareness', 'Data snapshot (3–5 stats from verified sources)', 'Carousel / document ad', 'Content + Design', 'LinkedIn ads'],
    ['Consideration', sl.leadMagnets[0], 'Gated PDF / interactive', 'Content', 'Landing page, paid, email'],
    ['Consideration', `Webinar: ${webinarTitle(sl, ind)}`, 'Live + on-demand', 'Field marketing', 'Email, LinkedIn'],
    ['Decision', `Case study: ${ind.name} ${sl.short} engagement`, 'PDF + web page', 'Content + Sales', 'Sales follow-up, nurture'],
    ['Decision', sl.leadMagnets[2] || sl.leadMagnets[1] || 'Assessment offer', 'Offer / calculator', 'Product marketing', 'SDR sequences, retargeting'],
  ]) + '\n\n**SEO / AEO focus:** target questions buyers ask AI assistants and search engines, e.g. ' + sl.keywords.slice(0, 3).map((k) => `"${k}"`).join(', ') + '. Publish a FAQ block with concise, sourced answers on the landing page and blog.';

  s.landing_page = num([
    `**Hero:** headline "${headlineFor(lead.id, sl, inp)}" + one-line subhead naming the outcome; primary CTA "${ctaFor(sl)}".`,
    '**Problem section:** 3 bullets on the cost of the problem for this audience (use verified stats with citations).',
    `**What you get:** preview of ${sl.leadMagnets[0]} (cover + 3 key takeaways).`,
    '**How we help:** 3 pillars with icons, each tied to a proof point.',
    '**Proof:** client logo strip (approved only), 1 short quote, 1 metric.',
    '**Form:** 5 fields max — first name, last name, business email, company, job role (dropdown); hidden fields for UTM + service line; consent checkbox per region.',
    '**FAQ (AEO):** 4–6 questions written as buyers ask them, with 40–60 word answers.',
    '**Secondary CTA:** "Talk to a specialist" (books a meeting via HubSpot meetings link routed by region).',
    '**Tracking:** HubSpot form with campaign attribution, LinkedIn Insight Tag, GA4 events for scroll and CTA clicks.',
  ]);

  s.lead_magnets = table(['Lead magnet', 'Best for', 'Effort', 'Why it works'], sl.leadMagnets.map((m, i) => [m, personas[i % personas.length].title, ['Medium', 'Low', 'Medium', 'High'][i % 4], ['Practical and specific; easy to act on', 'Benchmarks are rare and shareable', 'Gives sales a reason to follow up', 'Positions us as an advisor, not a vendor'][i % 4]]));

  s.email_campaigns = [
    `**Email 1 — Launch (${lead.title}s, ${geo.name}):**\n- Subject A: "${subjectLines(sl, ind)[0]}"\n- Subject B: "${subjectLines(sl, ind)[1]}"\n- Preview: "${sl.leadMagnets[0]} — built from real ${ind.name.toLowerCase()} engagements."\n- Body outline: problem (2 lines) → one stat with source → what's in the asset → CTA "${ctaFor(sl)}".`,
    `**Email 2 — Value follow-up (day 4, non-openers resend with Subject B).**`,
    `**Email 3 — Webinar invite:** "${webinarTitle(sl, ind)}".`,
    `**Email 4 — Case study + meeting CTA** for engaged contacts.`,
    `**Compliance:** ${geo.privacy}`,
  ].join('\n\n');

  s.nurture = table(['Day', 'Touch', 'Content', 'Goal', 'Exit / branch'], [
    ['0', 'Email', `Deliver ${sl.leadMagnets[0]}`, 'Fulfil promise', '—'],
    ['3', 'Email', 'Top 3 takeaways + one practical tip', 'Build trust', 'Clicked → score +10'],
    ['7', 'Email', `Case study: ${ind.name}`, 'Proof', 'Visited pricing/contact → alert sales'],
    ['10', 'LinkedIn retargeting', 'Webinar promo', 'Multi-touch', '—'],
    ['14', 'Email', `Webinar invite: ${webinarTitle(sl, ind)}`, 'Engage', 'Registered → event track'],
    ['21', 'Email', sl.leadMagnets[1] || 'Benchmark', 'Re-engage', '—'],
    ['28', 'Email (from AE/practice head)', 'Plain-text offer of a 20-min working session', 'Convert', 'Reply/meeting → SQL; no engagement → long-term newsletter'],
  ]);

  s.linkedin = [
    `**Organic (company page + 3–5 executives/practice heads), 3 posts/week for ${inp.durationWeeks} weeks:**`,
    list([
      `Data post: one verified stat about ${ind.hotSkills[0]} demand + what it means for ${lead.title}s.`,
      `Practitioner post: "What we learned staffing 3 ${sl.short} programmes in ${ind.name.toLowerCase()}" (lessons, no client names without approval).`,
      'Myth vs. reality carousel on the core problem.',
      `Behind-the-scenes: how our ${sl.short} screening works (scorecard).`,
      'Webinar countdown and speaker posts.',
    ]),
    '**Paid formats:** Thought Leader ads (boost executive posts), Document ads (gated preview of the lead magnet with native lead gen form), Conversation ads for event invites to engaged audiences.',
    `**Targeting:** job titles/functions matching ${personas.map((p) => p.title).join(', ')}; company size from ICP; ${geo.name}; matched-audience upload of target accounts; exclude existing customers and competitors.`,
  ].join('\n\n');

  const paidRows = budgetRows.filter((r) => CHANNELS[r.channel]?.paid);
  s.paid_ads = paidRows.length
    ? table(['Channel', 'Budget', 'Format', 'Targeting / notes'], paidRows.map((r) => [r.name, fmtMoney(r.amount, cur), paidFormat(r.channel), paidNotes(r.channel, lead, geo)])) + '\n\n**Rules:** launch 3 creatives × 2 messages per channel; pause anything below 0.4% CTR (LinkedIn) after 2,000 impressions; move budget weekly to lowest cost-per-MQL.'
    : '_No paid channels selected. Consider LinkedIn Document ads for the lead magnet if budget allows._';

  s.webinar_events = [
    `**Flagship webinar:** "${webinarTitle(sl, ind)}" — 40 minutes, practice head + one client or analyst guest, live Q&A. Schedule in week ${Math.min(inp.durationWeeks - 1, Math.max(3, Math.round(inp.durationWeeks / 2)))}.`,
    `**Executive roundtable:** 8–12 ${lead.title}s, ${geo.name === 'India' ? 'Bengaluru or Hyderabad' : geo.name === 'United Kingdom' ? 'London' : 'a key metro in the target region'}, Chatham House rules, topic: "${problem}".`,
    '**Third-party events:** shortlist relevant industry events from Market Intelligence → Events; prioritise those where target accounts attend, and book meetings before the event.',
    '**Follow-up:** attendees get the recording + a tailored resource within 24h; no-shows get the on-demand link; engaged attendees routed to sales within 48h.',
  ].join('\n\n');

  s.sales_enablement = table(['Asset', 'Purpose', 'Used when'], [
    ['Campaign one-pager (1 page)', 'Explain the offer and proof', 'First meeting'],
    ['Talk track + discovery questions', `Qualify ${problem.toLowerCase()}`, 'Calls / SDR outreach'],
    ['Objection handling sheet', sl.objections.join(' / '), 'Late-stage'],
    ['Email templates (3) for AEs', 'Follow up on campaign engagement', 'After content download / webinar'],
    ['Battlecard vs. ' + sl.competitorExamples.slice(0, 2).join(' & '), 'Differentiate (internal only)', 'Competitive deals'],
    ['ROI / cost-of-vacancy calculator', 'Quantify value', 'Business case'],
  ]) + '\n\n**Discovery questions:**\n' + num([
    `Which ${ind.hotSkills[0]} or ${ind.hotSkills[1] || 'specialist'} roles are blocking your programme right now?`,
    'How long are those roles taking to fill today, and what is the cost of each week of delay?',
    'How many suppliers do you use, and how do you measure them?',
    'Who else is involved in choosing a partner (procurement, HR, finance)?',
  ]);

  s.hubspot_automation = table(['Automation', 'Trigger', 'Key actions'], [
    ['Campaign lead capture', `Form submission on ${themeName} landing page`, 'Set lead source, service line, campaign; send asset email; enrol in nurture'],
    ['Lead scoring', 'Property/engagement changes', `Fit (title, size, region, industry) + engagement (opens, clicks, webinar, pricing page); MQL at score ≥ 60`],
    ['MQL routing', 'Lifecycle stage = MQL', 'Rotate to SDR by region; create task; Teams notification to channel'],
    ['Webinar workflow', 'Registered for webinar', 'Reminders (7d, 1d, 1h); post-event attended/no-show branches'],
    ['SQL handoff to Bullhorn', 'Lead status = Sales Accepted', 'Create/update Bullhorn ClientContact + Lead/Opportunity via n8n; write back Bullhorn ID'],
    ['Recycle', 'Lead status = Unqualified/No response 30d', 'Return to long-term nurture, reset score partially'],
  ]) + '\n\nOpen **Automation Builder** to see each workflow\'s full spec (conditions, properties, exceptions, testing).';

  s.timeline = table(['Phase', 'Dates', 'Weeks', 'Key activities'], phases.map((p) => [p.phase, `${p.start} → ${p.end}`, String(p.weeks), p.activities.join('; ')])) + '\n\nSend this plan to **Project Manager** to generate tasks, owners, dependencies and a Wrike export.';

  s.budget = inp.budget
    ? table(['Line item', 'Share', 'Amount', 'CPL assumption', 'Est. leads'], budgetRows.map((r) => [r.name, `${Math.round(r.share * 100)}%`, fmtMoney(r.amount, cur), r.cplAssumption ? fmtMoney(r.cplAssumption, cur) : '—', r.estLeads ? String(r.estLeads) : '—'])) + `\n\n**Total:** ${fmtMoney(inp.budget, cur)}. _CPL values are planning assumptions: replace them with your historical CPLs (channel CPLs live in \`server/engine/knowledge.js\`; funnel rates in Settings → Planning assumptions)._`
    : '_No budget entered. Enter a budget to generate an allocation._';

  s.kpis = table(['KPI', 'Target (planning estimate)', 'Source of truth'], [
    ['Leads', String(forecast.leads), 'HubSpot'],
    ['MQLs', String(forecast.mqls), 'HubSpot'],
    ['SQLs (sales accepted)', String(forecast.sqls), 'HubSpot → Bullhorn'],
    ['Opportunities', String(forecast.opps), 'Bullhorn'],
    ['Pipeline', fmtMoney(forecast.pipeline, cur), 'Bullhorn'],
    ['Closed-won (in/after campaign)', `${forecast.won} deals / ${fmtMoney(forecast.revenue, cur)}`, 'Bullhorn'],
    ['Cost per lead', forecast.cpl ? fmtMoney(forecast.cpl, cur) : '—', 'HubSpot + finance'],
    ['Cost per opportunity', forecast.costPerOpp ? fmtMoney(forecast.costPerOpp, cur) : '—', 'Calculated'],
    ...obj.primaryKpis.filter((k) => !/^(leads|mqls|sqls|opportunities|pipeline value|cost per mql)$/i.test(k)).map((k) => [k, 'Set baseline in week 1', 'HubSpot / LinkedIn']),
  ]) + `\n\n> _Targets are derived from planning assumptions (lead→MQL ${Math.round(forecast.assumptions.leadToMql * 100)}%, MQL→SQL ${Math.round(forecast.assumptions.mqlToSql * 100)}%, SQL→Opp ${Math.round(forecast.assumptions.sqlToOpp * 100)}%, win ${Math.round(forecast.assumptions.oppToWon * 100)}%, avg deal ${fmtMoney(forecast.assumptions.avgDealSize, cur)}). They are not predictions; replace with historicals._`;

  s.lead_qualification = [
    '**Definitions (agree with sales before launch):**',
    table(['Stage', 'Definition', 'Owner'], [
      ['Lead', 'Known contact with campaign engagement', 'Marketing'],
      ['MQL', `Score ≥ 60: ICP fit (title in buying group, company size, region) + meaningful engagement (asset download + 1 more action)`, 'Marketing'],
      ['SAL', 'SDR accepted within 2 business days', 'SDR'],
      ['SQL', `Confirmed need for ${sl.short} within 6 months + budget owner identified (BANT-lite / MEDDICC-lite)`, 'Sales'],
      ['Opportunity', 'Created in Bullhorn with value and stage', 'Sales'],
    ]),
    '**Fit scoring:** title match +20, company size match +15, target industry +10, target region +10, target account list +15, personal email −20, student/job-seeker −50 (route candidates to the recruiting team instead).',
    '**Engagement scoring:** asset download +15, webinar attended +20, pricing/contact page +15, email click +5 (max 3), meeting booked +30. Decay −10 per 30 days inactive.',
    '**Important for staffing:** separate candidates from clients at the form level (a "I am looking for a job / I am hiring" field) so candidate traffic does not inflate MQLs.',
  ].join('\n\n');

  s.revenue_measurement = [
    '**Attribution model:** first-touch for sourced pipeline, W-shaped (first touch, lead creation, opportunity creation) for influenced pipeline. Report both; do not double count.',
    '**Data flow:** HubSpot campaign → contact → SQL handoff creates Bullhorn opportunity with `hubspot_campaign_id` and `original_source`; n8n syncs Bullhorn stage and value back to HubSpot deal properties nightly; Power BI joins both on email/company domain + IDs.',
    '**Definitions:** *Marketing-sourced* = first touch was this campaign; *Marketing-influenced* = any campaign touch within 90 days before opportunity creation.',
    `**Reporting cadence:** weekly channel performance (HubSpot), bi-weekly pipeline review with sales (Bullhorn), end-of-campaign ROI = (closed-won revenue × gross margin − campaign cost) ÷ campaign cost.`,
    '**Staffing nuance:** contract revenue accrues over the assignment — measure booked gross margin and projected margin over the contract term, not just first-month billing.',
  ].join('\n\n');

  const sections = SECTION_DEFS.map(([key, title]) => ({ key, title, content: s[key] || '', basis: basisFor(key) }));
  return { inputs: inp, theme: themeName, sections, budgetRows, forecast, phases };
}

function basisFor(key) {
  if (['market_research'].includes(key)) return 'sourced + guidance';
  if (['competitor_analysis', 'industry_opportunity'].includes(key)) return 'hypothesis';
  if (['budget', 'kpis'].includes(key)) return 'planning assumption';
  return 'recommendation';
}
function themeFor(inp, sl, ind) {
  const map = {
    sap_btp: 'The 2027 Countdown: SAP talent before the deadline',
    msp_workforce: 'See Your Whole Workforce',
    it_staffing: `The Cost of an Open Seat in ${ind.name.split(/[\s,&]+/)[0]}`,
    ai_services: 'From AI Pilot to Production',
    cloud: 'Cloud Capacity Without the Bill Shock',
    tech_consulting: 'Strategy Is Not the Bottleneck. Capacity Is.',
    digital_transformation: 'Transformation That Ships',
    talent_advisory: 'Hiring at the Speed of the Business',
    professional_staffing: 'The Right Professional, This Month',
  };
  return map[inp.serviceLine] || `${sl.name} for ${ind.name}`;
}
function headlineFor(personaId, sl, inp) {
  const h = {
    cio: `Keep your ${sl.short} programme on schedule — even when the talent market won't cooperate`,
    cto: 'Engineers vetted by engineers, ready for your stack',
    chro: 'One view of your workforce: permanent, contingent and project',
    ceo: 'Execution capacity on demand for your priority initiatives',
    cfo: 'Every contingent and SOW dollar, governed and benchmarked',
    vp_it: 'Fewer CVs. Better fits. Roles filled before the sprint slips.',
    ta_leader: 'Fill the roles your team can\'t, without adding more agencies',
    procurement: 'Benchmarked rates, measured suppliers, fewer surprises',
    hr_leader: 'Contingent talent that is compliant from day one',
    workforce_mgmt: 'Move from managing suppliers to managing total talent',
    exec_dm: 'Remove the capacity bottleneck on your priority programme',
  };
  if (inp.serviceLine === 'sap_btp' && ['cio', 'cto', 'vp_it'].includes(personaId)) return 'S/4HANA by 2027 needs people you can\'t hire in time. We have them.';
  return h[personaId] || h.exec_dm;
}
function ctaFor(sl) { return `Get the ${sl.leadMagnets[0].replace(/\s*\(.*\)/, '')}`; }
function webinarTitle(sl, ind) { return `${sl.name}: what ${ind.name.split(/[\s,&]+/)[0]} leaders are doing differently in 2027`; }
function subjectLines(sl, ind) { return [`${ind.hotSkills[0]} roles: what the market looks like now`, `${sl.leadMagnets[0].replace(/\s*\(.*\)/, '')} (${ind.name.split(/[\s,&]+/)[0]} edition)`]; }
function paidFormat(c) { return { linkedin_ads: 'Document ads + Thought Leader ads + Lead Gen Forms', paid_search: 'Search ads on high-intent keywords + RLSA', content_syndication: 'Gated asset on vetted publisher networks (pay per verified lead)', webinar: 'Platform + promotion', events: 'Sponsorship / roundtable hosting', abm_display: 'Account-targeted display to ICP list', direct_mail: 'Executive pack with personalised note', partner: 'Co-branded webinar / MDF' }[c] || 'Mixed'; }
function paidNotes(c, lead, geo) { return { linkedin_ads: `${lead.title} + buying group titles, ICP company list, ${geo.name}`, paid_search: 'Exact/phrase match on service keywords; negative keywords for job seekers ("jobs", "salary", "hiring near me")', content_syndication: 'Filter by title + company size; require verified business email; audit lead quality weekly', webinar: 'Promote via email + LinkedIn', events: 'Pre-book meetings with target accounts', abm_display: 'Use only for named-account list; frequency cap', direct_mail: 'Top 25 accounts only; confirm addresses and gifting policy', partner: 'Confirm partner programme rules and lead sharing' }[c] || ''; }
