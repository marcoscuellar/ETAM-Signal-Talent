/* ============================================================================
   ETAM V1 — Core Placement Intelligence Engine
   Candidate-first: "I have talent. Who is hiring for this person right now?"
   Principle: SEARCH BROAD · VERIFY HARD · RANK SMART

   Modular, swappable. Live job APIs plug in as adapters (see JobSource).
   All functions are pure where possible so stages can be tested in isolation.
   ES module — import { runPipeline, ... } from './etam-engine.js'
   ========================================================================== */

/* ---------------------------------------------------------------------------
   STEP 1 — INGEST
   Accept resume text, LinkedIn paste, recruiter notes, manual summary.
   Normalize to clean text. (PDF/DOCX parsing happens upstream; we take text.)
--------------------------------------------------------------------------- */
export function ingestCandidate(input) {
  const raw = typeof input === 'string' ? input : (input && input.text) || '';
  const text = raw
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .replace(/[•·]/g, ' ')
    .trim();
  return { source: (input && input.source) || 'text', text };
}

/* ---------------------------------------------------------------------------
   STEP 2 — EXTRACT CORE SIGNALS  (lightweight, no scoring, no personality)
--------------------------------------------------------------------------- */
const SYSTEM_DICT = [
  'Microsoft Dynamics', 'Dynamics 365', 'SAP', 'Oracle', 'NetSuite', 'Workday',
  'Salesforce', 'ServiceNow', 'SQL', 'Power BI', 'Tableau', 'Snowflake',
  'AWS', 'Azure', 'Kubernetes', 'Python', 'Java', 'Figma'
];
const INDUSTRY_DICT = [
  'Retail', 'E-commerce', 'Distribution', 'Healthcare', 'Finance', 'Banking',
  'Insurance', 'Manufacturing', 'Logistics', 'SaaS', 'Automotive', 'Hospitality'
];
const SENIORITY_DICT = ['Principal', 'Lead', 'Staff', 'Senior', 'Mid', 'Junior', 'Associate'];
const ROLE_DICT = [
  'Business Analyst', 'Business Systems Analyst', 'Systems Analyst', 'ERP Analyst',
  'Solutions Architect', 'Data Engineer', 'Data Analyst', 'Product Manager',
  'Operations Analyst', 'Transformation Analyst', 'Project Manager', 'Product Designer'
];
const STRENGTH_HINTS = [
  ['ERP transformation', /(erp transformation|erp migration|erp rollout|erp implementation)/i],
  ['Requirements gathering', /(requirements gathering|requirements|business requirements)/i],
  ['Cross-functional stakeholder management', /(stakeholder|cross.functional|cross functional)/i],
  ['Process improvement', /(process improvement|process optimization|optimization)/i],
  ['Systems integration', /(integration|systems integration)/i],
  ['Data analysis', /(data analysis|analytics|reporting)/i],
  ['Change management', /(change management|adoption)/i]
];
const US_CITIES = [
  'Boston', 'New York', 'Chicago', 'San Francisco', 'Austin', 'Seattle', 'Denver',
  'Atlanta', 'Dallas', 'Richmond', 'Remote'
];

function firstMatch(text, dict) {
  const lower = text.toLowerCase();
  for (const term of dict) if (lower.includes(term.toLowerCase())) return term;
  return null;
}
function allMatches(text, dict) {
  const lower = text.toLowerCase();
  return dict.filter(t => lower.includes(t.toLowerCase()));
}

