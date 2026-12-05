export type PredictionCategory =
  | 'LOW_RISK_PREDICTED'
  | 'MODERATE_RISK_PREDICTED'
  | 'HIGH_RISK_PREDICTED'
  | 'MANUAL_REVIEW_REQUIRED'
  | 'INSUFFICIENT_EVIDENCE';

export type SimulationScenarioId =
  | 'combined_company_tm'
  | 'no_conflict'
  | 'exact_match'
  | 'similar_company'
  | 'phonetic_match'
  | 'trademark_match'
  | 'api_unavailable'
  | 'activity_mismatch'
  | 'insufficient_evidence';

export interface SimulationScenarioDef {
  id: SimulationScenarioId;
  label: string;
  shortTag: string;
  description: string;
  defaultName1: string;
  defaultName2: string;
  defaultActivity: string;
  defaultNicCode: string;
}

export const SIMULATION_SCENARIOS: SimulationScenarioDef[] = [
  {
    id: 'combined_company_tm',
    label: '8. Both Company & Trademark Evidence',
    shortTag: 'Company + TM',
    description: 'Similar existing company + similar Class 42 trademark detected (representative demo).',
    defaultName1: 'Zenith Technologies Private Limited',
    defaultName2: 'Zenith Digital Solutions Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'no_conflict',
    label: '1. No Similar Company Found',
    shortTag: 'No Conflict',
    description: 'Clean company search & no relevant trademark returned under demo simulation.',
    defaultName1: 'Vayugrid Compute Private Limited',
    defaultName2: 'Vayugrid Cloud Labs Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'exact_match',
    label: '2. Exact Existing Name Found',
    shortTag: 'Exact Match',
    description: 'Normalized proposed name collides exactly with an existing master record.',
    defaultName1: 'Zenith Technology Solutions Private Limited',
    defaultName2: 'Zenith Digital Solutions Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'similar_company',
    label: '3. Similar Company Name Found',
    shortTag: 'Similar Name',
    description: 'Distinctive token "zenith" + overlapping industry descriptors found in company DB.',
    defaultName1: 'Zenith Technologies Private Limited',
    defaultName2: 'Zenith Cloud Systems Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'phonetic_match',
    label: '4. Strong Phonetic Similarity',
    shortTag: 'Phonetic',
    description: 'Different spelling ("Xenith") sounds identical under phonetic key comparison.',
    defaultName1: 'Xenith Technologies Private Limited',
    defaultName2: 'Xenyth Labs Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'trademark_match',
    label: '5. Trademark Similarity Detected',
    shortTag: 'Trademark',
    description: 'Company DB has low similarity, but Trademark Connector returns an active Class 42 mark.',
    defaultName1: 'Aetherflux Systems Private Limited',
    defaultName2: 'Aetherflux IT Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'api_unavailable',
    label: '6. Search API Unavailable',
    shortTag: 'API Down',
    description: 'Trademark connector times out (HTTP 503). System emits INSUFFICIENT_EVIDENCE, never "no conflict".',
    defaultName1: 'Zenith Technologies Private Limited',
    defaultName2: 'Zenith Digital Solutions Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'activity_mismatch',
    label: '7. Business Activity Mismatch',
    shortTag: 'Activity Warn',
    description: 'Name implies regulated/unrelated sector vs stated IT NIC 62013 activity.',
    defaultName1: 'Zenith Pharma BioLabs Private Limited',
    defaultName2: 'Zenith Digital Solutions Private Limited',
    defaultActivity: 'Software development, IT consulting and technology services',
    defaultNicCode: '62013',
  },
  {
    id: 'insufficient_evidence',
    label: '9. Insufficient Evidence / Stale Index',
    shortTag: 'Incomplete',
    description: 'Master company DB search timed out and NIC mapping is unverified.',
    defaultName1: 'Zenith Technologies Private Limited',
    defaultName2: 'Zenith Digital Solutions Private Limited',
    defaultActivity: 'Custom autonomous robotics hardware manufacturing',
    defaultNicCode: 'UNVERIFIED',
  },
];

export interface ConfiguredNicEntry {
  code: string;
  description: string;
  division: string;
  provenance: 'CONFIGURED_STUDIO_CATALOG' | 'DEMO_UNVERIFIED';
  keywords: string[];
}

export const CONFIGURED_NIC_CATALOGUE: ConfiguredNicEntry[] = [
  {
    code: '62013',
    description: 'Providing software support and maintenance / Computer programming & consultancy',
    division: 'Division 62 — Computer programming, consultancy and related activities',
    provenance: 'CONFIGURED_STUDIO_CATALOG',
    keywords: ['software', 'it', 'consulting', 'technology', 'digital', 'cloud', 'compute', 'system', 'systems', 'app', 'platform', 'data'],
  },
  {
    code: '62099',
    description: 'Other information technology and computer service activities n.e.c.',
    division: 'Division 62 — Computer programming, consultancy and related activities',
    provenance: 'CONFIGURED_STUDIO_CATALOG',
    keywords: ['it', 'technology', 'digital', 'service', 'services', 'automation', 'cyber', 'solutions'],
  },
  {
    code: 'UNVERIFIED',
    description: 'No verified NIC code matched in local catalogue (DEMO INPUT — Needs Verification)',
    division: 'Unmapped / Requires CA NIC 2008 Lookup',
    provenance: 'DEMO_UNVERIFIED',
    keywords: [],
  },
];

export const COMPANY_DATASET_REGISTRY = {
  datasetName: 'Germin8 Existing Registered Company Master (Connector Spec)',
  databaseSchema: 'public / mca_master (Read-Only Replica)',
  tableName: 'existing_companies_master (existing Germin8 data source)',
  recordCount: 'Live query SELECT COUNT(*) unavailable in browser sandbox (connects to existing multi-million-row Germin8 master DB)',
  lastUpdated: 'Requires live metadata query MAX(updated_at) from connected PG replica',
  indexedColumns: [
    'normalized_name (GIN pg_trgm trigram index)',
    'distinctive_tokens (GIN array index)',
    'phonetic_code (B-tree index)',
    'cin (Unique B-tree)',
  ],
  provenance: 'EXISTING GERMIN8 MASTER DATA (Zero duplication rule — searched via read-only queries)',
  searchAvailability: 'DEMO MODE IN SANDBOX (Representative fictional matches labeled DEMO-COMP-*)',
};

export interface DemoCompanyRecord {
  refId: string;
  companyName: string;
  cin: string;
  businessActivity: string;
  source: string;
  freshness: string;
  scenarioTags: SimulationScenarioId[];
}

