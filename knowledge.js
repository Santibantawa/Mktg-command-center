// Domain knowledge base used by the template (no-AI) engine and injected as
// context into AI prompts. Everything here is positioning guidance and
// planning assumptions, NOT market facts. Numeric benchmarks are explicitly
// labelled as planning assumptions to be replaced with the team's actuals.

export const SERVICE_LINES = {
  it_staffing: {
    name: 'IT Staffing & Technology Talent',
    short: 'IT staffing',
    problems: [
      'Critical engineering and data roles stay open for weeks while delivery dates slip',
      'Contractor quality is inconsistent across suppliers, so hiring managers re-interview everyone',
      'Niche skills (cloud security, data engineering, SAP, AI/ML) are scarce and expensive locally',
      'Project ramp-ups need 10–30 people fast, then ramp-downs without bench cost',
    ],
    valueProps: [
      'Pre-vetted technical talent submitted against a defined skills scorecard, not keyword matches',
      'Flexible engagement: contract, contract-to-hire, direct hire and project pods under one MSA',
      'Onshore, nearshore and offshore delivery options to balance cost, time zone and compliance',
      'Technical screening by practitioners who have done the job',
    ],
    proof: ['[Insert: average time-to-submit from Bullhorn]', '[Insert: interview-to-offer ratio]', '[Insert: 90-day contractor retention]', '[Insert: named client story with approval]'],
    leadMagnets: ['IT Salary & Rate Benchmark Guide (by region)', 'Hard-to-fill Tech Skills Index', 'Contractor vs. FTE Total Cost Calculator'],
    keywords: ['IT staffing services', 'contract software engineers', 'technology talent solutions', 'contract-to-hire IT', 'cloud engineers staffing'],
    competitorsCategory: 'Large IT staffing firms and specialist niche agencies',
    competitorExamples: ['TEKsystems', 'Robert Half Technology', 'Experis (ManpowerGroup)', 'Kforce', 'Insight Global', 'Randstad Digital'],
    objections: ['"We already have 12 approved suppliers"', '"Your rates are higher than the offshore vendor"', '"Last agency sent us unqualified CVs"'],
  },
  professional_staffing: {
    name: 'Professional Staffing',
    short: 'professional staffing',
    problems: [
      'Finance, HR, legal and operations roles take too long to fill during peak periods',
      'Interim leadership gaps stall transformation programmes',
      'Hiring managers lack time to screen high applicant volumes',
    ],
    valueProps: [
      'Interim, contract and permanent professionals across finance, accounting, HR, legal and operations',
      'Specialist recruiters by function rather than generalists',
      'Fast interim cover for critical seats while permanent searches run',
    ],
    proof: ['[Insert: average days-to-fill for interim finance roles]', '[Insert: client satisfaction score]'],
    leadMagnets: ['Finance & HR Salary Guide', 'Interim Leadership Playbook', 'Hiring Manager Interview Kit'],
    keywords: ['professional staffing agency', 'interim finance professionals', 'contract accountants', 'HR staffing services'],
    competitorsCategory: 'Professional staffing and executive interim providers',
    competitorExamples: ['Robert Half', 'Hays', 'Michael Page (PageGroup)', 'Adecco'],
    objections: ['"We can post the job on LinkedIn ourselves"', '"Fees are too high for mid-level roles"'],
  },
  tech_consulting: {
    name: 'Enterprise Technology Consulting',
    short: 'technology consulting',
    problems: [
      'Strategic programmes are under-resourced and over budget',
      'Big-4 style advisory is expensive and slow to move from slides to delivery',
      'Internal teams lack architecture and delivery leadership for complex programmes',
    ],
    valueProps: [
      'Outcome-based delivery teams that combine advisory with hands-on engineering',
      'Senior practitioners on the work, not just in the pitch',
      'Flexible commercial models: T&M, fixed-scope, managed capacity',
    ],
    proof: ['[Insert: programme delivered on time/budget %]', '[Insert: case study with measurable outcome]'],
    leadMagnets: ['Technology Programme Health Check', 'Build vs. Buy vs. Partner decision framework', 'Architecture review offer (2 weeks)'],
    keywords: ['enterprise technology consulting', 'IT consulting services', 'technology delivery partner', 'managed capacity'],
    competitorsCategory: 'Global SIs, Big-4 advisory and mid-tier consultancies',
    competitorExamples: ['Accenture', 'Deloitte', 'Infosys', 'Cognizant', 'Capgemini', 'Protiviti (Robert Half)'],
    objections: ['"We use a global SI already"', '"You are a staffing company, not a consultancy"'],
  },
  sap_btp: {
    name: 'SAP & SAP BTP Solutions',
    short: 'SAP / SAP BTP',
    problems: [
      'SAP ECC end of mainstream maintenance (2027) forces S/4HANA and RISE decisions under time pressure',
      'Experienced S/4HANA, BTP, integration and data migration consultants are scarce and in demand',
      'Custom code and integrations make clean-core migration risky and expensive',
      'Business teams want extensions and AI use cases on BTP without destabilising the core',
    ],
    valueProps: [
      'SAP-certified consultants and contractors available for S/4HANA, BTP, Integration Suite and data migration',
      'Clean-core extension design on SAP BTP to reduce custom code in the ERP',
      'Blended delivery: SAP staffing for capacity plus solution architects for design authority',
      'Migration readiness assessments that size scope, risk and talent needs before you commit',
    ],
    proof: ['[Insert: number of SAP-certified consultants]', '[Insert: S/4HANA / BTP project references]', '[Insert: SAP partner status if applicable]'],
    leadMagnets: ['S/4HANA Migration Readiness Checklist', 'SAP BTP Clean-Core Extension Playbook', 'SAP Talent Availability & Rate Report', 'RISE with SAP: questions to ask before you sign'],
    keywords: ['SAP BTP consulting', 'S/4HANA migration services', 'SAP consultants staffing', 'clean core SAP', 'SAP ECC end of support 2027'],
    competitorsCategory: 'SAP-focused SIs and SAP talent specialists',
    competitorExamples: ['Accenture', 'Deloitte', 'Infosys', 'TCS', 'Wipro', 'Capgemini', 'specialist SAP boutiques'],
    objections: ['"Our SI is handling the migration"', '"We are delaying S/4 until after 2027"', '"We need certified partner status"'],
  },
  digital_transformation: {
    name: 'Digital Transformation',
    short: 'digital transformation',
    problems: [
      'Transformation programmes stall between strategy and execution',
      'Legacy processes and data silos block automation and AI',
      'Change fatigue: business users resist new platforms',
    ],
    valueProps: [
      'Product-aligned delivery squads that ship increments every sprint',
      'Process, data and people change addressed together',
      'Talent model that keeps knowledge in-house after go-live',
    ],
    proof: ['[Insert: transformation case study]', '[Insert: adoption metric post go-live]'],
    leadMagnets: ['Digital Transformation Maturity Assessment', 'Executive briefing: why transformations stall'],
    keywords: ['digital transformation services', 'process automation consulting', 'modernisation partner'],
    competitorsCategory: 'Transformation consultancies and SIs',
    competitorExamples: ['Accenture', 'Capgemini', 'Cognizant', 'EPAM', 'Globant'],
    objections: ['"We have tried transformation before"', '"Budget is frozen"'],
  },
  cloud: {
    name: 'Cloud & Enterprise Technology',
    short: 'cloud',
    problems: [
      'Cloud costs rising faster than value delivered',
      'Shortage of cloud architects, platform engineers, FinOps and security specialists',
      'Migration backlogs blocked by skills gaps',
    ],
    valueProps: [
      'Certified AWS, Azure and GCP engineers on flexible terms',
      'FinOps and platform engineering expertise to control cloud spend',
      'Migration pods that combine architects and engineers',
    ],
    proof: ['[Insert: cloud certifications held]', '[Insert: cost reduction case example]'],
    leadMagnets: ['Cloud Skills Gap Report', 'FinOps Quick-Win Checklist', 'Cloud Migration Team Blueprint'],
    keywords: ['cloud engineers', 'cloud migration services', 'FinOps consulting', 'Azure staffing'],
    competitorsCategory: 'Cloud consultancies, MSPs and IT staffing firms',
    competitorExamples: ['Rackspace', 'Accenture', 'TEKsystems', 'Slalom'],
    objections: ['"The hyperscaler gives us free credits and partners"'],
  },
  msp_workforce: {
    name: 'MSP & Workforce Solutions',
    short: 'MSP / workforce solutions',
    problems: [
      'Contingent spend is fragmented across many suppliers with no single view of cost or risk',
      'Rogue spend, co-employment and misclassification risk',
      'SOW and services spend sits outside the VMS and outside governance',
      'Leaders cannot see total workforce (employees + contingent + SOW) to plan',
    ],
    valueProps: [
      'Vendor-neutral or hybrid MSP that consolidates suppliers under one governance model',
      'VMS-agnostic programme management with clear rate cards and SLAs',
      'Total talent visibility: contingent, SOW and permanent in one reporting view',
      'Compliance management across jurisdictions (IR35 in the UK, classification in the US, statutory requirements in India)',
    ],
    proof: ['[Insert: programme savings % (audited)]', '[Insert: supplier consolidation example]', '[Insert: fill-rate SLA performance]'],
    leadMagnets: ['Contingent Workforce Programme Maturity Assessment', 'MSP RFP Template & Scoring Guide', 'Total Talent Management Roadmap', 'SOW Spend Visibility Checklist'],
    keywords: ['managed service provider staffing', 'contingent workforce management', 'MSP programme', 'total talent management', 'VMS implementation'],
    competitorsCategory: 'Global MSP providers',
    competitorExamples: ['Allegis Global Solutions', 'Randstad Enterprise', 'ManpowerGroup TAPFIN', 'Adecco (Pontoon)', 'KellyOCG', 'Guidant Global'],
    objections: ['"We are mid-contract with our MSP"', '"MSPs just add a markup"', '"Our procurement team runs suppliers already"'],
  },
  talent_advisory: {
    name: 'Talent Acquisition & Workforce Advisory',
    short: 'talent advisory',
    problems: [
      'Recruiting teams are stretched by volatile hiring volumes',
      'Employer brand and candidate experience lag competitors',
      'Workforce plans are not connected to skills data',
    ],
    valueProps: [
      'RPO and project RPO that flex with hiring demand',
      'Skills-based workforce planning and talent market intelligence',
      'Recruitment process and tech-stack optimisation (ATS, CRM, assessment, AI tools)',
    ],
    proof: ['[Insert: RPO time-to-hire improvement]', '[Insert: cost-per-hire change]'],
    leadMagnets: ['Talent Acquisition Benchmark Report', 'Skills-Based Hiring Playbook', 'Recruitment Tech-Stack Audit'],
    keywords: ['RPO services', 'workforce planning consulting', 'talent acquisition advisory', 'skills-based hiring'],
    competitorsCategory: 'RPO providers and HR advisory firms',
    competitorExamples: ['Korn Ferry', 'Randstad Enterprise', 'Cielo', 'AMS', 'Mercer'],
    objections: ['"We are building our in-house TA team"'],
  },
  ai_services: {
    name: 'Emerging AI & Technology Services',
    short: 'AI services',
    problems: [
      'Leadership mandates AI but teams lack the data, skills and governance to deliver value',
      'AI pilots do not reach production',
      'Hard to hire ML engineers, data engineers and AI product managers',
    ],
    valueProps: [
      'AI readiness assessments covering data, use cases, governance and talent',
      'AI engineering pods (data, ML, MLOps, AI product) on flexible terms',
      'Responsible-AI governance aligned to emerging regulation such as the EU AI Act',
    ],
    proof: ['[Insert: AI use case delivered]', '[Insert: AI talent pool size]'],
    leadMagnets: ['AI Readiness Scorecard', 'From Pilot to Production: AI delivery checklist', 'AI Talent Market Report'],
    keywords: ['AI consulting services', 'AI engineers staffing', 'generative AI implementation', 'AI readiness assessment'],
    competitorsCategory: 'AI consultancies, SIs and specialist AI talent firms',
    competitorExamples: ['Accenture', 'Deloitte', 'Cognizant', 'boutique AI firms'],
    objections: ['"We are partnering directly with the model vendor"', '"AI budget sits with another team"'],
  },
};

