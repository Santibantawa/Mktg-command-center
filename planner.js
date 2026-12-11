import { api, meta, esc, options, chips, bindChips, chipValues, toast, fmt, statusBadge, loading, nameOf } from '../ui.js?v=mxipq5ye';
import { renderMarkdown } from '../markdown.js?v=mxipq5ye';

export async function render(el, params) {
  if (params[0] && params[0] !== 'new') return renderBrief(el, params[0]);
  let pre = {};
  if (params[0] === 'new' && params[1]) { try { pre = JSON.parse(params[1]); } catch {} }
  const [m, list] = await Promise.all([meta(), api('/campaigns')]);
  const c = m.catalog;
  const today = new Date(); today.setDate(today.getDate() + 14);
  el.innerHTML = `<div class="grid g3">
  <form class="card span2" id="cform" novalidate>
    <div class="card-h"><h2>New campaign strategy</h2><span class="badge ${m.ai.enabled ? 'good' : 'warn'}">${m.ai.enabled ? 'AI mode' : 'Template mode'}</span></div>
    <div class="grid g2">
      <div class="field span2"><label>Campaign name *</label><input name="name" required value="${esc(pre.name || '')}" placeholder="e.g. SAP 2027 Countdown — UK manufacturing"></div>
      <div class="field"><label>Service line</label><select name="serviceLine">${options(c.serviceLines, pre.serviceLine || 'it_staffing')}</select></div>
      <div class="field"><label>Industry</label><select name="industry">${options(c.industries, pre.industry || 'cross')}</select></div>
      <div class="field"><label>Target geography</label><select name="geography">${options(c.geographies, pre.geography || 'us')}</select></div>
      <div class="field"><label>Campaign objective</label><select name="objective">${options(c.objectives, pre.objective || 'lead_gen')}</select></div>
      <div class="field span2"><label>Target company profile</label><input name="companyProfile" placeholder="e.g. Enterprises 2,000+ employees, running SAP ECC, revenue $500m+"></div>
      <div class="field span2"><label>Buyer personas <span class="hint">(select one or more)</span></label>${chips('personas', c.personas, ['cio'])}</div>
      <div class="field span2"><label>Main business problem</label><textarea name="problem" placeholder="What is the buyer struggling with? Be specific."></textarea></div>
      <div class="field"><label>Budget</label><div class="row" style="flex-wrap:nowrap"><select name="currency" style="width:90px">${options(['USD', 'GBP', 'EUR', 'INR', 'AUD', 'SGD'], 'USD')}</select><input name="budget" type="number" min="0" step="1000" value="50000"></div></div>
      <div class="field"><label>Duration (weeks) & start date</label><div class="row" style="flex-wrap:nowrap"><input name="durationWeeks" type="number" min="2" max="52" value="12" style="width:90px"><input name="startDate" type="date" value="${today.toISOString().slice(0, 10)}"></div></div>
      <div class="field span2"><label>Available content</label><input name="availableContent" placeholder="e.g. capability deck, 2 case studies, salary guide"></div>
      <div class="field span2"><label>Preferred channels</label>${chips('channels', c.channels, ['linkedin_ads', 'linkedin_organic', 'email', 'webinar', 'sales_outreach'])}</div>
    </div>
    <div class="row"><button class="btn primary" type="submit" id="genBtn">Generate campaign strategy</button><span class="small muted" id="genMsg"></span></div>
  </form>
  <div class="card"><div class="card-h"><h3>Campaigns</h3></div>
    ${list.length ? `<ul class="list">${list.map((x) => `<li><a class="item-title" href="#/planner/${esc(x.id)}">${esc(x.name)}</a><div class="row small muted">${statusBadge(x.approval)} ${x.demo ? '<span class="badge">demo</span>' : ''} ${esc(nameOf(c.serviceLines, x.inputs.serviceLine))} · ${esc(x.meta?.mode === 'ai' ? 'AI' : 'template')}</div></li>`).join('')}</ul>` : '<div class="empty">No campaigns yet.</div>'}
    <p class="small muted mt">The strategy covers 25 sections, from market research to revenue measurement. Every section is editable and exportable. Budget and KPI figures are planning assumptions; edit them in Settings.</p>
  </div></div>`;
  bindChips(el);
  el.querySelector('#cform').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target); const body = Object.fromEntries(f.entries());
    body.personas = chipValues(el, 'personas'); body.channels = chipValues(el, 'channels');
    if (!body.name.trim()) { toast('Campaign name is required', true); e.target.name.focus(); return; }
    if (!body.personas.length) { toast('Select at least one persona', true); return; }
    const btn = el.querySelector('#genBtn'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Generating…';
    el.querySelector('#genMsg').textContent = m.ai.enabled ? 'AI generation can take 30–90 seconds.' : '';
    try { const out = await api('/campaigns/generate', { method: 'POST', body }); toast(out.meta?.fallbackReason ? `AI failed, template used: ${out.meta.fallbackReason}` : 'Strategy generated', !!out.meta?.fallbackReason); location.hash = `#/planner/${out.id}`; }
    catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = 'Generate campaign strategy'; }
  };
}