export const DEMO_COMPANY_MASTER_RECORDS: DemoCompanyRecord[] = [
  {
    refId: 'DEMO-COMP-001',
    companyName: 'Zenith Technology Solutions Private Limited',
    cin: 'U72900KA2021PTC000101 (Fictional Demo)',
    businessActivity: 'Computer programming, software consultancy and IT services',
    source: 'Germin8 Existing Company DB (DEMO SAMPLE)',
    freshness: 'Snapshot Demo · Live freshness via connected DB',
    scenarioTags: ['combined_company_tm', 'similar_company', 'exact_match', 'insufficient_evidence'],
  },
  {
    refId: 'DEMO-COMP-002',
    companyName: 'Zenith Infotech Systems Private Limited',
    cin: 'U72200MH2019PTC000204 (Fictional Demo)',
    businessActivity: 'IT consulting, cloud systems and enterprise software',
    source: 'Germin8 Existing Company DB (DEMO SAMPLE)',
    freshness: 'Snapshot Demo · Live freshness via connected DB',
    scenarioTags: ['combined_company_tm', 'similar_company'],
  },
  {
    refId: 'DEMO-COMP-003',
    companyName: 'Zenith Digital Works Private Limited',
    cin: 'U72900DL2022PTC000318 (Fictional Demo)',
    businessActivity: 'Digital agency and web platform services',
    source: 'Germin8 Existing Company DB (DEMO SAMPLE)',
    freshness: 'Snapshot Demo',
    scenarioTags: ['combined_company_tm', 'similar_company'],
  },
  {
    refId: 'DEMO-COMP-004',
    companyName: 'Xenith Systems Private Limited',
    cin: 'U72900TN2020PTC000412 (Fictional Demo)',
    businessActivity: 'Software engineering and enterprise automation',
    source: 'Germin8 Existing Company DB (DEMO SAMPLE)',
    freshness: 'Snapshot Demo',
    scenarioTags: ['phonetic_match'],
  },
];

export interface DemoTrademarkRecord {
  refId: string;
  markName: string;
  niceClass: string;
  owner: string;
  status: string;
  referenceUrl: string;
  relevance: 'EXACT_OR_HIGH' | 'POTENTIALLY_RELEVANT';
  scenarioTags: SimulationScenarioId[];
}

export const DEMO_TRADEMARK_RECORDS: DemoTrademarkRecord[] = [
  {
    refId: 'DEMO-TM-001',
    markName: 'ZENITH TECH',
    niceClass: 'Class 42 (Software & IT Services)',
    owner: 'Zenith Software Holdings Pvt Ltd (Fictional Demo)',
    status: 'Registered (Demo Sample)',
    referenceUrl: 'demo://tm-connector/query/DEMO-TM-001',
    relevance: 'EXACT_OR_HIGH',
    scenarioTags: ['combined_company_tm'],
  },
  {
    refId: 'DEMO-TM-002',
    markName: 'AETHERFLUX',
    niceClass: 'Class 42 (Design & Development of Software)',
    owner: 'Aetherflux Computing Labs (Fictional Demo)',
    status: 'Registered (Demo Sample)',
    referenceUrl: 'demo://tm-connector/query/DEMO-TM-002',
    relevance: 'EXACT_OR_HIGH',
    scenarioTags: ['trademark_match'],
  },
  {
    refId: 'DEMO-TM-003',
    markName: 'ZENITH DIGITAL',
    niceClass: 'Class 35 / 42 (Digital Business Services)',
    owner: 'Z-Digital Media LLP (Fictional Demo)',
    status: 'Objected / Opposed (Demo Sample)',
    referenceUrl: 'demo://tm-connector/query/DEMO-TM-003',
    relevance: 'POTENTIALLY_RELEVANT',
    scenarioTags: ['combined_company_tm', 'trademark_match'],
  },
];

const LEGAL_SUFFIXES = new Set(['private', 'limited', 'pvt', 'ltd', 'opc', 'llp', 'public']);
const COMMON_TERMS = new Set([
  'technologies',
  'technology',
  'tech',
  'digital',
  'solutions',
  'solution',
  'services',
  'service',
  'systems',
  'system',
  'software',
  'consulting',
  'india',
  'global',
  'enterprises',
  'labs',
  'works',
  'infotech',
  'cloud',
  'and',
  'of',
]);

export interface NormalizedNameBreakdown {
  original: string;
  unicodeNormalized: string;
  lowercasedClean: string;
  tokens: string[];
  legalSuffixTokens: string[];
  commonTerms: string[];
  distinctiveTokens: string[];
  coreStem: string;
  phoneticKey: string;
}

export function soundexLike(word: string): string {
  const clean = word.toUpperCase().replace(/[^A-Z]/g, '');
  if (!clean) return '';
  let normalizedLead = clean;
  if (normalizedLead.startsWith('X')) normalizedLead = 'Z' + normalizedLead.slice(1);
  if (normalizedLead.startsWith('PH')) normalizedLead = 'F' + normalizedLead.slice(2);
  const first = normalizedLead[0];
  const map: Record<string, string> = {
    B: '1', F: '1', P: '1', V: '1',
    C: '2', G: '2', J: '2', K: '2', Q: '2', S: '2', X: '2', Z: '2',
    D: '3', T: '3',
    L: '4',
    M: '5', N: '5',
    R: '6',
  };
  let out = first;
  let prev = map[first] ?? '';
  for (let i = 1; i < normalizedLead.length; i++) {
    const code = map[normalizedLead[i]] ?? '';
    if (code && code !== prev) {
      out += code;
    }
    prev = code || prev;
  }
  return (out + '000').slice(0, 4);
}

export function levenshteinSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const dist = dp[m][n];
  return Math.max(0, Math.round((1 - dist / Math.max(m, n)) * 100) / 100);
}

export function normalizeProposedName(raw: string): NormalizedNameBreakdown {
  const original = raw.trim();
  const unicodeNormalized = original.normalize('NFKC');
  const lowercasedClean = unicodeNormalized
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const tokens = lowercasedClean ? lowercasedClean.split(' ') : [];
  const legalSuffixTokens = tokens.filter((t) => LEGAL_SUFFIXES.has(t));
  const nonSuffix = tokens.filter((t) => !LEGAL_SUFFIXES.has(t));
  const commonTerms = nonSuffix.filter((t) => COMMON_TERMS.has(t));
  const distinctiveTokens = nonSuffix.filter((t) => !COMMON_TERMS.has(t));
  const coreStem = nonSuffix.join(' ');
  const phoneticKey = (distinctiveTokens[0] ? soundexLike(distinctiveTokens[0]) : soundexLike(nonSuffix[0] ?? ''));

  return {
    original,
    unicodeNormalized,
    lowercasedClean,
    tokens,
    legalSuffixTokens,
    commonTerms,
    distinctiveTokens,
    coreStem,
    phoneticKey,
  };
}