export const PERSONAS = {
  cio: { title: 'CIO', role: 'Economic buyer (technology)', priorities: ['Deliver the transformation roadmap on time', 'Control run-cost while funding innovation', 'Reduce risk from legacy and skills gaps'], pains: ['Programmes delayed by talent shortages', 'Vendor sprawl', 'Board pressure on AI outcomes'], measuredOn: ['Programme delivery', 'IT cost as % of revenue', 'Security and uptime'], objections: ['Already have strategic SI partners', 'Procurement cycle is long'], content: ['Executive briefings', 'Peer benchmarks', 'Roundtables'], channels: ['LinkedIn (Thought Leader ads)', 'Executive events', 'Direct mail / ABM', 'Analyst-style reports'], angle: 'Delivery certainty: the right capability, at the right time, without vendor sprawl.' },
  cto: { title: 'CTO', role: 'Technical decision-maker', priorities: ['Engineering velocity', 'Architecture quality', 'Attracting scarce engineering talent'], pains: ['Hiring cycles too slow for product roadmap', 'Contractor quality variance'], measuredOn: ['Release velocity', 'Platform reliability', 'Engineering cost'], objections: ['Agencies do not understand the stack'], content: ['Technical deep-dives', 'Architecture guides', 'Engineering talent reports'], channels: ['LinkedIn', 'Tech communities', 'Webinars'], angle: 'Engineers vetted by engineers, matched to your stack and delivery cadence.' },
  chro: { title: 'CHRO', role: 'Economic buyer (people)', priorities: ['Workforce planning tied to strategy', 'Skills transformation', 'Employee experience and retention'], pains: ['Skills gaps', 'Cost of attrition', 'Limited visibility of contingent workforce'], measuredOn: ['Time-to-productivity', 'Retention', 'Workforce cost'], objections: ['HR tech already purchased'], content: ['Workforce trend reports', 'Peer roundtables', 'Skills research'], channels: ['LinkedIn', 'HR events', 'Email newsletter'], angle: 'A total-talent view that connects skills, cost and strategy.' },
  ceo: { title: 'CEO', role: 'Final approver / sponsor', priorities: ['Growth', 'Margin', 'Execution risk'], pains: ['Strategy stalls for lack of people', 'Talent cost inflation'], measuredOn: ['Revenue growth', 'EBITDA', 'Strategic milestones'], objections: ['Not my level of decision'], content: ['Short executive point-of-view pieces', 'CEO peer events'], channels: ['Executive events', 'LinkedIn thought leadership', 'Introductions via board/peers'], angle: 'Execution capacity on demand, so strategy is not limited by hiring speed.' },
  cfo: { title: 'CFO', role: 'Financial approver', priorities: ['Cost predictability', 'Working capital', 'Risk and compliance'], pains: ['Uncontrolled contingent spend', 'Unclear ROI on consultants'], measuredOn: ['Opex', 'Forecast accuracy', 'Compliance'], objections: ['Show me hard savings'], content: ['Cost models', 'ROI calculators', 'Spend benchmarks'], channels: ['Email', 'LinkedIn', 'Finance events'], angle: 'Transparent rate cards and auditable savings on every contingent and SOW dollar.' },
  vp_it: { title: 'VP of IT / IT Director', role: 'Champion / evaluator', priorities: ['Keep projects staffed', 'Hit delivery dates', 'Reduce vendor admin'], pains: ['Slow submittals', 'Repeated interviews', 'Onboarding friction'], measuredOn: ['Project delivery', 'SLA performance', 'Budget adherence'], objections: ['Switching suppliers is a hassle'], content: ['Case studies', 'Rate benchmarks', 'Practical checklists'], channels: ['Email', 'LinkedIn', 'Webinars', 'Sales outreach'], angle: 'Fewer, better submittals so your team spends time delivering, not interviewing.' },
  ta_leader: { title: 'Head of Talent Acquisition', role: 'Champion / user', priorities: ['Time-to-fill', 'Quality of hire', 'Hiring manager satisfaction'], pains: ['Volume spikes', 'Niche roles', 'Too many agencies to manage'], measuredOn: ['Time-to-fill', 'Cost-per-hire', 'Offer acceptance'], objections: ['We prefer direct sourcing'], content: ['TA benchmarks', 'Playbooks', 'Tool comparisons'], channels: ['LinkedIn', 'TA communities', 'Webinars'], angle: 'A partner that makes your TA team look fast on the roles that matter most.' },
  procurement: { title: 'Procurement / Category Leader', role: 'Gatekeeper / commercial evaluator', priorities: ['Supplier consolidation', 'Rate governance', 'Compliance'], pains: ['Maverick spend', 'Inconsistent rate cards', 'Supplier risk'], measuredOn: ['Savings', 'Compliance %', 'Supplier performance'], objections: ['Must go through RFP'], content: ['RFP templates', 'Benchmarks', 'Compliance guides'], channels: ['Email', 'Procurement events', 'LinkedIn'], angle: 'Governed, benchmarked rates and measurable supplier performance.' },
  hr_leader: { title: 'HR Director', role: 'Influencer', priorities: ['Employee experience', 'Compliance', 'HR operations efficiency'], pains: ['Contractor onboarding', 'Policy compliance'], measuredOn: ['Engagement', 'Compliance', 'HR cost'], objections: ['Not our budget'], content: ['Guides', 'Webinars'], channels: ['LinkedIn', 'Email'], angle: 'Compliant, well-onboarded contingent talent that feels part of the team.' },
  workforce_mgmt: { title: 'Head of Workforce Management / Contingent Workforce', role: 'Programme owner', priorities: ['Programme maturity', 'Total talent visibility', 'Supplier performance'], pains: ['SOW spend outside programme', 'Poor data quality in VMS', 'Classification risk'], measuredOn: ['Programme savings', 'Fill rate', 'Compliance'], objections: ['Mid-contract with incumbent MSP'], content: ['Maturity models', 'Benchmarks', 'Peer case studies'], channels: ['Industry events (CWS-type)', 'LinkedIn', 'Email'], angle: 'Move from managing suppliers to managing total talent.' },
  exec_dm: { title: 'Enterprise Decision-Maker (cross-functional)', role: 'Buying group member', priorities: ['Business outcome', 'Risk reduction', 'Speed'], pains: ['Competing priorities', 'Limited internal capacity'], measuredOn: ['Business unit targets'], objections: ['Timing'], content: ['Executive summaries', 'Case studies'], channels: ['LinkedIn', 'Email', 'Events'], angle: 'Capacity and expertise that remove the bottleneck on your priority initiative.' },
};

