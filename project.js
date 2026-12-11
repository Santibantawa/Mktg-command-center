// Campaign Project Manager: task generation from a campaign plan, checklists,
// Wrike export (API-shaped JSON + CSV for manual import).

const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export const APPROVAL_STAGES = ['Draft', 'In review', 'Approved', 'Live', 'Complete'];
export const TASK_STATUSES = ['Not started', 'In progress', 'Blocked', 'In review', 'Done'];

export const LAUNCH_CHECKLIST = [
  'Brief approved by Marketing lead and Sales lead', 'Landing page QA (mobile, forms, thank-you page, tracking)', 'HubSpot form hidden fields + UTMs verified', 'Lead scoring and routing tested with seed contacts',
  'Emails approved, tested in Outlook/Gmail, suppression lists applied', 'Consent/legal basis checked for each region', 'Paid campaigns: targeting, budget caps, conversion tracking', 'Sales enablement kit shared and briefing held',
  'Teams notifications tested', 'Reporting dashboard baseline captured',
];
export const POST_LAUNCH_CHECKLIST = [
  'Day 1: monitor form submissions and errors', 'Day 3: check deliverability and early CTR', 'Week 1: creative/budget review', 'Week 2: MQL quality review with SDRs',
  'Mid-point: pipeline review with sales', 'End: ROI and attribution report', 'Retrospective + learnings logged', 'Archive assets and update content library',
];

// Generates a task plan (owners are roles, not people) with dependencies.
export function tasksFromCampaign(campaign) {
  const inp = campaign.inputs || {};
  const start = inp.startDate || new Date().toISOString().slice(0, 10);
  const weeks = inp.durationWeeks || 12;
  const prepDays = Math.max(14, Math.round(weeks * 0.2) * 7);
  const launch = addDays(start, prepDays);
  const end = addDays(start, weeks * 7 - 1);
  const mid = addDays(launch, Math.round((weeks * 7 - prepDays) / 2));
  const T = (id, title, owner, s, due, deps = [], type = 'task', content = null) => ({ key: id, title, owner, start: s, due, dependsOn: deps, status: 'Not started', approval: content ? 'Draft' : null, type, contentType: content });
  const tasks = [
    T('t1', 'Finalise and approve campaign brief', 'Campaign Manager', start, addDays(start, 3)),
    T('t2', 'Kick-off with Sales and SDR leads', 'Campaign Manager', addDays(start, 2), addDays(start, 4), ['t1']),
    T('t3', 'Produce lead magnet', 'Content Lead', addDays(start, 3), addDays(start, prepDays - 5), ['t1'], 'content', 'ebook'),
    T('t4', 'Design assets (LP, ads, social)', 'Design', addDays(start, 5), addDays(start, prepDays - 4), ['t1'], 'content', 'ad_copy'),
    T('t5', 'Build landing page + form', 'Marketing Ops', addDays(start, 7), addDays(start, prepDays - 3), ['t3', 't4'], 'content', 'landing_page'),
    T('t6', 'Write email + nurture sequence', 'Content Lead', addDays(start, 5), addDays(start, prepDays - 4), ['t1'], 'content', 'nurture_sequence'),
    T('t7', 'Build HubSpot lists, workflows, scoring', 'Marketing Ops', addDays(start, 7), addDays(start, prepDays - 2), ['t5', 't6']),
    T('t8', 'Configure paid campaigns + tracking', 'Paid Media', addDays(start, 8), addDays(start, prepDays - 2), ['t4', 't5']),
    T('t9', 'Sales enablement kit + briefing', 'Product Marketing', addDays(start, 7), addDays(start, prepDays - 1), ['t1'], 'content', 'sales_enablement'),
    T('t10', 'LinkedIn content calendar (organic + exec)', 'Social Lead', addDays(start, 7), addDays(start, prepDays - 2), ['t1'], 'content', 'linkedin_post'),
    T('t11', 'Launch checklist sign-off', 'Campaign Manager', addDays(launch, -1), launch, ['t5', 't7', 't8', 't9'], 'milestone'),
    T('t12', 'LAUNCH', 'Campaign Manager', launch, launch, ['t11'], 'milestone'),
    T('t13', 'Webinar / event delivery', 'Field Marketing', addDays(mid, -14), mid, ['t12'], 'content', 'webinar_description'),
    T('t14', 'Weekly optimisation reviews', 'Paid Media', addDays(launch, 7), end, ['t12']),
    T('t15', 'Mid-campaign pipeline review with Sales', 'Campaign Manager', mid, mid, ['t12'], 'milestone'),
    T('t16', 'Final ROI + attribution report', 'Marketing Analytics', addDays(end, -3), addDays(end, 7), ['t14']),
    T('t17', 'Retrospective', 'Campaign Manager', addDays(end, 7), addDays(end, 10), ['t16'], 'milestone'),
  ];
  return { start, launch, end, tasks };
}

// Wrike API v4-shaped export. Owners are role names to be mapped to Wrike user IDs.
export function wrikeExport(project) {
  const keyToTemp = Object.fromEntries(project.tasks.map((t, i) => [t.key, `TEMP_${i + 1}`]));
  return {
    _readme: 'Wrike integration design export. Not sent to Wrike. To implement: (1) POST /folders/{spaceFolderId}/folders with `project` block; (2) POST /folders/{projectId}/tasks for each task; (3) PUT dependencies via POST /tasks/{taskId}/dependencies using created IDs; (4) map `responsibleRole` to Wrike contact IDs.',
    project: { title: project.name, description: project.description || '', project: { status: 'Green', startDate: project.start, endDate: project.end, ownerRole: 'Campaign Manager' }, customFields: [{ name: 'Service line', value: project.serviceLine || '' }, { name: 'Region', value: project.region || '' }] },
    tasks: project.tasks.map((t) => ({ tempId: keyToTemp[t.key], title: t.title, description: `${t.type === 'milestone' ? '[Milestone] ' : ''}Owner role: ${t.owner}${t.contentType ? ` · Content: ${t.contentType}` : ''}`, status: t.status === 'Done' ? 'Completed' : 'Active', importance: t.type === 'milestone' ? 'High' : 'Normal', dates: t.start === t.due ? { type: 'Milestone', due: t.due } : { type: 'Planned', start: t.start, due: t.due }, responsibleRole: t.owner, dependencies: (t.dependsOn || []).map((d) => ({ predecessorTempId: keyToTemp[d], relationType: 'FinishToStart' })) })),
  };
}

export function wrikeCsv(project) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Task ID', 'Title', 'Owner (role)', 'Start date', 'Due date', 'Status', 'Approval', 'Depends on', 'Type', 'Project'];
  const rows = project.tasks.map((t) => [t.key, t.title, t.owner, t.start, t.due, t.status, t.approval || '', (t.dependsOn || []).join(' '), t.type, project.name]);
  return [head, ...rows].map((r) => r.map(esc).join(',')).join('\n');
}
