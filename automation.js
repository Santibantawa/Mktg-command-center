// Automation Architect: workflow library, recommendations and exports.
// These are DESIGNS. Nothing here is deployed to HubSpot/n8n/Bullhorn.

const W = (o) => ({ status: 'design', ...o });

export const WORKFLOW_LIBRARY = [
  W({
    id: 'wf_capture', name: 'Campaign lead capture & asset delivery', platform: 'HubSpot workflow', category: 'HubSpot forms',
    trigger: 'Contact submits campaign landing-page form',
    conditions: ['Form = campaign form', 'Email is not a personal domain (else tag low-fit)', '"I am hiring / I am looking for work" = I am hiring'],
    actions: ['Set Original Campaign, Service Line Interest, Region from hidden fields', 'Send asset delivery email', 'Add to campaign static list', 'Enrol in nurture workflow', 'Create timeline note'],
    branches: [{ if: 'Job seeker selected', then: 'Route to candidate list, notify recruiting team, exclude from marketing scoring' }],
    properties: ['service_line_interest (dropdown)', 'campaign_source_id', 'region', 'persona (dropdown)', 'contact_type (client/candidate)', 'consent_basis'],
    dependencies: ['HubSpot forms with hidden UTM fields', 'Asset hosted in HubSpot files', 'Region consent rules'],
    exceptions: ['Duplicate submission within 24h → suppress second email', 'Missing region → default to IP country, flag for review', 'Email bounce → set invalid, alert ops weekly'],
    owner: 'Marketing Ops', notifications: ['None for standard leads; Teams alert for target-account contacts'],
    reporting: ['Form submissions by campaign', 'Asset downloads', 'Candidate vs client split'],
    testing: ['Submit test forms per region with seed emails', 'Verify properties set', 'Verify candidate branch excludes scoring', 'Check email renders in Outlook/Gmail'],
  }),
  W({
    id: 'wf_scoring', name: 'Lead scoring (fit + engagement)', platform: 'HubSpot lead scoring', category: 'Lead scoring',
    trigger: 'Any change to scored properties or engagement events',
    conditions: ['contact_type = client', 'Not existing customer contact (unless expansion campaign)'],
    actions: ['Fit score: title in buying group +20, company size match +15, target industry +10, target region +10, target account +15', 'Engagement: download +15, webinar attended +20, pricing/contact page +15, email click +5 (max 3), meeting booked +30', 'Negative: personal email −20, job seeker −50, competitor domain −100', 'Decay −10 per 30 days inactive'],
    branches: [{ if: 'Score ≥ 60 and fit ≥ 30', then: 'Set lifecycle stage = MQL' }],
    properties: ['hubspotscore / custom fit_score & engagement_score', 'target_account (bool)', 'competitor_domain list'],
    dependencies: ['Clean job title / persona mapping', 'Target account list', 'Competitor domain list'],
    exceptions: ['Missing job title → fit 0, enrichment queue', 'Score inflation from bots → exclude known bot clicks'],
    owner: 'Marketing Ops + Sales Ops (joint)', notifications: ['Weekly digest of new MQLs to sales leaders'],
    reporting: ['MQL volume by source', 'MQL→SQL rate by score band (calibration)'],
    testing: ['Back-test against last 6 months of closed-won contacts', 'Review score distribution', 'Quarterly recalibration'],
  }),
  W({
    id: 'wf_mql_routing', name: 'MQL routing & SLA', platform: 'HubSpot workflow', category: 'HubSpot lifecycle stages',
    trigger: 'Lifecycle stage becomes MQL',
    conditions: ['Region set', 'Service line interest set'],
    actions: ['Rotate owner among SDRs for region', 'Create task "Follow up MQL" due in 1 business day', 'Set lead status = New', 'Post Teams notification to #mql-<region>'],
    branches: [{ if: 'Target account', then: 'Assign to named account owner instead of rotation' }, { if: 'No action in 2 business days', then: 'Escalate to SDR manager' }],
    properties: ['hubspot_owner_id', 'hs_lead_status', 'mql_date', 'sla_breached (bool)'],
    dependencies: ['Owner/region mapping table', 'Teams webhook'],
    exceptions: ['Owner inactive → fallback queue', 'Teams webhook failure → retry 3x, then email ops'],
    owner: 'Sales Ops', notifications: ['Teams: new MQL card with score, campaign, last activity'],
    reporting: ['Speed-to-lead', 'SLA breach rate', 'MQL acceptance rate'],
    testing: ['Create test MQL per region', 'Simulate SLA breach with shortened delay', 'Confirm Teams card renders'],
  }),
  W({
    id: 'wf_nurture', name: 'Campaign nurture sequence', platform: 'HubSpot workflow', category: 'Nurture sequences',
    trigger: 'Enrolled by capture workflow',
    conditions: ['Marketing contact = true', 'Not unsubscribed', 'Lifecycle stage < SQL'],
    actions: ['Email 1 day 0', 'Email 2 day 3', 'Email 3 day 7 (case study)', 'Add to LinkedIn retargeting audience day 10', 'Email 4 day 14 (webinar)', 'Email 5 day 21', 'Plain-text AE email day 28'],
    branches: [{ if: 'Becomes SQL / meeting booked', then: 'Unenrol (goal met)' }, { if: 'No opens after 3 emails', then: 'Move to monthly newsletter' }],
    properties: ['nurture_track', 'nurture_status'],
    dependencies: ['Approved email content (Content Studio)', 'LinkedIn Matched Audiences sync'],
    exceptions: ['Hard bounce → stop', 'Out-of-office → delay 3 days'],
    owner: 'Campaign Manager', notifications: ['None'],
    reporting: ['Open/click by email', 'Goal conversion rate', 'Time to MQL'],
    testing: ['Test enrol with shortened delays', 'Verify suppression and goal criteria'],
  }),
  W({
    id: 'wf_webinar', name: 'Webinar registration & follow-up', platform: 'HubSpot + webinar platform', category: 'HubSpot workflows',
    trigger: 'Webinar registration form submitted',
    conditions: ['Event = this webinar'],
    actions: ['Register in webinar platform (native integration)', 'Confirmation email + calendar file', 'Reminders 7d, 1d, 1h', 'Post-event: sync attendance', 'Attended → recording + resource; no-show → on-demand link', 'Asked question or 30+ min → task for AE'],
    branches: [{ if: 'Attended', then: 'Engagement +20' }, { if: 'No-show', then: 'On-demand track' }],
    properties: ['webinar_registered', 'webinar_attended', 'attendance_minutes'],
    dependencies: ['Zoom/Teams Webinar ↔ HubSpot integration', 'Recording available within 24h'],
    exceptions: ['Attendance sync delayed → rerun after 24h', 'Duplicate registrations'],
    owner: 'Field Marketing', notifications: ['Teams: list of hot attendees to sales within 24h'],
    reporting: ['Registrations, attendance rate, meetings from webinar, pipeline influenced'],
    testing: ['Register test contacts', 'Run test event', 'Verify attendance sync'],
  }),
  W({
    id: 'wf_bullhorn', name: 'SQL handoff: HubSpot → Bullhorn (via n8n)', platform: 'n8n + HubSpot + Bullhorn', category: 'Bullhorn handoff',
    trigger: 'HubSpot lead status changes to Sales Accepted / lifecycle = SQL (webhook to n8n)',
    conditions: ['Company domain present', 'contact_type = client', 'Not already linked (bullhorn_contact_id empty)'],
    actions: ['n8n: search Bullhorn ClientCorporation by name/domain', 'Create ClientCorporation if none (flag "created by marketing")', 'Search/create ClientContact by email', 'Create Lead or Opportunity with source = HubSpot campaign, service line', 'Write bullhorn_contact_id / bullhorn_opportunity_id back to HubSpot', 'Post Teams confirmation'],
    branches: [{ if: 'Multiple company matches', then: 'Do not create; send to Sales Ops review queue' }],
    properties: ['bullhorn_contact_id', 'bullhorn_company_id', 'bullhorn_opportunity_id', 'handoff_status', 'handoff_error'],
    dependencies: ['Bullhorn REST API credentials (OAuth) with least-privilege user', 'Agreed field map', 'n8n hosted with secrets vault'],
    exceptions: ['API 401 → refresh token, retry', '429 rate limit → exponential backoff', 'Validation error → handoff_status=failed + Teams alert', 'Idempotency key = HubSpot contact ID + date'],
    owner: 'Sales Ops (data) / Marketing Ops (trigger)', notifications: ['Teams: success and failure messages to #sales-handoff'],
    reporting: ['Handoffs per week', 'Failure rate', 'Time from SQL to Bullhorn record'],
    testing: ['Run in Bullhorn sandbox', 'Test duplicate company/contact scenarios', 'Test token expiry', 'UAT with 2 SDRs'],
  }),
  W({
    id: 'wf_bullhorn_sync', name: 'Bullhorn → HubSpot opportunity status sync', platform: 'n8n scheduled', category: 'n8n integrations',
    trigger: 'Nightly schedule (and Bullhorn event subscription where available)',
    conditions: ['Opportunity has hubspot_contact_id'],
    actions: ['Fetch changed Bullhorn opportunities since last run', 'Update HubSpot deal/contact properties: stage, value, close date, won/lost', 'Set lifecycle = Opportunity / Customer'],
    branches: [{ if: 'Closed won', then: 'Enrol contact in customer onboarding / exclude from acquisition campaigns' }],
    properties: ['bh_opportunity_stage', 'bh_opportunity_value', 'bh_closed_won_date'],
    dependencies: ['Bullhorn is the system of record for opportunities (HubSpot gets a read copy)'],
    exceptions: ['Missing link → log and skip', 'Partial failure → resume from checkpoint'],
    owner: 'Sales Ops', notifications: ['Daily summary on failures only'],
    reporting: ['Marketing-sourced and influenced pipeline in HubSpot and Power BI'],
    testing: ['Compare 50 records manually after first run', 'Monitor drift weekly'],
  }),
  W({
    id: 'wf_teams_hot', name: 'Target-account engagement alert (Teams)', platform: 'HubSpot → Teams (via n8n or Workflows app)', category: 'Microsoft Teams notifications',
    trigger: '2+ contacts from the same target account engage within 7 days',
    conditions: ['Company is on ABM target list'],
    actions: ['Post adaptive card to account owner channel with contacts, pages, assets', 'Create HubSpot task for owner'],
    branches: [],
    properties: ['target_account', 'abm_tier', 'account_engagement_score'],
    dependencies: ['Teams incoming webhook / Workflows', 'Company-level engagement rollup'],
    exceptions: ['Rate-limit alerts to 1 per account per day'],
    owner: 'ABM Manager', notifications: ['Teams channel per region'],
    reporting: ['Alerts sent vs meetings booked within 14 days'],
    testing: ['Simulate engagement for test account', 'Verify throttling'],
  }),
  W({
    id: 'wf_powerbi', name: 'Campaign & pipeline reporting feed (Power BI)', platform: 'Power BI dataflow', category: 'Power BI reporting',
    trigger: 'Daily refresh',
    conditions: [],
    actions: ['Extract HubSpot campaigns, contacts (IDs + lifecycle dates), emails, forms', 'Extract Bullhorn opportunities and placements', 'Join on IDs written by handoff workflow', 'Compute sourced/influenced pipeline, CPL, cost per opp, ROI'],
    branches: [],
    properties: ['Campaign cost table (finance-maintained)', 'Shared IDs from handoff'],
    dependencies: ['HubSpot API / connector', 'Bullhorn data export or API', 'Row-level security by region'],
    exceptions: ['Refresh failure → email owner', 'Unmatched records report'],
    owner: 'Marketing Analytics', notifications: ['Refresh failure emails'],
    reporting: ['Executive campaign ROI dashboard'],
    testing: ['Reconcile totals with HubSpot and Bullhorn for one month'],
  }),
  W({
    id: 'wf_recycle', name: 'Lead recycle & re-engagement', platform: 'HubSpot workflow', category: 'HubSpot lists',
    trigger: 'Lead status = Unqualified or no sales activity for 30 days after SQL',
    conditions: ['Not customer', 'Reason captured'],
    actions: ['Set lifecycle back to Lead (via property reset)', 'Reduce engagement score by 50%', 'Enrol in long-term newsletter', 'Add to "recycled" active list'],
    branches: [{ if: 'Reason = timing', then: 'Re-engagement email in 90 days' }],
    properties: ['recycle_reason', 'recycle_date'],
    dependencies: ['Sales captures disqualification reason'],
    exceptions: ['Missing reason → task to owner'],
    owner: 'Marketing Ops', notifications: ['Monthly recycled-lead summary'],
    reporting: ['Recycled leads that later convert'],
    testing: ['Test each reason branch'],
  }),
];