export interface CompanyMatchFinding {
  refId: string;
  matchedName: string;
  cin: string;
  businessActivity: string;
  source: string;
  freshness: string;
  methodsMatched: string[];
  matchingTerms: string[];
  tokenSimilarity: number;
  fuzzySimilarity: number;
  phoneticMatch: boolean;
  exactMatch: boolean;
  distinctiveMatch: boolean;
  whyItMatters: string;
}

export interface EvidenceTableRow {
  id: string;
  evidence: string;
  result: string;
  riskContribution: 'Lower risk' | 'Higher risk' | 'Context signal' | 'Trademark risk signal' | 'Incomplete evidence';
  source: string;
}

export interface LinkedReasonItem {
  reasonCode: string;
  title: string;
  severity: 'HIGH' | 'MODERATE' | 'LOW' | 'INFO';
  evidenceRef: string;
  inputData: string;
  comparedRecord: string;
  algorithm: string;
  searchSource: string;
  result: string;
  decisionRule: string;
  explanation: string;
}

export interface CandidatePredictionEvaluation {
  candidateNumber: 1 | 2;
  normalized: NormalizedNameBreakdown;
  companySearchStatus: 'OK' | 'TIMEOUT' | 'DB_UNAVAILABLE' | 'STALE_INDEX';
  trademarkSearchStatus: 'EXACT_SIMILAR_FOUND' | 'POTENTIAL_MATCH' | 'NO_MATCH' | 'API_UNAVAILABLE' | 'INCOMPLETE_RESPONSE';
  companyMatches: CompanyMatchFinding[];
  trademarkMatches: DemoTrademarkRecord[];
  nicEntry: ConfiguredNicEntry;
  activityConsistent: boolean;
  activityWarning: string | null;
  evidenceTable: EvidenceTableRow[];
  predictionCategory: PredictionCategory;
  friendlyLabel: string;
  evidenceCoverage: string;
  reasons: LinkedReasonItem[];
  dataLimitations: string[];
  missingChecks: string[];
  recommendedNextAction: string;
}

