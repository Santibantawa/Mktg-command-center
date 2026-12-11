// Content Studio template engine + brand-voice linting + SEO/AEO helper + repurposing.
import { SERVICE_LINES, PERSONAS, INDUSTRIES, GEOGRAPHIES, BRAND_DEFAULTS, pick } from './knowledge.js?v=mxipq5ye';

export const CONTENT_TYPES = {
  newsletter: 'Email newsletter',
  marketing_email: 'Marketing email',
  nurture_sequence: 'Nurture sequence',
  linkedin_post: 'LinkedIn post',
  linkedin_article: 'LinkedIn article',
  blog: 'Blog post',
  landing_page: 'Landing page',
  ebook: 'Ebook outline + intro',
  whitepaper: 'Whitepaper outline + executive summary',
  case_study: 'Case study (template)',
  webinar_description: 'Webinar description',
  webinar_followup: 'Webinar follow-up emails',
  ad_copy: 'Paid advertising copy',
  sales_enablement: 'Sales enablement one-pager',
  thought_leadership: 'Executive thought leadership',
};

const lcf = (s) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const ANGLES = [
  { id: 'problem', name: 'Problem-led' },
  { id: 'evidence', name: 'Evidence-led' },
  { id: 'practitioner', name: 'Practitioner / contrarian' },
];

export function normaliseContentInputs(raw = {}) {
  return {
    type: CONTENT_TYPES[raw.type] ? raw.type : 'linkedin_post',
    topic: String(raw.topic || '').slice(0, 300),
    serviceLine: SERVICE_LINES[raw.serviceLine] ? raw.serviceLine : 'it_staffing',
    persona: PERSONAS[raw.persona] ? raw.persona : 'cio',
    industry: INDUSTRIES[raw.industry] ? raw.industry : 'cross',
    geography: GEOGRAPHIES[raw.geography] ? raw.geography : 'us',
    cta: String(raw.cta || '').slice(0, 160),
    keywords: String(raw.keywords || '').slice(0, 300),
    notes: String(raw.notes || '').slice(0, 2000),
    variations: Math.min(3, Math.max(1, Number(raw.variations) || 2)),
    sourceText: String(raw.sourceText || '').slice(0, 20000),
  };
}

function ctx(inp, brand) {
  const sl = pick(SERVICE_LINES, inp.serviceLine);
  const p = pick(PERSONAS, inp.persona);
  const ind = pick(INDUSTRIES, inp.industry);
  const geo = pick(GEOGRAPHIES, inp.geography);
  const topic = inp.topic || `${sl.name} for ${ind.name}`;
  const cta = inp.cta || `Get the ${sl.leadMagnets[0].replace(/\s*\(.*\)/, '')}`;
  return { sl, p, ind, geo, topic, cta, company: brand?.companyName || BRAND_DEFAULTS.companyName, skill: ind.hotSkills[0], skill2: ind.hotSkills[1] || ind.hotSkills[0] };
}

function hook(angle, c) {
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  if (angle === 'problem') return `Most ${c.p.title}s we speak with are not short of strategy. They are short of people who can deliver it — especially in ${c.skill}.`;
  if (angle === 'evidence') return `${c.sl.proof[0]} — that is the number we track most closely on ${c.sl.short} engagements, because it predicts whether a programme stays on schedule.`;
  return `Unpopular view: adding another supplier rarely fixes ${lc(c.sl.problems[0]).replace(/\.$/, '')}. Changing how roles are defined and screened usually does.`;
}