const BY_OBJECTIVE = {
  lead_gen: ['wf_capture', 'wf_scoring', 'wf_mql_routing', 'wf_nurture', 'wf_bullhorn', 'wf_powerbi'],
  pipeline: ['wf_scoring', 'wf_mql_routing', 'wf_teams_hot', 'wf_bullhorn', 'wf_bullhorn_sync', 'wf_powerbi'],
  abm: ['wf_teams_hot', 'wf_scoring', 'wf_bullhorn', 'wf_bullhorn_sync', 'wf_powerbi'],
  event: ['wf_webinar', 'wf_capture', 'wf_mql_routing', 'wf_nurture', 'wf_powerbi'],
  awareness: ['wf_capture', 'wf_nurture', 'wf_scoring', 'wf_powerbi'],
  launch: ['wf_capture', 'wf_scoring', 'wf_nurture', 'wf_webinar', 'wf_mql_routing', 'wf_powerbi'],
  reengage: ['wf_recycle', 'wf_nurture', 'wf_teams_hot', 'wf_bullhorn_sync'],
  thought_leadership: ['wf_capture', 'wf_nurture', 'wf_powerbi'],
};
const KEYWORDS = [
  [/webinar|event/i, 'wf_webinar'], [/bullhorn|handoff|sales/i, 'wf_bullhorn'], [/score|scoring|qualif/i, 'wf_scoring'],
  [/route|routing|mql|sla/i, 'wf_mql_routing'], [/teams|alert|notify/i, 'wf_teams_hot'], [/power ?bi|report|dashboard/i, 'wf_powerbi'],
  [/nurture|sequence|drip/i, 'wf_nurture'], [/form|landing|download/i, 'wf_capture'], [/recycle|dormant|re-?engage/i, 'wf_recycle'], [/sync|pipeline|opportunit/i, 'wf_bullhorn_sync'],
];