export function extractCandidateSignals(textOrIngest) {
  const text = typeof textOrIngest === 'string' ? textOrIngest : (textOrIngest.text || '');

  const role = firstMatch(text, ROLE_DICT) || 'Business Analyst';
  const location = firstMatch(text, US_CITIES) || 'Remote';
  const systems = allMatches(text, SYSTEM_DICT);
  const industries = allMatches(text, INDUSTRY_DICT);
  const seniority = firstMatch(text, SENIORITY_DICT) || 'Mid';

  const availability = /(available now|immediately available|open to|actively looking|available)/i.test(text)
    ? 'Available now' : 'Passive';

  const strengths = [];
  for (const [label, re] of STRENGTH_HINTS) {
    if (re.test(text) && strengths.indexOf(label) === -1) strengths.push(label);
  }
  if (strengths.length === 0) strengths.push('Requirements gathering', 'Stakeholder management');

  return {
    role,
    location,
    systems: systems.length ? systems : [],
    industries: industries.length ? industries : [],
    seniority,
    availability,
    strengths: strengths.slice(0, 5)
  };
}

/* ---------------------------------------------------------------------------
   STEP 3 — BUILD SEARCH QUERIES  (10–20 variations, 3 tiers, expand smart)
--------------------------------------------------------------------------- */
const ADJACENT_ROLES = {
  'Business Analyst': ['Business Systems Analyst', 'ERP Analyst', 'Systems Analyst'],
  'Business Systems Analyst': ['Business Analyst', 'ERP Analyst', 'Applications Analyst'],
  'Data Engineer': ['Analytics Engineer', 'Data Platform Engineer', 'BI Engineer'],
  'Solutions Architect': ['Technical Architect', 'Enterprise Architect', 'Platform Engineer']
};
const STRATEGIC_ROLES = {
  'Business Analyst': ['Transformation Analyst', 'Operations Analyst', 'Process Analyst'],
  'Business Systems Analyst': ['Transformation Analyst', 'Operations Analyst'],
  'Data Engineer': ['Data Analyst', 'Operations Analyst'],
  'Solutions Architect': ['Engineering Manager', 'Delivery Lead']
};

export function buildSearchQueries(signals) {
  const sys = signals.systems[0] || '';
  const sys2 = signals.systems.slice(0, 2).join(' ');
  const city = signals.location || '';
  const queries = [];
  const push = (tier, text) => { if (text.trim()) queries.push({ tier, text: text.replace(/\s+/g, ' ').trim() }); };

  // Tier 1 — Direct: exact role + system + city
  push(1, `${signals.role} ${city} ${sys}`);
  push(1, `${signals.seniority} ${signals.role} ${city} ${sys}`);
  if (sys2 && sys2 !== sys) push(1, `${signals.role} ${city} ${sys2}`);

  // Tier 2 — Adjacent: related roles + related systems
  const adj = ADJACENT_ROLES[signals.role] || [`${signals.role} Analyst`];
  adj.forEach(r => {
    push(2, `${r} ${city} ${sys}`);
    push(2, `${r} ${city}`);
  });

  // Tier 3 — Strategic: transformation / operations-adjacent
  const strat = STRATEGIC_ROLES[signals.role] || ['Operations Analyst', 'Transformation Analyst'];
  strat.forEach(r => {
    push(3, `${r} ${city} ${sys || (signals.industries[0] || '')}`);
    push(3, `${r} ${city}`);
  });
  // industry-led strategic expansion
  (signals.industries || []).slice(0, 2).forEach(ind => push(3, `${signals.role} ${city} ${ind}`));

  // de-dup by text, cap 20
  const seen = {};
  const out = [];
  for (const q of queries) {
    const k = q.text.toLowerCase();
    if (!seen[k]) { seen[k] = 1; out.push(q); }
    if (out.length >= 20) break;
  }
  return out;
}

/* ---------------------------------------------------------------------------
   STEP 4 — SEARCH LIVE JOBS  (adapter interface; mock adapter for V1)
   A JobSource adapter implements: { name, async search(query) -> JobRecord[] }
   JobRecord: { company_name, role_title, location, source, posted_date,
                job_url, job_description, _tags? }
--------------------------------------------------------------------------- */

