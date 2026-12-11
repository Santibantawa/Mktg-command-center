import { api, esc, toast, statusBadge, fmt } from '../ui.js?v=mxipq5ye';

export async function render(el, params = []) {
  const [s, integ] = await Promise.all([api('/settings'), api('/integrations')]);
  el.innerHTML = `<div class="tabs"><button class="tab on" data-t="int">Integrations</button><button class="tab" data-t="brand">Brand voice</button><button class="tab" data-t="value">Business value & ROI</button><button class="tab" data-t="assume">Planning assumptions</button><button class="tab" data-t="admin">Workspace & admin</button></div><div id="sp"></div>`;
  const sp = el.querySelector('#sp');
  const P = {
    int() {
      sp.innerHTML = `<div class="banner info"><strong>🔒</strong><span>Credentials live only in the server's <code>.env</code> file (see <code>.env.example</code>). They are never sent to or stored in the browser. This page shows whether credentials are present, never their values. A status of <b>connected</b> appears only after a live test succeeds.</span></div>
      <div class="card table-wrap"><table><thead><tr><th>Integration</th><th>Role / data ownership</th><th>Status</th><th>Env variables</th><th>Fallback</th><th></th></tr></thead><tbody>${integ.map((i) => `<tr><td class="item-title">${esc(i.name)}${i.extra?.enabled ? `<div class="small muted">${esc(i.extra.provider)} · ${esc(i.extra.model)}</div>` : ''}</td><td class="small">${esc(i.purpose)}<div class="muted">Owner: ${esc(i.owner)}</div></td><td>${statusBadge(i.status)}${i.lastTest ? `<div class="small muted">${esc(i.lastTest.message)}</div>` : ''}</td><td class="small"><code>${i.envVars.map(esc).join('<br>')}</code></td><td class="small">${esc(i.fallback || '—')}</td><td>${i.implemented ? `<button class="btn sm" data-test="${esc(i.id)}" ${i.credentialsPresent ? '' : 'disabled title="Add credentials first"'}>Test</button>` : ''}</td></tr>`).join('')}</tbody></table>
      <p class="small muted mt"><b>Status key:</b> mock = no credentials, demo data in use · configured = credentials present, not yet tested · connected = live test passed · design-only = adapter on the roadmap (exports and specs available).</p></div>`;
      sp.querySelectorAll('[data-test]').forEach((b) => (b.onclick = async () => { b.disabled = true; b.textContent = 'Testing…'; const r = await api(`/integrations/${b.dataset.test}/test`, { method: 'POST' }); toast(r.message, !r.ok); render(el); }));
    },
    brand() {
      const b = s.brand;
      sp.innerHTML = `<div class="card"><div class="field"><label>Company name (used in generated content)</label><input id="cn" value="${esc(b.companyName)}"></div><div class="field"><label>Tagline <span class="hint">(optional)</span></label><input id="tg" value="${esc(b.tagline || '')}"></div><div class="field"><label>Company facts <span class="hint">(optional: founded, headquarters, size, services. Only verified facts; generated content uses nothing else)</span></label><textarea id="pf">${esc(b.profile || '')}</textarea></div><div class="field"><label>Brand voice</label><textarea id="vo">${esc(b.voice)}</textarea></div><div class="field"><label>CTA style</label><textarea id="cs">${esc(b.ctaStyle)}</textarea></div><div class="field"><label>Banned / generic phrases <span class="hint">(one per line; flagged by the brand-voice checker and excluded in AI prompts)</span></label><textarea id="bp" style="min-height:200px">${esc(b.bannedPhrases.join('\n'))}</textarea></div><button class="btn primary" id="sv">Save brand settings</button></div>`;
      sp.querySelector('#sv').onclick = async () => { s.brand = await api('/settings/brand', { method: 'PUT', body: { companyName: sp.querySelector('#cn').value, tagline: sp.querySelector('#tg').value, profile: sp.querySelector('#pf').value, voice: sp.querySelector('#vo').value, ctaStyle: sp.querySelector('#cs').value, bannedPhrases: sp.querySelector('#bp').value.split('\n').map((x) => x.trim()).filter(Boolean) } }); toast('Brand settings saved'); };
    },
    value() {
      const v = s.valueModel;
      const calc = () => {
        const hc = Number(sp.querySelector('#hc').value) || 0; let tot = 0, totAct = 0;
        sp.querySelectorAll('tr[data-i]').forEach((tr) => { const h = Number(tr.querySelector('[data-f=hoursPerMonth]').value) || 0; const p = (Number(tr.querySelector('[data-f=savingPct]').value) || 0) / 100; const act = tr.querySelector('[data-f=actualHoursSaved]').value; const saved = act !== '' ? Number(act) : h * p; tot += saved; if (act !== '') totAct += Number(act); tr.querySelector('.saved').textContent = `${saved.toFixed(1)} h`; tr.querySelector('.val').textContent = fmt.money(saved * hc * 12); });
        sp.querySelector('#tot').innerHTML = `<b>${tot.toFixed(0)} hours/month</b> ≈ <b>${fmt.money(tot * hc * 12)}/year</b> of team capacity (≈ ${(tot / 140).toFixed(1)} FTE). ${totAct ? `Includes ${totAct.toFixed(0)} h/month of measured actuals.` : 'All figures are estimates; enter actuals as you measure them.'}`;
      };
      sp.innerHTML = `<div class="banner sample"><strong>⚠</strong><span>Estimates are planning assumptions, not promises. Replace "% saved" with measured "Actual hours saved" as the team records time before and after adoption.</span></div>
      <div class="card"><div class="row mb"><label style="margin:0">Blended hourly cost (USD)</label><input id="hc" type="number" value="${v.hourlyCost}" style="width:110px"></div>
      <div class="table-wrap"><table><thead><tr><th>Module</th><th>Manual work it reduces</th><th class="num">Hours/month today</th><th class="num">% saved (est.)</th><th class="num">Actual hours saved</th><th class="num">Saved</th><th class="num">Annual value</th><th>Success metric</th></tr></thead><tbody>${v.rows.map((r, i) => `<tr data-i="${i}"><td class="item-title">${esc(r.module)}</td><td class="small">${esc(r.task)}</td><td><input data-f="hoursPerMonth" type="number" value="${r.hoursPerMonth}" style="width:80px"></td><td><input data-f="savingPct" type="number" value="${Math.round(r.savingPct * 100)}" style="width:70px"></td><td><input data-f="actualHoursSaved" type="number" value="${r.actualHoursSaved ?? ''}" placeholder="—" style="width:80px"></td><td class="num saved"></td><td class="num val"></td><td class="small">${esc(r.metric)}</td></tr>`).join('')}</tbody></table></div>
      <p id="tot" class="mt"></p><button class="btn primary" id="sv">Save model</button>
      <p class="small muted mt">Revenue influence is measured separately in Revenue Analytics (sourced/influenced pipeline, CPL, cost per opportunity, ROI) once HubSpot and Bullhorn data are connected. See docs/BUSINESS_VALUE.md for the full methodology.</p></div>`;
      sp.querySelectorAll('input').forEach((i) => (i.oninput = calc)); calc();
      sp.querySelector('#sv').onclick = async () => { s.valueModel = await api('/settings/value-model', { method: 'PUT', body: { hourlyCost: sp.querySelector('#hc').value, rows: v.rows.map((r, i) => { const tr = sp.querySelector(`tr[data-i="${i}"]`); return { ...r, hoursPerMonth: tr.querySelector('[data-f=hoursPerMonth]').value, savingPct: Number(tr.querySelector('[data-f=savingPct]').value) / 100, actualHoursSaved: tr.querySelector('[data-f=actualHoursSaved]').value }; }) } }); toast('Value model saved'); };
    },
    assume() {
      const a = s.assumptions;
      const F = [['leadToMql', 'Lead → MQL rate', 'ratio, e.g. 0.35'], ['mqlToSql', 'MQL → SQL rate', 'ratio'], ['sqlToOpp', 'SQL → Opportunity rate', 'ratio'], ['oppToWon', 'Opportunity win rate', 'ratio'], ['avgDealSize', 'Average deal size (first-year value)', 'currency units']];
      sp.innerHTML = `<div class="card"><p>These assumptions drive the KPI targets and forecasts in new campaign strategies. Replace them with your historical HubSpot and Bullhorn conversion rates.</p><div class="grid g3">${F.map(([k, n, h]) => `<div class="field"><label>${n} <span class="hint">${h}</span></label><input type="number" step="any" id="a_${k}" value="${a[k]}"></div>`).join('')}</div><button class="btn primary" id="sv">Save assumptions</button></div>`;
      sp.querySelector('#sv').onclick = async () => { s.assumptions = await api('/settings/assumptions', { method: 'PUT', body: Object.fromEntries(F.map(([k]) => [k, sp.querySelector(`#a_${k}`).value])) }); toast('Assumptions saved. They apply to newly generated campaigns.'); };
    },
    async admin() {
      const ws = await api('/workspace');
      sp.innerHTML = `<div class="card mb"><div class="card-h"><h3>Your workspace</h3>${ws.mode === 'live' ? `<span class="badge good">Live: your data${ws.startedAt ? ' since ' + fmt.date(ws.startedAt.slice(0, 10)) : ''}</span>` : '<span class="badge warn">Showing sample data</span>'}</div>
        <p class="small"><b>Start fresh</b> deletes every campaign, project, content item, ABM account, contact, deal, list, form, email and logged result, including anything you created. It keeps the sourced research library, the innovation backlog, brand voice, ROI model, planning assumptions and lead-scoring rules. Analytics then show only results you log.</p>
        <div class="row"><input id="freshOk" placeholder="Type START to confirm" style="max-width:220px"><button class="btn primary" id="fresh" disabled>Start fresh with my own data</button></div>
        <h3 class="mt">Backup & restore</h3><p class="small">Download everything as a JSON file, and restore it later or on another device. Do this regularly: the hosted demo keeps data only in this browser.</p>
        <div class="row"><a class="btn" href="/api/admin/export">Download backup</a><label class="btn" style="margin:0;cursor:pointer">Restore from file<input type="file" id="imp" accept=".json,application/json" style="display:none"></label></div>
        <details class="mt"><summary class="small">…or paste a backup</summary><textarea id="impTxt" placeholder="Paste the backup JSON here" style="margin-top:8px"></textarea><button class="btn mt" id="impGo">Restore pasted backup</button></details></div>
      <div class="card"><h3>Access token (optional)</h3><p class="small">If the server sets <code>APP_ACCESS_TOKEN</code>, enter it here. It is stored in this browser's local storage and sent as a Bearer token. Use SSO (Entra ID) for production; see the roadmap.</p><div class="row"><input id="tk" type="password" value="${esc(localStorage.getItem('mcc_token') || '')}" style="max-width:320px"><button class="btn" id="tks">Save token</button></div>
      <h3 class="mt">Reset demo data</h3><p class="small">Deletes everything (including your own data and settings) and reloads the sample data and demo campaign.</p><div class="row"><input id="rstOk" placeholder="Type RESET to confirm" style="max-width:220px"><button class="btn danger" id="rst" disabled>Reset to demo data</button></div></div>`;
      sp.querySelector('#tks').onclick = () => { localStorage.setItem('mcc_token', sp.querySelector('#tk').value); toast('Token saved'); };
      sp.querySelector('#rst').onclick = async () => { await api('/admin/reset', { method: 'POST' }); location.hash = '#/overview'; location.reload(); };
      const gate = (inp, btn, word) => (sp.querySelector(inp).oninput = (e) => (sp.querySelector(btn).disabled = e.target.value.trim().toUpperCase() !== word));
      gate('#freshOk', '#fresh', 'START'); gate('#rstOk', '#rst', 'RESET');
      sp.querySelector('#fresh').onclick = async () => { await api('/admin/start-fresh', { method: 'POST' }); location.hash = '#/overview'; location.reload(); };
      const restore = async (text) => {
        let db; try { db = JSON.parse(text); } catch { return toast('That is not valid backup JSON', true); }
        try { await api('/admin/import', { method: 'POST', body: { db } }); location.hash = '#/overview'; location.reload(); } catch (err) { toast(err.message, true); }
      };
      sp.querySelector('#imp').onchange = async (e) => { const f = e.target.files[0]; if (f) restore(await f.text()); };
      sp.querySelector('#impGo').onclick = () => restore(sp.querySelector('#impTxt').value);
    },
  };
  el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { el.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); P[b.dataset.t](); }));
  if (params[0] === 'workspace') el.querySelector('[data-t="admin"]').click(); else P.int();
}