const T = {
  linkedin_post: (c, a) => `${hook(a, c)}\n\nThree things we see working in ${c.ind.name.toLowerCase()} right now:\n\n1. ${c.sl.valueProps[0]}.\n2. ${c.sl.valueProps[1] || 'Clear scorecards agreed with hiring managers before sourcing starts'}.\n3. Measuring suppliers on time-to-submit and 90-day retention, not CV volume.\n\nIf ${lcf(c.topic)} is on your agenda for 2027, we put the practical detail in one place. ${c.cta} (link in comments).\n\n#${c.sl.short.replace(/[^a-z0-9]/gi, '')} #${c.ind.name.split(/[\s,&]+/)[0].replace(/[^a-z0-9]/gi, "")} #Hiring`,

  linkedin_article: (c, a) => `# ${c.topic}: what ${c.p.title}s should do before the next budget cycle\n\n${hook(a, c)}\n\n## The real constraint\n${c.sl.problems.slice(0, 2).map((x) => `- ${x}`).join('\n')}\n\n## What separates programmes that stay on track\n${c.sl.valueProps.map((x) => `- **${x.split(' ').slice(0, 4).join(' ')}…** ${x}`).join('\n')}\n\n## A 30-day plan\n1. List the 5 roles that block delivery and estimate the weekly cost of each vacancy.\n2. Agree a skills scorecard with each hiring manager.\n3. Rationalise suppliers to those who can evidence speed and retention.\n4. Review progress weekly with delivery leads.\n\n## Questions to ask any partner\n- What is your median time-to-submit for this skill set in ${c.geo.name}?\n- How do you screen technically, and who does it?\n- What is your 90-day retention for contractors?\n\n*${c.cta} →*`,

  blog: (c, a) => `# ${c.topic}: a practical guide for ${c.p.title}s\n\n**Meta description (155 chars):** Practical guidance on ${lcf(c.topic)} for ${c.p.title}s in ${c.ind.name.toLowerCase()} — roles, risks, costs and a 30-day plan.\n\n${hook(a, c)}\n\n## Why this matters now\n${c.ind.drivers.map((d) => `- ${d}`).join('\n')}\n\n[Insert: 1–2 statistics from the Market Intelligence library with citations]\n\n## The three most common failure points\n${c.sl.problems.slice(0, 3).map((x, i) => `### ${i + 1}. ${x}\nWhat it looks like, what it costs, and how to spot it early. [Add one practitioner example.]`).join('\n\n')}\n\n## What good looks like\n${c.sl.valueProps.map((x) => `- ${x}`).join('\n')}\n\n## FAQ\n**What does ${c.sl.short} cost compared with hiring permanently?** It depends on role and region; compare total cost including vacancy cost, ramp-up and attrition. [Link to calculator]\n\n**How fast can specialist ${c.skill} talent start?** [Insert: your median time-to-start]\n\n**How do we reduce supplier risk?** Use defined scorecards, SLAs and quarterly business reviews.\n\n## Next step\n${c.cta}.`,

  marketing_email: (c, a) => `**Subject:** ${['The real cost of an open ' + c.skill + ' role', c.sl.leadMagnets[0], 'A question about your ' + c.skill + ' hiring'][ANGLES.findIndex((x) => x.id === a)]}\n**Preview text:** Practical, specific and five minutes to read.\n\nHi {{contact.firstname}},\n\n${hook(a, c)}\n\nWe built the **${c.sl.leadMagnets[0]}** for ${c.p.title}s in ${c.ind.name.toLowerCase()}. Inside:\n- ${c.sl.problems[0]} — how to size the impact\n- What leading teams changed in their supplier model\n- A checklist you can use in your next planning meeting\n\n[${c.cta}]\n\nBest,\n{{owner.firstname}}\n${c.company}\n\n_Footer: company address, unsubscribe link. Compliance: ${c.geo.privacy}_`,

  newsletter: (c) => `# ${c.company} Talent & Technology Briefing — ${c.ind.name}\n\n**This month in one line:** [Insert headline insight from Market Intelligence weekly report]\n\n## 1. Market signal\n[Insert verified item: title, one-sentence summary, source link, date]\n\n## 2. What it means for ${c.p.title}s\n${c.p.priorities.map((x) => `- ${x}`).join('\n')}\n\n## 3. Practitioner tip\n${c.sl.valueProps[0]}.\n\n## 4. Resource of the month\n**${c.sl.leadMagnets[0]}** — ${c.cta}.\n\n## 5. Upcoming\n[Insert webinar/event from Project Manager calendar]\n\n_Unsubscribe | Manage preferences_`,

  nurture_sequence: (c) => [1, 2, 3, 4, 5].map((n) => {
    const d = [0, 3, 7, 14, 21][n - 1];
    const t = [
      [`Your ${c.sl.leadMagnets[0]}`, `Here is the resource you requested. Start with page 3 — the checklist most ${c.p.title}s use first.`],
      [`The ${c.skill} question we get most`, `Teams ask how to cut time-to-fill without lowering the bar. Two changes matter most: role scorecards and supplier SLAs.`],
      [`How a ${c.ind.name.split(/[\s,&]+/)[0]} team handled ${c.sl.problems[0].split(' ').slice(0, 4).join(' ').toLowerCase()}`, `[Insert approved case study summary: challenge, approach, measurable result.]`],
      [`Join us: ${c.sl.name} webinar`, `A 40-minute session with our practice head — real examples, live Q&A.`],
      ['Worth a 20-minute conversation?', `If ${lcf(c.topic)} is a priority this quarter, I can share what similar teams are doing. Reply with a good time.`],
    ][n - 1];
    return `### Email ${n} — Day ${d}\n**Subject:** ${t[0]}\n\nHi {{contact.firstname}},\n\n${t[1]}\n\n**CTA:** ${n === 5 ? 'Reply / book a meeting' : n === 4 ? 'Register' : c.cta}\n\n**Exit criteria:** meeting booked or lead status = SQL.`;
  }).join('\n\n'),

  landing_page: (c, a) => `## Hero\n**H1:** ${a === 'evidence' ? `What ${c.p.title}s in ${c.ind.name.split(/[\s,&]+/)[0]} are learning about ${c.skill} hiring` : `${c.topic} — without stalling your programme`}\n**Subhead:** ${c.p.angle}\n**Primary CTA button:** ${c.cta}\n\n## The problem\n${c.sl.problems.slice(0, 3).map((x) => `- ${x}`).join('\n')}\n\n## What you get\n**${c.sl.leadMagnets[0]}** — [cover image] + 3 takeaways.\n\n## How ${c.company} helps\n${c.sl.valueProps.slice(0, 3).map((x) => `- ${x}`).join('\n')}\n\n## Proof\n${c.sl.proof.slice(0, 2).map((x) => `- ${x}`).join('\n')}\n\n## Form (5 fields)\nFirst name · Last name · Business email · Company · Role (dropdown) · "I am hiring / I am looking for work" (routes candidates away from sales)\n\n## FAQ (AEO)\n**What is ${c.sl.short}?** [40–60 word definition]\n**When should we use contract vs permanent hiring?** [40–60 words]\n**How quickly can you provide ${c.skill} specialists in ${c.geo.name}?** [Insert verified median]\n\n## Secondary CTA\nTalk to a ${c.sl.short} specialist →`,

  ebook: (c) => `# ${c.sl.leadMagnets[0]}\n*For ${c.p.title}s in ${c.ind.name}*\n\n## Table of contents\n1. The state of ${c.skill} talent [cite verified sources]\n2. Where programmes stall: ${c.sl.problems[0]}\n3. A maturity model: from reactive hiring to planned capacity\n4. Supplier model options and trade-offs\n5. 30/60/90-day plan\n6. Checklist and scorecard templates\n\n## Introduction (draft)\nEvery ${c.p.title} we work with is balancing ${c.p.priorities.slice(0, 2).join(' and ').toLowerCase()}. The constraint is rarely the plan; it is the people to execute it. This guide brings together what we have learned from ${c.sl.short} engagements in ${c.ind.name.toLowerCase()}, with practical tools you can use this quarter.\n\n[Insert: 2–3 verified statistics with citations]`,

  whitepaper: (c) => `# ${c.topic}\n## Executive summary\n${c.ind.name} organisations face ${c.ind.drivers.slice(0, 2).join(' and ').toLowerCase()}, while ${c.skill} and ${c.skill2} talent remains scarce. This paper sets out a decision framework for ${c.p.title}s: when to build internal capability, when to use flexible talent, and when to engage delivery partners.\n\n**Key findings (to be completed with verified data):**\n- [Finding 1 + source]\n- [Finding 2 + source]\n- [Finding 3 + source]\n\n## Outline\n1. Market context (sourced)\n2. Cost of capability gaps (model with stated assumptions)\n3. Decision framework: build / borrow / partner\n4. Governance and risk (${c.ind.regulation.join(', ')})\n5. Recommendations and roadmap\n6. Methodology and sources`,

  case_study: (c) => `# Case study: ${c.sl.name} for a ${c.ind.name.toLowerCase()} organisation\n> **Template — complete with approved client facts only. Do not publish client names without written approval.**\n\n**Client:** [Name or "A ${c.geo.name} ${c.ind.name.toLowerCase()} company"]\n**Services:** ${c.sl.name}\n\n## Challenge\n[What was blocked? e.g. ${c.sl.problems[0]}]\n\n## Approach\n- [Step 1]\n- [Step 2]\n- [Step 3]\n\n## Results\n- [Metric 1 — verified]\n- [Metric 2 — verified]\n\n## Client quote\n"[Approved quote]" — [Title]\n\n**CTA:** ${c.cta}`,

  webinar_description: (c) => `# ${c.sl.name}: what ${c.ind.name.split(/[\s,&]+/)[0]} leaders are doing differently in 2027\n**Format:** 40-minute live session + Q&A · **Audience:** ${c.p.title}s and their teams\n\n${c.p.priorities[0]} is harder when ${c.sl.problems[0].charAt(0).toLowerCase() + c.sl.problems[0].slice(1)}. In this session our practice head and a guest [client/analyst] will cover:\n\n- What is changing in ${c.skill} supply and demand in ${c.geo.name}\n- Three supplier and delivery models — and when each works\n- A practical checklist you can use next week\n\n**You will leave with:** ${c.sl.leadMagnets[0]}.\n\n[Register now]`,

  webinar_followup: (c) => `### Attendees — send within 24h\n**Subject:** Recording + the checklist from today\nHi {{contact.firstname}}, thanks for joining. Here is the recording and the **${c.sl.leadMagnets[0]}**. One question from the session we didn't have time for: [insert]. If useful, our practice head can walk your team through how this applies to your roadmap — [book 20 minutes].\n\n### No-shows — send within 24h\n**Subject:** You missed it — here's the 40-minute recording\nHi {{contact.firstname}}, the recording is ready. If you only have 5 minutes, skip to [timestamp] for the supplier model comparison.\n\n### Engaged attendees (asked a question or stayed 30+ min) — day 3, from AE\n**Subject:** Following up on your question\nPlain-text, personal note referencing their question; propose a short working session.`,

  ad_copy: (c, a) => `**LinkedIn single image / document ad**\n- Intro (150 chars): ${a === 'evidence' ? `How ${c.p.title}s are cutting time-to-fill for ${c.skill} roles.` : `${c.skill} roles open for weeks? Here's what's working in ${c.ind.name.split(/[\s,&]+/)[0]}.`}\n- Headline (70): ${c.sl.leadMagnets[0]}\n- CTA button: Download\n\n**Google search ad (RSA)**\n- Headlines (30 each): ${c.sl.short.replace(/^./, (x) => x.toUpperCase())} Specialists | Pre-Vetted ${c.skill} Talent | Contract or Permanent | Talk to a Specialist Today\n- Descriptions (90): ${c.sl.valueProps[0].slice(0, 88)}. | Flexible models across ${c.geo.name}. ${c.cta}.\n- Negative keywords: jobs, careers, salary, vacancies near me\n\n**Retargeting**\n- "Still deciding? Compare supplier models in 5 minutes." → ${c.cta}`,

  sales_enablement: (c) => `# ${c.sl.name} — sales one-pager (${c.ind.name})\n\n**Who to call:** ${c.p.title} (${c.p.role}); also ${Object.values(PERSONAS).filter((x) => x !== c.p).slice(0, 2).map((x) => x.title).join(', ')}\n\n**Why now:** ${c.ind.drivers[0]}; ${c.sl.problems[0]}\n\n**Our value in one line:** ${c.p.angle}\n\n**Discovery questions**\n1. Which ${c.skill} roles are blocking delivery right now?\n2. What does a week of delay cost?\n3. How do you evaluate current suppliers?\n\n**Objections → responses**\n${c.sl.objections.map((o) => `- ${o} → [response + proof point]`).join('\n')}\n\n**Proof to use:** ${c.sl.proof.join('; ')}\n\n**Offer:** ${c.sl.leadMagnets[0]} / ${c.sl.leadMagnets[1] || 'assessment'}`,

  thought_leadership: (c, a) => `# ${a === 'practitioner' ? 'The talent problem is a design problem' : `${c.topic}: a view from the delivery floor`}\n*By [Executive name], [Title], ${c.company}*\n\n${hook(a, c)}\n\nOver the last year, I have seen the same pattern across ${c.ind.name.toLowerCase()} programmes: [specific observation — executive to supply]. It is tempting to treat this as a sourcing problem. In my experience it is usually a definition problem — roles written as wish-lists, no agreed scorecard, and suppliers measured on volume.\n\nThree shifts I would make in 2027:\n1. **Define capability, not job titles.** ${c.sl.valueProps[0]}.\n2. **Measure what predicts delivery.** Time-to-productive and 90-day retention beat CV counts.\n3. **Plan for flexible capacity.** ${c.sl.valueProps[2] || c.sl.valueProps[1]}.\n\n[Personal anecdote / lesson learned — executive to add]\n\nI would be interested to hear how other ${c.p.title}s are approaching this.`,
};

