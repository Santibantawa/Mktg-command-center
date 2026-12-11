import { api, meta, esc, options, toast, fmt, statusBadge, modal } from '../ui.js?v=mxipq5ye';

export async function render(el, params) {
  const [m, projects, campaigns] = await Promise.all([meta(), api('/projects'), api('/campaigns')]);
  const cur = projects.find((p) => p.id === params[0]) || projects[0];
  el.innerHTML = `<div class="row between mb"><div class="row"><label style="margin:0">Project</label><select id="pp" style="width:auto;min-width:280px">${options(projects.map((p) => ({ id: p.id, name: p.name })), cur?.id)}</select></div>
    <div class="row"><select id="fromC" style="width:auto">${options(campaigns.filter((c) => !projects.some((p) => p.campaignId === c.id)).map((c) => ({ id: c.id, name: c.name })), '', 'Create a project from a campaign…')}</select></div></div>
  <div id="pbody"></div>`;
  el.querySelector('#pp').onchange = (e) => (location.hash = `#/projects/${e.target.value}`);
  el.querySelector('#fromC').onchange = async (e) => { if (!e.target.value) return; const p = await api(`/projects/from-campaign/${e.target.value}`, { method: 'POST' }); toast('Project created'); location.hash = `#/projects/${p.id}`; };
  if (!cur) { el.querySelector('#pbody').innerHTML = '<div class="empty">No projects yet. Create one from a campaign in Campaign Planner (Send to Project Manager).</div>'; return; }
  drawProject(el.querySelector('#pbody'), cur, m);
}