export function recommendAutomations({ objective, channels = [], processText = '' } = {}) {
  const ids = new Set(BY_OBJECTIVE[objective] || []);
  if (channels.includes('webinar')) ids.add('wf_webinar');
  for (const [re, id] of KEYWORDS) if (re.test(processText)) ids.add(id);
  if (!ids.size) ['wf_capture', 'wf_scoring', 'wf_mql_routing'].forEach((x) => ids.add(x));
  return WORKFLOW_LIBRARY.filter((w) => ids.has(w.id)).map((w) => ({ ...w, reason: reasonFor(w.id, objective, processText) }));
}
function reasonFor(id, objective, txt) {
  const r = { wf_capture: 'Every campaign needs reliable capture, attribution and candidate/client separation.', wf_scoring: 'Prioritises sales time on fit + engaged contacts.', wf_mql_routing: 'Speed-to-lead strongly affects conversion; SLA makes it measurable.', wf_nurture: 'Converts content downloads into sales conversations over time.', wf_webinar: 'Webinars/events selected — automate reminders and follow-up.', wf_bullhorn: 'Closes the loop: sales-accepted leads land in Bullhorn without re-keying.', wf_bullhorn_sync: 'Brings opportunity outcomes back for ROI reporting.', wf_teams_hot: 'Surfaces buying-group activity at target accounts in real time.', wf_powerbi: 'Needed for sourced/influenced pipeline and ROI reporting.', wf_recycle: 'Recovers value from leads that were not ready.' };
  return r[id] + (txt && KEYWORDS.some(([re, k]) => k === id && re.test(txt)) ? ' (matched your process description)' : '');
}

