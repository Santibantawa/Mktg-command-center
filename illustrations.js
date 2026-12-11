// Brand-styled SVG illustrations (no external images, no copyrighted photos).
// thumb(item) picks a topic icon from the title/topic and a brand gradient.

const GRADS = [
  ['#6366f1', '#3730a3'], // indigo band
  ['#4f46e5', '#111827'], // teal → ink
  ['#f47230', '#c2338a'], // coral → magenta
  ['#1f5f99', '#6d4fc2'], // blue → violet
];

const W = 'stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  ai: `<path ${W} d="M32 14l3.2 9.6L45 27l-9.8 3.4L32 40l-3.2-9.6L19 27l9.8-3.4z"/><path ${W} d="M46 38l1.4 4 4 1.4-4 1.4L46 49l-1.4-4.2-4-1.4 4-1.4z"/>`,
  cloud: `<path ${W} d="M22 44h22a8 8 0 0 0 0-16 11 11 0 0 0-21-3 9 9 0 0 0-1 19z"/>`,
  sap: `<rect ${W} x="18" y="16" width="28" height="9" rx="2"/><rect ${W} x="18" y="28" width="28" height="9" rx="2"/><rect ${W} x="18" y="40" width="28" height="9" rx="2"/>`,
  chart: `<path ${W} d="M16 48h32"/><rect ${W} x="19" y="34" width="6" height="14"/><rect ${W} x="29" y="26" width="6" height="22"/><rect ${W} x="39" y="18" width="6" height="30"/>`,
  people: `<circle ${W} cx="25" cy="24" r="6"/><circle ${W} cx="41" cy="26" r="5"/><path ${W} d="M14 46c1-7 6-11 11-11s10 4 11 11"/><path ${W} d="M36 44c1-5 3-8 6-8s6 3 7 8"/>`,
  network: `<circle ${W} cx="32" cy="20" r="5"/><circle ${W} cx="18" cy="44" r="5"/><circle ${W} cx="46" cy="44" r="5"/><path ${W} d="M29 24l-8 15M35 24l8 15M23 44h18"/>`,
  calendar: `<rect ${W} x="16" y="20" width="32" height="28" rx="3"/><path ${W} d="M16 29h32M24 15v9M40 15v9"/><circle cx="25" cy="38" r="2" fill="#fff"/><circle cx="32" cy="38" r="2" fill="#fff"/>`,
  health: `<path ${W} d="M27 16h10v11h11v10H37v11H27V37H16V27h11z"/>`,
  target: `<circle ${W} cx="32" cy="32" r="15"/><circle ${W} cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="2.5" fill="#fff"/>`,
  megaphone: `<path ${W} d="M18 28v8h6l14 8V20l-14 8z"/><path ${W} d="M44 26a8 8 0 0 1 0 12M24 36l2 10h5l-2-10"/>`,
  globe: `<circle ${W} cx="32" cy="32" r="15"/><path ${W} d="M17 32h30M32 17c5 5 5 25 0 30M32 17c-5 5-5 25 0 30"/>`,
};

export function topicOf(item) {
  const t = `${item.title || ''} ${item.topic || ''}`;
  if (/\bAI\b|GenAI|agentic|artificial|machine learning|LLM/i.test(t)) return 'ai';
  if (/SAP|S\/4|HANA|ERP|BTP/i.test(t)) return 'sap';
  if (/cloud|AWS|Azure|GCP/i.test(t)) return 'cloud';
  if (/health|hospital|clinic/i.test(t)) return 'health';
  if (/event|conference|summit|expo|webinar/i.test(t)) return 'calendar';
  if (/MSP|VMS|workforce solution|contingent|RPO/i.test(t)) return 'network';
  if (/jobs|unemploy|economy|forecast|growth|labou?r|payroll|vacanc|hiring|employment|%/i.test(t)) return 'chart';
  if (/staffing|talent|recruit|candidate|people|skills/i.test(t)) return 'people';
  if (/marketing|brand|B2B|ABM|campaign/i.test(t)) return 'megaphone';
  if (/competitor|acquisi|merger|launch|unif/i.test(t)) return 'target';
  return 'globe';
}

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function thumb(item, size = 64) {
  const key = topicOf(item); const [a, b] = GRADS[hash(item.id || item.title) % GRADS.length];
  const id = `g${hash((item.id || item.title) + key)}`;
  return `<svg class="thumb" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${key} illustration"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" rx="10" fill="url(#${id})"/><circle cx="54" cy="10" r="14" fill="#fff" opacity=".08"/><circle cx="6" cy="58" r="12" fill="#fff" opacity=".06"/>${ICONS[key]}</svg>`;
}