export const INDUSTRIES = {
  technology: { name: 'Technology & Software', drivers: ['AI product roadmaps', 'Cost efficiency after headcount resets', 'Platform engineering'], regulation: ['Data privacy', 'Export controls (some segments)'], hotSkills: ['AI/ML', 'Data engineering', 'Cloud security', 'Platform engineering'] },
  bfsi: { name: 'Banking, Financial Services & Insurance', drivers: ['Core modernisation', 'Regulatory change', 'Fraud and risk analytics', 'GCC expansion in India'], regulation: ['DORA (EU)', 'SOX', 'Operational resilience (UK PRA/FCA)', 'RBI guidelines (India)'], hotSkills: ['Cybersecurity', 'Data', 'Cloud', 'Risk & compliance', 'SAP S/4HANA Finance'] },
  healthcare: { name: 'Healthcare & Life Sciences', drivers: ['EHR optimisation', 'Clinical data platforms', 'Regulatory validation'], regulation: ['HIPAA (US)', 'GxP', 'GDPR health data'], hotSkills: ['Healthcare IT', 'Data', 'Validation', 'Cybersecurity'] },
  manufacturing: { name: 'Manufacturing & Industrial', drivers: ['S/4HANA migrations', 'Supply chain resilience', 'Industry 4.0 / IoT'], regulation: ['Trade compliance', 'Product safety'], hotSkills: ['SAP (MM, PP, EWM)', 'OT/IT integration', 'Data'] },
  retail: { name: 'Retail & Consumer Goods', drivers: ['Omnichannel commerce', 'Seasonal workforce peaks', 'Personalisation and data'], regulation: ['Consumer data privacy', 'PCI DSS'], hotSkills: ['eCommerce engineering', 'Data', 'SAP Retail / CAR', 'Supply chain'] },
  energy: { name: 'Energy & Utilities', drivers: ['Grid modernisation', 'Energy transition programmes', 'Asset management systems'], regulation: ['Critical infrastructure security', 'Sector regulators'], hotSkills: ['SAP IS-U / asset management', 'OT security', 'Data'] },
  public: { name: 'Public Sector', drivers: ['Legacy modernisation', 'Citizen digital services', 'Budget scrutiny'], regulation: ['Procurement frameworks', 'Security clearance', 'Accessibility'], hotSkills: ['Cloud', 'Cybersecurity', 'Service design', 'Cleared talent'] },
  telecom: { name: 'Telecom & Media', drivers: ['5G and network automation', 'BSS/OSS modernisation', 'Cost transformation'], regulation: ['Telecom regulators', 'Data retention'], hotSkills: ['Network engineering', 'Cloud-native', 'Data'] },
  prof_services: { name: 'Professional Services', drivers: ['AI-enabled service delivery', 'Utilisation and margin'], regulation: ['Client confidentiality'], hotSkills: ['Data', 'Automation', 'Finance systems'] },
  cross: { name: 'Cross-industry', drivers: ['AI adoption', 'Cost control', 'Skills shortages'], regulation: ['Data privacy'], hotSkills: ['AI/ML', 'Cloud', 'Data', 'Cybersecurity', 'SAP'] },
};