export function generateContentTemplate(raw, brand) {
  const inp = normaliseContentInputs(raw);
  const c = ctx(inp, brand);
  const angles = ANGLES.slice(0, inp.variations);
  const variants = angles.map((a) => {
    let body = T[inp.type](c, a.id);
    if (inp.notes) body += `\n\n> Editor notes applied: ${inp.notes}`;
    return { angle: a.name, body, lint: lintBrandVoice(body, brand), seo: seoAeo(body, inp, c) };
  });
  return { inputs: inp, title: `${CONTENT_TYPES[inp.type]} — ${c.topic}`, variants };
}

export function lintBrandVoice(text, brand) {
  const banned = brand?.bannedPhrases || BRAND_DEFAULTS.bannedPhrases;
  const lower = text.toLowerCase();
  const hits = banned.filter((p) => lower.includes(p.toLowerCase()));
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+\s/).filter((s) => s.trim().length > 3);
  const avg = sentences.length ? Math.round(words.length / sentences.length) : 0;
  const placeholders = (text.match(/\[Insert[^\]]*\]|\[[A-Z][^\]]{2,60}\]/g) || []).length;
  const issues = [];
  if (hits.length) issues.push(`Banned/generic phrases: ${hits.join(', ')}`);
  if (avg > 26) issues.push(`Long sentences (avg ${avg} words) — aim for under 22`);
  if (/!{2,}/.test(text)) issues.push('Multiple exclamation marks');
  if (!/\b(you|your)\b/i.test(text)) issues.push('No reader-focused language (you/your)');
  if (placeholders) issues.push(`${placeholders} placeholder(s) need real, verified data before publishing`);
  return { score: Math.max(0, 100 - hits.length * 15 - (avg > 26 ? 10 : 0) - (placeholders ? 5 : 0)), words: words.length, avgSentence: avg, issues };
}