export function evaluateCandidatePrediction(params: {
  candidateNumber: 1 | 2;
  proposedName: string;
  businessActivity: string;
  companyType: string;
  nicCode: string;
  scenario: SimulationScenarioId;
  injectedError: 'NONE' | 'DB_UNAVAILABLE' | 'TM_TIMEOUT' | 'STALE_INDEX';
}): CandidatePredictionEvaluation {
  const norm = normalizeProposedName(params.proposedName);
  const nicEntry =
    CONFIGURED_NIC_CATALOGUE.find((n) => n.code === params.nicCode) ??
    CONFIGURED_NIC_CATALOGUE[CONFIGURED_NIC_CATALOGUE.length - 1];

  const dbUnavailable =
    params.injectedError === 'DB_UNAVAILABLE' || params.scenario === 'insufficient_evidence';
  const staleIndex = params.injectedError === 'STALE_INDEX';
  const tmUnavailable =
    params.injectedError === 'TM_TIMEOUT' || params.scenario === 'api_unavailable';

  const companySearchStatus: CandidatePredictionEvaluation['companySearchStatus'] =
    dbUnavailable ? 'DB_UNAVAILABLE' : staleIndex ? 'STALE_INDEX' : 'OK';

  // Run 6 matching methods against representative existing DB records (unless DB unavailable / no_conflict scenario)
  const candidatePool =
    companySearchStatus === 'DB_UNAVAILABLE' || params.scenario === 'no_conflict'
      ? []
      : DEMO_COMPANY_MASTER_RECORDS;

  const companyMatches: CompanyMatchFinding[] = [];
  for (const rec of candidatePool) {
    const recNorm = normalizeProposedName(rec.companyName);
    const exactMatch = norm.lowercasedClean.length > 0 && norm.lowercasedClean === recNorm.lowercasedClean;
    const sharedDistinctive = norm.distinctiveTokens.filter((t) =>
      recNorm.distinctiveTokens.includes(t)
    );
    const allMeaningfulA = new Set(norm.tokens.filter((t) => !LEGAL_SUFFIXES.has(t)));
    const allMeaningfulB = new Set(recNorm.tokens.filter((t) => !LEGAL_SUFFIXES.has(t)));
    const intersection = [...allMeaningfulA].filter((t) => allMeaningfulB.has(t));
    const unionCount = new Set([...allMeaningfulA, ...allMeaningfulB]).size || 1;
    const tokenSimilarity = Math.round((intersection.length / unionCount) * 100) / 100;
    const fuzzySimilarity = levenshteinSimilarity(norm.coreStem, recNorm.coreStem);
    const phoneticMatch =
      Boolean(norm.phoneticKey) &&
      norm.phoneticKey === recNorm.phoneticKey &&
      !exactMatch &&
      sharedDistinctive.length === 0;
    const distinctiveMatch = sharedDistinctive.length > 0;

    // Match filter so irrelevant records don't appear unless there's genuine overlap
    if (exactMatch || distinctiveMatch || phoneticMatch || fuzzySimilarity >= 0.68) {
      const methodsMatched: string[] = [];
      if (exactMatch) methodsMatched.push('Exact Match');
      if (distinctiveMatch) methodsMatched.push('Distinctive Word');
      if (tokenSimilarity >= 0.35) methodsMatched.push('Token Similarity');
      if (fuzzySimilarity >= 0.62) methodsMatched.push('Fuzzy Edit');
      if (phoneticMatch) methodsMatched.push('Phonetic Soundex');

      companyMatches.push({
        refId: rec.refId,
        matchedName: rec.companyName,
        cin: rec.cin,
        businessActivity: rec.businessActivity,
        source: rec.source,
        freshness: rec.freshness,
        methodsMatched,
        matchingTerms: intersection,
        tokenSimilarity,
        fuzzySimilarity,
        phoneticMatch,
        exactMatch,
        distinctiveMatch,
        whyItMatters: exactMatch
          ? 'Normalized full name is identical to an existing registered entity.'
          : phoneticMatch
          ? `Distinctive word sounds alike (${norm.phoneticKey}) despite spelling variation.`
          : `Distinctive word "${sharedDistinctive.join(', ')}" overlaps in a closely related industry.`,
      });
    }
  }

  // Trademark matching (separate connector)
  const tmPool =
    tmUnavailable || params.scenario === 'no_conflict' || params.scenario === 'insufficient_evidence'
      ? []
      : DEMO_TRADEMARK_RECORDS;

  const tmMatches = tmPool.filter((tm) => {
    const tmTokens = tm.markName.toLowerCase().split(/\s+/);
    return norm.distinctiveTokens.some((dt) => tmTokens.includes(dt));
  });

  const trademarkSearchStatus: CandidatePredictionEvaluation['trademarkSearchStatus'] =
    tmUnavailable
      ? 'API_UNAVAILABLE'
      : tmMatches.some((m) => m.relevance === 'EXACT_OR_HIGH')
      ? 'EXACT_SIMILAR_FOUND'
      : tmMatches.length > 0
      ? 'POTENTIAL_MATCH'
      : 'NO_MATCH';

  // Activity & NIC consistency check
  const restrictedSectorTerms = ['pharma', 'biolabs', 'bank', 'insurance', 'nbfc', 'fintech', 'securities'];
  const hitSectorMismatch = restrictedSectorTerms.find(
    (term) => norm.tokens.includes(term) && !params.businessActivity.toLowerCase().includes(term)
  );
  const activityConsistent =
    !hitSectorMismatch &&
    (nicEntry.provenance === 'CONFIGURED_STUDIO_CATALOG' ||
      params.businessActivity.trim().length >= 12);
  const activityWarning = hitSectorMismatch
    ? `Proposed name contains sector term "${hitSectorMismatch}" which is absent from stated activity (${nicEntry.code}).`
    : nicEntry.provenance === 'DEMO_UNVERIFIED'
    ? 'Selected NIC / activity has no verified mapping in configured local catalogue.'
    : null;

  const hasExact = companyMatches.some((m) => m.exactMatch);
  const hasDistinctiveCompany = companyMatches.some((m) => m.distinctiveMatch);
  const hasPhoneticOnly = !hasDistinctiveCompany && companyMatches.some((m) => m.phoneticMatch);

  // Transparent Rule-Based Decision Engine (never black-box AI probability!)
  let predictionCategory: PredictionCategory = 'LOW_RISK_PREDICTED';
  let friendlyLabel = 'Likely acceptable — lower detected risk (Germin8 prediction)';

  if (dbUnavailable || (tmUnavailable && companyMatches.length === 0) || nicEntry.provenance === 'DEMO_UNVERIFIED') {
    predictionCategory = 'INSUFFICIENT_EVIDENCE';
    friendlyLabel = 'Cannot determine confidently — incomplete evidence (Germin8 prediction)';
  } else if (hasExact || (hasDistinctiveCompany && tmMatches.length > 0) || (hasDistinctiveCompany && companyMatches.length >= 2)) {
    predictionCategory = 'HIGH_RISK_PREDICTED';
    friendlyLabel = 'Higher chance of objection/rejection (Germin8 prediction)';
  } else if (hasDistinctiveCompany || tmMatches.length > 0 || hitSectorMismatch || staleIndex) {
    predictionCategory = 'MANUAL_REVIEW_REQUIRED';
    friendlyLabel = 'Needs further review (Germin8 prediction)';
  } else if (hasPhoneticOnly || tmUnavailable) {
    predictionCategory = 'MODERATE_RISK_PREDICTED';
    friendlyLabel = 'Moderate detected risk — verify phonetic/missing checks (Germin8 prediction)';
  }

  // Evidence Table
  const evidenceTable: EvidenceTableRow[] = [
    {
      id: 'ev-exact',
      evidence: 'Exact company name',
      result:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Search unavailable'
          : hasExact
          ? `Exact match (${companyMatches[0].refId})`
          : 'No match',
      riskContribution:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Incomplete evidence'
          : hasExact
          ? 'Higher risk'
          : 'Lower risk',
      source: 'PostgreSQL Exact Index',
    },
    {
      id: 'ev-similar',
      evidence: 'Similar registered name',
      result:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Search unavailable'
          : companyMatches.length > 0
          ? `${companyMatches.length} match(es) found`
          : 'No match',
      riskContribution:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Incomplete evidence'
          : companyMatches.length > 0
          ? 'Higher risk'
          : 'Lower risk',
      source: 'Germin8 Company Master DB',
    },
    {
      id: 'ev-distinct',
      evidence: 'Distinctive word & phonetic',
      result:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Unchecked'
          : hasDistinctiveCompany
          ? `Strong overlap ("${norm.distinctiveTokens.join(', ')}")`
          : hasPhoneticOnly
          ? `Phonetic match (${norm.phoneticKey})`
          : 'No conflict detected',
      riskContribution:
        companySearchStatus === 'DB_UNAVAILABLE'
          ? 'Incomplete evidence'
          : hasDistinctiveCompany || hasPhoneticOnly
          ? 'Higher risk'
          : 'Lower risk',
      source: 'Token + Soundex Engine',
    },
    {
      id: 'ev-activity',
      evidence: 'Activity & NIC comparison',
      result: activityWarning ? 'Potential mismatch / warning' : `Aligned with NIC ${nicEntry.code}`,
      riskContribution: 'Context signal',
      source: `NIC Catalogue (${nicEntry.provenance === 'DEMO_UNVERIFIED' ? 'Demo' : nicEntry.code})`,
    },
    {
      id: 'ev-tm',
      evidence: 'Trademark search',
      result:
        trademarkSearchStatus === 'API_UNAVAILABLE'
          ? 'API Unavailable (Timeout)'
          : tmMatches.length > 0
          ? `${tmMatches.length} similar mark(s) returned`
          : 'No relevant match returned',
      riskContribution:
        trademarkSearchStatus === 'API_UNAVAILABLE'
          ? 'Incomplete evidence'
          : tmMatches.length > 0
          ? 'Trademark risk signal'
          : 'Lower risk',
      source: 'Trademark Search Connector',
    },
  ];

  // Linked Reasons traceable 1-to-1 to underlying evidence
  const reasons: LinkedReasonItem[] = [];
  if (hasExact && companyMatches[0]) {
    reasons.push({
      reasonCode: 'RULE_EXACT_NAME_CONFLICT',
      title: `Exact normalized company name match found (${companyMatches[0].matchedName})`,
      severity: 'HIGH',
      evidenceRef: companyMatches[0].refId,
      inputData: norm.lowercasedClean,
      comparedRecord: `${companyMatches[0].matchedName} [${companyMatches[0].cin}]`,
      algorithm: 'Exact Normalized String Equality (Suffix-Included)',
      searchSource: companyMatches[0].source,
      result: 'EXACT_MATCH = TRUE',
      decisionRule: 'Rule R1: Exact normalized match -> HIGH_RISK_PREDICTED',
      explanation: 'MCA Rule 8 treats identical normalized names as unavailable without NOC/special exemption.',
    });
  } else if (hasDistinctiveCompany && companyMatches[0]) {
    reasons.push({
      reasonCode: 'RULE_DISTINCTIVE_COMPANY_OVERLAP',
      title: `A similar company name was found in the existing company database (${companyMatches[0].matchedName})`,
      severity: 'HIGH',
      evidenceRef: companyMatches[0].refId,
      inputData: `Distinctive token: ${norm.distinctiveTokens.join(', ')}; Stem: ${norm.coreStem}`,
      comparedRecord: `${companyMatches[0].matchedName} [${companyMatches[0].cin}]`,
      algorithm: `Token Overlap (${companyMatches[0].tokenSimilarity}) + Fuzzy (${companyMatches[0].fuzzySimilarity})`,
      searchSource: companyMatches[0].source,
      result: `${companyMatches.length} similar registered company record(s)`,
      decisionRule: 'Rule R2: Shared distinctive token + industry overlap -> Raises objection risk',
      explanation: `The distinctive word "${norm.distinctiveTokens[0] ?? ''}" matches existing entity records. While similar names do not guarantee rejection, MCA examiner scrutiny is likely.`,
    });
  } else if (hasPhoneticOnly && companyMatches[0]) {
    reasons.push({
      reasonCode: 'RULE_PHONETIC_SIMILARITY',
      title: `Phonetic similarity detected with "${companyMatches[0].matchedName}"`,
      severity: 'MODERATE',
      evidenceRef: companyMatches[0].refId,
      inputData: `Phonetic Key: ${norm.phoneticKey} (${norm.distinctiveTokens[0] ?? norm.coreStem})`,
      comparedRecord: companyMatches[0].matchedName,
      algorithm: 'Phonetic Key Match (Soundex-variant consonant skeleton)',
      searchSource: companyMatches[0].source,
      result: `Matched phonetic code ${norm.phoneticKey}`,
      decisionRule: 'Rule R3: Phonetic collision -> MODERATE_RISK / MANUAL_REVIEW',
      explanation: 'Companies Act Rule 8 evaluates phonetic equivalence even when initial letters differ (e.g. Xenith vs Zenith).',
    });
  }

  if (tmMatches.length > 0) {
    reasons.push({
      reasonCode: 'RULE_TRADEMARK_SIMILARITY',
      title: `Potentially similar trademark returned (${tmMatches[0].markName} · ${tmMatches[0].niceClass})`,
      severity: tmMatches[0].relevance === 'EXACT_OR_HIGH' ? 'HIGH' : 'MODERATE',
      evidenceRef: tmMatches[0].refId,
      inputData: norm.distinctiveTokens.join(', ') || norm.coreStem,
      comparedRecord: `${tmMatches[0].markName} (${tmMatches[0].status})`,
      algorithm: 'Trademark Connector Word-Mark Similarity',
      searchSource: 'Trademark Search Connector (Demo)',
      result: `${tmMatches.length} relevant mark(s)`,
      decisionRule: 'Rule R4: Active similar trademark -> Trademark risk signal requiring review',
      explanation: 'A trademark match is a risk signal (under Rule 8 trademark checks), not an automatic MCA rejection; CA review verifies Nice class overlap.',
    });
  }

  if (activityWarning) {
    reasons.push({
      reasonCode: 'RULE_ACTIVITY_NIC_CONTEXT',
      title: activityWarning,
      severity: 'MODERATE',
      evidenceRef: `NIC-${nicEntry.code}`,
      inputData: `${params.businessActivity} (NIC ${nicEntry.code})`,
      comparedRecord: nicEntry.description,
      algorithm: 'Activity Keyword vs NIC 2008 Consistency Check',
      searchSource: 'Configured NIC Catalogue',
      result: 'CONTEXT_WARNING',
      decisionRule: 'Rule R5: Sector mismatch or unverified NIC -> Flag for CA confirmation',
      explanation: 'Proposed words suggesting regulated or unrelated industries should match main objects and NIC 2008 classification.',
    });
  }

  if (companySearchStatus !== 'OK') {
    reasons.push({
      reasonCode: `ERR_COMPANY_${companySearchStatus}`,
      title: `Existing company DB check ${companySearchStatus === 'STALE_INDEX' ? 'uses stale index' : 'was unavailable'}`,
      severity: 'MODERATE',
      evidenceRef: 'SYS-COMP-DB-GUARD',
      inputData: norm.lowercasedClean,
      comparedRecord: 'No live company DB response received',
      algorithm: 'Circuit Breaker & Index Freshness Guard',
      searchSource: COMPANY_DATASET_REGISTRY.tableName,
      result: companySearchStatus,
      decisionRule: 'Safety Invariant: Unavailable DB checks MUST NOT return LOW_RISK',
      explanation: 'Germin8 never equates a failed database search with "no conflict found". Result moves to INSUFFICIENT_EVIDENCE / MANUAL_REVIEW.',
    });
  }

  if (tmUnavailable) {
    reasons.push({
      reasonCode: 'ERR_TRADEMARK_API_UNAVAILABLE',
      title: 'Trademark Search Connector timed out / unavailable',
      severity: 'MODERATE',
      evidenceRef: 'SYS-TM-TIMEOUT',
      inputData: norm.distinctiveTokens.join(', '),
      comparedRecord: 'No trademark API payload returned',
      algorithm: 'External Connector Timeout Guard',
      searchSource: 'Trademark Search Connector',
      result: 'API_UNAVAILABLE (HTTP 503 / Timeout)',
      decisionRule: 'Safety Invariant: Missing trademark check prevents clean green prediction',
      explanation: 'Because the Trademark API did not respond, trademark risk remains unknown and human/retry verification is required.',
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      reasonCode: 'RULE_NO_CONFLICT_SIGNALS',
      title: 'No exact, similar company, or trademark conflicts detected in checked sources',
      severity: 'LOW',
      evidenceRef: 'EVID-CLEAN-01',
      inputData: `${norm.original} (${nicEntry.code})`,
      comparedRecord: '0 matching demo records across exact, token, phonetic, and trademark checks',
      algorithm: 'Multi-Method Rule Aggregation',
      searchSource: 'Company Master DB + Trademark Connector (Demo)',
      result: 'LOW_RISK_PREDICTED',
      decisionRule: 'Rule R0: All checks completed cleanly with zero conflicts -> LOW_RISK_PREDICTED',
      explanation: 'Lower detected risk in checked sources. Final naming approval remains solely with the MCA Registrar (CRC).',
    });
  }

  const missingChecks: string[] = [];
  if (companySearchStatus !== 'OK') missingChecks.push(`Company Master DB (${companySearchStatus})`);
  if (tmUnavailable) missingChecks.push('Trademark Search Connector (HTTP 503 Timeout)');
  if (nicEntry.provenance === 'DEMO_UNVERIFIED') missingChecks.push('Verified NIC 2008 Catalogue Mapping');

  const dataLimitations = [
    'Browser studio runs in DEMO MODE with representative fictional records (no live MCA V3 / PostgreSQL replica connected).',
    'Company master dataset contains registered entities, NOT historical rejected MCA name-application outcomes — therefore no ML approval percentage is fabricated.',
  ];

  const recommendedNextAction =
    predictionCategory === 'LOW_RISK_PREDICTED'
      ? 'Candidate looks clean in pre-checks. Proceed to CA review and SPICe+ Part A preparation.'
      : predictionCategory === 'INSUFFICIENT_EVIDENCE'
      ? 'Retry unavailable connector or assign to CA for manual MCA V3 & IP India public search.'
      : 'Send matched evidence to CA/Operations Review or test an alternative distinctive prefix in Candidate 2.';

  return {
    candidateNumber: params.candidateNumber,
    normalized: norm,
    companySearchStatus,
    trademarkSearchStatus,
    companyMatches,
    trademarkMatches: tmMatches,
    nicEntry,
    activityConsistent,
    activityWarning,
    evidenceTable,
    predictionCategory,
    friendlyLabel,
    evidenceCoverage: missingChecks.length === 0 ? '3/3 Core Sources Checked (Demo)' : `${3 - Math.min(3, missingChecks.length)}/3 Sources Checked (Incomplete)`,
    reasons,
    dataLimitations,
    missingChecks,
    recommendedNextAction,
  };
}