// ---- Mock dataset (stand-in for live sources) ----
const MOCK_JOBS = [
  mock('Wayfair', 'Senior Business Analyst', 'Boston, MA', 'LinkedIn', 2, ['Business Analyst', 'Microsoft Dynamics', 'Retail', 'ERP'], 'Drive requirements for an enterprise Dynamics 365 ERP transformation across finance and supply chain.'),
  mock('Wayfair', 'Business Systems Analyst, Finance', 'Boston, MA', 'Greenhouse', 6, ['Business Systems Analyst', 'Microsoft Dynamics', 'Retail', 'ERP'], 'Support finance systems migration onto Microsoft Dynamics.'),
  mock('Chewy', 'Business Systems Analyst', 'Boston, MA', 'LinkedIn', 4, ['Business Systems Analyst', 'Microsoft Dynamics', 'E-commerce', 'ERP'], 'Join the ERP optimization team modernizing core systems.'),
  mock('Chewy', 'ERP Analyst', 'Boston, MA', 'Lever', 8, ['ERP Analyst', 'Microsoft Dynamics', 'E-commerce'], 'Configure and optimize Dynamics modules for fulfillment.'),
  mock('DraftKings', 'Operations Analyst', 'Boston, MA', 'Indeed', 5, ['Operations Analyst', 'SQL', 'SaaS'], 'Systems modernization across operations; partner with finance on tooling.'),
  mock('Toast', 'Business Analyst, Finance Systems', 'Boston, MA', 'Greenhouse', 3, ['Business Analyst', 'Microsoft Dynamics', 'SaaS', 'ERP'], 'Lead a Dynamics 365 finance rollout for a growing platform.'),
  mock('CarGurus', 'ERP Business Analyst', 'Boston, MA', 'LinkedIn', 9, ['ERP Analyst', 'Business Analyst', 'Microsoft Dynamics', 'Automotive'], 'Own finance systems migration and ERP analysis.'),
  mock('Klaviyo', 'Business Systems Analyst', 'Boston, MA', 'Lever', 7, ['Business Systems Analyst', 'NetSuite', 'SaaS'], 'Support NetSuite-to-Dynamics evaluation and process design.'),
  mock('Staples', 'Transformation Analyst', 'Boston, MA', 'Indeed', 11, ['Transformation Analyst', 'ERP', 'Retail'], 'Drive business transformation across retail operations and ERP.'),
  mock('Liberty Mutual', 'Business Analyst', 'Boston, MA', 'LinkedIn', 6, ['Business Analyst', 'SQL', 'Insurance'], 'Requirements and process work for finance systems.'),
  mock('Fidelity', 'Systems Analyst, Finance', 'Boston, MA', 'Greenhouse', 10, ['Systems Analyst', 'Oracle', 'Finance'], 'Analyze and document finance platform requirements.'),
  mock('iRobot', 'Operations Analyst', 'Boston, MA', 'Indeed', 13, ['Operations Analyst', 'ERP', 'Manufacturing'], 'Operations and ERP-adjacent analysis for supply chain.'),
  mock('Wayfair', 'BA, Supply Chain Systems', 'Boston, MA', 'LinkedIn', 11, ['Business Analyst', 'ERP', 'Distribution'], 'Supply chain systems analysis tied to the ERP program.'),
  mock('HubSpot', 'Business Analyst', 'Remote', 'Lever', 4, ['Business Analyst', 'SQL', 'SaaS'], 'Analytics-leaning BA role; lighter ERP scope.'),
  mock('Acme Logistics', 'ERP Functional Analyst', 'Boston, MA', 'Indeed', 14, ['ERP Analyst', 'SAP', 'Logistics'], 'SAP-based ERP functional analysis (not Dynamics).'),
  mock('Old Listing Co', 'Business Analyst', 'Boston, MA', 'Indeed', 47, ['Business Analyst', 'Microsoft Dynamics', 'Retail'], 'Stale posting — open far too long.'),
  mock('Generic Retail', 'Cashier', 'Boston, MA', 'Indeed', 3, ['Retail'], 'Irrelevant role; should be filtered by verification.'),
  mock('PathAI', 'Data Analyst', 'Boston, MA', 'Lever', 8, ['Data Analyst', 'Python', 'Healthcare'], 'Data analysis role, adjacent-strategic at best.')
];

