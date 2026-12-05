import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  ExternalLink,
  FileCode2,
  GitCompare,
  Globe,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Scale,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  COMPANY_DATASET_REGISTRY,
  CONFIGURED_NIC_CATALOGUE,
  ERROR_RECOVERY_PLAYBOOKS,
  NAME_PREDICTION_PG_TABLES,
  PROPOSED_NAME_CHECK_APIS,
  SIMULATION_SCENARIOS,
  evaluateCandidatePrediction,
  type CandidatePredictionEvaluation,
  type CompanyMatchFinding,
  type LinkedReasonItem,
  type PredictionCategory,
  type SimulationScenarioId,
} from '../../data/namePredictionEngine';

type PanelTab = 'input' | 'db' | 'tm' | 'compare' | 'schema' | 'errors';

interface NamePredictionPanelProps {
  activeStepIndex: number;
  pathMode: 'happy' | 'failure';
  onJumpToStep: (stepIndex: number, pathMode?: 'happy' | 'failure') => void;
  onNavigateSection: (sectionId: string) => void;
  onClose: () => void;
}

const PREDICTION_BADGE: Record<
  PredictionCategory,
  { textClass: string; borderClass: string; bgClass: string; label: string }
> = {
  LOW_RISK_PREDICTED: {
    textClass: 'text-emerald-600 dark:text-emerald-400',
    borderClass: 'border-emerald-300 dark:border-emerald-800',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/30',
    label: 'LOW_RISK_PREDICTED',
  },
  MODERATE_RISK_PREDICTED: {
    textClass: 'text-amber-600 dark:text-amber-400',
    borderClass: 'border-amber-300 dark:border-amber-800',
    bgClass: 'bg-amber-50 dark:bg-amber-950/30',
    label: 'MODERATE_RISK_PREDICTED',
  },
  MANUAL_REVIEW_REQUIRED: {
    textClass: 'text-amber-600 dark:text-amber-400',
    borderClass: 'border-amber-300 dark:border-amber-800',
    bgClass: 'bg-amber-50 dark:bg-amber-950/30',
    label: 'MANUAL_REVIEW_REQUIRED',
  },
  HIGH_RISK_PREDICTED: {
    textClass: 'text-red-600 dark:text-red-400',
    borderClass: 'border-red-300 dark:border-red-800',
    bgClass: 'bg-red-50 dark:bg-red-950/30',
    label: 'HIGH_RISK_PREDICTED',
  },
  INSUFFICIENT_EVIDENCE: {
    textClass: 'text-red-600 dark:text-red-400',
    borderClass: 'border-red-300 dark:border-red-800',
    bgClass: 'bg-red-50 dark:bg-red-950/30',
    label: 'INSUFFICIENT_EVIDENCE',
  },
};