// Convert a workflow spec into flow nodes for the visual builder.
export function toNodes(w) {
  const nodes = [{ id: 'n1', type: 'trigger', label: w.trigger }];
  w.conditions.forEach((c, i) => nodes.push({ id: `c${i}`, type: 'condition', label: c }));
  w.actions.forEach((a, i) => nodes.push({ id: `a${i}`, type: /teams|notif|alert/i.test(a) ? 'notification' : /bullhorn|n8n|sync|power bi/i.test(a) ? 'integration' : /delay|day \d/i.test(a) ? 'delay' : 'action', label: a }));
  (w.branches || []).forEach((b, i) => nodes.push({ id: `b${i}`, type: 'branch', label: `IF ${b.if} → ${b.then}` }));
  return nodes;
}

// Skeleton n8n workflow JSON (unvalidated draft for an engineer to complete).
export function toN8n(w, nodes = toNodes(w)) {
  const n8nNodes = nodes.map((n, i) => ({
    id: n.id, name: `${i + 1}. ${n.label.slice(0, 50)}`,
    type: n.type === 'trigger' ? 'n8n-nodes-base.webhook' : n.type === 'condition' || n.type === 'branch' ? 'n8n-nodes-base.if' : n.type === 'notification' ? 'n8n-nodes-base.microsoftTeams' : n.type === 'delay' ? 'n8n-nodes-base.wait' : 'n8n-nodes-base.httpRequest',
    typeVersion: 1, position: [240 + i * 220, 300], parameters: { notes: n.label },
  }));
  const connections = {};
  for (let i = 0; i < n8nNodes.length - 1; i++) connections[n8nNodes[i].name] = { main: [[{ node: n8nNodes[i + 1].name, type: 'main', index: 0 }]] };
  return { name: w.name, nodes: n8nNodes, connections, active: false, meta: { generatedBy: 'Marketing Command Center', status: 'DRAFT — not deployed or tested; credentials and node parameters must be configured in n8n' } };
}