function mock(company, title, location, source, ageDays, tags, desc) {
  return {
    company_name: company,
    role_title: title,
    location,
    source,
    posted_date: daysAgoISO(ageDays),
    _age_days: ageDays,
    job_url: '#',
    job_description: desc,
    _tags: tags
  };
}
function daysAgoISO(d) {
  const dt = new Date();
  dt.setDate(dt.getDate() - d);
  return dt.toISOString().slice(0, 10);
}

// Mock adapter — simulates a live source by token-matching the query.
export function createMockJobSource(name, jobs) {
  const data = jobs || MOCK_JOBS;
  return {
    name: name || 'MockSource',
    async search(query) {
      const tokens = String(query).toLowerCase().split(/\s+/).filter(Boolean);
      return data
        .map(j => {
          const hay = (j.role_title + ' ' + j.location + ' ' + j._tags.join(' ') + ' ' + j.job_description).toLowerCase();
          const hits = tokens.reduce((n, t) => n + (hay.indexOf(t) !== -1 ? 1 : 0), 0);
          return { job: j, hits };
        })
        .filter(x => x.hits > 0)
        .map(x => Object.assign({ source: name || 'MockSource' }, x.job));
    }
  };
}

// Default registry of adapters (swap/extend with live sources later).
export const DEFAULT_ADAPTERS = [createMockJobSource('Mock·Aggregator', MOCK_JOBS)];

export async function searchJobSources(queries, adapters) {
  const sources = adapters && adapters.length ? adapters : DEFAULT_ADAPTERS;
  const collected = [];
  for (const q of queries) {
    for (const src of sources) {
      const results = await src.search(q.text);
      results.forEach(r => collected.push(Object.assign({ _queryTier: q.tier, _query: q.text }, r)));
    }
  }
  // De-dup by company + role (keep the strongest tier seen = lowest number).
  const byKey = {};
  for (const j of collected) {
    const k = (j.company_name + '|' + j.role_title).toLowerCase();
    if (!byKey[k] || j._queryTier < byKey[k]._queryTier) byKey[k] = j;
  }
  // Remove obviously stale (> 30 days) here; deeper checks happen in verify.
  return Object.values(byKey).filter(j => (j._age_days == null || j._age_days <= 30));
}

/* ---------------------------------------------------------------------------
   STEP 5 — VERIFY  (role, systems, location, industry, live status)
--------------------------------------------------------------------------- */
export function verifyResult(job, signals) {
  const hay = (job.role_title + ' ' + job.job_description + ' ' + (job._tags || []).join(' ')).toLowerCase();
  const tags = (job._tags || []).map(t => t.toLowerCase());

  const roleRelevant =
    hay.includes((signals.role || '').toLowerCase()) ||
    /analyst|architect|engineer|manager/.test(job.role_title.toLowerCase());

  const systemsRelevant = (signals.systems || []).length === 0 ||
    signals.systems.some(s => hay.includes(s.toLowerCase())) ||
    /\berp\b|dynamics|sap|oracle|netsuite/.test(hay);

  const locationRelevant = !signals.location ||
    job.location.toLowerCase().includes(signals.location.toLowerCase()) ||
    job.location.toLowerCase().includes('remote');

  const industryRelevant = (signals.industries || []).length === 0 ||
    signals.industries.some(i => tags.indexOf(i.toLowerCase()) !== -1);

  const live = job._age_days == null || job._age_days <= 30;

  // hard junk filter: no role relevance at all → reject
  if (!roleRelevant || !live) return { verified: false };

  // confidence from how many dimensions line up
  const dims = [roleRelevant, systemsRelevant, locationRelevant, industryRelevant];
  const score = dims.filter(Boolean).length;
  if (score >= 4) return { verified: true, confidence: 'high', _dims: { roleRelevant, systemsRelevant, locationRelevant, industryRelevant } };
  if (score >= 2) return { verified: true, confidence: 'medium', _dims: { roleRelevant, systemsRelevant, locationRelevant, industryRelevant } };
  return { verified: false };
}