export const GEOGRAPHIES = {
  us: { name: 'United States', privacy: 'CAN-SPAM for email; state privacy laws (e.g. CCPA/CPRA in California). Opt-out model for B2B email, but honour unsubscribes and suppression lists.', notes: ['Fiscal planning cycles mostly calendar year (budget season Sept–Nov)', 'Worker classification (W-2 vs 1099) and co-employment are key MSP topics', 'LinkedIn + paid search + events perform for enterprise buyers'], currency: 'USD' },
  uk: { name: 'United Kingdom', privacy: 'UK GDPR + PECR. Corporate-subscriber B2B email allowed with clear opt-out; sole traders/partnerships need consent. Document legitimate interest assessments.', notes: ['Off-payroll rules (IR35) shape contractor demand and MSP conversations', 'Public sector frameworks (e.g. Crown Commercial Service) matter for government buyers', 'Fiscal year often April–March'], currency: 'GBP' },
  europe: { name: 'Europe (EU)', privacy: 'GDPR + ePrivacy rules: consent is often required for B2B email depending on member state. Localise language and legal basis per country.', notes: ['EU AI Act obligations phasing in — relevant for AI services and HR-tech messaging', 'Works councils and agency-worker directives affect contingent models', 'Localisation (DE, FR, NL) improves response materially'], currency: 'EUR' },
  india: { name: 'India', privacy: 'Digital Personal Data Protection Act 2023 (rules being phased in): consent-centric; maintain consent records and purpose limitation.', notes: ['Global Capability Centre (GCC) expansion drives demand for tech and SAP talent', 'Fiscal year April–March; budgets set Feb–April', 'WhatsApp and LinkedIn are strong B2B channels; events in Bengaluru, Hyderabad, Pune, Chennai, NCR'], currency: 'INR' },
  apac: { name: 'APAC (Singapore, SEA, Japan, ANZ)', privacy: 'Varies by market: Singapore PDPA (DNC registry for phone/SMS), Japan APPI, Australia Spam Act & Privacy Act.', notes: ['Regional HQs in Singapore buy for multiple countries', 'Relationship-led selling; events and partner referrals matter', 'Language localisation for Japan and parts of SEA'], currency: 'USD/SGD' },
  australia: { name: 'Australia & New Zealand', privacy: 'Spam Act 2003 requires consent (express or inferred) plus sender ID and unsubscribe; Privacy Act reforms in progress.', notes: ['Fiscal year July–June', 'Public sector is a large buyer of contingent IT talent', 'Skills shortages and migration settings influence talent supply'], currency: 'AUD' },
  global: { name: 'Global (multi-region)', privacy: 'Apply the strictest applicable regime per contact region; segment lists by region and legal basis in HubSpot.', notes: ['Run a global core message with regional proof points and offers', 'Stagger send times by time zone', 'Use regional landing page variants'], currency: 'USD' },
};