// Larger decorative illustrations for cards
export const bulb = `<svg width="84" height="96" viewBox="0 0 84 96" aria-hidden="true"><g stroke="#6366f1" stroke-width="3" stroke-linecap="round"><path d="M42 4v8M12 16l6 6M72 16l-6 6M4 44h8M72 44h8"/></g><path d="M42 22a22 22 0 0 0-13 40c3 2 4 5 4 8h18c0-3 1-6 4-8a22 22 0 0 0-13-40z" fill="#a5b4fc" opacity=".9"/><path d="M42 22a22 22 0 0 1 13 40c-3 2-4 5-4 8h-6V22z" fill="#6366f1"/><path d="M36 54l6-8 6 8" stroke="#111827" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="33" y="72" width="18" height="6" rx="2" fill="#3730a3"/><rect x="35" y="80" width="14" height="6" rx="3" fill="#111827"/></svg>`;

export const targetArt = `<svg width="150" height="120" viewBox="0 0 150 120" aria-hidden="true"><defs><linearGradient id="tg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#3730a3"/></linearGradient></defs>
<rect x="8" y="78" width="14" height="34" rx="3" fill="#6366f1" opacity=".35"/><rect x="26" y="66" width="14" height="46" rx="3" fill="#6366f1" opacity=".55"/><rect x="44" y="54" width="14" height="58" rx="3" fill="#6366f1" opacity=".8"/>
<circle cx="100" cy="58" r="42" fill="url(#tg1)"/><circle cx="100" cy="58" r="30" fill="#fff"/><circle cx="100" cy="58" r="20" fill="url(#tg1)"/><circle cx="100" cy="58" r="9" fill="#fff"/><circle cx="100" cy="58" r="4" fill="#111827"/>
<path d="M100 58l38-34" stroke="#111827" stroke-width="4" stroke-linecap="round"/><path d="M134 14l10 2-6 6-8-1zM138 28l2 10-7-5 0-8z" fill="#f47230"/></svg>`;

const IC = (p) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const ICON = {
  users: IC('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5 2 5.5 5"/>'),
  funnel: IC('<path d="M3 4h18l-7 8v6l-4 2v-8z"/>'),
  briefcase: IC('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'),
  check: IC('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
  roi: IC('<path d="M4 20h16"/><path d="M6 16l4-5 3 3 5-7"/><path d="M15 7h3v3"/>'),
  pen: IC('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'),
  search: IC('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>'),
  flow: IC('<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 6h7M18 8.5v7"/>'),
  report: IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  mail: IC('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  contacts: IC('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'),
  bell: IC('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  ok: IC('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
};

// Article image with illustration fallback. The illustration renders first; on the
// server version we try the article's own preview image and swap it in if it loads.
export function mediaThumb(item, size = 64) {
  return `<span class="tw" data-rid="${String(item.id).replace(/[^a-z0-9_-]/gi, '')}" style="width:${size}px;height:${size}px">${thumb(item, size)}</span>`;
}
export async function hydrateThumbs(root) {
  const { meta } = await import('./ui.js?v=mxipq5ye');
  let m; try { m = await meta(); } catch { return; }
  if (!m.previewImages) return; // hosted demo: external images are blocked, keep illustrations
  root.querySelectorAll('.tw[data-rid]').forEach(async (w) => {
    try { const r = await fetch(`/api/research/${w.dataset.rid}/image?check`); if (!(await r.json()).ok) return; } catch { return; }
    const img = new Image(); img.alt = ''; img.className = 'thumb photo';
    img.onload = () => { if (img.naturalWidth > 40) w.replaceChildren(img); };
    img.src = `/api/research/${w.dataset.rid}/image`;
  });
}