export interface ProposedSchemaTable {
  name: string;
  role: 'EXISTING_READ_ONLY' | 'PROPOSED_STORAGE';
  columns: string[];
  sqlSnippet: string;
}

export const NAME_PREDICTION_PG_TABLES: ProposedSchemaTable[] = [
  {
    name: 'existing_companies_master',
    role: 'EXISTING_READ_ONLY',
    columns: ['cin (PK)', 'company_name', 'normalized_name (GIN)', 'distinctive_tokens (GIN)', 'phonetic_code', 'nic_or_activity', 'updated_at'],
    sqlSnippet: `-- Read-only indexed query against existing Germin8 company DB (zero table duplication)
SELECT cin, company_name, nic_or_activity,
       similarity(normalized_name, $1) AS trgm_score
FROM existing_companies_master
WHERE normalized_name = $1
   OR normalized_name % $1
   OR phonetic_code = $2
ORDER BY trgm_score DESC
LIMIT 25;`,
  },
  {
    name: 'name_check_runs',
    role: 'PROPOSED_STORAGE',
    columns: ['run_id (PK)', 'application_id (FK -> applications)', 'customer_id', 'started_at', 'completed_at', 'workflow_status', 'data_snapshot_reference'],
    sqlSnippet: `INSERT INTO name_check_runs (run_id, application_id, customer_id, workflow_status, data_snapshot_reference)
VALUES ('NCR-2026-441', 'SPC-2026-00125', 'CUST-88412', 'COMPLETED', 'snap_master_v2026_12');`,
  },
  {
    name: 'name_candidates',
    role: 'PROPOSED_STORAGE',
    columns: ['candidate_id (PK)', 'run_id (FK)', 'original_name', 'normalized_name', 'candidate_number', 'company_type', 'created_at'],
    sqlSnippet: `INSERT INTO name_candidates (candidate_id, run_id, original_name, normalized_name, candidate_number, company_type)
VALUES ('CAND-01', 'NCR-2026-441', 'Zenith Technologies Private Limited', 'zenith technologies private limited', 1, 'PRIVATE_LIMITED');`,
  },
  {
    name: 'company_name_matches',
    role: 'PROPOSED_STORAGE',
    columns: ['match_id (PK)', 'candidate_id (FK)', 'matched_company_reference', 'matched_name', 'match_method', 'similarity_score', 'evidence_reference', 'created_at'],
    sqlSnippet: `-- Stores lightweight references to matched existing master records, never copies the master DB
INSERT INTO company_name_matches (match_id, candidate_id, matched_company_reference, matched_name, match_method, similarity_score, evidence_reference)
VALUES ('CM-801', 'CAND-01', 'DEMO-COMP-001', 'Zenith Technology Solutions Private Limited', 'DISTINCTIVE_WORD+FUZZY', 0.81, 'ev_comp_801');`,
  },
  {
    name: 'trademark_search_runs',
    role: 'PROPOSED_STORAGE',
    columns: ['trademark_run_id (PK)', 'candidate_id (FK)', 'provider', 'search_query', 'search_status', 'response_reference', 'searched_at'],
    sqlSnippet: `INSERT INTO trademark_search_runs (trademark_run_id, candidate_id, provider, search_query, search_status, response_reference)
VALUES ('TMR-309', 'CAND-01', 'existing_tm_connector', 'zenith', 'MATCH_FOUND', 'demo://tm-connector/query/DEMO-TM-001');`,
  },
  {
    name: 'name_risk_findings',
    role: 'PROPOSED_STORAGE',
    columns: ['finding_id (PK)', 'candidate_id (FK)', 'finding_type', 'severity', 'reason_code', 'evidence_reference', 'explanation', 'created_at'],
    sqlSnippet: `INSERT INTO name_risk_findings (finding_id, candidate_id, finding_type, severity, reason_code, evidence_reference, explanation)
VALUES ('FND-12', 'CAND-01', 'COMPANY_SIMILARITY', 'HIGH', 'RULE_DISTINCTIVE_COMPANY_OVERLAP', 'DEMO-COMP-001', 'Distinctive token zenith matches existing company record.');`,
  },
  {
    name: 'name_prediction_results',
    role: 'PROPOSED_STORAGE',
    columns: ['prediction_id (PK)', 'candidate_id (FK)', 'prediction_category', 'evidence_coverage', 'decision_rule_version', 'prediction_explanation', 'created_at'],
    sqlSnippet: `INSERT INTO name_prediction_results (prediction_id, candidate_id, prediction_category, evidence_coverage, decision_rule_version, prediction_explanation)
VALUES ('PRD-77', 'CAND-01', 'HIGH_RISK_PREDICTED', '3/3 Core Sources', 'rules-v2.1', 'Germin8 prediction: Higher risk of objection due to company & trademark overlap.');`,
  },
  {
    name: 'name_check_events',
    role: 'PROPOSED_STORAGE',
    columns: ['event_id (PK)', 'run_id (FK)', 'candidate_id (FK)', 'component', 'event_type', 'status', 'input_reference', 'output_reference', 'created_at'],
    sqlSnippet: `INSERT INTO name_check_events (event_id, run_id, candidate_id, component, event_type, status, input_reference, output_reference)
VALUES ('NCE-904', 'NCR-2026-441', 'CAND-01', 'DecisionEngine', 'EVALUATED', 'SUCCEEDED', 'ev_bundle_01', 'PRD-77');`,
  },
];