export function seoAeo(text, inp, c) {
  const kws = (inp.keywords ? inp.keywords.split(',') : c.sl.keywords.slice(0, 3)).map((k) => k.trim()).filter(Boolean);
  const lower = text.toLowerCase();
  return {
    primaryKeywords: kws.map((k) => ({ keyword: k, present: lower.includes(k.toLowerCase()) })),
    suggestedQuestions: [
      `What is ${c.sl.short} and when should a ${c.p.title} use it?`,
      `How much does ${c.sl.short} cost in ${c.geo.name}?`,
      `How quickly can I hire ${c.skill} specialists?`,
      `How do I choose a ${c.sl.short} partner?`,
    ],
    tips: ['Answer each question in 40–60 words directly under an H2/H3', 'Add FAQPage and Organization structured data', 'Cite verified sources with dates (AI answers favour attributable claims)', 'Use the exact buyer phrasing in headings'],
  };
}

// Repurpose a source asset into other formats by extracting key points.
export function repurposeTemplate({ sourceText, targets = [], ...rest }, brand) {
  const inp = normaliseContentInputs({ ...rest, sourceText });
  const c = ctx(inp, brand);
  const lines = inp.sourceText.split('\n').map((l) => l.trim()).filter(Boolean);
  const heads = lines.filter((l) => /^#{1,3}\s/.test(l)).map((l) => l.replace(/^#+\s*/, ''));
  const bullets = lines.filter((l) => /^([-*]|\d+\.)\s/.test(l)).map((l) => l.replace(/^([-*]|\d+\.)\s*/, '').replace(/\*\*/g, ''));
  const paras = lines.filter((l) => !/^([-*#>|]|\d+\.)/.test(l) && l.length > 60);
  const points = [...bullets, ...paras.map((p) => p.split(/(?<=\.)\s/)[0])].slice(0, 6);
  const title = heads[0] || c.topic;
  const out = {};
  for (const t of targets.filter((x) => CONTENT_TYPES[x])) {
    if (t === 'linkedin_post') out[t] = `${points[0] || hook('problem', c)}\n\nKey takeaways from "${title}":\n${points.slice(1, 4).map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n${c.cta} (link in comments).`;
    else if (t === 'marketing_email') out[t] = `**Subject:** ${title}\n\nHi {{contact.firstname}},\n\n${points[0] || ''}\n\nThree points worth your time:\n${points.slice(1, 4).map((p) => `- ${p}`).join('\n')}\n\n[${c.cta}]\n\n{{owner.firstname}}`;
    else if (t === 'ad_copy') out[t] = `**LinkedIn intro:** ${(points[0] || title).slice(0, 150)}\n**Headline:** ${title.slice(0, 70)}\n**CTA:** Learn more\n\n**Search headline ideas:** ${heads.slice(0, 3).map((h) => h.slice(0, 30)).join(' | ') || title.slice(0, 30)}`;
    else if (t === 'newsletter') out[t] = `## Featured: ${title}\n${points[0] || ''}\n\n${points.slice(1, 3).map((p) => `- ${p}`).join('\n')}\n\n[Read more →]`;
    else if (t === 'sales_enablement') out[t] = `# Talking points: ${title}\n${points.map((p) => `- ${p}`).join('\n')}\n\n**Use when:** following up with contacts who engaged with this asset.\n**Ask:** "Which of these is most relevant to your team right now?"`;
    else if (t === 'webinar_description') out[t] = `# Webinar: ${title}\nIn 40 minutes we will cover:\n${points.slice(0, 3).map((p) => `- ${p}`).join('\n')}\n\n[Register]`;
    else out[t] = `# ${CONTENT_TYPES[t]} (from "${title}")\n\n${points.map((p) => `- ${p}`).join('\n')}\n\n_Expand each point into the ${CONTENT_TYPES[t].toLowerCase()} structure. Configure an AI provider for full rewrites._`;
  }
  return { inputs: inp, sourceTitle: title, keyPoints: points, outputs: out };
}
