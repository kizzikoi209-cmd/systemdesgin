import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Database,
  EyeOff,
  FileText,
  Lock,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  MASKED_REVIEW_WHATSAPP_NOTIFICATION,
  ONBOARDING_SEQUENCE_STEPS,
  PRIVACY_DEMO_APPLICATIONS,
  PRIVACY_NOTICE_SPEC,
  SECURE_UPLOAD_REQUEST_SPEC,
  SENSITIVE_DOC_EXTRACTIONS,
  WELCOME_TEMPLATE_SPEC,
  WHATSAPP_CONVERSATION_TURNS,
} from '../../data/privacyOnboardingData';

interface PrivacyOnboardingSimulatorProps {
  onJumpToCanvasStep?: (stepIndex: number, pathMode?: 'happy' | 'failure') => void;
  onEmitAuditEvent?: (summary: string) => void;
}

export function PrivacyOnboardingSimulator({
  onJumpToCanvasStep,
  onEmitAuditEvent,
}: PrivacyOnboardingSimulatorProps) {
  const [selectedAppId, setSelectedAppId] = useState<string>('SPC-2026-00125');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [consentStatus, setConsentStatus] = useState<'PENDING' | 'ACCEPTED' | 'DECLINED'>('ACCEPTED');
  const [showFullPolicy, setShowFullPolicy] = useState<boolean>(false);
  const [supportRequested, setSupportRequested] = useState<boolean>(false);
  const [selectedTurnIdx, setSelectedTurnIdx] = useState<number>(0);
  const [uploadedCategories, setUploadedCategories] = useState<string[]>([
    'pan_card',
    'aadhaar_doc',
    'residential_proof',
    'address_proof',
  ]);
  const [simulateWrongOcrName, setSimulateWrongOcrName] = useState<boolean>(false);
  const [customerApprovalDecision, setCustomerApprovalDecision] = useState<
    'PENDING' | 'APPROVED' | 'CORRECTION_REQUESTED' | 'REUPLOAD_QUEUED'
  >('PENDING');
  const [correctionNote, setCorrectionNote] = useState<string>('');
  const [localAuditLog, setLocalAuditLog] = useState<string[]>([
    '10:00:04 [DEMO] Application SPC-2026-00125 initialized (CUST-88412)',
    '10:00:08 [DEMO] Welcome template spice_application_welcome [DRAFT] queued',
  ]);

  const app =
    PRIVACY_DEMO_APPLICATIONS.find((a) => a.applicationId === selectedAppId) ??
    PRIVACY_DEMO_APPLICATIONS[0];
  const step = ONBOARDING_SEQUENCE_STEPS[activeStepIdx] ?? ONBOARDING_SEQUENCE_STEPS[0];
  const turn = WHATSAPP_CONVERSATION_TURNS[selectedTurnIdx] ?? WHATSAPP_CONVERSATION_TURNS[0];

  const appendLog = (msg: string) => {
    const line = `[DEMO] ${msg}`;
    setLocalAuditLog((prev) => [line, ...prev].slice(0, 12));
    onEmitAuditEvent?.(msg);
  };

  const selectStep = (idx: number) => {
    setActiveStepIdx(idx);
    // Map 12 onboarding steps to the 5 happy steps on the Section D canvas
    const canvasMap = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4];
    onJumpToCanvasStep?.(canvasMap[idx] ?? 0, 'happy');
  };

  const handleConsentAccept = () => {
    setConsentStatus('ACCEPTED');
    setSupportRequested(false);
    appendLog(`${app.applicationId} consent ACCEPTED (policy v2.4-2026-IN) -> WhatsApp Q&A unlocked`);
    selectStep(3);
  };

  const handleConsentDecline = () => {
    setConsentStatus('DECLINED');
    appendLog(`${app.applicationId} consent DECLINED -> Personal WhatsApp collection HALTED`);
    onJumpToCanvasStep?.(0, 'failure');
    setActiveStepIdx(2);
  };

  const handleUploadToggle = (key: string) => {
    setUploadedCategories((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    appendLog(`Secure Form upload state updated for ${app.applicationId}`);
  };

  const handleTriggerWrongName = () => {
    setSimulateWrongOcrName(true);
    setCustomerApprovalDecision('PENDING');
    selectStep(8);
    appendLog(
      `OCR simulated wrong name "ARUN KUMARR" on ${app.applicationId} -> Masked Preview flagged NEEDS_REVIEW`
    );
  };

  const handleUploadReplacement = () => {
    setSimulateWrongOcrName(false);
    setCustomerApprovalDecision('REUPLOAD_QUEUED');
    selectStep(6);
    onJumpToCanvasStep?.(1, 'failure');
    appendLog(
      `Replacement document uploaded via fresh single-use link -> Re-OCR clean "ARUN KUMAR" on ${app.applicationId}`
    );
  };

  const handleCustomerApprove = () => {
    setSimulateWrongOcrName(false);
    setCustomerApprovalDecision('APPROVED');
    selectStep(9);
    appendLog(
      `Customer approved masked PAN (XXXXX1234X) & Aadhaar (XXXX XXXX 1234) intent on ${app.applicationId}`
    );
  };

  const handleCustomerRequestCorrection = () => {
    const reason = correctionNote.trim() || 'Extracted legal name does not match PAN card';
    setCustomerApprovalDecision('CORRECTION_REQUESTED');
    onJumpToCanvasStep?.(1, 'failure');
    appendLog(
      `Customer clicked Request Correction ("${reason}") -> Field marked NEEDS_CORRECTION on ${app.applicationId}`
    );
  };

  const panDoc = SENSITIVE_DOC_EXTRACTIONS.PAN;
  const aadhaarDoc = SENSITIVE_DOC_EXTRACTIONS.AADHAAR;
  const activePanJson = simulateWrongOcrName
    ? panDoc.fictionalWrongNameJson
    : panDoc.fictionalExtractionJson;

  return (
    <div className="space-y-4 text-xs">
      {/* DEMO MODE Banner + Application Selector */}
      <div className="rounded-lg border border-cyan-800/70 bg-cyan-950/30 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-cyan-300">
            Privacy-First Customer Onboarding (DEMO MODE)
          </div>
          <span className="font-mono text-[10px] text-cyan-400">
            SIMULATED DEMO · NO LIVE META/MCA CALLS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Select Fictional Application
            </span>
            <select
              value={selectedAppId}
              onChange={(e) => {
                setSelectedAppId(e.target.value);
                appendLog(`Switched onboarding simulator to ${e.target.value}`);
              }}
              className="mt-1 w-full rounded-md bg-[#0A0A0C] border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
            >
              {PRIVACY_DEMO_APPLICATIONS.map((a) => (
                <option key={a.applicationId} value={a.applicationId}>
                  {a.applicationId} · {a.customerName} ({a.companyType})
                </option>
              ))}
            </select>
          </label>
          <div className="rounded-md bg-[#0A0A0C] border border-zinc-800 px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 flex flex-col justify-center">
            <div>Customer: {app.customerId} · {app.phoneMasked}</div>
            <div className="text-zinc-400 truncate">Run: {app.workflowRunId}</div>
          </div>
        </div>
      </div>

      {/* 12-Step Interactive Sequence Ribbon */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
          12-Stage Privacy Onboarding Sequence
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ONBOARDING_SEQUENCE_STEPS.map((s, idx) => {
            const active = idx === activeStepIdx;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => selectStep(idx)}
                className={`text-left px-2.5 py-1.5 rounded-md border text-[11px] transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-zinc-800 border-zinc-500 text-zinc-100 font-semibold'
                    : 'bg-[#0A0A0C] border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <span className="font-mono text-[10px] text-zinc-300 shrink-0">
                  {String(s.stepNumber).padStart(2, '0')}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Current Step 8-Field Execution Matrix */}
      <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-slate-100">
            Stage {step.stepNumber}/12: {step.title}
          </div>
          <span className="font-mono text-[10px] text-emerald-400">
            {consentStatus === 'DECLINED' && activeStepIdx >= 2 ? 'HALTED_NO_CONSENT' : step.currentStatus}
          </span>
        </div>
        <dl className="grid grid-cols-1 gap-1.5 text-[11px]">
          {[
            ['Message Sent', step.messageSent],
            ['Customer Action', step.customerAction],
            ['Backend Operation', step.backendOperation],
            ['AI Processing', step.aiProcessing],
            ['Database Changes', step.databaseChanges],
            ['Event Log', step.eventLog],
            ['Next Action', step.nextAction],
          ].map(([k, v]) => (
            <div key={k} className="border-t border-slate-800/80 pt-1">
              <dt className="text-[10px] uppercase tracking-wider text-slate-500">{k}</dt>
              <dd className="text-slate-300 mt-0.5 leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Interactive Screens by Stage Focus */}
      {/* 1. Welcome Template Screen */}
      {activeStepIdx === 0 && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-100 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              Welcome WhatsApp Template
            </span>
            <span className="font-mono text-[10px] text-amber-400">
              {WELCOME_TEMPLATE_SPEC.approvalStatus}
            </span>
          </div>
          <div className="text-[11px] font-mono text-zinc-400">
            Template: {WELCOME_TEMPLATE_SPEC.templateName} ({WELCOME_TEMPLATE_SPEC.category})
          </div>
          <pre className="whitespace-pre-wrap text-[11px] bg-[#050505] border border-zinc-800 rounded-md p-2.5 text-zinc-200 leading-relaxed">
            {WELCOME_TEMPLATE_SPEC.rawTemplate}
          </pre>
          <div className="space-y-1">
            {WELCOME_TEMPLATE_SPEC.parameterMapping.map((p) => (
              <div
                key={p.param}
                className="flex items-center justify-between text-[11px] font-mono bg-zinc-900/70 px-2 py-1 rounded"
              >
                <span className="text-blue-400">{p.param} &lt;- {p.sourceKey}</span>
                <span className="text-zinc-300 truncate max-w-[190px]">
                  {p.param === '{{2}}'
                    ? app.applicationId
                    : p.param === '{{1}}'
                    ? app.customerName.split(' ')[0]
                    : p.exampleValue}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2 & 3. Privacy Introduction + Separate Consent Screen */}
      {(activeStepIdx === 1 || activeStepIdx === 2) && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-100 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Customer Privacy Consent Screen
            </span>
            <span
              className={`font-mono text-[10px] font-semibold ${
                consentStatus === 'ACCEPTED'
                  ? 'text-emerald-400'
                  : consentStatus === 'DECLINED'
                  ? 'text-red-400'
                  : 'text-amber-400'
              }`}
            >
              STATUS: {consentStatus}
            </span>
          </div>

          <pre className="whitespace-pre-wrap text-[11px] bg-[#050505] border border-zinc-800 rounded-md p-2.5 text-zinc-300 leading-relaxed">
            {PRIVACY_NOTICE_SPEC.whatsappMessage}
          </pre>

          <div className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-800/60 rounded p-2">
            Rule: WhatsApp message delivery, read receipts, or link clicks NEVER count as legal consent.
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleConsentAccept}
              className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Accept & Continue
            </button>
            <button
              type="button"
              onClick={handleConsentDecline}
              className="px-2.5 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold"
            >
              Decline & Stop Optional Collection
            </button>
            <button
              type="button"
              onClick={() => setShowFullPolicy((prev) => !prev)}
              className="px-2.5 py-1.5 rounded-md border border-zinc-700 text-zinc-200 hover:bg-zinc-800"
            >
              {showFullPolicy ? 'Hide Privacy Policy' : 'Open Full Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSupportRequested(true);
                appendLog(`Support clarification opened on Consent Screen for ${app.applicationId}`);
              }}
              className="px-2.5 py-1.5 rounded-md border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              Contact Support
            </button>
          </div>

          {showFullPolicy && (
            <ul className="space-y-1.5 bg-[#050505] border border-zinc-800 rounded p-2.5 text-[11px] text-zinc-300 list-disc pl-4">
              {PRIVACY_NOTICE_SPEC.fullPolicySummary.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}

          {supportRequested && (
            <div className="text-[11px] text-zinc-200 bg-zinc-900 border border-zinc-700 rounded p-2">
              Support Ticket Queued (Demo): Founder can clarify data protection questions with Germin8 Compliance Desk before granting consent.
            </div>
          )}

          {/* Recorded consent_records fields */}
          <div className="bg-[#050505] border border-zinc-800 rounded p-2.5 font-mono text-[10.5px] text-zinc-300 space-y-0.5">
            <div className="text-zinc-400 uppercase text-[10px] mb-1">
              consent_records Payload ({consentStatus})
            </div>
            <div>consent_id: CNS-{app.applicationId.slice(-5)} · customer_id: {app.customerId}</div>
            <div>application_id: {app.applicationId} · channel: SECURE_CONSENT_SCREEN</div>
            <div>privacy_policy_version: {PRIVACY_NOTICE_SPEC.privacyPolicyVersion} · notice: {PRIVACY_NOTICE_SPEC.consentNoticeVersion}</div>
            <div>consent_status: {consentStatus} · timestamp: 2026-12-04T10:02:10Z (Demo)</div>
            <div>evidence_reference: s3://audit-evidence/{app.applicationId}/consent_v1.json</div>
          </div>
        </div>
      )}

      {/* 4 & 5. Normal WhatsApp 4-Turn Q&A + 11-Step Pipeline */}
      {(activeStepIdx === 3 || activeStepIdx === 4) && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-100">
              WhatsApp Q&A & 11-Step Backend Trace
            </span>
            <span className="font-mono text-[10px] text-amber-400">
              {consentStatus !== 'ACCEPTED' ? 'LOCKED (No Consent)' : 'NORMAL FIELDS ONLY'}
            </span>
          </div>

          {consentStatus !== 'ACCEPTED' ? (
            <div className="rounded border border-red-800 bg-red-950/40 p-2.5 text-red-200 space-y-2">
              <div>Collection stopped because privacy consent is {consentStatus}. Accept consent first to run WhatsApp Q&A.</div>
              <button
                type="button"
                onClick={handleConsentAccept}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
              >
                Grant Consent & Resume
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-1">
                {WHATSAPP_CONVERSATION_TURNS.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTurnIdx(i)}
                    className={`px-2 py-1 rounded font-mono text-[10.5px] border ${
                      i === selectedTurnIdx
                        ? 'bg-zinc-200 border-zinc-300 text-zinc-950 font-semibold'
                        : 'bg-[#050505] border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Turn {t.turnNumber}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 bg-[#050505] border border-zinc-800 rounded p-2.5">
                <div className="text-[11px] text-zinc-300">
                  <span className="font-semibold text-emerald-400">Germin8:</span> "{turn.germin8Question}"
                </div>
                <div className="text-[11px] text-zinc-100">
                  <span className="font-semibold text-zinc-300">Customer:</span> "{turn.customerReply}"
                </div>
              </div>

              <div className="space-y-1">
                {turn.pipelineSteps.map((ps) => (
                  <div key={ps.stage} className="flex items-start gap-2 text-[10.5px] font-mono">
                    <ChevronRight className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-zinc-200 font-semibold shrink-0">{ps.stage}:</span>
                    <span className="text-zinc-400">{ps.detail}</span>
                  </div>
                ))}
              </div>

              <pre className="text-[10.5px] font-mono bg-[#050505] border border-zinc-800 rounded p-2 text-cyan-200 overflow-x-auto">
                {turn.extractedJson}
              </pre>
              <div className="text-[10.5px] font-mono bg-emerald-950/30 border border-emerald-900/60 rounded p-2 text-emerald-300">
                {turn.dbUpdateSqlSummary}
              </div>
            </>
          )}
        </div>
      )}

      {/* 6 & 7. Secure Document Link + Secure Upload Form */}
      {(activeStepIdx === 5 || activeStepIdx === 6) && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2.5">
          <div className="font-semibold text-zinc-100 flex items-center gap-1.5">
            <UploadCloud className="w-3.5 h-3.5 text-cyan-400" />
            Secure Germin8 Upload Form & Token Rules
          </div>
          <pre className="whitespace-pre-wrap text-[11px] bg-[#050505] border border-zinc-800 rounded p-2.5 text-zinc-300">
            {SECURE_UPLOAD_REQUEST_SPEC.whatsappMessage
              .replace('{{1}}', app.applicationId)
              .replace('{{2}}', `https://secure.germin8.demo/upload?s=tok_sha256_${app.applicationId.slice(-5)}`)}
          </pre>

          <div className="space-y-1.5">
            {SECURE_UPLOAD_REQUEST_SPEC.uploadCategories.map((cat) => {
              const checked = uploadedCategories.includes(cat.key);
              return (
                <div
                  key={cat.key}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-zinc-800 bg-[#050505]"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-200">{cat.label}</div>
                    <div className="text-[10px] text-zinc-400">{cat.requiredFor}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUploadToggle(cat.key)}
                    className={`px-2 py-1 rounded text-[10.5px] font-mono font-semibold shrink-0 ${
                      checked
                        ? 'bg-emerald-950/80 border border-emerald-700 text-emerald-300'
                        : 'bg-zinc-800 border border-zinc-700 text-zinc-300'
                    }`}
                  >
                    {checked ? 'UPLOADED TO VAULT' : 'UPLOAD FILE (DEMO)'}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="text-[10.5px] text-zinc-400 leading-snug">
            Security checks: Verify session token hash -&gt; Load required categories -&gt; MIME &amp; size validation -&gt; Virus scan -&gt; Protected Object Storage -&gt; PostgreSQL metadata -&gt; OCR job created.
          </div>
        </div>
      )}

      {/* 8. AI Extraction + Sensitive Data Protection */}
      {activeStepIdx === 7 && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-100 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              AI Extraction & Vault Protection (Fictional Demo)
            </span>
            <button
              type="button"
              onClick={handleTriggerWrongName}
              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10.5px] font-semibold"
            >
              Simulate Wrong OCR Name
            </button>
          </div>
          <pre className="text-[10.5px] font-mono bg-[#050505] border border-zinc-800 rounded p-2 text-cyan-200 overflow-x-auto">
            {JSON.stringify(activePanJson, null, 2)}
          </pre>
          <pre className="text-[10.5px] font-mono bg-[#050505] border border-zinc-800 rounded p-2 text-cyan-200 overflow-x-auto">
            {JSON.stringify(aadhaarDoc.fictionalExtractionJson, null, 2)}
          </pre>
          <div className="rounded border border-emerald-800/70 bg-emerald-950/20 p-2 font-mono text-[10.5px] text-emerald-300 space-y-1">
            <div><EyeOff className="w-3 h-3 inline mr-1" />{panDoc.redactedLogPreview}</div>
            <div><Database className="w-3 h-3 inline mr-1" />Vault Ref: {panDoc.vaultReference}</div>
          </div>
        </div>
      )}

      {/* 9, 10, 11, 12. Masked Identity Verification & Approval Screen */}
      {activeStepIdx >= 8 && (
        <div className="rounded-lg border border-zinc-800 bg-[#0A0A0C] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-zinc-100">
              Secure Identity Verification Screen
            </span>
            <span className="font-mono text-[10px] text-cyan-400">
              {customerApprovalDecision}
            </span>
          </div>

          <pre className="whitespace-pre-wrap text-[10.5px] bg-[#050505] border border-zinc-800 rounded p-2 text-zinc-400">
            {MASKED_REVIEW_WHATSAPP_NOTIFICATION
              .replace('{{1}}', app.customerName.split(' ')[0])
              .replace('{{2}}', app.applicationId)
              .replace('{{3}}', `https://secure.germin8.demo/verify/${app.applicationId}`)}
          </pre>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded border border-zinc-800 bg-[#050505] p-2.5 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                PAN DOCUMENT
              </div>
              <div className="font-semibold text-zinc-100">
                Name: {simulateWrongOcrName ? 'ARUN KUMARR (Mismatch)' : 'ARUN KUMAR'}
              </div>
              <div className="font-mono text-emerald-400 font-semibold">
                PAN: {panDoc.maskedDisplayId}
              </div>
              <div className="text-[10.5px] text-zinc-400">
                Extraction: {simulateWrongOcrName ? 'Needs Review (72%)' : 'Completed (96%)'}
              </div>
            </div>

            <div className="rounded border border-zinc-800 bg-[#050505] p-2.5 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                AADHAAR DOCUMENT
              </div>
              <div className="font-semibold text-zinc-100">Name: ARUN KUMAR</div>
              <div className="font-mono text-emerald-400 font-semibold">
                Aadhaar: {aadhaarDoc.maskedDisplayId}
              </div>
              <div className="text-[10.5px] text-zinc-400">
                Extraction: Completed (97%)
              </div>
            </div>
          </div>

          <div className="rounded border border-amber-800/70 bg-amber-950/30 p-2 text-[10.5px] text-amber-200">
            Notice: Customer approval confirms displayed extracted details match what they intended to provide — NOT automatic legal verification or government proof of authenticity.
          </div>

          <input
            type="text"
            value={correctionNote}
            onChange={(e) => setCorrectionNote(e.target.value)}
            placeholder="Optional correction reason (e.g. spelling typo on PAN name)..."
            className="w-full rounded-md bg-[#050505] border border-zinc-700 px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500"
          />

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleCustomerApprove}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve details
            </button>
            <button
              type="button"
              onClick={handleCustomerRequestCorrection}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-semibold"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Request correction
            </button>
            <button
              type="button"
              onClick={handleUploadReplacement}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-700 text-zinc-200 hover:bg-zinc-800 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Upload clearer doc
            </button>
            {!simulateWrongOcrName && (
              <button
                type="button"
                onClick={handleTriggerWrongName}
                className="px-2.5 py-1.5 rounded-md border border-amber-800 text-amber-300 hover:bg-amber-950/40"
              >
                Simulate Wrong OCR
              </button>
            )}
          </div>
        </div>
      )}

      {/* Live Demo Event Feed */}
      <div className="rounded-lg border border-zinc-800 bg-[#050505] p-2.5 space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
          <FileText className="w-3 h-3" />
          Live Onboarding Event Trace (Redacted Demo)
        </div>
        {localAuditLog.map((line, i) => (
          <div key={i} className="text-[10.5px] font-mono text-zinc-300 leading-snug">
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}