export interface ProposedApiEndpoint {
  method: 'POST' | 'GET';
  path: string;
  purpose: string;
  requestJson: string;
  responseJson: string;
  validation: string;
  auth: string;
  dataSource: string;
  dbOps: string;
  workflowEvent: string;
  errorHandling: string;
}

export const PROPOSED_NAME_CHECK_APIS: ProposedApiEndpoint[] = [
  {
    method: 'POST',
    path: '/api/name-check/runs',
    purpose: 'Creates a prediction run linked to Application ID SPC-2026-00125.',
    requestJson: '{\n  "application_id": "SPC-2026-00125",\n  "business_activity": "Software development, IT consulting",\n  "company_type": "PRIVATE_LIMITED"\n}',
    responseJson: '{\n  "run_id": "NCR-2026-441",\n  "status": "CREATED",\n  "proposed_schema_note": "Proposed endpoint design"\n}',
    validation: 'Validates existing application_id, non-empty activity, supported company_type enum.',
    auth: 'JWT Bearer (Customer Session / Internal CA Ops)',
    dataSource: 'applications + application_field_values',
    dbOps: 'INSERT name_check_runs + name_check_events',
    workflowEvent: 'NAME_CHECK_RUN_STARTED',
    errorHandling: 'HTTP 404 if application_id missing; HTTP 422 on invalid company_type.',
  },
  {
    method: 'POST',
    path: '/api/name-check/runs/{run_id}/candidates',
    purpose: 'Registers Candidate 1 and optional Candidate 2 preserving original strings.',
    requestJson: '{\n  "candidates": [\n    { "candidate_number": 1, "proposed_name": "Zenith Technologies Private Limited" },\n    { "candidate_number": 2, "proposed_name": "Zenith Digital Solutions Private Limited" }\n  ]\n}',
    responseJson: '{\n  "run_id": "NCR-2026-441",\n  "candidate_ids": ["CAND-01", "CAND-02"]\n}',
    validation: 'Length 3–120 chars, prohibits banned symbols, verifies legal suffix alignment.',
    auth: 'JWT Bearer scoped to SPC-2026-00125',
    dataSource: 'Request payload',
    dbOps: 'INSERT name_candidates',
    workflowEvent: 'CANDIDATES_REGISTERED',
    errorHandling: 'HTTP 400 on blank name or missing Private Limited suffix mismatch.',
  },
  {
    method: 'POST',
    path: '/api/name-check/candidates/{candidate_id}/normalize',
    purpose: 'Runs Unicode, lowercase, suffix, common-term, and distinctive-word extraction.',
    requestJson: '{ "candidate_id": "CAND-01" }',
    responseJson: '{\n  "original": "Zenith Technologies Private Limited",\n  "normalized": "zenith technologies private limited",\n  "distinctive_tokens": ["zenith"],\n  "legal_suffix": ["private", "limited"]\n}',
    validation: 'Ensures original string is preserved untouched alongside normalized tokens.',
    auth: 'Internal Service / Session Token',
    dataSource: 'name_candidates',
    dbOps: 'UPDATE name_candidates.normalized_name + INSERT name_check_events',
    workflowEvent: 'CANDIDATE_NORMALIZED',
    errorHandling: 'Falls back to manual review if zero non-suffix tokens remain.',
  },
  {
    method: 'POST',
    path: '/api/name-check/candidates/{candidate_id}/company-search',
    purpose: 'Executes read-only exact, token, fuzzy, and phonetic queries on existing Germin8 company DB.',
    requestJson: '{ "normalized": "zenith technologies private limited", "distinctive": ["zenith"], "phonetic": "Z530" }',
    responseJson: '{\n  "search_status": "OK",\n  "matches_count": 3,\n  "matches": [{ "ref": "DEMO-COMP-001", "name": "Zenith Technology Solutions Private Limited" }]\n}',
    validation: 'Parameterized SQL bindings; query timeout guard = 4000ms.',
    auth: 'Internal Read-Only DB Role',
    dataSource: 'existing_companies_master (Read-Only)',
    dbOps: 'READ existing_companies_master -> INSERT company_name_matches',
    workflowEvent: 'COMPANY_DB_SEARCH_COMPLETED',
    errorHandling: 'On DB timeout -> records SEARCH_UNAVAILABLE (never returns "no conflict").',
  },
  {
    method: 'POST',
    path: '/api/name-check/candidates/{candidate_id}/trademark-search',
    purpose: 'Calls Germin8 Trademark Search Connector asynchronously for distinctive terms.',
    requestJson: '{ "query": "zenith", "nic_class_hint": "42" }',
    responseJson: '{\n  "trademark_run_id": "TMR-309",\n  "status": "MATCH_FOUND",\n  "results": [{ "ref": "DEMO-TM-001", "mark": "ZENITH TECH", "class": "Class 42" }]\n}',
    validation: 'Checks connector health, response schema completeness, and timestamp freshness.',
    auth: 'Server-side Connector API Key (env secret)',
    dataSource: 'External Trademark Search Tool',
    dbOps: 'INSERT trademark_search_runs',
    workflowEvent: 'TRADEMARK_SEARCH_COMPLETED',
    errorHandling: 'Timeout/503 sets search_status = API_UNAVAILABLE -> prevents green prediction.',
  },
  {
    method: 'POST',
    path: '/api/name-check/candidates/{candidate_id}/evaluate',
    purpose: 'Aggregates company, activity/NIC, and trademark evidence through inspectable decision rules.',
    requestJson: '{ "candidate_id": "CAND-01", "rule_version": "rules-v2.1" }',
    responseJson: '{\n  "prediction_category": "HIGH_RISK_PREDICTED",\n  "notice": "Germin8 prediction only, not an official MCA decision",\n  "reasons_count": 3\n}',
    validation: 'Every emitted reason MUST link to a persisted evidence reference.',
    auth: 'Internal Workflow Orchestrator',
    dataSource: 'company_name_matches + trademark_search_runs + NIC catalogue',
    dbOps: 'INSERT name_risk_findings + name_prediction_results',
    workflowEvent: 'PREDICTION_EVALUATED',
    errorHandling: 'If explanation formatter fails, returns deterministic rule codes without blocking save.',
  },
  {
    method: 'GET',
    path: '/api/name-check/runs/{run_id}/results',
    purpose: 'Returns Candidate 1 & Candidate 2 predictions side by side for UI and CA comparison.',
    requestJson: 'GET /api/name-check/runs/NCR-2026-441/results',
    responseJson: '{ "run_id": "NCR-2026-441", "candidates": [/* CAND-01 HIGH_RISK, CAND-02 ... */] }',
    validation: 'Enforces tenant/application ownership check.',
    auth: 'JWT Bearer',
    dataSource: 'name_prediction_results + name_risk_findings',
    dbOps: 'READ-ONLY SELECT',
    workflowEvent: 'None (Read query)',
    errorHandling: 'HTTP 403 on application mismatch.',
  },
  {
    method: 'GET',
    path: '/api/name-check/candidates/{candidate_id}/evidence',
    purpose: 'Fetches full evidence matrix, normalization steps, and audit references for a candidate.',
    requestJson: 'GET /api/name-check/candidates/CAND-01/evidence',
    responseJson: '{ "candidate_id": "CAND-01", "company_matches": [...], "trademark_runs": [...], "findings": [...] }',
    validation: 'Checks candidate_id existence.',
    auth: 'JWT Bearer',
    dataSource: 'All name_check evidence tables',
    dbOps: 'READ-ONLY JOIN',
    workflowEvent: 'None',
    errorHandling: 'Returns partial evidence explicitly marked when a check failed.',
  },
  {
    method: 'POST',
    path: '/api/name-check/candidates/{candidate_id}/recheck',
    purpose: 'Re-runs full pipeline after customer edits proposed name or retries a failed connector.',
    requestJson: '{ "updated_proposed_name": "Vayugrid Compute Private Limited" }',
    responseJson: '{ "new_run_id": "NCR-2026-442", "supersedes_run": "NCR-2026-441" }',
    validation: 'Cancels/marks stale prior in-flight runs before spawning new run_id.',
    auth: 'JWT Bearer',
    dataSource: 'name_candidates',
    dbOps: 'Marks old run STALE + INSERT new run/candidate',
    workflowEvent: 'CANDIDATE_RECHECK_TRIGGERED',
    errorHandling: 'Preserves full audit history of prior runs.',
  },
];