function drawProject(root, p, m, tab = 'calendar') {
  const done = p.tasks.filter((t) => t.status === 'Done').length;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = p.tasks.filter((t) => t.due < today && t.status !== 'Done').length;
  root.innerHTML = `<div class="grid g4 mb">
    <div class="card stat"><div class="k">Progress</div><div class="v">${Math.round((done / p.tasks.length) * 100)}%</div><div class="s">${done}/${p.tasks.length} tasks done</div></div>
    <div class="card stat"><div class="k">Launch date</div><div class="v" style="font-size:18px">${fmt.date(p.launch)}</div><div class="s">${fmt.date(p.start)} → ${fmt.date(p.end)}</div></div>
    <div class="card stat"><div class="k">Overdue</div><div class="v">${overdue}</div><div class="s">tasks past due</div></div>
    <div class="card stat"><div class="k">Wrike</div><div class="v" style="font-size:14px;margin-top:8px"><a class="btn sm" href="/api/projects/${esc(p.id)}/wrike.json">⬇ API JSON</a> <a class="btn sm" href="/api/projects/${esc(p.id)}/wrike.csv">⬇ CSV</a></div><div class="s">Export only: Wrike is not connected</div></div>
  </div>
  <div class="tabs">${[['calendar', 'Calendar'], ['timeline', 'Timeline'], ['tasks', 'Tasks & approvals'], ['checklists', 'Launch checklists'], ['content', 'Content requirements']].map(([id, n]) => `<button class="tab ${id === tab ? 'on' : ''}" data-t="${id}">${n}</button>`).join('')}</div><div id="tp"></div>`;
  root.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => drawProject(root, p, m, b.dataset.t)));
  const tp = root.querySelector('#tp');
  const save = async (patch, key) => { try { const np = key ? await api(`/projects/${p.id}/tasks/${key}`, { method: 'PUT', body: patch }) : await api(`/projects/${p.id}`, { method: 'PUT', body: patch }); Object.assign(p, np); toast('Saved'); drawProject(root, p, m, tab); } catch (e) { toast(e.message, true); drawProject(root, p, m, tab); } };

  if (tab === 'calendar') {
    let month = (p.launch || p.start).slice(0, 7);
    const drawCal = () => {
      const [y, mo] = month.split('-').map(Number); const first = new Date(Date.UTC(y, mo - 1, 1)); const startDow = (first.getUTCDay() + 6) % 7;
      const days = []; for (let i = -startDow; i < 42 - startDow; i++) { const d = new Date(Date.UTC(y, mo - 1, 1 + i)); days.push(d.toISOString().slice(0, 10)); }
      tp.innerHTML = `<div class="row between mb"><button class="btn sm" id="pm">← Prev</button><h3 style="margin:0">${first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h3><button class="btn sm" id="nm">Next →</button></div>
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('')}${days.map((d) => `<div class="day ${d.slice(0, 7) !== month ? 'out' : ''} ${d === today ? 'today' : ''}"><div>${Number(d.slice(8))}</div>${p.tasks.filter((t) => t.due === d).map((t) => `<span class="ev ${t.type === 'milestone' ? 'ms' : ''} ${t.status === 'Done' ? 'done' : ''}" data-k="${esc(t.key)}" title="${esc(t.title)} — ${esc(t.owner)}">${t.type === 'milestone' ? '◆ ' : ''}${esc(t.title)}</span>`).join('')}</div>`).join('')}</div><p class="small muted">Tasks are shown on their due date. ◆ = milestone. Click a task to edit it.</p>`;
      tp.querySelector('#pm').onclick = () => { const d = new Date(Date.UTC(y, mo - 2, 1)); month = d.toISOString().slice(0, 7); drawCal(); };
      tp.querySelector('#nm').onclick = () => { const d = new Date(Date.UTC(y, mo, 1)); month = d.toISOString().slice(0, 7); drawCal(); };
      tp.querySelectorAll('.ev').forEach((e) => (e.onclick = () => editTask(p.tasks.find((t) => t.key === e.dataset.k), m, save)));
    };
    drawCal();
  }
  if (tab === 'timeline') {
    const s = new Date(p.start).getTime(); const e = new Date(p.tasks.reduce((mx, t) => (t.due > mx ? t.due : mx), p.end)).getTime() + 864e5; const span = e - s;
    const pos = (d) => ((new Date(d).getTime() - s) / span) * 100;
    tp.innerHTML = `<div class="card gantt">${p.tasks.map((t) => `<div class="g-row"><div><span class="small">${esc(t.title)}</span> <span class="small muted">· ${esc(t.owner)}</span></div><div class="g-track"><div class="g-bar ${t.type === 'milestone' ? 'ms' : ''} ${t.status === 'Done' ? 'done' : ''}" style="position:absolute;top:8px;left:${pos(t.start)}%;width:${Math.max(0.8, pos(t.due) - pos(t.start) + 100 / (span / 864e5))}%" title="${esc(t.title)}: ${t.start} → ${t.due}${t.dependsOn?.length ? ' · depends on ' + t.dependsOn.join(', ') : ''}"></div></div></div>`).join('')}</div>`;
  }
  if (tab === 'tasks') {
    tp.innerHTML = `<div class="row mb"><button class="btn sm" id="addT">+ Add task</button></div><div class="card table-wrap"><table><thead><tr><th>ID</th><th>Task</th><th>Owner</th><th>Start</th><th>Due</th><th>Depends on</th><th>Status</th><th>Approval</th></tr></thead><tbody>${p.tasks.map((t) => `<tr><td class="small muted">${esc(t.key)}</td><td>${t.type === 'milestone' ? '◆ ' : ''}${esc(t.title)}</td><td><input data-k="${esc(t.key)}" data-f="owner" value="${esc(t.owner)}" style="min-width:130px"></td><td><input type="date" data-k="${esc(t.key)}" data-f="start" value="${esc(t.start)}"></td><td><input type="date" data-k="${esc(t.key)}" data-f="due" value="${esc(t.due)}" ${t.due < today && t.status !== 'Done' ? 'style="border-color:#f04438"' : ''}></td><td class="small">${(t.dependsOn || []).map(esc).join(', ') || '—'}</td><td><select data-k="${esc(t.key)}" data-f="status">${options(m.taskStatuses, t.status)}</select></td><td>${t.approval ? `<select data-k="${esc(t.key)}" data-f="approval">${options(m.approvalStages, t.approval)}</select>` : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">A task cannot be marked Done until its dependencies are Done. Owners are roles: map them to people (and Wrike users) for your team.</p>`;
    tp.querySelectorAll('[data-f]').forEach((i) => (i.onchange = () => save({ [i.dataset.f]: i.value }, i.dataset.k)));
    tp.querySelector('#addT').onclick = () => modal(`<h2>Add task</h2><div class="grid g2"><div class="field span2"><label>Title</label><input id="tt"></div><div class="field"><label>Owner</label><input id="to" value="Campaign Manager"></div><div class="field"><label>Due</label><input type="date" id="td"></div><div class="field"><label>Type</label><select id="ty">${options(['task', 'milestone'], 'task')}</select></div><div class="field"><label>Depends on (IDs, space-separated)</label><input id="tdp"></div></div><button class="btn primary" id="ok">Add</button>`, (b, close) => { b.querySelector('#ok').onclick = async () => { try { const np = await api(`/projects/${p.id}/tasks`, { method: 'POST', body: { title: b.querySelector('#tt').value, owner: b.querySelector('#to').value, due: b.querySelector('#td').value, type: b.querySelector('#ty').value, dependsOn: b.querySelector('#tdp').value.split(/\s+/).filter(Boolean) } }); Object.assign(p, np); close(); drawProject(root, p, m, 'tasks'); } catch (e) { toast(e.message, true); } }; });
  }
  if (tab === 'checklists') {
    const cl = (key, title) => `<div class="card"><h3>${title}</h3>${p[key].map((c, i) => `<label style="font-weight:400;display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-cl="${key}" data-i="${i}" ${c.done ? 'checked' : ''} style="width:auto"> ${esc(c.item)}</label>`).join('')}<div class="small muted">${p[key].filter((c) => c.done).length}/${p[key].length} complete</div></div>`;
    tp.innerHTML = `<div class="grid g2">${cl('launchChecklist', 'Launch checklist')}${cl('postLaunchChecklist', 'Post-launch checklist')}</div>`;
    tp.querySelectorAll('[data-cl]').forEach((c) => (c.onchange = () => { const arr = p[c.dataset.cl].map((x, i) => (i === Number(c.dataset.i) ? { ...x, done: c.checked } : x)); save({ [c.dataset.cl]: arr }); }));
  }
  if (tab === 'content') {
    const rows = p.tasks.filter((t) => t.contentType);
    tp.innerHTML = `<div class="card table-wrap"><table><thead><tr><th>Requirement</th><th>Content type</th><th>Owner</th><th>Due</th><th>Approval</th><th></th></tr></thead><tbody>${rows.map((t) => `<tr><td>${esc(t.title)}</td><td>${esc(m.contentTypes[t.contentType] || t.contentType)}</td><td>${esc(t.owner)}</td><td>${fmt.date(t.due)}</td><td>${statusBadge(t.approval || 'Draft')}</td><td><a class="btn sm" href="#/content/new/${encodeURIComponent(JSON.stringify({ type: t.contentType, topic: p.name, campaignId: p.campaignId }))}">Draft in Studio</a></td></tr>`).join('')}</tbody></table></div>`;
  }
}

function editTask(t, m, save) {
  modal(`<h2>${esc(t.title)}</h2><div class="grid g2"><div class="field"><label>Owner</label><input id="o" value="${esc(t.owner)}"></div><div class="field"><label>Status</label><select id="s">${options(m.taskStatuses, t.status)}</select></div><div class="field"><label>Start</label><input type="date" id="st" value="${esc(t.start)}"></div><div class="field"><label>Due</label><input type="date" id="d" value="${esc(t.due)}"></div></div><p class="small muted">Depends on: ${(t.dependsOn || []).join(', ') || 'none'}</p><button class="btn primary" id="ok">Save</button>`, (b, close) => {
    b.querySelector('#ok').onclick = () => { close(); save({ owner: b.querySelector('#o').value, status: b.querySelector('#s').value, start: b.querySelector('#st').value, due: b.querySelector('#d').value }, t.key); };
  });
}