export const OBJECTIVES = {
  awareness: { name: 'Brand awareness / category entry', funnelFocus: 'top', primaryKpis: ['Reach in target accounts', 'Engagement rate', 'Branded search growth', 'New contacts from target accounts'] },
  lead_gen: { name: 'Lead generation', funnelFocus: 'mid', primaryKpis: ['Leads', 'MQLs', 'Cost per MQL', 'MQL→SQL rate'] },
  pipeline: { name: 'Pipeline acceleration', funnelFocus: 'bottom', primaryKpis: ['SQLs', 'Meetings', 'Opportunities', 'Pipeline value', 'Stage velocity'] },
  abm: { name: 'Account-based (target account) engagement', funnelFocus: 'account', primaryKpis: ['Accounts engaged', 'Buying-group coverage', 'Meetings with target accounts', 'Account pipeline'] },
  launch: { name: 'New service launch', funnelFocus: 'top-mid', primaryKpis: ['Launch reach', 'Leads for the new service', 'First opportunities', 'Sales enablement adoption'] },
  reengage: { name: 'Re-engagement of past clients / dormant leads', funnelFocus: 'mid-bottom', primaryKpis: ['Reactivated contacts', 'Meetings', 'Repeat-business opportunities'] },
  event: { name: 'Event / webinar registrations', funnelFocus: 'mid', primaryKpis: ['Registrations', 'Attendance rate', 'Post-event meetings', 'Event-sourced pipeline'] },
  thought_leadership: { name: 'Thought leadership & executive positioning', funnelFocus: 'top', primaryKpis: ['Executive engagement', 'Share of voice', 'Inbound executive conversations'] },
};