export function NamePredictionPanel({
  activeStepIndex,
  onJumpToStep,
  onNavigateSection,
  onClose,
}: NamePredictionPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>('compare');

  // Interactive Form State
  const [scenario, setScenario] = useState<SimulationScenarioId>('combined_company_tm');
  const [injectedError, setInjectedError] = useState<
    'NONE' | 'DB_UNAVAILABLE' | 'TM_TIMEOUT' | 'STALE_INDEX'
  >('NONE');
  const [appId, setAppId] = useState('SPC-2026-00125');
  const [name1, setName1] = useState('Zenith Technologies Private Limited');
  const [name2, setName2] = useState('Zenith Digital Solutions Private Limited');
  const [businessActivity, setBusinessActivity] = useState(
    'Software development, IT consulting and technology services'
  );
  const [companyType, setCompanyType] = useState('PRIVATE_LIMITED');
  const [nicCode, setNicCode] = useState('62013');
  const [selectedCandidateTab, setSelectedCandidateTab] = useState<1 | 2>(1);
  const [selectedMatch, setSelectedMatch] = useState<CompanyMatchFinding | null>(null);
  const [selectedReason, setSelectedReason] = useState<LinkedReasonItem | null>(null);
  const [selectedTableName, setSelectedTableName] = useState(NAME_PREDICTION_PG_TABLES[0].name);
  const [selectedApiPath, setSelectedApiPath] = useState(PROPOSED_NAME_CHECK_APIS[0].path);
  const [selectedErrorPlaybookId, setSelectedErrorPlaybookId] = useState(
    ERROR_RECOVERY_PLAYBOOKS[0].id
  );
  const [caActionNote, setCaActionNote] = useState<string | null>(null);

  const eval1: CandidatePredictionEvaluation = useMemo(
    () =>
      evaluateCandidatePrediction({
        candidateNumber: 1,
        proposedName: name1 || 'Zenith Technologies Private Limited',
        businessActivity,
        companyType,
        nicCode,
        scenario,
        injectedError,
      }),
    [name1, businessActivity, companyType, nicCode, scenario, injectedError]
  );

  const eval2: CandidatePredictionEvaluation = useMemo(
    () =>
      evaluateCandidatePrediction({
        candidateNumber: 2,
        proposedName: name2 || 'Zenith Digital Solutions Private Limited',
        businessActivity,
        companyType,
        nicCode,
        scenario,
        injectedError,
      }),
    [name2, businessActivity, companyType, nicCode, scenario, injectedError]
  );

  const activeEval = selectedCandidateTab === 1 ? eval1 : eval2;
  const activeBadge = PREDICTION_BADGE[activeEval.predictionCategory];

  const handleSelectScenario = (id: SimulationScenarioId) => {
    const def = SIMULATION_SCENARIOS.find((s) => s.id === id) ?? SIMULATION_SCENARIOS[0];
    setScenario(id);
    setName1(def.defaultName1);
    setName2(def.defaultName2);
    setBusinessActivity(def.defaultActivity);
    setNicCode(def.defaultNicCode);
    setSelectedMatch(null);
    setSelectedReason(null);
    setCaActionNote(null);
    if (id === 'api_unavailable' || id === 'insufficient_evidence') {
      setInjectedError(id === 'api_unavailable' ? 'TM_TIMEOUT' : 'DB_UNAVAILABLE');
      onJumpToStep(0, 'failure');
    } else {
      setInjectedError('NONE');
      onJumpToStep(6, 'happy');
    }
  };

  const handleInjectError = (
    err: 'NONE' | 'DB_UNAVAILABLE' | 'TM_TIMEOUT' | 'STALE_INDEX'
  ) => {
    setInjectedError(err);
    setSelectedReason(null);
    if (err === 'NONE') {
      onJumpToStep(6, 'happy');
    } else {
      onJumpToStep(0, 'failure');
    }
  };

  const requestJsonPreview = useMemo(
    () =>
      JSON.stringify(
        {
          application_id: appId,
          candidates: [
            { candidate_number: 1, proposed_name: name1 },
            ...(name2.trim()
              ? [{ candidate_number: 2, proposed_name: name2 }]
              : []),
          ],
          business_activity: businessActivity,
          company_type: companyType,
          nic_code: nicCode,
        },
        null,
        2
      ),
    [appId, name1, name2, businessActivity, companyType, nicCode]
  );

  const selectedTable =
    NAME_PREDICTION_PG_TABLES.find((t) => t.name === selectedTableName) ??
    NAME_PREDICTION_PG_TABLES[0];
  const selectedApi =
    PROPOSED_NAME_CHECK_APIS.find((a) => a.path === selectedApiPath) ??
    PROPOSED_NAME_CHECK_APIS[0];
  const selectedPlaybook =
    ERROR_RECOVERY_PLAYBOOKS.find((e) => e.id === selectedErrorPlaybookId) ??
    ERROR_RECOVERY_PLAYBOOKS[0];

  return (
    <aside
      className={`${
        expanded ? 'w-full lg:w-[760px] xl:w-[880px]' : 'w-full sm:w-[440px] lg:w-[475px]'
      } shrink-0 bg-white dark:bg-[#0A0A0C] border-l border-slate-200 dark:border-zinc-800 flex flex-col h-full overflow-hidden z-20 transition-all duration-200`}
    >
      {/* Panel Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400">
            NAME PREDICTION WORKBENCH · DEMO MODE · Scene {activeStepIndex + 1}
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
            Live Input, Matchers, Evidence &amp; SQL/API Inspector
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            title={expanded ? 'Compact workbench width' : 'Expand workbench width'}
            className="p-1.5 rounded-md border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workbench"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 9 Interactive Simulation Cases + Error Injector Strip */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#050505] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            9 Simulation Cases &amp; Live Error Injection
          </span>
          <div className="flex items-center gap-1">
            {(['NONE', 'DB_UNAVAILABLE', 'TM_TIMEOUT', 'STALE_INDEX'] as const).map((err) => (
              <button
                key={err}
                type="button"
                onClick={() => handleInjectError(err)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                  injectedError === err
                    ? err === 'NONE'
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-red-600 border-red-500 text-white'
                    : 'bg-white dark:bg-[#0A0A0C] border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                }`}
              >
                {err === 'NONE' ? 'Healthy' : err.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {SIMULATION_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              title={sc.description}
              className={`px-2 py-1 rounded text-[10.5px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                scenario === sc.id
                  ? 'bg-zinc-200 border-zinc-300 text-zinc-950 font-semibold'
                  : 'bg-white dark:bg-[#0A0A0C] border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
              }`}
            >
              {sc.shortTag}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center gap-1 overflow-x-auto shrink-0">
        {(
          [
            ['compare', 'Compare & Reasons'],
            ['input', 'Input & Normalization'],
            ['db', 'Company DB & 6 Matchers'],
            ['tm', 'Activity, NIC & TM'],
            ['schema', 'PG (7 Tables) & 9 APIs'],
            ['errors', '12 Error Playbooks'],
          ] as [PanelTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === id
                ? 'bg-slate-900 text-white dark:bg-zinc-200 dark:text-zinc-950 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* TAB 1: INPUT & NORMALIZATION */}
        {activeTab === 'input' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-zinc-100">
                  Customer Input Form (Editable Demo)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToStep(0, injectedError === 'NONE' ? 'happy' : 'failure');
                    setActiveTab('compare');
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-200 hover:bg-white text-zinc-950 text-[11px] font-semibold"
                >
                  <Play className="w-3 h-3" />
                  Run &amp; Animate
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-mono text-slate-400">Application ID</span>
                  <input
                    type="text"
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2.5 py-1.5 font-mono text-[11px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-mono text-slate-400">Company Type</span>
                  <select
                    value={companyType}
                    onChange={(e) => setCompanyType(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2 py-1.5 font-mono text-[11px]"
                  >
                    <option value="PRIVATE_LIMITED">PRIVATE_LIMITED</option>
                    <option value="OPC_PRIVATE_LIMITED">OPC_PRIVATE_LIMITED</option>
                    <option value="PUBLIC_LIMITED">PUBLIC_LIMITED</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-[10px] font-mono text-slate-400">Proposed Name 1</span>
                <input
                  type="text"
                  value={name1}
                  onChange={(e) => setName1(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2.5 py-1.5 text-xs font-medium"
                />
              </label>

              <label className="block">
                <span className="text-[10px] font-mono text-slate-400">Proposed Name 2 (Optional)</span>
                <input
                  type="text"
                  value={name2}
                  onChange={(e) => setName2(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2.5 py-1.5 text-xs font-medium"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-mono text-slate-400">Business Activity</span>
                  <input
                    type="text"
                    value={businessActivity}
                    onChange={(e) => setBusinessActivity(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2.5 py-1.5 text-[11px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-mono text-slate-400">NIC 2008 Catalogue</span>
                  <select
                    value={nicCode}
                    onChange={(e) => setNicCode(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0A0C] px-2 py-1.5 font-mono text-[11px]"
                  >
                    {CONFIGURED_NIC_CATALOGUE.map((n) => (
                      <option key={n.code} value={n.code}>
                        {n.code} — {n.description.slice(0, 38)}...
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Name Normalization Engine Step-by-Step Breakdown */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Name Normalization Engine (Candidate {selectedCandidateTab})
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(1, 'happy')}
                  className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Highlight Scene 2
                </button>
              </div>
              <dl className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">1. Original (Preserved):</dt>
                  <dd className="text-slate-900 dark:text-slate-100 text-right">{activeEval.normalized.original}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">2. Lowercase + Clean:</dt>
                  <dd className="text-cyan-600 dark:text-cyan-300 text-right">{activeEval.normalized.lowercasedClean}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">3. Tokenized:</dt>
                  <dd className="text-slate-700 dark:text-slate-200 text-right">
                    [{activeEval.normalized.tokens.join(', ')}]
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">4. Legal Suffix:</dt>
                  <dd className="text-purple-600 dark:text-purple-300 text-right">
                    {activeEval.normalized.legalSuffixTokens.join(' ') || 'none'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">5. Common Terms:</dt>
                  <dd className="text-slate-500 text-right">
                    {activeEval.normalized.commonTerms.join(', ') || 'none'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">6. Distinctive Word(s):</dt>
                  <dd className="text-amber-600 dark:text-amber-400 font-semibold text-right">
                    {activeEval.normalized.distinctiveTokens.join(', ') || 'none'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-1">
                  <dt className="text-slate-500">7. Phonetic Key:</dt>
                  <dd className="text-emerald-600 dark:text-emerald-400 text-right">
                    {activeEval.normalized.phoneticKey}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Submitted Request Payload (POST /api/name-check/runs)
              </div>
              <pre className="text-[10.5px] font-mono bg-[#050505] text-cyan-200 border border-slate-800 rounded-lg p-2.5 overflow-x-auto">
                {requestJsonPreview}
              </pre>
            </div>
          </div>
        )}

        {/* TAB 2: EXISTING COMPANY DB & 6 MATCHING METHODS */}
        {activeTab === 'db' && (
          <div className="space-y-4">
            {/* Existing Dataset Registry */}
            <div className="rounded-lg border border-emerald-300 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/15 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  Existing Company Dataset Registry
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(2, 'happy')}
                  className="text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Animate DB Search
                </button>
              </div>
              <dl className="space-y-1 text-[11px]">
                <div><span className="text-slate-500">Dataset:</span> {COMPANY_DATASET_REGISTRY.datasetName}</div>
                <div><span className="text-slate-500">Schema / Table:</span> <span className="font-mono">{COMPANY_DATASET_REGISTRY.databaseSchema} · {COMPANY_DATASET_REGISTRY.tableName}</span></div>
                <div><span className="text-slate-500">Record Count:</span> {COMPANY_DATASET_REGISTRY.recordCount}</div>
                <div><span className="text-slate-500">Indexes:</span> <span className="font-mono text-[10.5px]">{COMPANY_DATASET_REGISTRY.indexedColumns.join(' | ')}</span></div>
                <div><span className="text-slate-500">Availability:</span> {COMPANY_DATASET_REGISTRY.searchAvailability}</div>
              </dl>
            </div>

            {/* 6 Matching Methods Transparent Breakdown */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  6 Similarity Matching Methods (Candidate {selectedCandidateTab})
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(3, 'happy')}
                  className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Animate Scene 4
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {[
                  ['A. Exact Match', activeEval.companyMatches.some((m) => m.exactMatch) ? 'MATCH FOUND' : 'No identical normalized match'],
                  ['B. Token Similarity', activeEval.companyMatches[0] ? `Top score ${activeEval.companyMatches[0].tokenSimilarity}` : '0.00 overlap'],
                  ['C. Fuzzy Edit Distance', activeEval.companyMatches[0] ? `Top ratio ${activeEval.companyMatches[0].fuzzySimilarity}` : 'Below threshold'],
                  ['D. Phonetic Similarity', `Key ${activeEval.normalized.phoneticKey} (${activeEval.companyMatches.some((m) => m.phoneticMatch) ? 'Match' : 'Checked'})`],
                  ['E. Distinctive Word', `Tokens: ${activeEval.normalized.distinctiveTokens.join(', ') || 'none'}`],
                  ['F. Legal Suffix Split', `Isolated: ${activeEval.normalized.legalSuffixTokens.join(' ') || 'none'}`],
                ].map(([method, res]) => (
                  <div key={method} className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0A0C] p-2">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{method}</div>
                    <div className="font-mono text-[10.5px] text-cyan-600 dark:text-cyan-400 mt-0.5">{res}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Retrieved Matches List */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Matched Existing Company Records ({activeEval.companyMatches.length} Returned · Click to Inspect)
              </div>
              {activeEval.companySearchStatus !== 'OK' ? (
                <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-red-700 dark:text-red-300">
                  Existing Company DB returned <strong>{activeEval.companySearchStatus}</strong>. Germin8 never treats an unavailable search as &quot;no conflict&quot;.
                </div>
              ) : activeEval.companyMatches.length === 0 ? (
                <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 p-3 text-emerald-700 dark:text-emerald-300">
                  Zero matching company records returned in checked demo pool.
                </div>
              ) : (
                activeEval.companyMatches.map((m) => (
                  <button
                    key={m.refId}
                    type="button"
                    onClick={() => setSelectedMatch(m)}
                    className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                      selectedMatch?.refId === m.refId
                        ? 'border-zinc-400 bg-zinc-100 dark:bg-zinc-800/70'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10.5px]">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">{m.refId}</span>
                      <span className="text-amber-600 dark:text-amber-400">
                        Fuzzy {m.fuzzySimilarity} · Token {m.tokenSimilarity}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{m.matchedName}</div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {m.cin} · Terms: {m.matchingTerms.join(', ')}
                    </div>
                  </button>
                ))
              )}

              {selectedMatch && (
                <div className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0A0A0C] p-3 space-y-1 text-[11px]">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Match Evidence Detail ({selectedMatch.refId})
                  </div>
                  <div><span className="text-slate-500">Matched Name:</span> {selectedMatch.matchedName}</div>
                  <div><span className="text-slate-500">CIN:</span> {selectedMatch.cin}</div>
                  <div><span className="text-slate-500">Methods:</span> {selectedMatch.methodsMatched.join(', ')}</div>
                  <div><span className="text-slate-500">Activity:</span> {selectedMatch.businessActivity}</div>
                  <div><span className="text-slate-500">Source &amp; Freshness:</span> {selectedMatch.source} · {selectedMatch.freshness}</div>
                  <div><span className="text-slate-500">Why It Matters:</span> {selectedMatch.whyItMatters}</div>
                  <div className="text-[10.5px] text-amber-700 dark:text-amber-300 pt-1">
                    Note: A similar company name increases risk context; it does not automatically prove MCA rejection.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BUSINESS ACTIVITY, NIC & TRADEMARK CONNECTOR */}
        {activeTab === 'tm' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-500" />
                  Business Activity &amp; Configured NIC Context
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(4, 'happy')}
                  className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Animate Scene 5
                </button>
              </div>
              <div className="text-[11px] space-y-1">
                <div><span className="text-slate-500">Customer Activity:</span> {businessActivity}</div>
                <div><span className="text-slate-500">Selected NIC Code:</span> <span className="font-mono font-semibold">{activeEval.nicEntry.code}</span> ({activeEval.nicEntry.provenance})</div>
                <div><span className="text-slate-500">NIC Description:</span> {activeEval.nicEntry.description}</div>
                {activeEval.activityWarning ? (
                  <div className="text-amber-600 dark:text-amber-400 font-medium pt-0.5">
                    Warning: {activeEval.activityWarning}
                  </div>
                ) : (
                  <div className="text-emerald-600 dark:text-emerald-400 pt-0.5">
                    Name appears consistent with stated IT/Software NIC context (evidence signal only).
                  </div>
                )}
              </div>
            </div>

            {/* Separate Trademark Connector */}
            <div className="rounded-lg border border-purple-300 dark:border-purple-900/70 bg-purple-50/40 dark:bg-purple-950/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Separate Trademark Search Connector
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(5, activeEval.trademarkSearchStatus === 'API_UNAVAILABLE' ? 'failure' : 'happy')}
                  className="text-[10.5px] font-mono text-purple-600 dark:text-purple-400 hover:underline"
                >
                  Animate Scene 6
                </button>
              </div>
              <div className="font-mono text-[10.5px] space-y-0.5 text-slate-600 dark:text-slate-300">
                <div>Query: &quot;{activeEval.normalized.distinctiveTokens[0] ?? activeEval.normalized.coreStem}&quot; · Provider: Germin8 Existing TM Connector</div>
                <div>Status: <strong>{activeEval.trademarkSearchStatus}</strong> · Req: 10:03:02Z · Res: 10:03:03Z (Demo)</div>
              </div>

              {activeEval.trademarkSearchStatus === 'API_UNAVAILABLE' ? (
                <div className="rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-2.5 text-red-700 dark:text-red-300">
                  Trademark Search API Unavailable (HTTP 503 Timeout). Risk remains INCOMPLETE / INSUFFICIENT_EVIDENCE.
                </div>
              ) : activeEval.trademarkMatches.length === 0 ? (
                <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0A0C] p-2.5 text-slate-600 dark:text-slate-300">
                  No relevant trademark match returned in checked demo query.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {activeEval.trademarkMatches.map((tm) => (
                    <div
                      key={tm.refId}
                      className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0A0C] p-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between font-mono text-[10.5px]">
                        <span className="text-purple-600 dark:text-purple-400 font-semibold">{tm.refId} · {tm.markName}</span>
                        <span className="text-amber-600 dark:text-amber-400">{tm.status}</span>
                      </div>
                      <div className="text-[11px] text-slate-700 dark:text-slate-200">{tm.niceClass}</div>
                      <div className="text-[10.5px] text-slate-500">Owner: {tm.owner}</div>
                      <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> {tm.referenceUrl}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Rule: A trademark match is a risk signal requiring review, not an automatic MCA rejection determination.
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: COMPARE CANDIDATE 1 VS CANDIDATE 2 + EVIDENCE + LINKED REASONS */}
        {activeTab === 'compare' && (
          <div className="space-y-4">
            {/* Side-by-Side Candidate Comparison */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <GitCompare className="w-3.5 h-3.5 text-blue-500" />
                  Compare Proposed Names (Candidate 1 vs Candidate 2)
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(7, 'happy')}
                  className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Animate Scene 8
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[eval1, eval2].map((ev) => {
                  const badge = PREDICTION_BADGE[ev.predictionCategory];
                  const isSel = selectedCandidateTab === ev.candidateNumber;
                  return (
                    <button
                      key={ev.candidateNumber}
                      type="button"
                      onClick={() => {
                        setSelectedCandidateTab(ev.candidateNumber);
                        setSelectedReason(null);
                      }}
                      className={`text-left rounded-lg border p-2.5 transition-colors space-y-1 ${
                        isSel
                          ? 'border-zinc-400 bg-zinc-100 dark:bg-zinc-800/70'
                          : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-500">CANDIDATE {ev.candidateNumber}</span>
                        <span className={`font-semibold ${badge.textClass}`}>{badge.label}</span>
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {ev.normalized.original}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        DB Matches: {ev.companyMatches.length} · TM Hits: {ev.trademarkMatches.length} · {ev.evidenceCoverage}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Candidate Prediction Banner */}
            <div className={`rounded-lg border p-3 space-y-1.5 ${activeBadge.borderClass} ${activeBadge.bgClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-[11px] font-bold ${activeBadge.textClass}`}>
                  Germin8 Prediction: {activeEval.predictionCategory}
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  rules-v2.1 · {activeEval.evidenceCoverage}
                </span>
              </div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {activeEval.friendlyLabel}
              </div>
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300">
                Important: This is a Germin8 risk prediction based on checked rules &amp; demo evidence — NOT an official MCA decision.
              </div>
            </div>

            {/* Evidence Aggregation Table */}
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Evidence Aggregation Matrix (Candidate {selectedCandidateTab})
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-100 dark:bg-[#0A0A0C] text-slate-500 dark:text-zinc-400">
                    <tr>
                      <th className="py-1.5 px-2.5 font-semibold">Evidence</th>
                      <th className="py-1.5 px-2.5 font-semibold">Result</th>
                      <th className="py-1.5 px-2.5 font-semibold">Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {activeEval.evidenceTable.map((row) => (
                      <tr key={row.id} className="bg-white dark:bg-[#050505]">
                        <td className="py-1.5 px-2.5 font-medium text-slate-800 dark:text-slate-200">{row.evidence}</td>
                        <td className="py-1.5 px-2.5 text-slate-600 dark:text-slate-300">{row.result}</td>
                        <td className="py-1.5 px-2.5 font-mono text-[10px] text-cyan-600 dark:text-cyan-400">{row.riskContribution}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Traceable Reasons (Click any reason to inspect its exact evidence chain) */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-amber-500" />
                Supporting Reasons (Click Any Reason to Trace Underlying Evidence)
              </div>
              {activeEval.reasons.map((r) => (
                <button
                  key={r.reasonCode}
                  type="button"
                  onClick={() => setSelectedReason(r)}
                  className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                    selectedReason?.reasonCode === r.reasonCode
                      ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">{r.reasonCode}</span>
                    <span className="text-slate-500">Ref: {r.evidenceRef}</span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">{r.title}</div>
                </button>
              ))}

              {selectedReason && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 p-3 space-y-1 text-[11px]">
                  <div className="font-semibold text-amber-700 dark:text-amber-300">
                    Evidence Trace: {selectedReason.reasonCode}
                  </div>
                  <div><span className="text-slate-500">Input Data:</span> <span className="font-mono">{selectedReason.inputData}</span></div>
                  <div><span className="text-slate-500">Compared Record:</span> {selectedReason.comparedRecord}</div>
                  <div><span className="text-slate-500">Algorithm:</span> {selectedReason.algorithm}</div>
                  <div><span className="text-slate-500">Search Source:</span> {selectedReason.searchSource}</div>
                  <div><span className="text-slate-500">Result:</span> <span className="font-mono">{selectedReason.result}</span></div>
                  <div><span className="text-slate-500">Decision Rule:</span> {selectedReason.decisionRule}</div>
                  <div><span className="text-slate-500">Explanation:</span> {selectedReason.explanation}</div>
                </div>
              )}
            </div>

            {/* Limitations & Completion Actions */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 space-y-0.5">
                {activeEval.dataLimitations.map((lim, i) => (
                  <div key={i}>· {lim}</div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('input')}
                  className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Edit Proposed Name
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToStep(0, 'happy');
                    setCaActionNote(`Rerun triggered for ${appId} (${activeEval.normalized.original})`);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-zinc-200 hover:bg-white text-zinc-950 text-[11px] font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  Rerun Check
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('ca-review')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold"
                >
                  Send to CA Review
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('part-a')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Continue to Part A
                </button>
              </div>
              {caActionNote && (
                <div className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400">
                  {caActionNote}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: POSTGRESQL SCHEMA (7 PROPOSED + 1 MASTER) & 9 PROPOSED APIS */}
        {activeTab === 'schema' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  PostgreSQL Tables (Read-Only Master + 7 Proposed History Tables)
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToStep(8, 'happy')}
                  className="text-[10.5px] font-mono text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Animate Scene 9
                </button>
              </div>
              <div className="flex flex-wrap gap-1 mb-2">
                {NAME_PREDICTION_PG_TABLES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setSelectedTableName(t.name)}
                    className={`px-2 py-1 rounded font-mono text-[10px] border ${
                      selectedTableName === t.name
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
                <div className="flex items-center justify-between font-mono text-[10.5px]">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{selectedTable.name}</span>
                  <span className="text-slate-500">{selectedTable.role}</span>
                </div>
                <div className="text-[10.5px] font-mono text-slate-600 dark:text-slate-300">
                  Columns: {selectedTable.columns.join(', ')}
                </div>
                <pre className="text-[10.5px] font-mono bg-[#050505] text-emerald-300 border border-slate-800 rounded p-2.5 overflow-x-auto">
                  {selectedTable.sqlSnippet}
                </pre>
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                9 Proposed Backend API Endpoints (Design Spec)
              </div>
              <div className="flex flex-wrap gap-1 mb-2">
                {PROPOSED_NAME_CHECK_APIS.map((a) => (
                  <button
                    key={a.path}
                    type="button"
                    onClick={() => setSelectedApiPath(a.path)}
                    className={`px-2 py-1 rounded font-mono text-[10px] border ${
                      selectedApiPath === a.path
                        ? 'bg-purple-600 border-purple-500 text-white'
                        : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {a.method} {a.path.replace('/api/name-check', '')}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2 text-[11px]">
                <div className="font-mono font-semibold text-purple-600 dark:text-purple-400">
                  {selectedApi.method} {selectedApi.path}
                </div>
                <div className="text-slate-700 dark:text-slate-200">{selectedApi.purpose}</div>
                <div className="grid grid-cols-1 gap-1 text-[10.5px]">
                  <div><span className="text-slate-500">Validation:</span> {selectedApi.validation}</div>
                  <div><span className="text-slate-500">Auth &amp; Source:</span> {selectedApi.auth} · {selectedApi.dataSource}</div>
                  <div><span className="text-slate-500">DB Ops &amp; Event:</span> <span className="font-mono">{selectedApi.dbOps} ({selectedApi.workflowEvent})</span></div>
                  <div><span className="text-slate-500">Error Handling:</span> {selectedApi.errorHandling}</div>
                </div>
                <pre className="text-[10px] font-mono bg-[#050505] text-cyan-200 border border-slate-800 rounded p-2 overflow-x-auto">
                  {`// Request\n${selectedApi.requestJson}\n\n// Response\n${selectedApi.responseJson}`}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: 12 COMPLETE ERROR PLAYBOOKS */}
        {activeTab === 'errors' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                12 Complete Failure &amp; Recovery Playbooks
              </span>
              <button
                type="button"
                onClick={() => onJumpToStep(0, 'failure')}
                className="text-[10.5px] font-mono text-red-500 hover:underline"
              >
                Animate Failure Path
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              {ERROR_RECOVERY_PLAYBOOKS.map((pb) => (
                <button
                  key={pb.id}
                  type="button"
                  onClick={() => setSelectedErrorPlaybookId(pb.id)}
                  className={`text-left px-2 py-1.5 rounded text-[10.5px] border truncate ${
                    selectedErrorPlaybookId === pb.id
                      ? 'bg-red-600 border-red-500 text-white font-semibold'
                      : 'bg-slate-50 dark:bg-[#050505] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pb.scenario}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-red-300 dark:border-red-900/70 bg-red-50/40 dark:bg-red-950/20 p-3 space-y-1.5 text-[11px]">
              <div className="font-semibold text-red-700 dark:text-red-400">{selectedPlaybook.scenario}</div>
              <div><span className="text-slate-500">1. Detection:</span> {selectedPlaybook.detection}</div>
              <div><span className="text-slate-500">2. Error Event:</span> <span className="font-mono">{selectedPlaybook.errorEvent}</span></div>
              <div><span className="text-slate-500">3. Retry Decision:</span> {selectedPlaybook.retryDecision}</div>
              <div><span className="text-slate-500">4. Fallback Action:</span> {selectedPlaybook.fallbackAction}</div>
              <div><span className="text-slate-500">5. Manual Review:</span> {selectedPlaybook.manualReview}</div>
              <div><span className="text-slate-500">6. Final Status:</span> <span className="font-mono font-semibold">{selectedPlaybook.finalStatus}</span></div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