export function verifyResults(jobs, signals) {
  return jobs
    .map(j => ({ job: j, v: verifyResult(j, signals) }))
    .filter(x => x.v.verified)
    .map(x => Object.assign({}, x.job, { _verify: x.v }));
}

/* ---------------------------------------------------------------------------
   STEP 6 — RANK  (internal weighted score; tier ordering; never expose scores)
   Role 40% · Systems 35% · Location 15% · Industry 10%
--------------------------------------------------------------------------- */
const WEIGHTS = { role: 0.40, systems: 0.35, location: 0.15, industry: 0.10 };

function dimScore(job, signals) {
  const hay = (job.role_title + ' ' + job.job_description + ' ' + (job._tags || []).join(' ')).toLowerCase();
  const tags = (job._tags || []).map(t => t.toLowerCase());

  const role = job.role_title.toLowerCase().includes((signals.role || '').toLowerCase()) ? 1
    : (/analyst|architect|engineer/.test(job.role_title.toLowerCase()) ? 0.6 : 0.2);
  const systems = (signals.systems || []).length === 0 ? 0.6
    : (signals.systems.some(s => hay.includes(s.toLowerCase())) ? 1
      : (/\berp\b|dynamics|sap|oracle|netsuite/.test(hay) ? 0.5 : 0.1));
  const location = !signals.location ? 0.6
    : (job.location.toLowerCase().includes(signals.location.toLowerCase()) ? 1
      : (job.location.toLowerCase().includes('remote') ? 0.7 : 0.2));
  const industry = (signals.industries || []).length === 0 ? 0.5
    : (signals.industries.some(i => tags.indexOf(i.toLowerCase()) !== -1) ? 1 : 0.3);

  return role * WEIGHTS.role + systems * WEIGHTS.systems + location * WEIGHTS.location + industry * WEIGHTS.industry;
}

export function rankResults(verified, signals) {
  const confRank = { high: 0, medium: 1 };
  return verified
    .map(j => Object.assign({}, j, { _score: dimScore(j, signals) }))
    .sort((a, b) => {
      // 1) tier (direct→adjacent→strategic)  2) confidence  3) internal score
      if (a._queryTier !== b._queryTier) return a._queryTier - b._queryTier;
      const ca = confRank[a._verify.confidence] ?? 2;
      const cb = confRank[b._verify.confidence] ?? 2;
      if (ca !== cb) return ca - cb;
      return b._score - a._score;
    })
    .slice(0, 20);
}

/* ---------------------------------------------------------------------------
   STEP 7 — PLACEMENT SIGNAL  (2–3 sentences, grounded, no inflation)
--------------------------------------------------------------------------- */
export function generatePlacementSignal(job, signals) {
  const sys = (signals.systems[0]) || 'their core systems';
  const ind = (signals.industries[0]) ? signals.industries[0].toLowerCase() + ' background' : 'sector experience';
  const initiative = /erp|dynamics|transformation|migration/i.test(job.job_description)
    ? 'an ERP transformation initiative' : 'active systems work';
  return `${job.company_name} is actively hiring for a ${job.role_title} against ${initiative}. ` +
    `The candidate\u2019s ${sys} experience and ${ind} align closely with the active scope.`;
}