export const CHANNELS = {
  linkedin_organic: { name: 'LinkedIn organic & employee advocacy', paid: false },
  linkedin_ads: { name: 'LinkedIn Ads (Sponsored Content, Thought Leader, Document, Conversation)', paid: true, cplAssumption: 180 },
  email: { name: 'Email & nurture (HubSpot)', paid: false },
  paid_search: { name: 'Paid search (Google / Bing)', paid: true, cplAssumption: 120 },
  webinar: { name: 'Webinars & virtual events', paid: true, cplAssumption: 90 },
  events: { name: 'In-person events & roundtables', paid: true, cplAssumption: 400 },
  content_syndication: { name: 'Content syndication', paid: true, cplAssumption: 75 },
  seo: { name: 'SEO / AEO content', paid: false },
  abm_display: { name: 'ABM display / intent advertising', paid: true, cplAssumption: 250 },
  direct_mail: { name: 'Direct mail / executive gifting', paid: true, cplAssumption: 300 },
  sales_outreach: { name: 'Sales outreach (SDR / AE sequences)', paid: false },
  partner: { name: 'Partner co-marketing (e.g. SAP, hyperscalers, VMS)', paid: true, cplAssumption: 150 },
};

// Planning-assumption funnel rates (replace with historicals in Settings → Business Value).
export const FUNNEL_ASSUMPTIONS = { leadToMql: 0.35, mqlToSql: 0.30, sqlToOpp: 0.45, oppToWon: 0.25, avgDealSize: 180000 };