export interface ErrorRecoveryPlaybook {
  id: string;
  scenario: string;
  detection: string;
  errorEvent: string;
  retryDecision: string;
  fallbackAction: string;
  manualReview: string;
  finalStatus: string;
}

export const ERROR_RECOVERY_PLAYBOOKS: ErrorRecoveryPlaybook[] = [
  { id: 'err-db-down', scenario: 'Existing company DB unavailable', detection: 'PG replica connection refused / health check fail', errorEvent: 'COMPANY_DB_UNAVAILABLE', retryDecision: 'Retry 2x (500ms, 2s)', fallbackAction: 'Block clean prediction; flag INSUFFICIENT_EVIDENCE', manualReview: 'Required (CA manual MCA check)', finalStatus: 'INSUFFICIENT_EVIDENCE' },
  { id: 'err-timeout', scenario: 'Search query times out', detection: 'Statement timeout > 4000ms on pg_trgm scan', errorEvent: 'COMPANY_QUERY_TIMEOUT', retryDecision: '1x simplified exact+prefix query', fallbackAction: 'Return partial result marked incomplete', manualReview: 'Recommended', finalStatus: 'INSUFFICIENT_EVIDENCE' },
  { id: 'err-stale-idx', scenario: 'Search index is not updated', detection: 'Index lag > SLA threshold in snapshot metadata', errorEvent: 'INDEX_STALE_WARNING', retryDecision: 'No retry; attach freshness warning', fallbackAction: 'Downgrade confidence coverage & warn CA', manualReview: 'CA verifies latest MCA filings', finalStatus: 'MANUAL_REVIEW_REQUIRED' },
  { id: 'err-no-match', scenario: 'No company matches are found', detection: '0 rows returned across exact/fuzzy/phonetic', errorEvent: 'COMPANY_ZERO_MATCHES', retryDecision: 'None (valid clean search)', fallbackAction: 'Confirm DB health=OK before recording Lower Risk', manualReview: 'Optional unless TM/activity flags', finalStatus: 'LOW_RISK_PREDICTED' },
  { id: 'err-incomplete-rec', scenario: 'Database contains incomplete company records', detection: 'Matched row missing CIN or business_activity', errorEvent: 'MASTER_RECORD_INCOMPLETE', retryDecision: 'None', fallbackAction: 'Match still counted; missing metadata flagged', manualReview: 'CA inspects raw record details', finalStatus: 'MANUAL_REVIEW_REQUIRED' },
  { id: 'err-tm-fail', scenario: 'Trademark search API fails', detection: 'HTTP 5xx or network timeout from TM connector', errorEvent: 'TRADEMARK_API_FAILED', retryDecision: 'Bounded 2x backoff (2s, 6s)', fallbackAction: 'Never mark "no trademark conflict"; set TM unknown', manualReview: 'Required before filing', finalStatus: 'INSUFFICIENT_EVIDENCE' },
  { id: 'err-tm-partial', scenario: 'Trademark API returns incomplete data', detection: 'Missing Nice class or status field in JSON', errorEvent: 'TRADEMARK_PARTIAL_PAYLOAD', retryDecision: 'None', fallbackAction: 'Store raw match ref + flag incomplete fields', manualReview: 'CA checks IP India class match', finalStatus: 'MANUAL_REVIEW_REQUIRED' },
  { id: 'err-act-unclear', scenario: 'Business activity is unclear', detection: 'Input < 10 chars or ambiguous keywords', errorEvent: 'ACTIVITY_UNCLEAR', retryDecision: 'Prompt customer for clearer description', fallbackAction: 'Pause NIC auto-mapping cleanly', manualReview: 'CA clarifies activity during review', finalStatus: 'MANUAL_REVIEW_REQUIRED' },
  { id: 'err-nic-missing', scenario: 'NIC mapping is unavailable', detection: 'No verified NIC 2008 match in catalogue', errorEvent: 'NIC_MAPPING_UNAVAILABLE', retryDecision: 'None', fallbackAction: 'Label DEMO / UNVERIFIED; skip activity match claim', manualReview: 'CA selects official NIC 2008 code', finalStatus: 'INSUFFICIENT_EVIDENCE' },
  { id: 'err-ai-fail', scenario: 'AI explanation generation fails', detection: 'Formatter timeout or invalid schema', errorEvent: 'REASON_FORMATTER_FAILED', retryDecision: '1x fallback to deterministic template', fallbackAction: 'Render rule-code reason directly from evidence', manualReview: 'No (deterministic reasons intact)', finalStatus: 'COMPLETED_DETERMINISTIC' },
  { id: 'err-edit-race', scenario: 'Candidate edited during ongoing check', detection: 'New edit version arrives while run in progress', errorEvent: 'RUN_SUPERSEDED_BY_EDIT', retryDecision: 'Cancel/mark old run STALE', fallbackAction: 'Spawn fresh run_id for edited proposed name', manualReview: 'No', finalStatus: 'NEW_RUN_ACTIVE' },
  { id: 'err-stale-cache', scenario: 'Previous search result is stale', detection: 'Cached result age exceeds freshness policy', errorEvent: 'STALE_RESULT_DETECTED', retryDecision: 'Auto-trigger /recheck pipeline', fallbackAction: 'Show stale timestamp banner until refresh completes', manualReview: 'If refresh fails -> CA review', finalStatus: 'REFRESHED_OR_REVIEW' },
];
