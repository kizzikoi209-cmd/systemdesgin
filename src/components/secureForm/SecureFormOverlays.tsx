import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  FileCheck2,
  FileText,
  HardDrive,
  Lock,
  MessageCircle,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import type { CanvasVisualWidgetMode } from '../../data/secureFormArchitectureData';

interface SecureFormOverlaysProps {
  mode: CanvasVisualWidgetMode;
  subState?: string;
  stepNo: string;
  isDark: boolean;
  approvalPathDemo: 'approve' | 'correct';
  onToggleApprovalPathDemo: (path: 'approve' | 'correct') => void;
}

export function SecureFormOverlays({
  mode,
  subState,
  stepNo,
  isDark,
  approvalPathDemo,
  onToggleApprovalPathDemo,
}: SecureFormOverlaysProps) {
  const [minimized, setMinimized] = useState(false);

  if (mode === 'none') return null;

  const cardSurface = isDark
    ? 'bg-[#0A0A0C]/95 border-zinc-800 text-zinc-100 shadow-2xl'
    : 'bg-white/95 border-slate-300 text-slate-900 shadow-xl';

  const mutedText = isDark ? 'text-zinc-400' : 'text-slate-500';
  const codeBox = isDark
    ? 'bg-[#050506] border-zinc-800 text-zinc-200'
    : 'bg-zinc-900 border-zinc-700 text-zinc-100';

  const headerTitle = (() => {
    switch (mode) {
      case 'scene1-req-config':
        return 'Requirement Resolver -> Form Config JSON';
      case 'scene2-token-security':
        return 'Secure Session Lifecycle & Security Rules';
      case 'scene3-whatsapp-msg':
        return 'WhatsApp Link Delivery (DEMO / DRAFT)';
      case 'customer-form':
        return 'Simulated Customer Browser (In-Canvas Visual)';
      case 'upload-engine':
        return 'Document Upload Engine: DB vs Object Storage';
      case 'submission-payload':
        return 'POST /api/secure-forms/submissions Payload';
      case 'pg-transaction':
        return 'PostgreSQL Atomic Transaction (8 Logical Tables)';
      case 'job-queue':
        return 'Isolated Background Document Processing Queue';
      case 'ocr-ai-zoom':
        return 'OCR & AI Extraction Zoom Inspector';
      case 'field-mapping-checks':
        return 'Field Mapping & 10-Point Validation Engine';
      case 'sensitive-protection':
        return 'Sensitive Data Protection Layer';
      case 'masked-review':
        return 'Masked Customer Review Page (In-Canvas)';
      case 'approval-correction-sync':
        return 'Approval vs Correction Loop & Sync';
      case 'followup-resolver':
        return 'Requirement Resolver Rerun & Next Action';
      default:
        return 'Architecture Detail';
    }
  })();

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-mono font-semibold ${cardSurface}`}
      >
        <span className="truncate">Step {stepNo}: {headerTitle}</span>
        <ChevronUp className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      </button>
    );
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border ${cardSurface}`}
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2 bg-inherit">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-[10px] font-bold shrink-0">
            STEP {stepNo}
          </span>
          <span className="text-xs font-bold truncate">{headerTitle}</span>
        </div>
        <button
          type="button"
          onClick={() => setMinimized(true)}
          title="Minimize visual overlay"
          className="p-1 rounded hover:bg-slate-200/50 dark:hover:bg-zinc-800 shrink-0"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-3 space-y-2.5 text-[11px]">
        {mode === 'scene1-req-config' && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                'Application profile',
                'Customer information',
                'Part A field registry',
                'Part B field registry',
                'Existing field values',
                'Conditional requirements',
                'Document requirements',
                'Collection policy',
              ].map((inp) => (
                <div
                  key={inp}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 font-mono text-[10px] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">{inp}</span>
                </div>
              ))}
            </div>
            <div className={`text-[10px] font-mono ${mutedText}`}>
              Example form configuration (actual fields resolved from Germin8 registry & rules):
            </div>
            <pre className={`rounded-lg border p-2 font-mono text-[10px] overflow-x-auto leading-snug ${codeBox}`}>
{`{
  "application_id": "SPC-2026-00125",
  "customer_id": "CUST-88412",
  "form_type": "IDENTITY_AND_DOCUMENT_COLLECTION",
  "required_sections": [
    "personal_details",
    "identity_documents",
    "residential_proof"
  ],
  "permitted_document_categories": ["PAN", "AADHAAR", "RESIDENTIAL_PROOF"],
  "missing_fields": ["person.pan_number", "person.aadhaar_number"]
}`}
            </pre>
          </>
        )}

        {mode === 'scene2-token-security' && (
          <>
            <div className="space-y-1 font-mono text-[10px]">
              {[
                '1. App requirement received -> Form config created',
                '2. Access policy & customer identity association checked',
                '3. High-entropy opaque token generated -> SHA-256 hash stored',
                '4. Expiry (24h) & permitted sections attached',
                '5. URL -> WhatsApp Composer: https://secure.germin8.example/forms/session/DEMO_TOKEN',
              ].map((line) => (
                <div key={line} className="px-2 py-1 rounded bg-cyan-500/10 border border-cyan-500/25 text-cyan-300">
                  {line}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              <div className="p-1.5 rounded border border-zinc-800 bg-zinc-950/60">
                <div className={mutedText}>Session / App</div>
                <div className="text-emerald-400 font-semibold">FORM-DEMO-001 · SPC-2026-00125</div>
              </div>
              <div className="p-1.5 rounded border border-zinc-800 bg-zinc-950/60">
                <div className={mutedText}>Restrictions</div>
                <div className="text-amber-300 font-semibold">CUST-88412 only · No raw DB IDs</div>
              </div>
            </div>
          </>
        )}

        {mode === 'scene3-whatsapp-msg' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Template Status: DRAFT (Not Claimed Approved)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                wamid.demo.001 · Delivered
              </span>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-2.5 space-y-1.5 text-[11px] leading-relaxed">
              <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px] font-semibold">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Outbound (Param {"{{1}}"} Substituted)</span>
              </div>
              <p className="text-slate-200 whitespace-pre-line">
                {`Hello Arun,\n\nWe need some identity documents to continue your incorporation application.\n\nFor your privacy, please upload your documents through our secure Germin8 form instead of sending PAN or Aadhaar documents in this WhatsApp chat.\n\nApplication ID: SPC-2026-00125\nSecure upload link: https://secure.germin8.example/forms/session/DEMO_TOKEN`}
              </p>
            </div>
          </>
        )}

        {mode === 'customer-form' && (
          <CustomerFormCanvasIllustration subState={subState} isDark={isDark} />
        )}

        {mode === 'upload-engine' && (
          <>
            <div className="grid grid-cols-2 gap-2 text-[10.5px]">
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-2 space-y-1">
                <div className="flex items-center gap-1 font-bold text-emerald-400">
                  <Database className="w-3.5 h-3.5" />
                  <span>A. PostgreSQL Metadata</span>
                </div>
                <div className="font-mono text-[10px] text-zinc-300">
                  Stores document_id, SHA-256 hash, version, and storage_ref URI only.
                </div>
              </div>
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/25 p-2 space-y-1">
                <div className="flex items-center gap-1 font-bold text-cyan-400">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>B. Object Storage Bytes</span>
                </div>
                <div className="font-mono text-[10px] text-zinc-300">
                  AV-scanned & encrypted PDF/image bytes isolated from DB rows.
                </div>
              </div>
            </div>
            <pre className={`rounded-lg border p-2 font-mono text-[10px] overflow-x-auto ${codeBox}`}>
{`{
  "document_id": "${subState === 'aadhaar-uploaded' ? 'DOC-DEMO-002' : 'DOC-DEMO-001'}",
  "application_id": "SPC-2026-00125",
  "document_type": "${subState === 'aadhaar-uploaded' ? 'AADHAAR' : 'PAN'}",
  "original_filename": "${subState === 'aadhaar-uploaded' ? 'aadhaar_demo.pdf' : 'pan_document_demo.pdf'}",
  "storage_status": "UPLOADED",
  "processing_status": "QUEUED"
}`}
            </pre>
          </>
        )}

        {mode === 'submission-payload' && (
          <>
            <div className="text-[10px] font-mono text-amber-400">
              Illustrative proposed endpoint · Full sensitive IDs omitted from request logs
            </div>
            <pre className={`rounded-lg border p-2 font-mono text-[10px] overflow-x-auto leading-snug ${codeBox}`}>
{`POST /api/secure-forms/submissions
{
  "form_session_id": "FORM-DEMO-001",
  "application_id": "SPC-2026-00125",
  "submission_id": "SUB-DEMO-001",
  "fields": { "person.legal_name": "Arun Kumar" },
  "documents": [
    { "document_id": "DOC-DEMO-001", "document_type": "PAN" },
    { "document_id": "DOC-DEMO-002", "document_type": "AADHAAR" }
  ]
}
--- Response 202 ---
{ "submission_id": "SUB-DEMO-001", "submission_status": "RECEIVED",
  "document_jobs": ["JOB-DEMO-001", "JOB-DEMO-002"], "next_status": "PROCESSING" }`}
            </pre>
          </>
        )}

        {mode === 'pg-transaction' && (
          <>
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-emerald-400 font-semibold">BEGIN -&gt; 8 Logical Tables -&gt; COMMIT</span>
              <span className="text-amber-400">ROLLBACK on critical error</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              {[
                'secure_upload_sessions',
                'form_submissions',
                'form_submission_values',
                'documents (refs only)',
                'document_processing_jobs',
                'application_field_values',
                'workflow_events',
                'audit_logs',
              ].map((tbl) => (
                <div key={tbl} className="px-2 py-1 rounded border border-emerald-500/30 bg-emerald-950/25 text-emerald-300 truncate">
                  {tbl}
                </div>
              ))}
            </div>
            <div className="text-[10px] font-mono text-cyan-300 bg-cyan-950/30 border border-cyan-500/25 rounded p-1.5">
              Linked via: application_id · customer_id · form_session_id · submission_id · document_id · field_value_id · workflow_run_id · trace_id
            </div>
          </>
        )}

        {mode === 'job-queue' && (
          <>
            <div className="space-y-1.5 font-mono text-[10px]">
              <div className="p-2 rounded border border-cyan-500/35 bg-cyan-950/25 flex items-center justify-between">
                <span>JOB-DEMO-001 -&gt; PAN (DOC-DEMO-001)</span>
                <span className="text-cyan-300 font-bold">PROCESSING</span>
              </div>
              <div className="p-2 rounded border border-purple-500/35 bg-purple-950/25 flex items-center justify-between">
                <span>JOB-DEMO-002 -&gt; AADHAAR (DOC-DEMO-002)</span>
                <span className="text-purple-300 font-bold">QUEUED</span>
              </div>
              <div className="p-2 rounded border border-emerald-500/35 bg-emerald-950/25 flex items-center justify-between">
                <span>JOB-DEMO-003 -&gt; RESIDENCE (DOC-DEMO-003)</span>
                <span className="text-emerald-300 font-bold">QUEUED</span>
              </div>
            </div>
            <div className="text-[10px] font-mono text-amber-300">
              States: QUEUED · PROCESSING · COMPLETED · FAILED · RETRYING · NEEDS_REVIEW (Job isolation: PAN failure never aborts Aadhaar)
            </div>
          </>
        )}

        {mode === 'ocr-ai-zoom' && (
          <div className="space-y-2">
            {/* Document Symbol + Raw OCR */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/25 p-2 space-y-1">
                <div className="flex items-center gap-1.5 text-cyan-300 font-semibold text-[10.5px]">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Fictional Doc Symbol</span>
                </div>
                <div className="rounded border border-dashed border-cyan-500/40 p-1.5 font-mono text-[9.5px] text-slate-300">
                  <div>[PAN DEMO CARD · Page 1]</div>
                  <div className="text-cyan-300">Name: ARUN KUMAR</div>
                  <div className="text-amber-300">ID: [REDACTED_IN_DEMO]</div>
                </div>
              </div>
              <div className="rounded-lg border border-zinc-700 bg-zinc-900/90 p-2 space-y-1">
                <div className="flex items-center gap-1.5 text-zinc-200 font-semibold text-[10.5px]">
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Separate Raw OCR Text</span>
                </div>
                <div className="font-mono text-[9.5px] text-zinc-200 space-y-0.5">
                  <div>&quot;Name: ARUN KUMAR&quot;</div>
                  <div>&quot;Document type: PAN&quot;</div>
                  <div className="text-zinc-400">Ref: Page 1 · Region R1</div>
                </div>
              </div>
            </div>

            {/* AI System Instruction + Grounded Output */}
            <div className="rounded-lg border border-purple-500/40 bg-purple-950/25 p-2 space-y-1">
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold text-[10.5px]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Extraction Engine (Grounded Instruction)</span>
              </div>
              <p className="text-[9.5px] font-mono text-zinc-300 leading-snug">
                &quot;Extract only information supported by the supplied document content. Return structured JSON matching the schema. Do not invent missing values. Return null when unavailable. Do not mark the document authentic or legally verified.&quot;
              </p>
              <pre className={`rounded border p-1.5 font-mono text-[9.5px] overflow-x-auto ${codeBox}`}>
{`{
  "document_type": "PAN",
  "extracted_fields": {
    "person.legal_name": { "value": "ARUN KUMAR", "confidence": 0.98, "source_page": 1 },
    "person.pan_number": { "value": "[REDACTED_IN_DEMO]", "confidence": 0.96, "source_page": 1 }
  },
  "extraction_status": "COMPLETED", "needs_review": false
}`}
              </pre>
            </div>
          </div>
        )}

        {mode === 'field-mapping-checks' && (
          <>
            <div className="rounded-lg border border-zinc-700 bg-zinc-900/90 p-2 font-mono text-[10px] space-y-0.5">
              <div>Extracted: <span className="text-zinc-200">person.legal_name</span> -&gt; Germin8 Key: <span className="text-emerald-300">person.legal_name</span></div>
              <div className="text-amber-300">MCA Captured Field ID: Loaded from verified MCA field catalogue</div>
            </div>
            <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px]">
              {[
                '1. Field registry existence',
                '2. Person/app association',
                '3. Data type validation',
                '4. Format validation',
                '5. Required-field check',
                '6. Cross-doc consistency',
                '7. Existing DB comparison',
                '8. Confidence threshold',
                '9. Review requirement',
                '10. MCA mapping availability',
              ].map((chk) => (
                <div key={chk} className="px-1.5 py-1 rounded bg-emerald-950/30 border border-emerald-500/25 text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{chk}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {mode === 'sensitive-protection' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-2 space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Restricted Storage & Masking Policy</span>
              </div>
              <div>PAN (Masked UI/Logs): <span className="text-cyan-300 font-bold">XXXXX1234X</span></div>
              <div>Aadhaar (Masked UI/Logs): <span className="text-cyan-300 font-bold">XXXX XXXX 1234</span></div>
            </div>
            <div className="text-amber-300 bg-amber-950/25 border border-amber-500/30 rounded p-2">
              Rule: Never expose raw PAN/Aadhaar in ordinary WhatsApp messages, debug logs, general AI prompts, or event streams. KMS key ref + access audit active.
            </div>
          </div>
        )}

        {mode === 'masked-review' && (
          <div className="space-y-2">
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Masked Customer Review
                </span>
                <span className="font-mono text-[9.5px] text-cyan-300">Extracted, awaiting confirmation</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] pt-1">
                <div className="p-1.5 rounded bg-black/40 border border-zinc-800">
                  <div className={mutedText}>Name</div>
                  <div className="text-white font-semibold">ARUN KUMAR</div>
                </div>
                <div className="p-1.5 rounded bg-black/40 border border-zinc-800">
                  <div className={mutedText}>PAN</div>
                  <div className="text-cyan-300 font-semibold">XXXXX1234X</div>
                </div>
                <div className="p-1.5 rounded bg-black/40 border border-zinc-800">
                  <div className={mutedText}>Aadhaar</div>
                  <div className="text-cyan-300 font-semibold">XXXX XXXX 1234</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold text-[10px]">Approve details</span>
                <span className="px-2 py-1 rounded bg-amber-600/80 text-white font-semibold text-[10px]">Request correction</span>
                <span className="px-2 py-1 rounded bg-zinc-800 text-zinc-100 font-semibold text-[10px]">Upload clearer doc</span>
              </div>
            </div>
            <div className="text-[10px] font-mono text-amber-300">
              Note: Customer approval confirms review only — not proof of legal document authenticity.
            </div>
          </div>
        )}

        {mode === 'approval-correction-sync' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-900 border border-zinc-800">
              <button
                type="button"
                onClick={() => onToggleApprovalPathDemo('approve')}
                className={`flex-1 py-1 rounded text-[10.5px] font-semibold ${
                  approvalPathDemo === 'approve' ? 'bg-emerald-600 text-white' : 'text-zinc-300'
                }`}
              >
                Approve Path
              </button>
              <button
                type="button"
                onClick={() => onToggleApprovalPathDemo('correct')}
                className={`flex-1 py-1 rounded text-[10.5px] font-semibold ${
                  approvalPathDemo === 'correct' ? 'bg-amber-600 text-white' : 'text-zinc-300'
                }`}
              >
                Correction Loop Path
              </button>
            </div>
            {approvalPathDemo === 'approve' ? (
              <div className="rounded border border-emerald-500/35 bg-emerald-950/25 p-2 font-mono text-[10px] text-emerald-200 space-y-0.5">
                <div>1. Authenticated Review Request -&gt; App/Session Verified</div>
                <div>2. Approval Record + Audit Event written</div>
                <div>3. Field Verification State -&gt; VERIFIED</div>
                <div>4. App Data Sync -&gt; Requirement Resolver Reruns</div>
              </div>
            ) : (
              <div className="rounded border border-amber-500/35 bg-amber-950/25 p-2 font-mono text-[10px] text-amber-200 space-y-0.5">
                <div>1. Correction Reason Captured -&gt; NEEDS_CORRECTION</div>
                <div>2. Previous Document v1 Preserved in Object Storage</div>
                <div>3. Customer Contacted -&gt; Uploads Clearer v2 File</div>
                <div>4. Re-OCR -&gt; Revalidation -&gt; New Masked Review Session</div>
              </div>
            )}
          </div>
        )}

        {mode === 'followup-resolver' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="grid grid-cols-2 gap-1.5">
              <div className="p-2 rounded bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
                <div className="font-bold">Accepted & Synced</div>
                <div>person.legal_name, PAN, Aadhaar, Residence</div>
              </div>
              <div className="p-2 rounded bg-amber-950/30 border border-amber-500/30 text-amber-300">
                <div className="font-bold">Question Planner Action</div>
                <div>Ask Office Ownership on WhatsApp / CA Queue</div>
              </div>
            </div>
            <div className="p-2 rounded bg-cyan-950/30 border border-cyan-500/30 text-cyan-200">
              WhatsApp Follow-up: &quot;Thank you Arun! Your identity documents for SPC-2026-00125 are confirmed. Is your registered office owned or rented?&quot;
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomerFormCanvasIllustration({
  subState,
  isDark,
}: {
  subState?: string;
  isDark: boolean;
}) {
  const isOpening = subState === 'opening' || subState === 'authenticating';
  const isErrorFix = subState === 'client-validation-error-fix';
  const hasPan = [
    'pan-selected',
    'aadhaar-selected',
    'residence-uploaded',
    'reviewing',
  ].includes(subState ?? '');
  const hasAadhaar = ['aadhaar-selected', 'residence-uploaded', 'reviewing'].includes(subState ?? '');
  const hasResidence = ['residence-uploaded', 'reviewing'].includes(subState ?? '');
  const isReviewing = subState === 'reviewing';

  return (
    <div className="space-y-2">
      {/* Simulated Browser Chrome */}
      <div
        className={`rounded-lg border overflow-hidden ${
          isDark ? 'border-zinc-800 bg-[#08080A]' : 'border-slate-300 bg-slate-50'
        }`}
      >
        <div className="px-2.5 py-1.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <div className="px-2 py-0.5 rounded bg-zinc-800 text-[9.5px] font-mono text-zinc-200 truncate flex-1">
            https://secure.germin8.example/forms/session/DEMO_TOKEN
          </div>
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        </div>

        <div className="p-2.5 space-y-2 text-[10.5px]">
          {isOpening ? (
            <pre className="rounded bg-black/70 border border-zinc-800 p-2 font-mono text-[9.5px] text-zinc-200 overflow-x-auto">
{`GET /api/secure-forms/sessions/DEMO_SESSION
{
  "session_status": "ACTIVE",
  "application_id": "SPC-2026-00125",
  "form_title": "Identity and Document Collection",
  "sections": ["personal_details", "identity_documents", "residential_proof"]
}`}
            </pre>
          ) : (
            <>
              <div className="text-[9.5px] font-mono text-zinc-300 bg-zinc-900 border border-zinc-700 rounded px-2 py-1">
                Dynamic: Field Registry + App Type + Role + DIN + Conditional + Policy
              </div>

              {/* Section 1: Personal Details */}
              <div className="rounded border border-zinc-800 p-2 space-y-1 bg-zinc-900/70">
                <div className="font-bold text-zinc-200 text-[10px]">1. PERSONAL DETAILS</div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <div className="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-emerald-300">
                    Name: Arun Kumar
                  </div>
                  <div className="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
                    Role: Director
                  </div>
                </div>
                {isErrorFix && (
                  <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded px-2 py-1">
                    <AlertCircle className="w-3 h-3 text-red-400 shrink-0" />
                    <span>Client check caught invalid DOB format -&gt; Arun fixed -&gt; Valid</span>
                  </div>
                )}
              </div>

              {/* Section 2: Identity Documents */}
              <div className="rounded border border-zinc-800 p-2 space-y-1 bg-zinc-900/70">
                <div className="font-bold text-zinc-200 text-[10px]">2. IDENTITY DOCUMENTS (NO REAL PAN/AADHAAR SHOWN)</div>
                <div className="flex items-center justify-between font-mono text-[10px] px-1.5 py-1 rounded bg-zinc-950 border border-zinc-800">
                  <span>PAN: pan_document_demo.pdf</span>
                  <span className={hasPan ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
                    {hasPan ? 'DOC-DEMO-001 (100%)' : 'Pending'}
                  </span>
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] px-1.5 py-1 rounded bg-zinc-950 border border-zinc-800">
                  <span>Aadhaar: aadhaar_demo.pdf</span>
                  <span className={hasAadhaar ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
                    {hasAadhaar ? 'DOC-DEMO-002 (100%)' : 'Pending'}
                  </span>
                </div>
              </div>

              {/* Section 3: Residential Proof */}
              <div className="rounded border border-zinc-800 p-2 flex items-center justify-between bg-zinc-900/70 font-mono text-[10px]">
                <span>3. RESIDENTIAL PROOF (Utility Bill)</span>
                <span className={hasResidence ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
                  {hasResidence ? 'DOC-DEMO-003 OK' : 'Pending'}
                </span>
              </div>

              {/* Submit Bar */}
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[9.5px] font-mono text-amber-300">
                  Client UX != Backend Verification
                </span>
                <span
                  className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold flex items-center gap-1 ${
                    isReviewing
                      ? 'bg-emerald-600 text-white animate-pulse'
                      : 'bg-zinc-700 text-zinc-100'
                  }`}
                >
                  {isReviewing ? <FileCheck2 className="w-3 h-3" /> : <UploadCloud className="w-3 h-3" />}
                  <span>{isReviewing ? 'CLICK SUBMIT ->' : 'Validating...'}</span>
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