/* ---------------------------------------------------------------------------
   STEP 8 — OUTREACH  (dynamic user; top 3 strengths; strong CTA)
--------------------------------------------------------------------------- */
export function generateOutreach(job, signals, user, opts) {
  const u = user || { name: 'Marcos', company: 'Spyglass Partners' };
  const strengths = (signals.strengths || []).slice(0, 3);
  const bullets = strengths.map(s => '\u2014 ' + s).join('\n');
  const lines = [
    'Hi [Name],',
    '',
    `Looks like your team is actively hiring for a ${job.role_title} and scaling around ${/erp|dynamics|transformation/i.test(job.job_description) ? 'ERP transformation efforts' : 'active systems work'}.`,
    '',
    `My name is ${u.name} and I\u2019m with ${u.company}. We recently had a candidate become available who aligns closely with the scope of your current opening.`,
    '',
    'A few quick highlights:',
    bullets,
    '',
    'Would be happy to send the full resume if relevant.',
    '',
    'Open to a quick conversation this week?',
    '',
    'Best,',
    u.name
  ];
  let text = lines.join('\n');
  if (opts && opts.variant) text = transformOutreach(text, opts.variant, { job, signals, user: u });
  return text;
}

// ACTIONS — modify outreach only.
export function transformOutreach(text, action, ctx) {
  switch (action) {
    case 'shorter': {
      // keep greeting, one-line pitch, bullets trimmed to 2, CTA
      const u = (ctx && ctx.user) || { name: 'Marcos', company: 'Spyglass Partners' };
      const job = ctx && ctx.job;
      const s = (ctx && ctx.signals && ctx.signals.strengths) || [];
      return [
        'Hi [Name],',
        '',
        `Saw you\u2019re hiring a ${job ? job.role_title : 'Business Analyst'}. I\u2019m ${u.name} at ${u.company} — I have a candidate who fits the scope well (${s.slice(0, 2).join(', ')}).`,
        '',
        'Worth a quick look at the resume?',
        '',
        'Best,',
        u.name
      ].join('\n');
    }
    case 'longer': {
      return text.replace(
        'Would be happy to send the full resume if relevant.',
        'They\u2019ve delivered on initiatives that mirror what you\u2019re building, and could ramp quickly given the overlap. I\u2019d be happy to send the full resume and a short summary of where they\u2019ve had the most impact.'
      );
    }
    case 'refine': {
      return text
        .replace('Looks like your team is actively hiring', 'I noticed your team is actively hiring')
        .replace('Would be happy to', 'Happy to')
        .replace('Open to a quick conversation this week?', 'Would you be open to a short call this week?');
    }
    default:
      return text;
  }
}

/* ---------------------------------------------------------------------------
   ORCHESTRATION — runPipeline  (ingest → … → outreach)
--------------------------------------------------------------------------- */
export async function runPipeline(input, user, options) {
  const opts = options || {};
  const ingested = ingestCandidate(input);
  const signals = extractCandidateSignals(ingested);
  const queries = buildSearchQueries(signals);
  const raw = await searchJobSources(queries, opts.adapters);
  const verified = verifyResults(raw, signals);
  const rankedAll = rankResults(verified, signals);

  // One result per company — keep the strongest-ranked opening for each.
  const seenCompany = {};
  const ranked = rankedAll.filter(job => {
    const k = job.company_name.toLowerCase();
    if (seenCompany[k]) return false;
    seenCompany[k] = 1;
    return true;
  });

  const results = ranked.map(job => ({
    company_name: job.company_name,
    role_title: job.role_title,
    location: job.location,
    source: job.source,
    posted_date: job.posted_date,
    age_days: job._age_days,
    job_url: job.job_url,
    tier: job._queryTier,
    confidence: job._verify.confidence,         // internal — UI may hide
    placement_signal: generatePlacementSignal(job, signals)
  }));

  const topOutreach = ranked.length ? generateOutreach(ranked[0], signals, user) : '';

  return {
    candidate: ingested,
    signals,
    queries,
    counts: { searched: raw.length, verified: verified.length, ranked: ranked.length },
    results,
    outreach: topOutreach,
    // expose generators bound for the UI action layer
    _ranked: ranked
  };
}

export default {
  ingestCandidate, extractCandidateSignals, buildSearchQueries, searchJobSources,
  verifyResults, verifyResult, rankResults, generatePlacementSignal, generateOutreach,
  transformOutreach, createMockJobSource, DEFAULT_ADAPTERS, runPipeline
};