// Neutral brand defaults: set your company name, tagline and facts in Settings → Brand voice.
// Company facts left blank on purpose so generated content never invents them.
export const BRAND_DEFAULTS = {
  companyName: 'Your Company',
  tagline: '',
  profile: '',
  theme: { primary: '#111827', accent: '#6366f1', logoText: 'Marketing Command Center' },
  voice: 'Direct, specific and practical. Talk like a senior practitioner who has staffed and delivered these programmes, not like a vendor brochure.',
  bannedPhrases: ['in today\'s fast-paced', 'ever-evolving landscape', 'unlock the power', 'unleash', 'game-changer', 'game changing', 'delve', 'synergy', 'synergies', 'cutting-edge', 'revolutionize', 'revolutionise', 'seamless', 'best-in-class', 'world-class', 'look no further', 'in the realm of', 'tapestry', 'paradigm shift', 'navigate the complexities', 'elevate your'],
  ctaStyle: 'One clear, low-friction CTA per asset that names the value (e.g. "Get the SAP rate benchmark") rather than "Contact us".',
};

export function pick(map, key, fallbackKey) {
  return map[key] || map[fallbackKey] || Object.values(map)[0];
}

export function catalog() {
  const simple = (m) => Object.entries(m).map(([id, v]) => ({ id, name: v.name || v.title }));
  return {
    serviceLines: simple(SERVICE_LINES),
    personas: simple(PERSONAS),
    industries: simple(INDUSTRIES),
    geographies: simple(GEOGRAPHIES),
    objectives: simple(OBJECTIVES),
    channels: simple(CHANNELS),
  };
}
