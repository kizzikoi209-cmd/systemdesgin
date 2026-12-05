import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileUp,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  Shield,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEMO_APPLICATIONS,
  DEMO_CHRONOLOGICAL_TRACE,
  DEMO_DOCUMENTS,
  ERROR_SCENARIOS,
  PG_TABLES,
  VALIDATION_LAYERS,
  parseUploadedMcaSources,
  resolveFieldChannelMeta,
  type FieldCatalogItem,
} from '../../data/studioData';
import { PrivacyOnboardingSimulator } from './PrivacyOnboardingSimulator';

interface TechnicalExplorerPanelProps {
  sectionId: string;
  fieldCatalog: FieldCatalogItem[];
  onUpdateFieldCatalog: (items: FieldCatalogItem[]) => void;
  onJumpToCanvasStep?: (stepIndex: number, pathMode?: 'happy' | 'failure') => void;
  onClose: () => void;
}

export function TechnicalExplorerPanel({
  sectionId,
  fieldCatalog,
  onUpdateFieldCatalog,
  onJumpToCanvasStep,
  onClose,
}: TechnicalExplorerPanelProps) {
  // Section C state
  const [fieldSearch, setFieldSearch] = useState('');
  const [formFilter, setFormFilter] = useState<'ALL' | 'SPICe+ Part A' | 'SPICe+ Part B' | 'UI_FILTERED'>('ALL');
  const [selectedFieldId, setSelectedFieldId] = useState<string>(fieldCatalog[0]?.id ?? 'f-pb-5');

  // Section D Live Customer Collection simulator state (DEMO MODE)
  const [liveQuestionIdx, setLiveQuestionIdx] = useState(0);
  const [liveInputValue, setLiveInputValue] = useState('Private Limited');
  const [liveMissingCount, setLiveMissingCount] = useState(5);
  const [liveFeedback, setLiveFeedback] = useState<{
    status: 'IDLE' | 'SAVED' | 'INVALID';
    message: string;
  }>({
    status: 'IDLE',
    message: 'Select or enter a normal non-sensitive reply to trace live PostgreSQL persistence.',
  });
  const [liveRecords, setLiveRecords] = useState<
    { key: string; mcaSlot: string; value: string; version: string; status: string }[]
  >([
    {
      key: 'customer.consent_status',
      mcaSlot: 'PRE_COLLECTION_GATE',
      value: 'ACCEPTED (v2.4-2026-IN)',
      version: 'v1',
      status: 'COMMITTED',
    },
  ]);

  // Section G state
  const [selectedPgTable, setSelectedPgTable] = useState<string>('identity_verifications');

  // Section H CA Review state
  const [caAddressValue, setCaAddressValue] = useState(
    '42 Indiranagar 100ft Rd, Bengaluru, KA 560038'
  );
  const [caTanCode, setCaTanCode] = useState('BLR / W / 102 / 1');
  const [caMembNo, setCaMembNo] = useState('098765');
  const [caDecisionStatus, setCaDecisionStatus] = useState<
    'PENDING_REVIEW' | 'APPROVED' | 'CORRECTION_REQUESTED' | 'EXTRACTION_REJECTED' | 'NEW_DOC_REQUESTED'
  >('PENDING_REVIEW');
  const [caNotes, setCaNotes] = useState('');
  const [caHistory, setCaHistory] = useState<string[]>([
    'v1 (10:11) OCR extracted BESCOM bill addr (78% confidence) -> PENDING CA REVIEW',
  ]);

  // Section L Error state
  const [selectedErrorId, setSelectedErrorId] = useState<string>(ERROR_SCENARIOS[0].id);

  // Section M Ops state
  const [opsSearch, setOpsSearch] = useState('');
  const [opsStageFilter, setOpsStageFilter] = useState('ALL');
  const [selectedOpsAppId, setSelectedOpsAppId] = useState('SPC-2026-00125');

  // File upload handler for mca-page-fields.json / spice+partb.txt in Section C
  const handleSnapshotUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let jsonText: string | null = null;
    let partBTxt: string | null = null;
    for (const f of Array.from(files)) {
      const content = await f.text();
      if (f.name.endsWith('.json')) {
        jsonText = content;
      } else {
        partBTxt = content;
      }
    }
    const parsed = parseUploadedMcaSources(jsonText, partBTxt);
    if (parsed.length > 0) {
      onUpdateFieldCatalog([...parsed, ...fieldCatalog]);
      setSelectedFieldId(parsed[0].id);
    }
  };

  const filteredFields = useMemo(() => {
    return fieldCatalog.filter((f) => {
      if (formFilter === 'UI_FILTERED' && f.provenance !== 'UI_CONTROL_FILTERED') return false;
      if (
        formFilter !== 'ALL' &&
        formFilter !== 'UI_FILTERED' &&
        (f.formCode !== formFilter || f.provenance === 'UI_CONTROL_FILTERED')
      ) {
        return false;
      }
      if (!fieldSearch.trim()) return true;
      const q = fieldSearch.toLowerCase();
      return (
        f.label.toLowerCase().includes(q) ||
        f.internalFieldKey.toLowerCase().includes(q) ||
        f.mcaFieldId.toLowerCase().includes(q) ||
        f.section.toLowerCase().includes(q)
      );
    });
  }, [fieldCatalog, formFilter, fieldSearch]);

  const activeField =
    fieldCatalog.find((f) => f.id === selectedFieldId) ?? filteredFields[0] ?? fieldCatalog[0];
  const activeChannelMeta = activeField ? resolveFieldChannelMeta(activeField) : null;

  const activeTable = PG_TABLES.find((t) => t.table === selectedPgTable) ?? PG_TABLES[0];
  const activeError = ERROR_SCENARIOS.find((e) => e.id === selectedErrorId) ?? ERROR_SCENARIOS[0];

  const handleCaAction = (
    action: 'APPROVED' | 'CORRECTION_REQUESTED' | 'EXTRACTION_REJECTED' | 'NEW_DOC_REQUESTED'
  ) => {
    setCaDecisionStatus(action);
    const noteText = caNotes.trim() || 'Checked against encrypted Vault BESCOM Bill';
    if (action === 'APPROVED') {
      setCaHistory((prev) => [
        `v2 (CA Approved) Address="${caAddressValue}" · TAN="${caTanCode}" · CA#${caMembNo} (${noteText})`,
        ...prev,
      ]);
      onJumpToCanvasStep?.(2, 'happy');
    } else {
      setCaHistory((prev) => [`[${action}] ${noteText} -> Customer re-prompt triggered`, ...prev]);
      onJumpToCanvasStep?.(0, 'failure');
    }
  };

  const LIVE_PROMPTS = [
    {
      key: 'company.class',
      mcaSlot: 'PARTA_COMP_CLASS_01',
      question: 'What type of company are you planning to incorporate?',
      sample: 'Private Limited',
      nextQuestion: 'Please share up to 2 proposed company names.',
    },
    {
      key: 'company.proposed_name_1',
      mcaSlot: 'PARTA_PROP_NAME_01',
      question: 'Please share your first preferred proposed company name.',
      sample: 'Germin8 Cloud Solutions Private Limited',
      nextQuestion: 'What is the proposed Authorized Share Capital (in INR)?',
    },
    {
      key: 'company.authorized_capital_inr',
      mcaSlot: 'PARTB_AUTH_CAP_01',
      question: 'What is the proposed Authorized Share Capital (in INR)?',
      sample: '100000',
      nextQuestion: 'What is the 6-digit PIN code of your proposed registered office?',
    },
    {
      key: 'company.registered_pin',
      mcaSlot: 'PARTB_REG_PIN_01',
      question: 'What is the 6-digit PIN code of your proposed registered office?',
      sample: '560038',
      nextQuestion: 'Normal WhatsApp Q&A complete -> PAN & Aadhaar routed to Section O Secure Form.',
    },
  ];

  const activeLivePrompt = LIVE_PROMPTS[liveQuestionIdx] ?? LIVE_PROMPTS[0];

  const handleSubmitLiveAnswer = (overrideValue?: string) => {
    const raw = (overrideValue ?? liveInputValue).trim();
    if (!raw) return;

    // Validate PIN when on PIN prompt or when testing invalid PIN '9999'
    const isPinField = activeLivePrompt.key === 'company.registered_pin' || raw === '9999';
    if (isPinField && !/^[1-9][0-9]{5}$/.test(raw)) {
      setLiveFeedback({
        status: 'INVALID',
        message: `Validation Gate rejected "${raw}": expected 6-digit Indian PIN (e.g. 560038). Clarification prompt sent; DB untouched.`,
      });
      onJumpToCanvasStep?.(0, 'failure');
      return;
    }

    // Never allow raw PAN/Aadhaar patterns in normal WhatsApp simulation
    if (/[A-Z]{5}[0-9]{4}[A-Z]/i.test(raw) || /^\d{12}$/.test(raw.replace(/\s+/g, ''))) {
      setLiveFeedback({
        status: 'INVALID',
        message:
          'Policy Guard blocked sensitive PAN/Aadhaar number on WhatsApp. Redirecting customer to Section O Secure Upload Form.',
      });
      onJumpToCanvasStep?.(0, 'failure');
      return;
    }

    const existingCount = liveRecords.filter((r) => r.key === activeLivePrompt.key).length;
    const version = `v${existingCount + 1}`;
    setLiveRecords((prev) => [
      {
        key: activeLivePrompt.key,
        mcaSlot: activeLivePrompt.mcaSlot,
        value: raw,
        version,
        status: 'VALIDATED & SAVED',
      },
      ...prev,
    ]);
    setLiveMissingCount((prev) => Math.max(0, prev - (existingCount === 0 ? 1 : 0)));
    setLiveFeedback({
      status: 'SAVED',
      message: `Committed ${activeLivePrompt.key}=${raw} (${version}) under SPC-2026-00125. Next: ${activeLivePrompt.nextQuestion}`,
    });
    const nextIdx = Math.min(LIVE_PROMPTS.length - 1, liveQuestionIdx + 1);
    setLiveQuestionIdx(nextIdx);
    setLiveInputValue(LIVE_PROMPTS[nextIdx].sample);
    onJumpToCanvasStep?.(2, 'happy');
  };

  const titleBySection: Record<string, string> = {
    overview: 'System Topology Summary',
    'customer-app': 'Customer & App Lifecycle (SPC-2026-00125)',
    'field-explorer': 'Complete Field Registry & Channel Policy',
    'live-collection': 'Live Customer Answer Simulator',
    'ai-extraction': 'Document Extractions & Vault Masking',
    'validation-engine': '9-Layer Validation Inspector',
    'postgres-explorer': 'PostgreSQL 17-Table Schema Explorer',
    'ca-review': 'CA Review & Correction Controls',
    'part-a': 'SPICe+ Part A Rules & NIC Inspector',
    'part-b': 'Part B Conditional & Linked Forms Matrix',
    'mca-portal': 'Manual MCA V3 Submission Checklist',
    'error-recovery': '17-Error Recovery Scenario Simulator',
    'ops-dashboard': 'Operations KPIs & 16-Step App Trace',
    'backend-arch': 'Backend & Custom vs n8n Boundaries',
    'privacy-onboarding': 'Privacy-First Onboarding Studio',
  };

  return (
    <aside className="w-full md:w-[460px] lg:w-[500px] shrink-0 bg-white dark:bg-[#0A0A0C] border-l border-slate-200 dark:border-zinc-800 flex flex-col h-full overflow-hidden z-20">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            TECHNICAL EXPLORER · DEMO MODE
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
            {titleBySection[sectionId] ?? 'Technical Details'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close technical explorer"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs text-slate-700 dark:text-zinc-300">
        {/* SECTION D: LIVE CUSTOMER COLLECTION SIMULATOR (NORMAL NON-SENSITIVE FIELDS) */}
        {sectionId === 'live-collection' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
                  Inbound Reply Simulator (SPC-2026-00125)
                </span>
                <span className="font-mono text-[10px] text-amber-500">
                  Missing: {liveMissingCount} fields
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {LIVE_PROMPTS.map((p, idx) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setLiveQuestionIdx(idx);
                      setLiveInputValue(p.sample);
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-mono border transition-colors ${
                      liveQuestionIdx === idx
                        ? 'bg-zinc-200 border-zinc-300 text-zinc-950 font-semibold'
                        : 'bg-white dark:bg-[#0A0A0C] border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-300'
                    }`}
                  >
                    Q{idx + 1}: {p.key.split('.')[1]}
                  </button>
                ))}
              </div>

              <div className="rounded border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-2.5 space-y-1">
                <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                  ACTIVE PROMPT · {activeLivePrompt.key} ({activeLivePrompt.mcaSlot})
                </div>
                <div className="text-slate-900 dark:text-zinc-100 font-medium">
                  “{activeLivePrompt.question}”
                </div>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={liveInputValue}
                  onChange={(e) => setLiveInputValue(e.target.value)}
                  placeholder="Type simulated customer reply..."
                  className="flex-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#050505] px-2.5 py-1.5 text-xs text-slate-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => handleSubmitLiveAnswer()}
                  className="px-3 py-1.5 rounded bg-zinc-200 hover:bg-white text-zinc-950 font-semibold flex items-center gap-1 shrink-0"
                >
                  <Send className="w-3 h-3" /> Send
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleSubmitLiveAnswer('9999')}
                  className="px-2 py-1 rounded border border-red-500/40 text-red-500 hover:bg-red-500/10 text-[10.5px] font-medium"
                >
                  Test Invalid PIN (9999)
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitLiveAnswer('ABCDE1234F')}
                  className="px-2 py-1 rounded border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 text-[10.5px] font-medium"
                >
                  Test PAN in Chat (Blocked)
                </button>
              </div>
            </div>

            <div
              className={`rounded-lg border p-2.5 text-[11px] leading-snug ${
                liveFeedback.status === 'INVALID'
                  ? 'border-red-500/50 bg-red-950/20 text-red-300'
                  : liveFeedback.status === 'SAVED'
                  ? 'border-emerald-500/50 bg-emerald-950/20 text-emerald-300'
                  : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] text-slate-400 dark:text-zinc-400'
              }`}
            >
              {liveFeedback.message}
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
                <Database className="w-3 h-3 text-emerald-400" />
                Live PostgreSQL Field Writes (Demo)
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {liveRecords.map((rec, i) => (
                  <div
                    key={`${rec.key}-${rec.version}-${i}`}
                    className="rounded border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-2 font-mono text-[10.5px] space-y-0.5"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="text-blue-400 font-semibold">{rec.key}</span>
                      <span className="text-emerald-400">{rec.version} · {rec.status}</span>
                    </div>
                    <div className="text-slate-900 dark:text-zinc-100">{rec.value}</div>
                    <div className="text-[10px] text-zinc-500">MCA Target: {rec.mcaSlot}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION O: FULL PRIVACY-FIRST CUSTOMER ONBOARDING SIMULATOR */}
        {sectionId === 'privacy-onboarding' && (
          <PrivacyOnboardingSimulator onJumpToCanvasStep={onJumpToCanvasStep} />
        )}

        {/* SECTION C: COMPLETE FIELD EXPLORER + POLICY METADATA + SNAPSHOT UPLOAD */}
        {sectionId === 'field-explorer' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                <FileUp className="w-3.5 h-3.5 text-zinc-400" />
                Upload Captured MCA Snapshot (JSON / TXT)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug">
                Pre-loaded rows are marked DEMO SAMPLE / NEEDS VERIFICATION. Upload your local{' '}
                <span className="font-mono">mca-page-fields.json</span> or{' '}
                <span className="font-mono">spice+partb.txt</span> to parse, deduplicate DOM buttons, and inspect live.
              </p>
              <input
                type="file"
                multiple
                accept=".json,.txt"
                onChange={(e) => void handleSnapshotUpload(e.target.files)}
                className="block w-full text-[11px] text-zinc-400 file:mr-2.5 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-zinc-200 file:text-zinc-950 hover:file:bg-white"
              />
            </div>

            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={fieldSearch}
                  onChange={(e) => setFieldSearch(e.target.value)}
                  placeholder="Search internal key, MCA ID, or label..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#050505] text-xs"
                />
              </div>
              <select
                value={formFilter}
                onChange={(e) => setFormFilter(e.target.value as typeof formFilter)}
                className="rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#050505] px-2 py-1.5 text-[11px]"
              >
                <option value="ALL">All Forms ({fieldCatalog.length})</option>
                <option value="SPICe+ Part A">Part A</option>
                <option value="SPICe+ Part B">Part B</option>
                <option value="UI_FILTERED">Filtered DOM UI</option>
              </select>
            </div>

            <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-lg divide-y divide-slate-100 dark:divide-zinc-800">
              {filteredFields.map((f) => {
                const selected = activeField?.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFieldId(f.id)}
                    className={`w-full text-left px-3 py-2 transition-colors ${
                      selected
                        ? 'bg-zinc-100 dark:bg-zinc-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {f.label}
                      </span>
                      <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 shrink-0">
                        {f.provenance}
                      </span>
                    </div>
                    <div className="font-mono text-[10.5px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                      key: {f.internalFieldKey} · mca: {f.mcaFieldId}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Field Journey Trace + 11 Configurable Policy Attributes */}
            {activeField && activeChannelMeta && (
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-zinc-100">
                    Field Journey Trace & Policy
                  </div>
                  <span className="font-mono text-[10px] text-emerald-500">
                    {activeField.validationStatus}
                  </span>
                </div>
                <div className="space-y-1 font-mono text-[10.5px] bg-white dark:bg-[#0A0A0C] p-2.5 rounded border border-slate-200 dark:border-zinc-800">
                  <div>application_id: {activeField.applicationId}</div>
                  <div>internal_field_key: {activeField.internalFieldKey}</div>
                  <div>mca_field_id: {activeField.mcaFieldId}</div>
                  <div>value: {activeField.currentValue}</div>
                  <div>source: {activeField.collectionSource} · db: {activeField.dbStatus}</div>
                  <div>next: {activeField.nextStep}</div>
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-cyan-400" />
                  11 Channel & Sensitivity Metadata Rules
                </div>
                <div className="grid grid-cols-1 gap-1 text-[10.5px] font-mono bg-white dark:bg-[#0A0A0C] p-2.5 rounded border border-slate-200 dark:border-zinc-800">
                  <div>sensitivity_level: {activeChannelMeta.sensitivityLevel}</div>
                  <div>collection_channel: {activeChannelMeta.collectionChannel}</div>
                  <div>requires_secure_form: {String(activeChannelMeta.requiresSecureForm)}</div>
                  <div>requires_document: {String(activeChannelMeta.requiresDocument)}</div>
                  <div>requires_customer_consent: {String(activeChannelMeta.requiresCustomerConsent)}</div>
                  <div>requires_customer_approval: {String(activeChannelMeta.requiresCustomerApproval)}</div>
                  <div>masking_strategy: {activeChannelMeta.maskingStrategy}</div>
                  <div>encryption_required: {String(activeChannelMeta.encryptionRequired)}</div>
                  <div>retention_policy: {activeChannelMeta.retentionPolicy}</div>
                  <div>access_role: {activeChannelMeta.accessRole}</div>
                  <div>verification_policy: {activeChannelMeta.verificationPolicy}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION E: AI EXTRACTION & VAULT MASKED PREVIEW */}
        {sectionId === 'ai-extraction' && (
          <div className="space-y-3">
            {DEMO_DOCUMENTS.map((doc) => (
              <div
                key={doc.docId}
                className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-zinc-100">
                    {doc.documentName}
                  </span>
                  <span className="font-mono text-[10px] text-cyan-500">
                    {doc.extractionStatus}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] text-zinc-400">
                  {doc.category} · {doc.storageRef}
                </div>
                <div className="divide-y divide-slate-200 dark:divide-zinc-800 bg-white dark:bg-[#0A0A0C] rounded border border-slate-200 dark:border-zinc-800">
                  {doc.fields.map((fld) => (
                    <div key={fld.internalKey} className="p-2 text-[11px] space-y-0.5">
                      <div className="flex justify-between gap-2 font-mono">
                        <span className="text-blue-400">{fld.internalKey}</span>
                        <span className="text-emerald-400">{fld.confidence} · {fld.validation}</span>
                      </div>
                      <div className="text-slate-800 dark:text-zinc-200 font-semibold">
                        {fld.value}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        DB: {fld.dbStatus} · Review: {fld.reviewStatus}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SECTION F: 9-LAYER VALIDATION INSPECTOR */}
        {sectionId === 'validation-engine' && (
          <div className="space-y-2.5">
            {VALIDATION_LAYERS.map((layer) => (
              <div
                key={layer.layerNumber}
                className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-zinc-100">
                    Layer {layer.layerNumber}: {layer.name}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      layer.result === 'PASSED'
                        ? 'text-emerald-500'
                        : layer.result === 'NEEDS_REVIEW'
                        ? 'text-amber-500'
                        : 'text-red-500'
                    }`}
                  >
                    {layer.result}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] text-zinc-400">{layer.inputSample}</div>
                <div className="text-[11px]">Rule: {layer.rule}</div>
                <div className="text-[11px] text-cyan-400">Outcome: {layer.output}</div>
                <div className="text-[10.5px] text-zinc-500">On Failure: {layer.failureReasonExample}</div>
              </div>
            ))}
          </div>
        )}

        {/* SECTION G: POSTGRESQL 17-TABLE SCHEMA EXPLORER */}
        {sectionId === 'postgres-explorer' && (
          <div className="space-y-3">
            <div className="text-[11px] text-zinc-400">
              17 proposed tables keyed by SPC-2026-00125. Raw PAN/Aadhaar live ONLY in encrypted Vault KMS references.
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PG_TABLES.map((t) => (
                <button
                  key={t.table}
                  type="button"
                  onClick={() => setSelectedPgTable(t.table)}
                  className={`px-2 py-1 rounded font-mono text-[10.5px] border ${
                    t.table === selectedPgTable
                      ? 'bg-emerald-700 border-emerald-500 text-white font-semibold'
                      : 'bg-slate-50 dark:bg-[#0A0A0C] border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  {t.table}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2">
              <div className="font-mono font-semibold text-emerald-400 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                {activeTable.table}
              </div>
              <p className="text-[11px]">{activeTable.purpose}</p>
              <div className="font-mono text-[10.5px] text-zinc-400">
                Columns: {activeTable.columns.join(', ')}
              </div>
              <div className="space-y-1.5 pt-1">
                {activeTable.sampleRecords.map((rec, i) => (
                  <div
                    key={i}
                    className="rounded border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-2 font-mono text-[10.5px] space-y-0.5"
                  >
                    <div className="text-blue-400">{rec.applicationId} · {rec.internalFieldKey}</div>
                    <div className="text-zinc-100">{rec.fieldValue}</div>
                    <div className="text-zinc-500">
                      MCA: {rec.mcaFieldId} · {rec.validationStatus} · {rec.updatedAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION H: WORKING CA REVIEW & CORRECTION CONTROLS */}
        {sectionId === 'ca-review' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-100">SPC-2026-00125 · CA Meera Nair</span>
                <span className="font-mono text-[10px] text-amber-400">{caDecisionStatus}</span>
              </div>
              <label className="block">
                <span className="text-[10px] uppercase text-zinc-400">Registered Office Address (78% OCR Review)</span>
                <input
                  type="text"
                  value={caAddressValue}
                  onChange={(e) => setCaAddressValue(e.target.value)}
                  className="mt-1 w-full rounded border border-zinc-700 bg-[#0A0A0C] px-2.5 py-1.5 text-xs text-zinc-100"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] uppercase text-zinc-400">TAN AO Code</span>
                  <input
                    type="text"
                    value={caTanCode}
                    onChange={(e) => setCaTanCode(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-700 bg-[#0A0A0C] px-2 py-1.5 text-xs font-mono text-zinc-100"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase text-zinc-400">CA ICAI Membership #</span>
                  <input
                    type="text"
                    value={caMembNo}
                    onChange={(e) => setCaMembNo(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-700 bg-[#0A0A0C] px-2 py-1.5 text-xs font-mono text-zinc-100"
                  />
                </label>
              </div>
              <input
                type="text"
                value={caNotes}
                onChange={(e) => setCaNotes(e.target.value)}
                placeholder="CA review / correction notes..."
                className="w-full rounded border border-zinc-700 bg-[#0A0A0C] px-2.5 py-1.5 text-xs text-zinc-100"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCaAction('APPROVED')}
                  className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleCaAction('CORRECTION_REQUESTED')}
                  className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  Request Correction
                </button>
                <button
                  type="button"
                  onClick={() => handleCaAction('EXTRACTION_REJECTED')}
                  className="px-2.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject Extraction
                </button>
                <button
                  type="button"
                  onClick={() => handleCaAction('NEW_DOC_REQUESTED')}
                  className="px-2.5 py-1.5 rounded border border-zinc-700 text-zinc-200 hover:bg-zinc-800 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Request New Doc
                </button>
              </div>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-[#050505] p-2.5 space-y-1 font-mono text-[10.5px]">
              <div className="text-zinc-400 uppercase text-[10px]">Versioned Audit History (Preserved)</div>
              {caHistory.map((h, i) => (
                <div key={i} className="text-zinc-300">{h}</div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION L: 17-ERROR RECOVERY SCENARIO EXPLORER */}
        {sectionId === 'error-recovery' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {ERROR_SCENARIOS.map((err) => (
                <button
                  key={err.id}
                  type="button"
                  onClick={() => {
                    setSelectedErrorId(err.id);
                    onJumpToCanvasStep?.(
                      err.stepPath === 'transient_retry' ? 1 : 0,
                      err.stepPath === 'human_recovery' ? 'failure' : 'happy'
                    );
                  }}
                  className={`px-2 py-1 rounded text-[10.5px] border ${
                    err.id === selectedErrorId
                      ? 'bg-red-700 border-red-500 text-white font-semibold'
                      : 'bg-[#0A0A0C] border-zinc-800 text-zinc-300'
                  }`}
                >
                  {err.title}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-red-900/60 bg-[#050505] p-3 space-y-1.5 text-[11px]">
              <div className="font-semibold text-red-400 text-xs">{activeError.title}</div>
              <div><span className="text-zinc-400">1. Where Happened:</span> {activeError.whereHappened}</div>
              <div><span className="text-zinc-400">2. Data Processed:</span> {activeError.dataProcessed}</div>
              <div><span className="text-zinc-400">3. Why Happened:</span> {activeError.whyHappened}</div>
              <div><span className="text-zinc-400">4. Detection:</span> {activeError.detectionMethod}</div>
              <div><span className="text-zinc-400">5. Retryable?:</span> {activeError.retryable ? 'Yes (Bounded)' : 'No (Needs Correction / Intervention)'}</div>
              <div><span className="text-zinc-400">6. Recovery Action:</span> {activeError.recoveryAction}</div>
              <div><span className="text-zinc-400">7. Customer Input Needed?:</span> {activeError.customerInputRequired ? 'Yes' : 'No'}</div>
              <div><span className="text-zinc-400">8. CA / Dev Needed?:</span> {activeError.caOrDevIntervention}</div>
              <div><span className="text-zinc-400">9. Can Continue Safely?:</span> {activeError.canContinue ? 'Yes (After Recovery)' : 'Paused Until Fixed'}</div>
              <div><span className="text-zinc-400">10. Final Resolution:</span> {activeError.finalResolution}</div>
            </div>
          </div>
        )}

        {/* SECTION M: OPS KPIS + APP TABLE + 16-STEP CHRONOLOGICAL TRACE */}
        {sectionId === 'ops-dashboard' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px]">
              {[
                ['Total Apps (Demo)', '4'],
                ['Waiting Customer', '1'],
                ['Pending CA Review', '1'],
                ['MCA Pending', '1'],
                ['Completed COI', '1'],
                ['Open Corrections', '2'],
              ].map(([k, v]) => (
                <div key={k} className="rounded border border-zinc-800 bg-[#050505] p-2">
                  <div className="text-[9.5px] text-zinc-400">{k}</div>
                  <div className="text-sm font-bold text-zinc-100">{v}</div>
                </div>
              ))}
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={opsSearch}
                onChange={(e) => setOpsSearch(e.target.value)}
                placeholder="Filter App ID or Customer..."
                className="flex-1 rounded border border-zinc-700 bg-[#050505] px-2.5 py-1.5 text-xs"
              />
              <select
                value={opsStageFilter}
                onChange={(e) => setOpsStageFilter(e.target.value)}
                className="rounded border border-zinc-700 bg-[#050505] px-2 py-1.5 text-[11px]"
              >
                <option value="ALL">All Stages</option>
                <option value="Pending CA Review">Pending CA</option>
                <option value="Waiting for Customer">Waiting Cust</option>
                <option value="MCA Portal Pending">MCA Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              {DEMO_APPLICATIONS.filter((a) => {
                if (opsStageFilter !== 'ALL' && a.statusBucket !== opsStageFilter) return false;
                if (!opsSearch.trim()) return true;
                const q = opsSearch.toLowerCase();
                return (
                  a.applicationId.toLowerCase().includes(q) ||
                  a.customerName.toLowerCase().includes(q) ||
                  a.proposedCompany.toLowerCase().includes(q)
                );
              }).map((a) => (
                <button
                  key={a.applicationId}
                  type="button"
                  onClick={() => setSelectedOpsAppId(a.applicationId)}
                  className={`w-full text-left rounded border p-2 transition-colors ${
                    a.applicationId === selectedOpsAppId
                      ? 'bg-zinc-800/80 border-zinc-500'
                      : 'bg-[#050505] border-zinc-800'
                  }`}
                >
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-zinc-200 font-semibold">{a.applicationId}</span>
                    <span className="text-amber-400">{a.statusBucket}</span>
                  </div>
                  <div className="text-zinc-100 font-medium">{a.proposedCompany}</div>
                  <div className="text-[10.5px] text-zinc-400">
                    {a.customerName} · Missing: {a.missingFieldsCount} · {a.assignedCa}
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-zinc-800 bg-[#050505] p-2.5 space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Chronological Trace ({selectedOpsAppId} · Demo)
              </div>
              {DEMO_CHRONOLOGICAL_TRACE.map((ev, i) => (
                <div key={i} className="text-[10.5px] font-mono border-t border-zinc-800/70 pt-1">
                  <span className="text-cyan-400">{ev.time}</span> ·{' '}
                  <span className="text-zinc-100 font-semibold">{ev.event}</span> ({ev.component})
                  <div className="text-zinc-400">{ev.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMPACT TECHNICAL SUMMARIES FOR REMAINING SECTIONS (A, B, I, J, K, N, P) */}
        {['overview', 'customer-app', 'part-a', 'part-b', 'mca-portal', 'backend-arch', 'whatsapp-automation-sd'].includes(
          sectionId
        ) && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-2.5 text-[11.5px]">
            <div className="font-semibold text-slate-900 dark:text-zinc-100">
              Key Technical Rules & Checkpoints
            </div>
            {sectionId === 'whatsapp-automation-sd' && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Bot sends spice_application_welcome [DRAFT] then explicit Privacy Policy &amp; Consent Screen before Q&amp;A.</li>
                <li>Normal inputs collect via WhatsApp; PAN/Aadhaar are blocked from chat and routed to single-use Secure Forms.</li>
                <li>OCR + AI extracts &amp; masks identifiers (XXXXX1234X); customer confirms intent before final CA Workbench review.</li>
              </ul>
            )}
            {sectionId === 'part-a' && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Type & Class determine Part B rules (Private Ltd skips OPC Nominee INC-3).</li>
                <li>Primary NIC Check Rule: multiple NIC 2008 5-digit codes allowed; EXACTLY ONE checked row becomes Primary NIC (62013).</li>
                <li>Duplicate NIC Warning: repeated NIC selections trigger immediate validation error before Auto Check.</li>
                <li>Reservation (2 names) vs Combined Part A + Part B Incorporation (1 name).</li>
              </ul>
            )}
            {sectionId === 'part-b' && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Always Active (Private): Structure/Capital, Office Address & Utility Proof, Subscribers & Directors, Stamp Duty, PAN/TAN, CA Certification.</li>
                <li>Linked Forms: INC-33 (e-MOA), INC-34 (e-AOA), INC-9 Declarations, INC-35 (AGILE PRO-S).</li>
                <li>Conditional Only: OPC Nominee + INC-3 (One Person Co only), URC-1 (Conversion only), Existing DIN vs New DIN proofs.</li>
              </ul>
            )}
            {sectionId === 'mca-portal' && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Prepared Data & PDFs (&lt;=2MB) exported to Authorized Human CA only after CA Sign-off.</li>
                <li>Strictly Manual on Official MCA V3 Portal: CA Login, SMS/Email OTP, Visual CAPTCHA, USB DSC Token & Challan Fee.</li>
                <li>SRN, CIN, Company PAN, Company TAN & COI PDF archived back into PostgreSQL & Vault.</li>
              </ul>
            )}
            {sectionId === 'backend-arch' && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>PostgreSQL 16 (17 Tables), Consent Service, Vault KMS & 9-Layer Validator ALWAYS stay in Germin8 Backend.</li>
                <li>Custom Code: TypeScript State Machine + BullMQ workers handle ACID flows natively.</li>
                <li>Optional n8n: Visual reminder timers & notifications only, calling HMAC-signed Germin8 APIs with zero raw PII access.</li>
              </ul>
            )}
            {(sectionId === 'overview' || sectionId === 'customer-app') && (
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Click any node on the dark architecture canvas to open its 10-point Component Inspector.</li>
                <li>Double-click major nodes on Overview (Section A) to jump straight into that sub-architecture!</li>
                <li>Use Section D for Live WhatsApp Reply simulation and Section O for the 12-stage Privacy-First Onboarding Demo.</li>
              </ul>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