async function renderBrief(el, id) {
  const [m, c] = await Promise.all([meta(), api(`/campaigns/${id}`)]);
  const cat = m.catalog; const i = c.inputs; const f = c.forecast;
  el.innerHTML = `
  <div class="row between mb no-print"><a href="#/planner">← All campaigns</a>
    <div class="row">
      <select id="appr" style="width:auto">${options(m.approvalStages, c.approval)}</select>
      <button class="btn" id="saveBtn">💾 Save edits</button>
      <a class="btn" href="/api/campaigns/${esc(c.id)}/export?format=md">⬇ Markdown</a>
      <a class="btn" href="/api/campaigns/${esc(c.id)}/export?format=html">⬇ HTML</a>
      <a class="btn" href="/api/campaigns/${esc(c.id)}/export?format=json">⬇ JSON</a>
      <button class="btn" id="printBtn">🖨 PDF</button>
    </div></div>
  ${c.meta?.mode === 'ai' ? `<div class="banner good"><strong>✓</strong><span>Written by AI (${esc(c.meta.provider)} · ${esc(c.meta.model)}) using the sourced research library. Review the placeholders and the hypotheses before approval.</span></div>` : `<div class="banner info"><strong>ℹ</strong><span><b>Template mode.</b> This strategy was assembled by the rule-based engine from the knowledge base, the research library and your inputs. ${c.meta?.fallbackReason ? `AI call failed: ${esc(c.meta.fallbackReason)}.` : 'Connect an AI provider for AI-written strategy.'} Highlighted <mark>[Insert: …]</mark> placeholders need real data.</span></div>`}
  <div class="card mb"><div class="row between"><div><h2 style="margin:0">${esc(c.name)}</h2><div class="small muted">Theme: <b>${esc(c.theme)}</b> · ${esc(nameOf(cat.serviceLines, i.serviceLine))} · ${esc(nameOf(cat.industries, i.industry))} · ${esc(nameOf(cat.geographies, i.geography))} · ${esc(nameOf(cat.objectives, i.objective))} · ${i.durationWeeks} weeks from ${fmt.date(i.startDate)}</div></div>${statusBadge(c.approval)}</div>
    <div class="grid g4 mt">${[['Budget', fmt.money(i.budget, i.currency)], ['Planned leads → MQLs', `${fmt.n(f.leads)} → ${fmt.n(f.mqls)}`], ['Planned opportunities', `${fmt.n(f.opps)} (${fmt.money(f.pipeline, i.currency)})`], ['Cost per opportunity', f.costPerOpp ? fmt.money(f.costPerOpp, i.currency) : '—']].map(([k, v]) => `<div class="stat" style="padding:4px 0"><div class="k">${k}</div><div class="v" style="font-size:18px">${esc(v)}</div><div class="s">planning assumption</div></div>`).join('')}</div>
    <div class="row mt no-print"><button class="btn primary" id="toPm">▦ Send to Project Manager</button><a class="btn" href="#/automation/campaign/${esc(c.id)}">⇄ Recommend automations</a><a class="btn" href="#/content/new/${encodeURIComponent(JSON.stringify({ serviceLine: i.serviceLine, persona: i.personas[0], industry: i.industry, geography: i.geography, topic: c.theme, campaignId: c.id }))}">✎ Create content</a><button class="btn" id="expandAll">Expand / collapse all</button></div>
  </div>
  <div class="layout-brief"><nav class="toc card">${c.sections.map((s, n) => `<a href="javascript:void 0" data-go="${esc(s.key)}">${n + 1}. ${esc(s.title)}</a>`).join('')}</nav>
  <div id="secs">${c.sections.map((s, n) => `<section class="brief-section ${n > 2 ? 'collapsed' : ''}" id="s_${esc(s.key)}" data-key="${esc(s.key)}"><header><h3>${n + 1}. ${esc(s.title)}</h3><span class="row"><span class="badge ${s.basis === 'hypothesis' ? 'warn' : s.basis === 'planning assumption' ? 'warn' : s.basis.startsWith('sourced') ? 'good' : 'info'}">${esc(s.basis)}</span>${s.edited ? '<span class="badge">edited</span>' : ''}<button class="btn sm edit no-print">Edit</button></span></header><div class="body"><div class="md">${renderMarkdown(s.content)}</div></div></section>`).join('')}</div></div>`;

  const edits = {};
  el.querySelectorAll('.brief-section').forEach((sec) => {
    const key = sec.dataset.key; const s = c.sections.find((x) => x.key === key);
    sec.querySelector('header').onclick = (e) => { if (!e.target.closest('button')) sec.classList.toggle('collapsed'); };
    sec.querySelector('.edit').onclick = () => {
      sec.classList.remove('collapsed');
      const body = sec.querySelector('.body');
      if (body.querySelector('textarea')) { const v = body.querySelector('textarea').value; edits[key] = v; s.content = v; body.innerHTML = `<div class="md">${renderMarkdown(v)}</div>`; sec.querySelector('.edit').textContent = 'Edit'; return; }
      body.innerHTML = `<textarea aria-label="Edit ${esc(s.title)}">${esc(edits[key] ?? s.content)}</textarea><div class="small muted">Markdown supported. Click "Done" to preview, then "Save edits".</div>`;
      body.querySelector('textarea').oninput = (e) => (edits[key] = e.target.value);
      sec.querySelector('.edit').textContent = 'Done';
    };
  });
  el.querySelectorAll('[data-go]').forEach((a) => (a.onclick = () => { const s = el.querySelector(`#s_${a.dataset.go}`); s.classList.remove('collapsed'); s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  el.querySelector('#expandAll').onclick = () => { const any = el.querySelector('.brief-section.collapsed'); el.querySelectorAll('.brief-section').forEach((s) => s.classList.toggle('collapsed', !any)); };
  el.querySelector('#printBtn').onclick = () => { el.querySelectorAll('.brief-section').forEach((s) => s.classList.remove('collapsed')); setTimeout(() => window.print(), 50); };
  el.querySelector('#saveBtn').onclick = async () => {
    try { await api(`/campaigns/${c.id}`, { method: 'PUT', body: { approval: el.querySelector('#appr').value, sections: Object.entries(edits).map(([key, content]) => ({ key, content })) } }); toast('Campaign saved'); renderBrief(el, id); }
    catch (e) { toast(e.message, true); }
  };
  el.querySelector('#appr').onchange = async (e) => { try { await api(`/campaigns/${c.id}`, { method: 'PUT', body: { approval: e.target.value } }); toast(`Approval stage: ${e.target.value}`); } catch (err) { toast(err.message, true); } };
  el.querySelector('#toPm').onclick = async () => { try { const p = await api(`/projects/from-campaign/${c.id}`, { method: 'POST' }); toast('Project plan ready'); location.hash = `#/projects/${p.id}`; } catch (e) { toast(e.message, true); } };
}
