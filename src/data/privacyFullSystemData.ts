export type ArchShapeKind =
  | 'actor'
  | 'service'
  | 'database'
  | 'storage'
  | 'decision'
  | 'api'
  | 'ai'
  | 'ocr'
  | 'queue'
  | 'document'
  | 'frontend'
  | 'security'
  | 'external'
  | 'review'
  | 'error'
  | 'waiting'
  | 'terminal';

export type FlowSemanticKind =
  | 'api_request'
  | 'webhook_event'
  | 'db_operation'
  | 'document_transfer'
  | 'human_action'
  | 'error_path'
  | 'waiting_path'
  | 'success_path'
  | 'process';

export interface FullSystemNode {
  id: string;
  lane: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  sublabel: string;
  shape: ArchShapeKind;
  category: 'app' | 'api' | 'document' | 'data' | 'human' | 'error' | 'waiting' | 'neutral';
  internalSpec: {
    title: string;
    lines: string[];
    badge?: string;
    sqlSnippet?: string;
  };
}

export interface FullSystemEdge {
  id: string;
  source: string;
  target: string;
  kind: FlowSemanticKind;
  label: string;
  /** Optional explicit SVG path waypoints or offset curve type */
  route?: 'direct' | 'top-bus' | 'bottom-bus' | 'step-y-first' | 'step-x-first' | 'arc-up' | 'arc-down';
  busOffset?: number;
}

export interface PacketAnimationSpec {
  edgeId: string;
  packetLabel: string;
  kind?: FlowSemanticKind;
}

export interface NodeOverlaySpec {
  nodeId: string;
  title: string;
  statusTag: string;
  rows: { key: string; value: string; tone?: 'cyan' | 'green' | 'amber' | 'red' | 'slate' }[];
  sqlBlock?: string;
  decisionSplit?: {
    completed: string[];
    missing: string[];
    selectedMessage: string;
  };
}

export interface CameraBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnimationSceneSpec {
  id: string;
  sceneNo: string;
  title: string;
  shortTitle: string;
  pathMode: 'happy' | 'failure';
  simpleExplanation: string;
  technicalExplanation: string;
  camera: CameraBox;
  activeNodeIds: string[];
  waitingNodeIds?: string[];
  errorNodeIds?: string[];
  pulsingDbIds?: string[];
  packets: PacketAnimationSpec[];
  overlay: NodeOverlaySpec;
  durationMs: number;
}

export interface MessageHopSpec {
  hopNo: number;
  nodeId: string;
  edgeId?: string;
  packetLabel: string;
  actionSummary: string;
  overlay?: NodeOverlaySpec;
}

export interface CustomerMessageSpec {
  id: string;
  msgNo: string;
  sender: 'CUSTOMER' | 'GERMIN8';
  channel: 'WhatsApp' | 'Consent Screen' | 'Secure Form';
  title: string;
  text: string;
  fieldUpdated: string;
  nextQuestionSelected: string;
  camera: CameraBox;
  activeNodeIds: string[];
  packets: PacketAnimationSpec[];
  overlay: NodeOverlaySpec;
  /** Detailed per-hop stepper (used especially for MSG 05's 20-hop journey) */
  hops?: MessageHopSpec[];
}

export interface FailureRecoveryBranch {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  title: string;
  trigger: string;
  recoverySummary: string;
  resumeTarget: string;
  camera: CameraBox;
  activeNodeIds: string[];
  errorNodeIds: string[];
  waitingNodeIds?: string[];
  packets: PacketAnimationSpec[];
  overlay: NodeOverlaySpec;
}

export const CANVAS_BOUNDS = {
  width: 2760,
  height: 1550,
};

export const SWIMLANES = [
  {
    id: 1,
    title: 'LANE 01 · CUSTOMER & WHATSAPP CHANNEL EDGE',
    y: 20,
    h: 215,
    accent: '#3B82F6',
  },
  {
    id: 2,
    title: 'LANE 02 · ONBOARDING, CONSENT, AI INTERPRETATION & REQUIREMENT DECISION ENGINE',
    y: 255,
    h: 240,
    accent: '#8B5CF6',
  },
  {
    id: 3,
    title: 'LANE 03 · SEPARATE SENSITIVE DOCUMENT & KMS VAULT PIPELINE (PAN / AADHAAR ISOLATED FROM WHATSAPP)',
    y: 515,
    h: 235,
    accent: '#06B6D4',
  },
  {
    id: 4,
    title: 'LANE 04 · EXISTING COMPANY DB & NAME PREDICTION SUBSYSTEM',
    y: 770,
    h: 235,
    accent: '#10B981',
  },
  {
    id: 5,
    title: 'LANE 05 · POSTGRESQL SSOT, CA REVIEW, SPICe+ PART A / B, HUMAN MCA PORTAL & AUDIT',
    y: 1025,
    h: 270,
    accent: '#F59E0B',
  },
  {
    id: 6,
    title: 'LANE 06 · FAILURE DETECTION, BOUNDED RETRIES, WAITING REMINDERS & CONDITIONAL RECOVERY (A–F)',
    y: 1315,
    h: 210,
    accent: '#EF4444',
  },
];

export const FULL_NODES: FullSystemNode[] = [
  // ======================== LANE 1: CUSTOMER & WHATSAPP EDGE ========================
  {
    id: 'customer',
    lane: 1,
    x: 60,
    y: 95,
    label: 'Customer',
    sublabel: 'Founder / Applicant',
    shape: 'actor',
    category: 'human',
    internalSpec: {
      title: 'Customer Actor',
      badge: 'DEMO USER',
      lines: [
        'Sends normal answers via WhatsApp',
        'Completes Consent on dedicated screen',
        'Uploads PAN/Aadhaar ONLY via Secure Form',
      ],
    },
  },
  {
    id: 'wa-cloud-api',
    lane: 1,
    x: 315,
    y: 95,
    label: 'WhatsApp Cloud API',
    sublabel: 'Meta Ingress & Egress',
    shape: 'api',
    category: 'api',
    internalSpec: {
      title: 'WhatsApp Cloud API',
      badge: 'META GRAPH API',
      lines: [
        'Inbound messages -> webhook POST',
        'Outbound templates & session replies',
        'Delivery receipts & read statuses',
      ],
    },
  },
  {
    id: 'incoming-webhook',
    lane: 1,
    x: 570,
    y: 95,
    label: 'Incoming Webhook',
    sublabel: 'POST /webhooks/whatsapp',
    shape: 'api',
    category: 'api',
    internalSpec: {
      title: 'Webhook Receiver',
      lines: [
        'Receives Meta webhook event JSON',
        'Captures raw body + X-Hub-Signature-256',
        'Enqueues / dispatches fast (<200ms)',
      ],
    },
  },
  {
    id: 'sig-verify',
    lane: 1,
    x: 825,
    y: 95,
    label: 'Signature Verification',
    sublabel: 'HMAC-SHA256 Check',
    shape: 'security',
    category: 'data',
    internalSpec: {
      title: 'HMAC-SHA256 Guard',
      lines: [
        'Verifies Meta App Secret signature',
        'Rejects spoofed payloads (HTTP 401)',
        'Logs security_event on mismatch',
      ],
    },
  },
  {
    id: 'dedupe',
    lane: 1,
    x: 1080,
    y: 95,
    label: 'Webhook Deduplication',
    sublabel: 'wamid.idempotency',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Idempotency Check',
      lines: [
        'Checks wamid in webhook_dedup_keys',
        'Drops duplicate Meta redeliveries',
        'Prevents double AI calls & double DB writes',
      ],
    },
  },
  {
    id: 'cust-resolver',
    lane: 1,
    x: 1335,
    y: 95,
    label: 'Customer Resolver',
    sublabel: 'Phone -> customer_id',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Customer Lookup',
      lines: [
        'Matches wa_id (+91-98XXXXXX10)',
        'Resolves customer_id: CUST-2026-8841',
        'Verifies active onboarding status',
      ],
    },
  },
  {
    id: 'app-resolver',
    lane: 1,
    x: 1590,
    y: 95,
    label: 'Application Resolver',
    sublabel: 'Bind SPC-2026-00125',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Application Context',
      lines: [
        'Loads active application_id: SPC-2026-00125',
        'Checks consent_status == ACCEPTED gate',
        'Loads current workflow_run_id',
      ],
    },
  },
  {
    id: 'conv-state',
    lane: 1,
    x: 1845,
    y: 95,
    label: 'Conversation State Mgr',
    sublabel: 'Expected Field Context',
    shape: 'queue',
    category: 'api',
    internalSpec: {
      title: 'Conversation Context',
      lines: [
        'Tracks last_prompted_field: company.type',
        'Detects out-of-order or stalled replies',
        'Passes context window to AI Engine',
      ],
    },
  },
  {
    id: 'wa-composer',
    lane: 1,
    x: 2100,
    y: 95,
    label: 'WA Message Composer',
    sublabel: 'Template & Prompt Builder',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'WhatsApp Message Composer',
      lines: [
        'Formats natural question or DRAFT template',
        'Enforces zero-PII rule on WhatsApp channel',
        'Attaches secure form link when docs needed',
      ],
    },
  },
  {
    id: 'wa-eligibility',
    lane: 1,
    x: 2370,
    y: 95,
    label: 'WA Eligibility Check',
    sublabel: '24h Window / Opt-In',
    shape: 'decision',
    category: 'human',
    internalSpec: {
      title: 'WhatsApp Policy Gate',
      lines: [
        'Checks 24-hour customer service window',
        'Inside 24h -> free-form session question',
        'Outside 24h -> requires Meta-approved template',
      ],
    },
  },

  // ======================== LANE 2: ONBOARDING, CONSENT, AI & DECISION CORE ========================
  {
    id: 'app-creation',
    lane: 2,
    x: 60,
    y: 340,
    label: 'Germin8 App Creation',
    sublabel: 'Create Profile & Run',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Application Creation Service',
      lines: [
        'Creates customer_id + initial workflow_run_id',
        'Sets status = ONBOARDING_STARTED',
        'Triggers Application ID Generator',
      ],
    },
  },
  {
    id: 'id-generator',
    lane: 2,
    x: 315,
    y: 340,
    label: 'App ID Generator',
    sublabel: 'SPC-2026-00125',
    shape: 'service',
    category: 'data',
    internalSpec: {
      title: 'Sequence ID Generator',
      lines: [
        'Mints immutable key: SPC-2026-00125',
        'Binds every message, doc & SQL row',
        'Prevents cross-application data bleed',
      ],
    },
  },
  {
    id: 'consent-engine',
    lane: 2,
    x: 570,
    y: 340,
    label: 'Consent & Privacy Engine',
    sublabel: 'Explicit Accept / Decline',
    shape: 'decision',
    category: 'human',
    internalSpec: {
      title: 'Consent & Policy v2.4 Gate',
      lines: [
        'Sends privacy notice & Consent Screen link',
        'Read receipt != consent (explicit click required)',
        'ACCEPTED unlocks Q&A; DECLINED halts flow',
      ],
    },
  },
  {
    id: 'ai-interpret',
    lane: 2,
    x: 825,
    y: 340,
    label: 'AI Interpretation Engine',
    sublabel: 'Intent + Value Extraction',
    shape: 'ai',
    category: 'api',
    internalSpec: {
      title: 'AI Message Interpreter',
      badge: 'AI NODE',
      lines: [
        'INPUT: "Private Limited."',
        'CONTEXT: Expected field company.type',
        'OUTPUT: PRIVATE_LIMITED (conf: 0.99)',
      ],
    },
  },
  {
    id: 'json-parser',
    lane: 2,
    x: 1080,
    y: 340,
    label: 'Structured JSON Parser',
    sublabel: 'Schema Guard',
    shape: 'service',
    category: 'api',
    internalSpec: {
      title: 'Strict JSON Schema Parser',
      lines: [
        'Parses intent, field_key & raw_value',
        'Rejects hallucinated fields outside schema',
        'Emits structured extraction payload',
      ],
    },
  },
  {
    id: 'field-registry',
    lane: 2,
    x: 1335,
    y: 340,
    label: 'Field Registry',
    sublabel: 'Policy & Sensitivity Catalog',
    shape: 'document',
    category: 'document',
    internalSpec: {
      title: 'SPICe+ Field Registry',
      lines: [
        'Defines channel policy: WHATSAPP vs SECURE_FORM',
        'Stores sensitivity tier & allowed enums',
        'Blocks PAN/Aadhaar on WhatsApp channel',
      ],
    },
  },
  {
    id: 'field-mapping',
    lane: 2,
    x: 1590,
    y: 340,
    label: 'Field Mapping Engine',
    sublabel: 'Key -> MCA Part A/B Slot',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Field Mapping Engine',
      lines: [
        'Internal key: company.type',
        'Target form: SPICe+ Part A (Company Type)',
        'MCA field ID: Verified captured Part A slot',
      ],
    },
  },
  {
    id: 'data-norm',
    lane: 2,
    x: 1845,
    y: 340,
    label: 'Data Normalization',
    sublabel: 'Canonical Enum Format',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Canonical Normalizer',
      lines: [
        '"Private Limited." -> PRIVATE_LIMITED',
        'Preserves raw text in version metadata',
        'Trim whitespace, casing & Unicode NFKC',
      ],
    },
  },
  {
    id: 'validation-engine',
    lane: 2,
    x: 2100,
    y: 340,
    label: 'Validation Engine',
    sublabel: '4 Rule Checks',
    shape: 'decision',
    category: 'data',
    internalSpec: {
      title: 'Deterministic Validator',
      lines: [
        '1. Field existence check -> PASSED',
        '2. Allowed-value enum check -> PASSED',
        '3. Application association check -> PASSED',
        '4. Existing-value conflict check -> PASSED',
      ],
    },
  },
  {
    id: 'req-resolver',
    lane: 2,
    x: 2355,
    y: 340,
    label: 'Requirement Resolver',
    sublabel: 'Complete vs Missing Tree',
    shape: 'decision',
    category: 'human',
    internalSpec: {
      title: 'Dynamic Requirement Resolver',
      lines: [
        'Reads committed fields for SPC-2026-00125',
        'Separates COMPLETE vs MISSING requirements',
        'Recalculates conditional DIN & doc rules',
      ],
    },
  },
  {
    id: 'question-planner',
    lane: 2,
    x: 2560,
    y: 340,
    label: 'Question Planner',
    sublabel: 'Selects Next Prompt / Form',
    shape: 'decision',
    category: 'api',
    internalSpec: {
      title: 'Next Question Planner',
      lines: [
        'Evaluates missing normal vs sensitive fields',
        'Normal missing -> WhatsApp Question',
        'Sensitive missing -> Secure Form Link Generator',
      ],
    },
  },

  // ======================== LANE 3: SEPARATE SENSITIVE DOCUMENT & VAULT PIPELINE ========================
  {
    id: 'secure-link-gen',
    lane: 3,
    x: 60,
    y: 600,
    label: 'Secure Form Link Gen',
    sublabel: 'Single-Use SHA-256 Token',
    shape: 'service',
    category: 'api',
    internalSpec: {
      title: 'Secure Upload Link Generator',
      lines: [
        'Mints time-bound single-use session token',
        'Stores SHA-256 hash in secure_upload_sessions',
        'Sends HTTPS link via WA (never asks PII in chat)',
      ],
    },
  },
  {
    id: 'cust-secure-upload',
    lane: 3,
    x: 315,
    y: 600,
    label: 'Customer Secure Upload',
    sublabel: 'TLS Form (PAN / Aadhaar)',
    shape: 'frontend',
    category: 'document',
    internalSpec: {
      title: 'Germin8 Secure Upload Portal',
      lines: [
        'Direct TLS upload of PAN & Aadhaar docs',
        'Scoped strictly to SPC-2026-00125',
        'Zero exposure in WhatsApp media servers',
      ],
    },
  },
  {
    id: 'file-validation',
    lane: 3,
    x: 570,
    y: 600,
    label: 'File Validation',
    sublabel: 'MIME · Size · Malware Scan',
    shape: 'decision',
    category: 'data',
    internalSpec: {
      title: 'Upload Security Scanner',
      lines: [
        'Verifies token_hash & expiry timestamp',
        'Checks PDF/JPG/PNG magic bytes & size',
        'Runs malware scan before vault write',
      ],
    },
  },
  {
    id: 'doc-storage',
    lane: 3,
    x: 825,
    y: 600,
    label: 'Document Storage',
    sublabel: 'Encrypted KMS Object Vault',
    shape: 'database',
    category: 'document',
    internalSpec: {
      title: 'Private KMS Object Storage',
      lines: [
        'Stores encrypted binary under SPC-2026-00125',
        'Records SHA-256 checksum & private URI',
        'Zero public URLs allowed',
      ],
    },
  },
  {
    id: 'ocr-engine',
    lane: 3,
    x: 1080,
    y: 600,
    label: 'OCR Engine',
    sublabel: '300 DPI Text & Layout',
    shape: 'document',
    category: 'document',
    internalSpec: {
      title: 'Document OCR Stage',
      lines: [
        'Extracts text regions from PAN & Aadhaar',
        'Detects blur, glare, or cropped corners',
        'Feeds structured tokens to AI Extraction',
      ],
    },
  },
  {
    id: 'ai-extraction',
    lane: 3,
    x: 1335,
    y: 600,
    label: 'AI Extraction Engine',
    sublabel: 'Schema JSON + Confidence',
    shape: 'ai',
    category: 'api',
    internalSpec: {
      title: 'Document AI Extractor',
      badge: 'AI NODE',
      lines: [
        'Extracts Name, PAN & Aadhaar with confidence',
        'Score < 0.85 triggers verification warning',
        'Never writes raw PII to ordinary trace logs',
      ],
    },
  },
  {
    id: 'sensitive-protect',
    lane: 3,
    x: 1590,
    y: 600,
    label: 'Sensitive Data Protection',
    sublabel: 'Vault Raw + Mask IDs',
    shape: 'security',
    category: 'data',
    internalSpec: {
      title: 'KMS Vault & PII Masking',
      lines: [
        'Encrypts full PAN/Aadhaar into KMS Vault',
        'Outputs masked PAN: XXXXX1234X',
        'Outputs masked Aadhaar: XXXX XXXX 1234',
      ],
    },
  },
  {
    id: 'masked-review',
    lane: 3,
    x: 1845,
    y: 600,
    label: 'Masked Customer Review',
    sublabel: 'XXXXX1234X · XXXX XXXX 1234',
    shape: 'frontend',
    category: 'human',
    internalSpec: {
      title: 'Masked Verification Screen',
      lines: [
        'Displays ONLY masked trailing characters',
        'Shows extracted Name & confidence check',
        'Protects privacy even during review',
      ],
    },
  },
  {
    id: 'cust-approval',
    lane: 3,
    x: 2100,
    y: 600,
    label: 'Customer Approval',
    sublabel: 'Confirm / Request Fix',
    shape: 'decision',
    category: 'human',
    internalSpec: {
      title: 'Customer Intent Confirmation',
      lines: [
        'APPROVE -> updates verification & commits PG',
        'CORRECTION -> triggers re-upload & revalidation',
        'Confirms intent only (not legal verification)',
      ],
    },
  },
  {
    id: 'doc-field-val',
    lane: 3,
    x: 2370,
    y: 600,
    label: 'Field Validation',
    sublabel: 'Format & Cross-Doc Check',
    shape: 'service',
    category: 'data',
    internalSpec: {
      title: 'Extracted Field Validator',
      lines: [
        'Checks PAN regex & Aadhaar 12-digit integrity',
        'Cross-checks director name consistency',
        'Writes validated status to PostgreSQL',
      ],
    },
  },

  // ======================== LANE 4: NAME PREDICTION SUBSYSTEM ========================
  {
    id: 'np-normalize',
    lane: 4,
    x: 260,
    y: 855,
    label: 'Name Normalization',
    sublabel: 'Tokens · Suffix · Stem',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Name Tokenization & Stemming',
      lines: [
        'Zenith Technologies Private Limited',
        'Suffix: Private Limited | Distinctive: zenith',
        'Generates Soundex key: Z530',
      ],
    },
  },
  {
    id: 'np-company-db',
    lane: 4,
    x: 580,
    y: 850,
    w: 205,
    h: 86,
    label: 'Existing Company DB',
    sublabel: 'Read-Only Germin8 Master',
    shape: 'database',
    category: 'data',
    internalSpec: {
      title: 'Existing Germin8 Company Master',
      lines: [
        'Read-only indexed lookup (zero duplication)',
        'pg_trgm trigram + token GIN + phonetic index',
        'Returns matching records as evidence packets',
      ],
    },
  },
  {
    id: 'np-matchers',
    lane: 4,
    x: 910,
    y: 855,
    label: 'Exact / Sim / Phonetic',
    sublabel: 'Multi-Method Comparison',
    shape: 'service',
    category: 'api',
    internalSpec: {
      title: '6 Name Similarity Matchers',
      lines: [
        'Exact Match · Token Overlap · Fuzzy Levenshtein',
        'Phonetic Soundex · Distinctive Word · Suffix Split',
        'Flags DEMO-COMP-001 (fuzzy 0.76)',
      ],
    },
  },
  {
    id: 'np-activity-nic',
    lane: 4,
    x: 1230,
    y: 855,
    label: 'Activity & NIC Context',
    sublabel: 'NIC 62013 Alignment',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'Business Activity & NIC Engine',
      lines: [
        'Normalizes "Software development & IT consulting"',
        'Matches configured NIC 62013 context',
        'Flags regulated sector terms if mismatched',
      ],
    },
  },
  {
    id: 'np-trademark',
    lane: 4,
    x: 1550,
    y: 855,
    label: 'Trademark Search Tool',
    sublabel: 'External TM Connector',
    shape: 'api',
    category: 'api',
    internalSpec: {
      title: 'Separate Trademark Connector',
      lines: [
        'Queries distinctive token "zenith"',
        'Returns DEMO-TM-001 (Class 42 mark)',
        'Unavailable API -> INSUFFICIENT_EVIDENCE',
      ],
    },
  },
  {
    id: 'np-evidence-risk',
    lane: 4,
    x: 1870,
    y: 855,
    label: 'Evidence & Risk Engine',
    sublabel: 'Transparent Rule Matrix',
    shape: 'decision',
    category: 'human',
    internalSpec: {
      title: 'Germin8 Name Risk Engine',
      lines: [
        'Aggregates DB + Activity + NIC + TM signals',
        'Outputs: Lower / Moderate / Higher / Manual / Insufficient',
        'NEVER guarantees official MCA approval',
      ],
    },
  },
  {
    id: 'np-reasons',
    lane: 4,
    x: 2190,
    y: 855,
    label: 'Reason & Prediction Gen',
    sublabel: 'Evidence-Linked Report',
    shape: 'ai',
    category: 'api',
    internalSpec: {
      title: 'Explainable Reason Generator',
      lines: [
        'Links every reason code 1-to-1 to matched records',
        'Labels output "Germin8 prediction (not MCA)"',
        'Persists report to PostgreSQL for CA Review',
      ],
    },
  },

  // ======================== LANE 5: POSTGRESQL CORE, CA REVIEW, SPICe+, MCA & AUDIT ========================
  {
    id: 'pg-database',
    lane: 5,
    x: 130,
    y: 1110,
    w: 240,
    h: 102,
    label: 'PostgreSQL Database',
    sublabel: 'Versioned SSOT · SPC-2026-00125',
    shape: 'database',
    category: 'data',
    internalSpec: {
      title: 'PostgreSQL Core Database',
      badge: 'ILLUSTRATIVE SCHEMA',
      lines: [
        'Supports READ · INSERT · UPDATE · COMMIT · ROLLBACK',
        'Maintains full version history per Application ID',
        'Stores masked & vaulted identity references only',
      ],
      sqlSnippet:
        "INSERT INTO application_field_values (application_id, internal_field_key, value_json, validation_status) VALUES ('SPC-2026-00125', 'company.type', '\"PRIVATE_LIMITED\"', 'VALIDATED');",
    },
  },
  {
    id: 'ca-review',
    lane: 5,
    x: 470,
    y: 1122,
    label: 'CA Review',
    sublabel: 'Chartered Accountant Gate',
    shape: 'review',
    category: 'human',
    internalSpec: {
      title: 'CA Verification & Sign-Off',
      lines: [
        'Reviews extracted fields, masked docs & name risk',
        'Approves ready application or triggers corrections',
        'Retains full legal responsibility before filing',
      ],
    },
  },
  {
    id: 'correction-loop',
    lane: 5,
    x: 740,
    y: 1122,
    label: 'Correction Workflow',
    sublabel: 'Re-Ask / Re-Upload Loop',
    shape: 'service',
    category: 'waiting',
    internalSpec: {
      title: 'Targeted Correction Loop',
      lines: [
        'Marks specific field NEEDS_CORRECTION',
        'Preserves valid fields (no full restart)',
        'Issues fresh WA prompt or Secure Upload link',
      ],
    },
  },
  {
    id: 'part-a-prep',
    lane: 5,
    x: 1010,
    y: 1122,
    label: 'SPICe+ Part A Prep',
    sublabel: 'Name Reservation Payload',
    shape: 'document',
    category: 'document',
    internalSpec: {
      title: 'SPICe+ Part A Preparation',
      lines: [
        'Maps Company Type, Class, Category & NIC',
        'Attaches selected Candidate 1 / 2 name',
        'Prepares Part A submission package',
      ],
    },
  },
  {
    id: 'part-b-prep',
    lane: 5,
    x: 1280,
    y: 1122,
    label: 'SPICe+ Part B Prep',
    sublabel: 'Directors · Capital · Linked Forms',
    shape: 'document',
    category: 'document',
    internalSpec: {
      title: 'SPICe+ Part B & Linked Forms',
      lines: [
        'Assembles Director/Subscriber & DIN flags',
        'Prepares AGILE PRO-S, e-MOA & e-AOA',
        'Validates complete Part B cross-field rules',
      ],
    },
  },
  {
    id: 'attachment-verify',
    lane: 5,
    x: 1550,
    y: 1122,
    label: 'Attachment Verification',
    sublabel: 'PDF Size · DSC · Resolution',
    shape: 'service',
    category: 'data',
    internalSpec: {
      title: 'Filing Attachment Gate',
      lines: [
        'Verifies PAN, Address Proof & NOC PDFs',
        'Checks file size limits & readability',
        'Confirms DSC readiness before portal entry',
      ],
    },
  },
  {
    id: 'mca-portal',
    lane: 5,
    x: 1820,
    y: 1122,
    label: 'Human MCA Portal Process',
    sublabel: 'Controlled Filing & Captcha',
    shape: 'external',
    category: 'human',
    internalSpec: {
      title: 'Human-Controlled MCA V3 Process',
      lines: [
        'CA submits prepared Part A/B on MCA V3 Portal',
        'Human handles Captcha, OTP & DSC token signing',
        'No unattended headless scraping or bypass',
      ],
    },
  },
  {
    id: 'mca-tracking',
    lane: 5,
    x: 2090,
    y: 1122,
    label: 'MCA Result Tracking',
    sublabel: 'SRN · Resubmission · COI',
    shape: 'service',
    category: 'app',
    internalSpec: {
      title: 'SRN & MCA Status Tracker',
      lines: [
        'Tracks SRN approval, Name Approved or Resubmission',
        'If resubmission remark arrives -> routes Correction',
        'Records Certificate of Incorporation (COI)',
      ],
    },
  },
  {
    id: 'final-status',
    lane: 5,
    x: 2360,
    y: 1122,
    label: 'Final Application Status',
    sublabel: 'INCORPORATION_COMPLETED',
    shape: 'terminal',
    category: 'data',
    internalSpec: {
      title: 'Final Application Outcome',
      lines: [
        'Marks SPC-2026-00125 COMPLETE',
        'Notifies customer cleanly on completion',
        'Archives encrypted docs per retention policy',
      ],
    },
  },
  {
    id: 'audit-monitoring',
    lane: 5,
    x: 2565,
    y: 1122,
    w: 175,
    label: 'Audit Logs & Monitoring',
    sublabel: 'PII-Redacted Event Stream',
    shape: 'security',
    category: 'neutral',
    internalSpec: {
      title: 'Immutable Redacted Audit Log',
      lines: [
        'Records every webhook, consent, SQL & MCA event',
        'Redacts PAN/Aadhaar -> XXXXX1234X / XXXX XXXX 1234',
        'Streams alerts for retries & SLA breaches',
      ],
    },
  },

  // ======================== LANE 6: FAILURE DETECTION & CONDITIONAL RECOVERY (A-F) ========================
  {
    id: 'err-ai-timeout',
    lane: 6,
    x: 160,
    y: 1385,
    w: 220,
    label: 'A: AI Timeout Recovery',
    sublabel: 'Retry x2 -> Fallback / CA',
    shape: 'error',
    category: 'error',
    internalSpec: {
      title: 'Failure A: AI Timeout / 504',
      lines: [
        'AI node turns RED -> logs AI_TIMEOUT event',
        'Executes configured exponential backoff retry',
        'If exhausted -> routes Conversation to CA/Fallback',
      ],
    },
  },
  {
    id: 'err-val-fail',
    lane: 6,
    x: 560,
    y: 1385,
    w: 220,
    label: 'B: Validation Failure',
    sublabel: 'Highlight Field -> Re-Ask',
    shape: 'error',
    category: 'error',
    internalSpec: {
      title: 'Failure B: Validation Rule Failed',
      lines: [
        'Validation diamond turns RED -> flags invalid field',
        'Generates specific polite clarification message',
        'Customer reply re-enters Validation without restart',
      ],
    },
  },
  {
    id: 'err-wa-fail',
    lane: 6,
    x: 960,
    y: 1385,
    w: 220,
    label: 'C: WA Send Failure',
    sublabel: 'Delivery Check -> Retry / Ops',
    shape: 'error',
    category: 'error',
    internalSpec: {
      title: 'Failure C: WhatsApp API 5xx',
      lines: [
        'WA API turns RED -> captures error payload',
        'Checks delivery status & 24h template eligibility',
        'Retries cleanly or raises Operations Alert',
      ],
    },
  },
  {
    id: 'err-pg-rollback',
    lane: 6,
    x: 1360,
    y: 1385,
    w: 220,
    label: 'D: PG Rollback & Retry',
    sublabel: 'Idempotency -> Safe Retry',
    shape: 'error',
    category: 'error',
    internalSpec: {
      title: 'Failure D: PostgreSQL Write Failure',
      lines: [
        'DB cylinder turns RED -> issues ROLLBACK',
        'Verifies idempotency key to prevent duplicate row',
        'Retries safely or parks in Dead-Letter Queue',
      ],
    },
  },
  {
    id: 'err-ocr-fail',
    lane: 6,
    x: 1760,
    y: 1385,
    w: 220,
    label: 'E: OCR Failure',
    sublabel: 'Preserve Vault Doc -> Manual',
    shape: 'error',
    category: 'error',
    internalSpec: {
      title: 'Failure E: OCR Extraction Failure',
      lines: [
        'OCR node turns RED -> Vault copy stays intact',
        'Retries fallback OCR profile once',
        'Escalates to Manual Review / Re-upload request',
      ],
    },
  },
  {
    id: 'wait-reminder',
    lane: 6,
    x: 2160,
    y: 1385,
    w: 240,
    label: 'F: Customer No-Reply (WAITING)',
    sublabel: 'Amber Wait -> Approved Reminder',
    shape: 'waiting',
    category: 'waiting',
    internalSpec: {
      title: 'Branch F: Customer Unresponsive',
      lines: [
        'Question state enters AMBER WAITING (24h)',
        'Checks reminder eligibility & template approval',
        'Customer reply resumes pipeline at exact checkpoint',
      ],
    },
  },
];

export const FULL_EDGES: FullSystemEdge[] = [
  // Application Creation & Onboarding Flow
  { id: 'e-cust-app', source: 'customer', target: 'app-creation', kind: 'human_action', label: 'Start Request' },
  { id: 'e-app-id', source: 'app-creation', target: 'id-generator', kind: 'process', label: 'Generate ID' },
  { id: 'e-id-consent', source: 'id-generator', target: 'consent-engine', kind: 'process', label: 'SPC-2026-00125' },
  { id: 'e-id-pg', source: 'id-generator', target: 'pg-database', kind: 'db_operation', label: 'Init App Row', route: 'step-y-first' },
  { id: 'e-consent-pg', source: 'consent-engine', target: 'pg-database', kind: 'db_operation', label: 'Write Consent', route: 'step-y-first' },
  { id: 'e-consent-req', source: 'consent-engine', target: 'req-resolver', kind: 'process', label: 'ACCEPTED -> Resolve', route: 'arc-up', busOffset: -36 },
  { id: 'e-consent-composer', source: 'consent-engine', target: 'wa-composer', kind: 'api_request', label: 'Welcome / Consent Msg', route: 'arc-up', busOffset: -22 },

  // 20-Hop Incoming & Outgoing WhatsApp Pipeline
  { id: 'e-cust-wacloud', source: 'customer', target: 'wa-cloud-api', kind: 'webhook_event', label: 'Customer Message' },
  { id: 'e-wacloud-hook', source: 'wa-cloud-api', target: 'incoming-webhook', kind: 'webhook_event', label: 'Webhook POST' },
  { id: 'e-hook-sig', source: 'incoming-webhook', target: 'sig-verify', kind: 'process', label: 'Verify HMAC' },
  { id: 'e-sig-dedupe', source: 'sig-verify', target: 'dedupe', kind: 'process', label: 'Check wamid' },
  { id: 'e-dedupe-custres', source: 'dedupe', target: 'cust-resolver', kind: 'process', label: 'Unique Event' },
  { id: 'e-custres-appres', source: 'cust-resolver', target: 'app-resolver', kind: 'process', label: 'CUST-2026-8841' },
  { id: 'e-appres-conv', source: 'app-resolver', target: 'conv-state', kind: 'process', label: 'SPC-2026-00125' },
  { id: 'e-conv-ai', source: 'conv-state', target: 'ai-interpret', kind: 'api_request', label: 'Message + Context' },

  { id: 'e-ai-json', source: 'ai-interpret', target: 'json-parser', kind: 'process', label: 'AI JSON' },
  { id: 'e-json-reg', source: 'json-parser', target: 'field-registry', kind: 'process', label: 'Lookup Key' },
  { id: 'e-reg-map', source: 'field-registry', target: 'field-mapping', kind: 'process', label: 'Policy & Slot' },
  { id: 'e-map-norm', source: 'field-mapping', target: 'data-norm', kind: 'process', label: 'Mapped Field' },
  { id: 'e-norm-val', source: 'data-norm', target: 'validation-engine', kind: 'process', label: 'Normalized Value' },
  { id: 'e-val-pg', source: 'validation-engine', target: 'pg-database', kind: 'db_operation', label: 'TX INSERT/COMMIT', route: 'bottom-bus' },
  { id: 'e-pg-req', source: 'pg-database', target: 'req-resolver', kind: 'db_operation', label: 'Reload App State', route: 'bottom-bus' },
  { id: 'e-val-req', source: 'validation-engine', target: 'req-resolver', kind: 'success_path', label: 'Validation PASSED' },
  { id: 'e-req-plan', source: 'req-resolver', target: 'question-planner', kind: 'process', label: 'Missing Fields' },
  { id: 'e-plan-composer', source: 'question-planner', target: 'wa-composer', kind: 'api_request', label: 'Next Question' },
  { id: 'e-composer-elig', source: 'wa-composer', target: 'wa-eligibility', kind: 'process', label: 'Check Window' },
  { id: 'e-elig-wacloud', source: 'wa-eligibility', target: 'wa-cloud-api', kind: 'api_request', label: 'Send Reply', route: 'top-bus', busOffset: -58 },
  { id: 'e-wacloud-cust', source: 'wa-cloud-api', target: 'customer', kind: 'human_action', label: 'Deliver WhatsApp', route: 'top-bus', busOffset: -42 },

  // Sensitive Document Separate Branch (Question Planner -> Link Gen -> Upload -> Vault -> OCR -> AI -> Protection -> Masked -> Approval -> Validation -> PG)
  { id: 'e-plan-seclink', source: 'question-planner', target: 'secure-link-gen', kind: 'document_transfer', label: 'Sensitive Docs Needed', route: 'step-y-first' },
  { id: 'e-seclink-composer', source: 'secure-link-gen', target: 'wa-composer', kind: 'api_request', label: 'Send Upload Link', route: 'arc-up', busOffset: -20 },
  { id: 'e-seclink-upload', source: 'secure-link-gen', target: 'cust-secure-upload', kind: 'document_transfer', label: 'Tokenized HTTPS URL' },
  { id: 'e-cust-secupload', source: 'customer', target: 'cust-secure-upload', kind: 'human_action', label: 'Opens Secure Form' },
  { id: 'e-upload-fileval', source: 'cust-secure-upload', target: 'file-validation', kind: 'document_transfer', label: 'Encrypted Upload' },
  { id: 'e-fileval-storage', source: 'file-validation', target: 'doc-storage', kind: 'document_transfer', label: 'Clean Scan' },
  { id: 'e-storage-ocr', source: 'doc-storage', target: 'ocr-engine', kind: 'document_transfer', label: 'Vault Stream' },
  { id: 'e-ocr-aiext', source: 'ocr-engine', target: 'ai-extraction', kind: 'process', label: 'OCR Text' },
  { id: 'e-aiext-protect', source: 'ai-extraction', target: 'sensitive-protect', kind: 'process', label: 'Raw JSON -> Vault' },
  { id: 'e-protect-masked', source: 'sensitive-protect', target: 'masked-review', kind: 'document_transfer', label: 'XXXXX1234X' },
  { id: 'e-masked-approval', source: 'masked-review', target: 'cust-approval', kind: 'human_action', label: 'Customer Decision' },
  { id: 'e-approval-docval', source: 'cust-approval', target: 'doc-field-val', kind: 'success_path', label: 'APPROVES' },
  { id: 'e-docval-pg', source: 'doc-field-val', target: 'pg-database', kind: 'db_operation', label: 'Commit Masked + Ref', route: 'step-y-first' },
  { id: 'e-approval-corr', source: 'cust-approval', target: 'correction-loop', kind: 'error_path', label: 'REQUESTS CORRECTION', route: 'step-y-first' },

  // Name Prediction Branch
  { id: 'e-val-npnorm', source: 'validation-engine', target: 'np-normalize', kind: 'process', label: 'Proposed Names', route: 'step-y-first' },
  { id: 'e-npnorm-db', source: 'np-normalize', target: 'np-company-db', kind: 'db_operation', label: 'Indexed Query' },
  { id: 'e-npdb-match', source: 'np-company-db', target: 'np-matchers', kind: 'db_operation', label: 'Matched Rows' },
  { id: 'e-npmatch-act', source: 'np-matchers', target: 'np-activity-nic', kind: 'process', label: 'Match Scores' },
  { id: 'e-npact-tm', source: 'np-activity-nic', target: 'np-trademark', kind: 'api_request', label: 'Distinctive Term' },
  { id: 'e-nptm-risk', source: 'np-trademark', target: 'np-evidence-risk', kind: 'process', label: 'TM + Evidence' },
  { id: 'e-nprisk-reason', source: 'np-evidence-risk', target: 'np-reasons', kind: 'process', label: 'Risk Tier' },
  { id: 'e-npreason-pg', source: 'np-reasons', target: 'pg-database', kind: 'db_operation', label: 'Store Prediction', route: 'step-y-first' },

  // CA Review, SPICe+ Part A/B, MCA & Audit
  { id: 'e-pg-ca', source: 'pg-database', target: 'ca-review', kind: 'human_action', label: 'Review Package' },
  { id: 'e-ca-corr', source: 'ca-review', target: 'correction-loop', kind: 'human_action', label: 'Needs Correction' },
  { id: 'e-corr-seclink', source: 'correction-loop', target: 'secure-link-gen', kind: 'waiting_path', label: 'Re-Upload Link', route: 'step-y-first' },
  { id: 'e-corr-composer', source: 'correction-loop', target: 'wa-composer', kind: 'waiting_path', label: 'Re-Ask Field', route: 'arc-up', busOffset: -24 },
  { id: 'e-ca-parta', source: 'ca-review', target: 'part-a-prep', kind: 'success_path', label: 'CA Approved', route: 'arc-down', busOffset: 42 },
  { id: 'e-parta-partb', source: 'part-a-prep', target: 'part-b-prep', kind: 'document_transfer', label: 'Part A Ready' },
  { id: 'e-partb-attach', source: 'part-b-prep', target: 'attachment-verify', kind: 'document_transfer', label: 'Part B + Linked' },
  { id: 'e-attach-mca', source: 'attachment-verify', target: 'mca-portal', kind: 'human_action', label: 'Human Filing' },
  { id: 'e-mca-track', source: 'mca-portal', target: 'mca-tracking', kind: 'api_request', label: 'SRN / Status' },
  { id: 'e-track-final', source: 'mca-tracking', target: 'final-status', kind: 'success_path', label: 'COI / Approved' },
  { id: 'e-final-audit', source: 'final-status', target: 'audit-monitoring', kind: 'db_operation', label: 'Immutable Log' },
  { id: 'e-pg-audit', source: 'pg-database', target: 'audit-monitoring', kind: 'db_operation', label: 'Audit Events', route: 'bottom-bus', busOffset: 54 },

  // Failure & Recovery Paths (A-F)
  { id: 'e-ai-err', source: 'ai-interpret', target: 'err-ai-timeout', kind: 'error_path', label: 'A: Timeout 504', route: 'step-y-first' },
  { id: 'e-errai-ca', source: 'err-ai-timeout', target: 'ca-review', kind: 'error_path', label: 'Fallback / Resume' },
  { id: 'e-val-err', source: 'validation-engine', target: 'err-val-fail', kind: 'error_path', label: 'B: Invalid Value', route: 'step-y-first' },
  { id: 'e-errval-composer', source: 'err-val-fail', target: 'wa-composer', kind: 'error_path', label: 'Correction Prompt', route: 'step-y-first' },
  { id: 'e-elig-err', source: 'wa-eligibility', target: 'err-wa-fail', kind: 'error_path', label: 'C: Send Error', route: 'step-y-first' },
  { id: 'e-errwa-audit', source: 'err-wa-fail', target: 'audit-monitoring', kind: 'error_path', label: 'Ops Alert' },
  { id: 'e-pg-err', source: 'pg-database', target: 'err-pg-rollback', kind: 'error_path', label: 'D: DB Error -> Rollback' },
  { id: 'e-errpg-pg', source: 'err-pg-rollback', target: 'pg-database', kind: 'waiting_path', label: 'Idempotent Retry', route: 'arc-down', busOffset: 24 },
  { id: 'e-ocr-err', source: 'ocr-engine', target: 'err-ocr-fail', kind: 'error_path', label: 'E: OCR Error', route: 'step-y-first' },
  { id: 'e-errocr-ca', source: 'err-ocr-fail', target: 'ca-review', kind: 'error_path', label: 'Manual Doc Review' },
  { id: 'e-plan-wait', source: 'question-planner', target: 'wait-reminder', kind: 'waiting_path', label: 'F: No Reply (24h)', route: 'step-y-first' },
  { id: 'e-wait-composer', source: 'wait-reminder', target: 'wa-composer', kind: 'waiting_path', label: 'Approved Reminder', route: 'step-y-first' },
];

export const ANIMATION_SCENES: AnimationSceneSpec[] = [
  {
    id: 'scene-01',
    sceneNo: 'SCENE 01',
    title: 'Overall System Architecture',
    shortTitle: '01 Overall Architecture',
    pathMode: 'happy',
    simpleExplanation:
      'Complete Germin8 SPICe+ automation: WhatsApp normal collection, consent gate, separate encrypted document vault, name prediction, PostgreSQL core, CA review, and human MCA filing.',
    technicalExplanation:
      '6 separated lanes: WA Ingress/Egress · Consent & AI Core · Sensitive KMS Vault · Existing Company DB Name Prediction · PostgreSQL + MCA Filing · Bounded Recovery (A–F).',
    camera: { x: 0, y: 0, w: 2760, h: 1550 },
    activeNodeIds: ['customer', 'app-creation', 'consent-engine', 'ai-interpret', 'req-resolver', 'secure-link-gen', 'np-company-db', 'pg-database', 'ca-review', 'mca-portal', 'audit-monitoring'],
    pulsingDbIds: ['pg-database', 'np-company-db'],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: 'WhatsApp Msg' },
      { edgeId: 'e-plan-seclink', packetLabel: 'Sensitive Docs -> Secure Form' },
      { edgeId: 'e-val-pg', packetLabel: 'SQL COMMIT' },
      { edgeId: 'e-ca-parta', packetLabel: 'SPICe+ Part A/B' },
    ],
    overlay: {
      nodeId: 'pg-database',
      title: 'Germin8 Architecture Overview',
      statusTag: 'DEMO MODE',
      rows: [
        { key: 'Application ID', value: 'SPC-2026-00125', tone: 'cyan' },
        { key: 'Channel Boundary', value: 'WhatsApp (Normal) vs Secure Form (PAN/Aadhaar)', tone: 'green' },
        { key: 'Prediction Boundary', value: 'Germin8 prediction only — MCA CRC decides officially', tone: 'amber' },
      ],
    },
    durationMs: 4800,
  },
  {
    id: 'scene-02',
    sceneNo: 'SCENE 02',
    title: 'Customer Application Creation',
    shortTitle: '02 App Creation',
    pathMode: 'happy',
    simpleExplanation:
      'When a founder approaches Germin8, the backend creates their customer profile, mints Application ID SPC-2026-00125, and persists the initial run in PostgreSQL.',
    technicalExplanation:
      'Customer -> Germin8 App Creation -> Application ID Generator (SPC-2026-00125) -> PostgreSQL INSERT applications + workflow_runs.',
    camera: { x: 0, y: 15, w: 1050, h: 1260 },
    activeNodeIds: ['customer', 'app-creation', 'id-generator', 'pg-database'],
    pulsingDbIds: ['pg-database'],
    packets: [
      { edgeId: 'e-cust-app', packetLabel: 'new_incorporation_request' },
      { edgeId: 'e-app-id', packetLabel: 'customer_id = CUST-2026-8841' },
      { edgeId: 'e-id-pg', packetLabel: 'application_id = SPC-2026-00125' },
    ],
    overlay: {
      nodeId: 'id-generator',
      title: 'Application ID Generator',
      statusTag: 'CREATED',
      rows: [
        { key: 'customer_id', value: 'CUST-2026-8841', tone: 'cyan' },
        { key: 'application_id', value: 'SPC-2026-00125', tone: 'green' },
        { key: 'workflow_run_id', value: 'WFR-2026-9901', tone: 'slate' },
        { key: 'status', value: 'ONBOARDING_STARTED', tone: 'amber' },
      ],
      sqlBlock:
        "INSERT INTO applications (application_id, customer_id, status) VALUES ('SPC-2026-00125', 'CUST-2026-8841', 'ONBOARDING_STARTED');",
    },
    durationMs: 4200,
  },
  {
    id: 'scene-03',
    sceneNo: 'SCENE 03',
    title: 'WhatsApp Welcome & Explicit Consent',
    shortTitle: '03 Welcome & Consent',
    pathMode: 'happy',
    simpleExplanation:
      'Germin8 sends the DRAFT welcome template and privacy notice, then pauses until the customer explicitly accepts on the dedicated Consent Screen.',
    technicalExplanation:
      'spice_application_welcome [DRAFT] -> Privacy Notice v2.4 -> Explicit Consent Screen -> consent_records ACCEPTED written to PostgreSQL -> Unlocks Question Planner.',
    camera: { x: 10, y: 15, w: 2580, h: 1250 },
    activeNodeIds: ['id-generator', 'consent-engine', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer', 'pg-database'],
    pulsingDbIds: ['pg-database'],
    packets: [
      { edgeId: 'e-id-consent', packetLabel: 'template = spice_application_welcome [DRAFT]' },
      { edgeId: 'e-consent-composer', packetLabel: 'policy_v2.4 + consent_url' },
      { edgeId: 'e-elig-wacloud', packetLabel: 'template_dispatch' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Welcome + Privacy Notice' },
      { edgeId: 'e-consent-pg', packetLabel: 'consent_status = ACCEPTED' },
    ],
    overlay: {
      nodeId: 'consent-engine',
      title: 'Consent & Privacy Gate',
      statusTag: 'CONSENT ACCEPTED',
      rows: [
        { key: 'template_status', value: 'spice_application_welcome [DRAFT]', tone: 'amber' },
        { key: 'policy_version', value: 'v2.4-2026-IN', tone: 'cyan' },
        { key: 'rule', value: 'Message read != consent; explicit click required', tone: 'slate' },
        { key: 'consent_status', value: 'ACCEPTED -> Normal Q&A Unlocked', tone: 'green' },
      ],
    },
    durationMs: 4500,
  },
  {
    id: 'scene-04',
    sceneNo: 'SCENE 04',
    title: 'Incoming Message Processing (20-Hop Travel)',
    shortTitle: '04 Incoming Msg Flow',
    pathMode: 'happy',
    simpleExplanation:
      'Watch the actual customer message "Private Limited." travel from Customer through WhatsApp Cloud API, Webhook, HMAC Signature, Dedupe, Customer & Application Resolvers, and Conversation State.',
    technicalExplanation:
      'Hops 1–8: Customer -> WA Cloud API -> Webhook -> HMAC-SHA256 -> wamid Dedupe -> Customer Resolver -> Application Resolver (SPC-2026-00125) -> Conversation State.',
    camera: { x: 0, y: 10, w: 2150, h: 360 },
    activeNodeIds: ['customer', 'wa-cloud-api', 'incoming-webhook', 'sig-verify', 'dedupe', 'cust-resolver', 'app-resolver', 'conv-state'],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: 'message_text = "Private Limited."' },
      { edgeId: 'e-wacloud-hook', packetLabel: 'POST /webhooks/whatsapp' },
      { edgeId: 'e-hook-sig', packetLabel: 'hmac_sha256 = VALID' },
      { edgeId: 'e-sig-dedupe', packetLabel: 'wamid = UNIQUE' },
      { edgeId: 'e-dedupe-custres', packetLabel: 'customer_id = CUST-2026-8841' },
      { edgeId: 'e-custres-appres', packetLabel: 'app_id = SPC-2026-00125' },
      { edgeId: 'e-appres-conv', packetLabel: 'expected = company.type' },
    ],
    overlay: {
      nodeId: 'conv-state',
      title: 'Conversation State Resolver',
      statusTag: 'HOP 7 / 20',
      rows: [
        { key: 'message_text', value: '"Private Limited."', tone: 'cyan' },
        { key: 'customer_id', value: 'CUST-2026-8841', tone: 'slate' },
        { key: 'application_id', value: 'SPC-2026-00125', tone: 'green' },
        { key: 'expected_field', value: 'company.type', tone: 'amber' },
      ],
    },
    durationMs: 4600,
  },
  {
    id: 'scene-05',
    sceneNo: 'SCENE 05',
    title: 'AI Interpretation Engine',
    shortTitle: '05 AI Interpretation',
    pathMode: 'happy',
    simpleExplanation:
      'The AI Engine inspects "Private Limited." with the expected field context and outputs structured JSON: PRIVATE_LIMITED with 0.99 confidence.',
    technicalExplanation:
      'Conversation State -> AI Interpretation Engine -> Structured JSON Parser -> intent=provide_information, field_key=company.type, value=PRIVATE_LIMITED (0.99).',
    camera: { x: 640, y: 200, w: 900, h: 330 },
    activeNodeIds: ['conv-state', 'ai-interpret', 'json-parser'],
    packets: [
      { edgeId: 'e-conv-ai', packetLabel: 'message_text = "Private Limited."' },
      { edgeId: 'e-ai-json', packetLabel: 'intent = provide_information (0.99)' },
    ],
    overlay: {
      nodeId: 'ai-interpret',
      title: 'AI Interpretation Processing',
      statusTag: 'CONFIDENCE 0.99',
      rows: [
        { key: 'INPUT', value: '"Private Limited."', tone: 'cyan' },
        { key: 'CONTEXT', value: 'Expected field: company.type', tone: 'slate' },
        { key: 'AI OUTPUT', value: 'PRIVATE_LIMITED', tone: 'green' },
        { key: 'Confidence', value: '0.99 (Schema JSON Valid)', tone: 'green' },
      ],
    },
    durationMs: 4400,
  },
  {
    id: 'scene-06',
    sceneNo: 'SCENE 06',
    title: 'Field Mapping, Normalization & Validation',
    shortTitle: '06 Map & Validate',
    pathMode: 'happy',
    simpleExplanation:
      'Germin8 looks up company.type in the Field Registry, maps it to the SPICe+ Part A slot, normalizes it, and runs 4 validation checks.',
    technicalExplanation:
      'Field Registry -> Field Mapping Engine (company.type -> Part A) -> Normalization (PRIVATE_LIMITED) -> Validation Engine (4 checks PASSED).',
    camera: { x: 1120, y: 210, w: 1250, h: 330 },
    activeNodeIds: ['field-registry', 'field-mapping', 'data-norm', 'validation-engine'],
    packets: [
      { edgeId: 'e-json-reg', packetLabel: 'field_key = company.type' },
      { edgeId: 'e-reg-map', packetLabel: 'channel = WHATSAPP_ALLOWED' },
      { edgeId: 'e-map-norm', packetLabel: 'mca_slot = Part A (verify)' },
      { edgeId: 'e-norm-val', packetLabel: 'normalized_value = PRIVATE_LIMITED' },
    ],
    overlay: {
      nodeId: 'validation-engine',
      title: 'Mapping & 4-Check Validation',
      statusTag: 'PASSED',
      rows: [
        { key: 'Internal / MCA Key', value: 'company.type -> Part A Company Type (verify)', tone: 'cyan' },
        { key: '1. Field Existence', value: 'PASSED (Registry active)', tone: 'green' },
        { key: '2. Allowed-Value Enum', value: 'PASSED (PRIVATE_LIMITED valid)', tone: 'green' },
        { key: '3. App & Conflict Check', value: 'PASSED (SPC-2026-00125 clean)', tone: 'green' },
      ],
    },
    durationMs: 4600,
  },
  {
    id: 'scene-07',
    sceneNo: 'SCENE 07',
    title: 'PostgreSQL Database Storage',
    shortTitle: '07 DB Transaction',
    pathMode: 'happy',
    simpleExplanation:
      'The validated value enters the PostgreSQL cylinder under SPC-2026-00125, writes a versioned record, commits the transaction, and logs an audit event.',
    technicalExplanation:
      'Validation Engine -> PostgreSQL Transaction (READ -> INSERT/UPDATE -> COMMIT + Version History) -> Audit Event committed under SPC-2026-00125.',
    camera: { x: 20, y: 980, w: 2680, h: 350 },
    activeNodeIds: ['validation-engine', 'pg-database', 'audit-monitoring'],
    pulsingDbIds: ['pg-database'],
    packets: [
      { edgeId: 'e-val-pg', packetLabel: 'database_write = COMMITTED' },
      { edgeId: 'e-pg-audit', packetLabel: 'audit = FIELD_VALIDATED' },
    ],
    overlay: {
      nodeId: 'pg-database',
      title: 'PostgreSQL Transaction (Illustrative Proposed Schema)',
      statusTag: 'COMMITTED · v1',
      rows: [
        { key: 'Operations', value: 'READ -> INSERT -> COMMIT -> VERSION_SAVED', tone: 'green' },
        { key: 'Keyed By', value: 'application_id = SPC-2026-00125', tone: 'cyan' },
      ],
      sqlBlock:
        "INSERT INTO application_field_values (\n  application_id, internal_field_key, value_json, validation_status\n) VALUES (\n  'SPC-2026-00125', 'company.type', '\"PRIVATE_LIMITED\"', 'VALIDATED'\n);",
    },
    durationMs: 4600,
  },
  {
    id: 'scene-08',
    sceneNo: 'SCENE 08',
    title: 'Requirement Resolver & Question Planner',
    shortTitle: '08 Next Question Logic',
    pathMode: 'happy',
    simpleExplanation:
      'Requirement Resolver reloads saved data, sees company.type is COMPLETE while proposed names and director details are MISSING, and selects the next question.',
    technicalExplanation:
      'PostgreSQL -> Requirement Resolver (Complete vs Missing tree) -> Question Planner evaluates 6 dependency checks -> Selects next_question = proposed_company_names.',
    camera: { x: 1850, y: 200, w: 910, h: 340 },
    activeNodeIds: ['pg-database', 'req-resolver', 'question-planner'],
    pulsingDbIds: ['pg-database'],
    packets: [
      { edgeId: 'e-pg-req', packetLabel: 'completed = [company.type]' },
      { edgeId: 'e-req-plan', packetLabel: 'missing = [proposed_name_1, 2, ...]' },
    ],
    overlay: {
      nodeId: 'question-planner',
      title: 'Dynamic Branch Decision',
      statusTag: 'NEXT PROMPT SELECTED',
      rows: [],
      decisionSplit: {
        completed: ['company.type = COMPLETE', 'consent_status = ACCEPTED'],
        missing: [
          'company.proposed_name_1 = MISSING',
          'company.proposed_name_2 = MISSING',
          'company.business_activity = MISSING',
          'directors & subscribers = MISSING',
          'sensitive_docs = DEFERRED TO SECURE FORM',
        ],
        selectedMessage: '"What are your proposed company names?"',
      },
    },
    durationMs: 4800,
  },
  {
    id: 'scene-09',
    sceneNo: 'SCENE 09',
    title: 'Next WhatsApp Message Delivery',
    shortTitle: '09 Outbound Reply',
    pathMode: 'happy',
    simpleExplanation:
      'The selected question flows from Question Planner through Message Composer, WhatsApp Eligibility Check, and WhatsApp Cloud API back to the Customer.',
    technicalExplanation:
      'Question Planner -> Message Composer -> WA Eligibility Check (24h active session) -> WhatsApp Cloud API -> Customer delivers prompt.',
    camera: { x: 1800, y: 10, w: 960, h: 420 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = proposed_company_names' },
      { edgeId: 'e-composer-elig', packetLabel: '24h_session = ELIGIBLE' },
      { edgeId: 'e-elig-wacloud', packetLabel: 'POST /messages' },
      { edgeId: 'e-wacloud-cust', packetLabel: '"What are your proposed company names?"' },
    ],
    overlay: {
      nodeId: 'wa-composer',
      title: 'Outbound Message Packet',
      statusTag: 'DELIVERED',
      rows: [
        { key: 'Selected Prompt', value: '"What are your proposed company names?"', tone: 'cyan' },
        { key: 'Why Selected', value: 'proposed_name_1 & 2 missing after company.type', tone: 'slate' },
        { key: 'Channel Policy', value: 'Normal field -> WhatsApp permitted', tone: 'green' },
      ],
    },
    durationMs: 4200,
  },
  {
    id: 'scene-10',
    sceneNo: 'SCENE 10',
    title: 'Sensitive Document Collection (Separate Path)',
    shortTitle: '10 Sensitive Docs Vault',
    pathMode: 'happy',
    simpleExplanation:
      'WhatsApp never collects PAN or Aadhaar. Question Planner routes to Secure Form Link Generator -> Customer Secure Upload -> KMS Vault -> OCR -> AI -> Masked Approval (XXXXX1234X).',
    technicalExplanation:
      'Secure Link (SHA-256) -> TLS Upload -> MIME/Malware Scan -> KMS Vault -> OCR -> AI Extraction -> Sensitive Protection (XXXXX1234X / XXXX XXXX 1234) -> Customer Approval -> PG.',
    camera: { x: 0, y: 495, w: 2620, h: 315 },
    activeNodeIds: [
      'question-planner',
      'secure-link-gen',
      'cust-secure-upload',
      'file-validation',
      'doc-storage',
      'ocr-engine',
      'ai-extraction',
      'sensitive-protect',
      'masked-review',
      'cust-approval',
      'doc-field-val',
      'pg-database',
    ],
    pulsingDbIds: ['doc-storage', 'pg-database'],
    packets: [
      { edgeId: 'e-plan-seclink', packetLabel: 'policy = SECURE_FORM_ONLY' },
      { edgeId: 'e-seclink-upload', packetLabel: 'single_use_token' },
      { edgeId: 'e-upload-fileval', packetLabel: 'PAN + Aadhaar PDF' },
      { edgeId: 'e-fileval-storage', packetLabel: 'malware_clean' },
      { edgeId: 'e-storage-ocr', packetLabel: 'kms_encrypted' },
      { edgeId: 'e-aiext-protect', packetLabel: 'raw_json -> vault' },
      { edgeId: 'e-protect-masked', packetLabel: 'PAN: XXXXX1234X | AAD: XXXX XXXX 1234' },
      { edgeId: 'e-approval-docval', packetLabel: 'CUSTOMER_APPROVED' },
      { edgeId: 'e-docval-pg', packetLabel: 'masked_ref COMMITTED' },
    ],
    overlay: {
      nodeId: 'sensitive-protect',
      title: 'Sensitive Data Protection & Masking',
      statusTag: 'ZERO WHATSAPP PII',
      rows: [
        { key: 'PAN (Masked)', value: 'XXXXX1234X (Raw locked in KMS Vault)', tone: 'cyan' },
        { key: 'Aadhaar (Masked)', value: 'XXXX XXXX 1234 (Logs redacted)', tone: 'cyan' },
        { key: 'Customer Decision', value: 'APPROVED -> Verification status updated -> PG Commit', tone: 'green' },
      ],
    },
    durationMs: 5200,
  },
  {
    id: 'scene-11',
    sceneNo: 'SCENE 11',
    title: 'Name Prediction Flow',
    shortTitle: '11 Name Prediction',
    pathMode: 'happy',
    simpleExplanation:
      'Proposed names go through Normalization, Existing Germin8 Company Database searches (Exact, Similarity, Phonetic), Business Activity & NIC Context, Trademark Search, and Risk/Reason generation.',
    technicalExplanation:
      'Normalize -> Existing Company DB (read-only) -> Exact/Fuzzy/Phonetic -> Activity/NIC 62013 -> Trademark Connector -> Evidence Matrix -> Germin8 Prediction & Linked Reasons -> PG.',
    camera: { x: 140, y: 745, w: 2350, h: 310 },
    activeNodeIds: [
      'np-normalize',
      'np-company-db',
      'np-matchers',
      'np-activity-nic',
      'np-trademark',
      'np-evidence-risk',
      'np-reasons',
      'pg-database',
    ],
    pulsingDbIds: ['np-company-db', 'pg-database'],
    packets: [
      { edgeId: 'e-npnorm-db', packetLabel: 'distinctive = ["zenith"]' },
      { edgeId: 'e-npdb-match', packetLabel: 'DEMO-COMP-001 (0.76)' },
      { edgeId: 'e-npmatch-act', packetLabel: 'fuzzy + phonetic Z530' },
      { edgeId: 'e-npact-tm', packetLabel: 'NIC 62013 consistent' },
      { edgeId: 'e-nptm-risk', packetLabel: 'DEMO-TM-001 (Class 42)' },
      { edgeId: 'e-nprisk-reason', packetLabel: 'Higher detected risk (Germin8)' },
      { edgeId: 'e-npreason-pg', packetLabel: 'linked_evidence SAVED' },
    ],
    overlay: {
      nodeId: 'np-evidence-risk',
      title: 'Germin8 Name Risk Prediction (Not Official MCA)',
      statusTag: 'EVIDENCE LINKED',
      rows: [
        { key: 'Matched Tokens', value: '"zenith" + "technologies" -> DEMO-COMP-001 (0.76)', tone: 'amber' },
        { key: 'Trademark Hit', value: 'DEMO-TM-001 (ZENITH TECH, Class 42)', tone: 'amber' },
        { key: 'Allowed Outputs', value: 'Lower · Moderate · Higher · Manual Review · Insufficient', tone: 'cyan' },
        { key: 'Boundary Rule', value: 'Germin8 prediction only — never guarantees MCA approval', tone: 'slate' },
      ],
    },
    durationMs: 5000,
  },
  {
    id: 'scene-12',
    sceneNo: 'SCENE 12',
    title: 'CA Review & Correction Loop',
    shortTitle: '12 CA Review & Loop',
    pathMode: 'happy',
    simpleExplanation:
      'The Chartered Accountant reviews all validated fields, masked IDs, and name risks. Any correction routes directly back via WhatsApp or a fresh Secure Upload link without losing valid data.',
    technicalExplanation:
      'PostgreSQL -> CA Review -> Conditional branch: Approve for SPICe+ OR Correction Workflow -> Re-ask/Re-upload -> Revalidation -> Workflow resumes.',
    camera: { x: 40, y: 1005, w: 1120, h: 310 },
    activeNodeIds: ['pg-database', 'ca-review', 'correction-loop', 'audit-monitoring'],
    pulsingDbIds: ['pg-database'],
    packets: [
      { edgeId: 'e-pg-ca', packetLabel: 'SPC-2026-00125 full_package' },
      { edgeId: 'e-ca-corr', packetLabel: 'optional_correction_check' },
      { edgeId: 'e-pg-audit', packetLabel: 'ca_review_event' },
    ],
    overlay: {
      nodeId: 'ca-review',
      title: 'CA Review & Correction Gate',
      statusTag: 'HUMAN REVIEW',
      rows: [
        { key: 'CA Inspects', value: 'Validated fields + XXXXX1234X + Name Risk Report', tone: 'cyan' },
        { key: 'On Correction', value: 'NEEDS_CORRECTION -> Fresh upload/reply -> Resume', tone: 'amber' },
        { key: 'On Approval', value: 'Proceeds to SPICe+ Part A & Part B Preparation', tone: 'green' },
      ],
    },
    durationMs: 4200,
  },
  {
    id: 'scene-13',
    sceneNo: 'SCENE 13',
    title: 'SPICe+ Part A & Part B Preparation',
    shortTitle: '13 Part A & Part B',
    pathMode: 'happy',
    simpleExplanation:
      'Approved data is assembled into SPICe+ Part A (Name & Class), SPICe+ Part B (Directors, Subscribers, Capital, DIN flags), and verified filing attachments.',
    technicalExplanation:
      'CA Approved -> SPICe+ Part A Prep -> SPICe+ Part B & Linked Forms -> Attachment Verification (PDF size, resolution, DSC readiness).',
    camera: { x: 400, y: 1005, w: 1450, h: 310 },
    activeNodeIds: ['ca-review', 'part-a-prep', 'part-b-prep', 'attachment-verify'],
    packets: [
      { edgeId: 'e-ca-parta', packetLabel: 'CA_APPROVED' },
      { edgeId: 'e-parta-partb', packetLabel: 'part_a_payload_ready' },
      { edgeId: 'e-partb-attach', packetLabel: 'part_b + AGILE_PRO_S' },
    ],
    overlay: {
      nodeId: 'part-b-prep',
      title: 'SPICe+ Part A & Part B Mapping',
      statusTag: 'READY FOR FILING',
      rows: [
        { key: 'Part A', value: 'PRIVATE_LIMITED · NIC 62013 · Candidate Name', tone: 'cyan' },
        { key: 'Part B', value: 'Directors, Subscribers & DIN applications mapped', tone: 'cyan' },
        { key: 'Attachments', value: 'PAN, Address Proof, e-MOA & e-AOA verified', tone: 'green' },
      ],
    },
    durationMs: 4200,
  },
  {
    id: 'scene-14',
    sceneNo: 'SCENE 14',
    title: 'Human MCA Portal Process & Final Result',
    shortTitle: '14 MCA & Final Status',
    pathMode: 'happy',
    simpleExplanation:
      'A human CA completes MCA V3 submission (handling Captcha, OTP, and DSC), tracks SRN status updates, reaches INCORPORATION_COMPLETED, and writes immutable audit logs.',
    technicalExplanation:
      'Attachment Verification -> Human-Controlled MCA Portal Process -> MCA Result Tracking (SRN) -> Final Application Status -> Audit Logs & Monitoring.',
    camera: { x: 1450, y: 1005, w: 1310, h: 310 },
    activeNodeIds: ['attachment-verify', 'mca-portal', 'mca-tracking', 'final-status', 'audit-monitoring'],
    packets: [
      { edgeId: 'e-attach-mca', packetLabel: 'dsc_signed_package' },
      { edgeId: 'e-mca-track', packetLabel: 'SRN_SUBMITTED' },
      { edgeId: 'e-track-final', packetLabel: 'COI_ISSUED -> COMPLETE' },
      { edgeId: 'e-final-audit', packetLabel: 'redacted_audit_archive' },
    ],
    overlay: {
      nodeId: 'mca-portal',
      title: 'Human-Controlled MCA V3 Filing',
      statusTag: 'HUMAN CONTROLLED',
      rows: [
        { key: 'Portal Control', value: 'Human CA enters Captcha, OTP & DSC token', tone: 'amber' },
        { key: 'Tracking', value: 'SRN monitored -> Name Approved / COI / Resubmission', tone: 'cyan' },
        { key: 'Final Status', value: 'SPC-2026-00125 -> INCORPORATION_COMPLETED', tone: 'green' },
      ],
    },
    durationMs: 4500,
  },
  {
    id: 'scene-15',
    sceneNo: 'SCENE 15',
    title: 'Failure Detection & Conditional Recovery (A–F)',
    shortTitle: '15 Failure & Recovery',
    pathMode: 'failure',
    simpleExplanation:
      'Every subsystem has an explicit failure or waiting branch: AI timeout, Validation failure, WhatsApp failure, PostgreSQL rollback, OCR error, or Amber Customer No-Reply reminder — returning safely to the exact checkpoint.',
    technicalExplanation:
      '6 recovery branches (A–F) emit structured error/waiting events, preserve Vault & DB state via rollback/idempotency, and resume without restarting SPC-2026-00125.',
    camera: { x: 40, y: 1250, w: 2680, h: 300 },
    activeNodeIds: ['audit-monitoring', 'pg-database', 'ca-review', 'wa-composer'],
    errorNodeIds: ['err-ai-timeout', 'err-val-fail', 'err-wa-fail', 'err-pg-rollback', 'err-ocr-fail'],
    waitingNodeIds: ['wait-reminder'],
    packets: [
      { edgeId: 'e-ai-err', packetLabel: 'A: AI_TIMEOUT -> Retry', kind: 'error_path' },
      { edgeId: 'e-val-err', packetLabel: 'B: INVALID -> Re-Ask', kind: 'error_path' },
      { edgeId: 'e-elig-err', packetLabel: 'C: WA_503 -> Ops Alert', kind: 'error_path' },
      { edgeId: 'e-pg-err', packetLabel: 'D: TX_ROLLBACK', kind: 'error_path' },
      { edgeId: 'e-ocr-err', packetLabel: 'E: OCR_FAIL -> Preserve Doc', kind: 'error_path' },
      { edgeId: 'e-plan-wait', packetLabel: 'F: WAITING -> Reminder', kind: 'waiting_path' },
    ],
    overlay: {
      nodeId: 'err-pg-rollback',
      title: '6 Conditional Failure & Recovery Branches',
      statusTag: 'RECOVERY ACTIVE',
      rows: [
        { key: 'A–C (AI / Val / WA)', value: 'Red node -> Retry / Re-ask / Ops Alert -> Resume', tone: 'red' },
        { key: 'D–E (PG / OCR)', value: 'Rollback + Idempotency / Vault Doc Preserved', tone: 'red' },
        { key: 'F (No Reply)', value: 'AMBER WAITING -> Approved Reminder -> Resume', tone: 'amber' },
      ],
    },
    durationMs: 5200,
  },
  {
    id: 'scene-16',
    sceneNo: 'SCENE 16',
    title: 'Final End-to-End System Replay',
    shortTitle: '16 Full E2E Replay',
    pathMode: 'happy',
    simpleExplanation:
      'Full end-to-end orchestration across all 6 lanes: Customer WhatsApp messages, Consent gate, AI extraction, PostgreSQL transactions, Secure Vault docs, Name Prediction, CA Review, SPICe+ filing, and Audit monitoring.',
    technicalExplanation:
      'End-to-end replay synchronized across all lanes keyed strictly by SPC-2026-00125 with PII redaction enforced everywhere.',
    camera: { x: 0, y: 0, w: 2760, h: 1550 },
    activeNodeIds: [
      'customer',
      'wa-cloud-api',
      'incoming-webhook',
      'ai-interpret',
      'validation-engine',
      'req-resolver',
      'question-planner',
      'wa-composer',
      'secure-link-gen',
      'sensitive-protect',
      'np-company-db',
      'np-evidence-risk',
      'pg-database',
      'ca-review',
      'part-a-prep',
      'part-b-prep',
      'mca-portal',
      'final-status',
      'audit-monitoring',
    ],
    pulsingDbIds: ['pg-database', 'np-company-db', 'doc-storage'],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: 'MSG 01–15' },
      { edgeId: 'e-conv-ai', packetLabel: 'AI Interpret' },
      { edgeId: 'e-val-pg', packetLabel: 'SQL COMMIT' },
      { edgeId: 'e-protect-masked', packetLabel: 'XXXXX1234X' },
      { edgeId: 'e-npdb-match', packetLabel: 'Company Match' },
      { edgeId: 'e-attach-mca', packetLabel: 'MCA Filing' },
      { edgeId: 'e-final-audit', packetLabel: 'COMPLETE' },
    ],
    overlay: {
      nodeId: 'final-status',
      title: 'End-to-End Execution Complete',
      statusTag: 'SPC-2026-00125',
      rows: [
        { key: 'Messages Processed', value: 'MSG 01 -> MSG 15 (All validated & versioned)', tone: 'green' },
        { key: 'Sensitive Docs', value: 'Vaulted & Customer-Approved (XXXXX1234X)', tone: 'cyan' },
        { key: 'Final Status', value: 'INCORPORATION_COMPLETED · Audit Logged', tone: 'green' },
      ],
    },
    durationMs: 5500,
  },
];

/**
 * 20-Hop Detailed Path for MESSAGE 5: Customer replies "Private Limited."
 */
export const MESSAGE_5_20_HOPS: MessageHopSpec[] = [
  {
    hopNo: 1,
    nodeId: 'customer',
    edgeId: 'e-cust-wacloud',
    packetLabel: 'message_text = "Private Limited."',
    actionSummary: 'Customer sends WhatsApp reply: "Private Limited."',
  },
  {
    hopNo: 2,
    nodeId: 'wa-cloud-api',
    edgeId: 'e-wacloud-hook',
    packetLabel: 'meta_payload = inbound_text',
    actionSummary: 'WhatsApp Cloud API forwards signed event to Germin8 webhook.',
  },
  {
    hopNo: 3,
    nodeId: 'incoming-webhook',
    edgeId: 'e-hook-sig',
    packetLabel: 'POST /webhooks/whatsapp',
    actionSummary: 'Incoming Webhook captures raw JSON body and signature header.',
  },
  {
    hopNo: 4,
    nodeId: 'sig-verify',
    edgeId: 'e-sig-dedupe',
    packetLabel: 'hmac_sha256 = VALID',
    actionSummary: 'Signature Verification validates X-Hub-Signature-256.',
  },
  {
    hopNo: 5,
    nodeId: 'dedupe',
    edgeId: 'e-dedupe-custres',
    packetLabel: 'wamid_dedupe = UNIQUE',
    actionSummary: 'Webhook Deduplication confirms message ID has not been processed.',
  },
  {
    hopNo: 6,
    nodeId: 'cust-resolver',
    edgeId: 'e-custres-appres',
    packetLabel: 'customer_id = CUST-2026-8841',
    actionSummary: 'Customer Resolver maps phone number to CUST-2026-8841.',
  },
  {
    hopNo: 7,
    nodeId: 'app-resolver',
    edgeId: 'e-appres-conv',
    packetLabel: 'application_id = SPC-2026-00125',
    actionSummary: 'Application Resolver loads active application SPC-2026-00125.',
  },
  {
    hopNo: 8,
    nodeId: 'conv-state',
    edgeId: 'e-conv-ai',
    packetLabel: 'expected_field = company.type',
    actionSummary: 'Conversation State confirms pending prompt was company.type.',
  },
  {
    hopNo: 9,
    nodeId: 'ai-interpret',
    edgeId: 'e-ai-json',
    packetLabel: 'intent = provide_information (0.99)',
    actionSummary: 'AI Interpretation Engine extracts PRIVATE_LIMITED with 0.99 confidence.',
    overlay: {
      nodeId: 'ai-interpret',
      title: 'AI Interpretation Engine (Hop 9/20)',
      statusTag: 'CONF 0.99',
      rows: [
        { key: 'INPUT', value: '"Private Limited."', tone: 'cyan' },
        { key: 'CONTEXT', value: 'Expected field: company.type', tone: 'slate' },
        { key: 'AI OUTPUT', value: 'PRIVATE_LIMITED', tone: 'green' },
        { key: 'Confidence', value: '0.99', tone: 'green' },
      ],
    },
  },
  {
    hopNo: 10,
    nodeId: 'json-parser',
    edgeId: 'e-json-reg',
    packetLabel: 'json = {field_key: company.type}',
    actionSummary: 'Structured JSON Parser validates AI response structure.',
  },
  {
    hopNo: 11,
    nodeId: 'field-registry',
    edgeId: 'e-reg-map',
    packetLabel: 'policy = WHATSAPP_ALLOWED',
    actionSummary: 'Field Registry confirms company.type is non-sensitive & permitted on WhatsApp.',
  },
  {
    hopNo: 12,
    nodeId: 'field-mapping',
    edgeId: 'e-map-norm',
    packetLabel: 'field_key = company.type -> Part A',
    actionSummary: 'Field Mapping Engine maps internal key to SPICe+ Part A slot.',
    overlay: {
      nodeId: 'field-mapping',
      title: 'Field Mapping Engine (Hop 12/20)',
      statusTag: 'MAPPED',
      rows: [
        { key: 'Internal key', value: 'company.type', tone: 'cyan' },
        { key: 'Target Form', value: 'SPICe+ Part A', tone: 'slate' },
        { key: 'MCA field ID', value: 'Captured Part A slot (verify in snapshot)', tone: 'amber' },
      ],
    },
  },
  {
    hopNo: 13,
    nodeId: 'data-norm',
    edgeId: 'e-norm-val',
    packetLabel: 'normalized_value = PRIVATE_LIMITED',
    actionSummary: 'Data Normalization formats canonical enum PRIVATE_LIMITED.',
  },
  {
    hopNo: 14,
    nodeId: 'validation-engine',
    edgeId: 'e-val-pg',
    packetLabel: 'validation = PASSED (4/4)',
    actionSummary: 'Validation Engine passes existence, allowed-value, app-binding & conflict checks.',
    overlay: {
      nodeId: 'validation-engine',
      title: 'Validation Engine (Hop 14/20)',
      statusTag: '4/4 PASSED',
      rows: [
        { key: 'Field existence check', value: 'PASSED', tone: 'green' },
        { key: 'Allowed-value check', value: 'PASSED (PRIVATE_LIMITED)', tone: 'green' },
        { key: 'Application association', value: 'PASSED (SPC-2026-00125)', tone: 'green' },
        { key: 'Conflict check', value: 'PASSED (No conflict)', tone: 'green' },
      ],
    },
  },
  {
    hopNo: 15,
    nodeId: 'pg-database',
    edgeId: 'e-pg-req',
    packetLabel: 'database_write = COMMITTED',
    actionSummary: 'PostgreSQL commits versioned row under SPC-2026-00125.',
    overlay: {
      nodeId: 'pg-database',
      title: 'PostgreSQL Commit (Hop 15/20 · Proposed Schema)',
      statusTag: 'COMMITTED',
      rows: [{ key: 'Transaction', value: 'INSERT -> COMMIT -> Version v1', tone: 'green' }],
      sqlBlock:
        "INSERT INTO application_field_values (\n  application_id, internal_field_key, value_json, validation_status\n) VALUES (\n  'SPC-2026-00125', 'company.type', '\"PRIVATE_LIMITED\"', 'VALIDATED'\n);",
    },
  },
  {
    hopNo: 16,
    nodeId: 'req-resolver',
    edgeId: 'e-req-plan',
    packetLabel: 'company.type = COMPLETE | names = MISSING',
    actionSummary: 'Requirement Resolver calculates completed vs missing fields.',
    overlay: {
      nodeId: 'req-resolver',
      title: 'Requirement Resolver (Hop 16/20)',
      statusTag: 'RECALCULATED',
      rows: [],
      decisionSplit: {
        completed: ['company.type = COMPLETE'],
        missing: ['company.proposed_name_1 = MISSING', 'company.proposed_name_2 = MISSING'],
        selectedMessage: 'Route missing requirements to Question Planner',
      },
    },
  },
  {
    hopNo: 17,
    nodeId: 'question-planner',
    edgeId: 'e-plan-composer',
    packetLabel: 'next_question = proposed_company_names',
    actionSummary: 'Question Planner selects: "What are your proposed company names?"',
    overlay: {
      nodeId: 'question-planner',
      title: 'Question Planner (Hop 17/20)',
      statusTag: 'SELECTED',
      rows: [],
      decisionSplit: {
        completed: ['company.type = COMPLETE'],
        missing: ['company.proposed_name_1 = MISSING', 'company.proposed_name_2 = MISSING'],
        selectedMessage: '"What are your proposed company names?"',
      },
    },
  },
  {
    hopNo: 18,
    nodeId: 'wa-composer',
    edgeId: 'e-composer-elig',
    packetLabel: 'draft_reply = "What are your proposed..."',
    actionSummary: 'Message Composer builds outbound WhatsApp prompt.',
  },
  {
    hopNo: 19,
    nodeId: 'wa-eligibility',
    edgeId: 'e-elig-wacloud',
    packetLabel: '24h_window = ELIGIBLE',
    actionSummary: 'WhatsApp Eligibility Check verifies active 24h messaging window.',
  },
  {
    hopNo: 20,
    nodeId: 'wa-cloud-api',
    edgeId: 'e-wacloud-cust',
    packetLabel: 'delivered -> Customer',
    actionSummary: 'WhatsApp Cloud API delivers "What are your proposed company names?" back to Customer.',
  },
];

export const CUSTOMER_MESSAGES: CustomerMessageSpec[] = [
  {
    id: 'msg-01',
    msgNo: 'MSG 01',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer enters the Germin8 process',
    text: '"Hi, I want to register a new company with Germin8."',
    fieldUpdated: 'application_id = SPC-2026-00125 · customer_id = CUST-2026-8841',
    nextQuestionSelected: 'Prepare Welcome Template (spice_application_welcome [DRAFT])',
    camera: { x: 0, y: 15, w: 1120, h: 1250 },
    activeNodeIds: ['customer', 'app-creation', 'id-generator', 'pg-database'],
    packets: [
      { edgeId: 'e-cust-app', packetLabel: 'onboarding_start' },
      { edgeId: 'e-app-id', packetLabel: 'mint_id' },
      { edgeId: 'e-id-pg', packetLabel: 'SPC-2026-00125' },
    ],
    overlay: {
      nodeId: 'app-creation',
      title: 'MSG 01 · Application Created',
      statusTag: 'SPC-2026-00125',
      rows: [
        { key: 'Trigger', value: 'Customer enters Germin8 onboarding', tone: 'cyan' },
        { key: 'Generated ID', value: 'SPC-2026-00125', tone: 'green' },
      ],
    },
  },
  {
    id: 'msg-02',
    msgNo: 'MSG 02',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 sends welcome template',
    text: '"Hello Arun, welcome to Germin8! Your Application ID is SPC-2026-00125..."',
    fieldUpdated: 'template = spice_application_welcome [DRAFT]',
    nextQuestionSelected: 'Privacy Policy introduction + Consent Screen link',
    camera: { x: 10, y: 15, w: 2550, h: 480 },
    activeNodeIds: ['id-generator', 'consent-engine', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-id-consent', packetLabel: 'map {{1}}=Arun {{2}}=SPC-2026-00125' },
      { edgeId: 'e-consent-composer', packetLabel: 'spice_application_welcome [DRAFT]' },
      { edgeId: 'e-elig-wacloud', packetLabel: 'template_send' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Welcome Delivered' },
    ],
    overlay: {
      nodeId: 'wa-composer',
      title: 'MSG 02 · Welcome Template [DRAFT]',
      statusTag: 'SENT',
      rows: [
        { key: 'Template', value: 'spice_application_welcome (DRAFT)', tone: 'amber' },
        { key: 'Params', value: '{{1}}=Arun | {{2}}=SPC-2026-00125 | {{3}}=Consent URL', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-03',
    msgNo: 'MSG 03',
    sender: 'CUSTOMER',
    channel: 'Consent Screen',
    title: 'Customer completes privacy consent',
    text: 'Customer clicks "I Agree & Accept" on Privacy Notice v2.4 Consent Screen.',
    fieldUpdated: 'consent_status = ACCEPTED (policy v2.4)',
    nextQuestionSelected: 'Ask company type via WhatsApp',
    camera: { x: 100, y: 180, w: 2500, h: 1080 },
    activeNodeIds: ['customer', 'consent-engine', 'pg-database', 'req-resolver', 'question-planner'],
    packets: [
      { edgeId: 'e-consent-pg', packetLabel: 'consent_status = ACCEPTED' },
      { edgeId: 'e-consent-req', packetLabel: 'gate_unlocked = true' },
      { edgeId: 'e-req-plan', packetLabel: 'missing = [company.type, ...]' },
    ],
    overlay: {
      nodeId: 'consent-engine',
      title: 'MSG 03 · Explicit Consent Stored',
      statusTag: 'ACCEPTED',
      rows: [
        { key: 'Action', value: 'Explicit Consent Screen Accept', tone: 'green' },
        { key: 'DB Table', value: 'INSERT INTO consent_records', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-04',
    msgNo: 'MSG 04',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks company type',
    text: '"Which company structure would you like to incorporate (e.g., Private Limited, OPC, Public Limited)?"',
    fieldUpdated: 'expected_field = company.type',
    nextQuestionSelected: 'Await Customer reply for company.type',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'prompt = company.type' },
      { edgeId: 'e-composer-elig', packetLabel: '24h_session_ok' },
      { edgeId: 'e-elig-wacloud', packetLabel: 'send_question' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Ask Company Type' },
    ],
    overlay: {
      nodeId: 'question-planner',
      title: 'MSG 04 · First Normal Question',
      statusTag: 'WHATSAPP ALLOWED',
      rows: [
        { key: 'Field Policy', value: 'company.type -> non-sensitive -> WhatsApp', tone: 'green' },
        { key: 'State Set', value: 'last_prompted_field = company.type', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-05',
    msgNo: 'MSG 05',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer replies "Private Limited." (Full 20-Hop Trace)',
    text: '"Private Limited."',
    fieldUpdated: 'company.type = PRIVATE_LIMITED (VALIDATED & COMMITTED)',
    nextQuestionSelected: '"What are your proposed company names?"',
    camera: { x: 0, y: 0, w: 2760, h: 1300 },
    activeNodeIds: [
      'customer',
      'wa-cloud-api',
      'incoming-webhook',
      'sig-verify',
      'dedupe',
      'cust-resolver',
      'app-resolver',
      'conv-state',
      'ai-interpret',
      'json-parser',
      'field-registry',
      'field-mapping',
      'data-norm',
      'validation-engine',
      'pg-database',
      'req-resolver',
      'question-planner',
      'wa-composer',
      'wa-eligibility',
    ],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: 'message_text = "Private Limited."' },
      { edgeId: 'e-conv-ai', packetLabel: 'intent = provide_information' },
      { edgeId: 'e-norm-val', packetLabel: 'normalized_value = PRIVATE_LIMITED' },
      { edgeId: 'e-val-pg', packetLabel: 'database_write = COMMITTED' },
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = proposed_company_names' },
    ],
    overlay: {
      nodeId: 'ai-interpret',
      title: 'MSG 05 · 20-Hop Full Processing',
      statusTag: '20 HOPS COMPLETE',
      rows: [
        { key: 'INPUT', value: '"Private Limited."', tone: 'cyan' },
        { key: 'AI OUTPUT', value: 'PRIVATE_LIMITED (0.99)', tone: 'green' },
        { key: 'SQL Commit', value: 'company.type = VALIDATED', tone: 'green' },
        { key: 'Next Selected', value: 'proposed_company_names', tone: 'amber' },
      ],
    },
    hops: MESSAGE_5_20_HOPS,
  },
  {
    id: 'msg-06',
    msgNo: 'MSG 06',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks proposed names',
    text: '"What are your proposed company names? You may share up to 2 preferences."',
    fieldUpdated: 'expected_field = company.proposed_name_1 & 2',
    nextQuestionSelected: 'Await Customer reply with candidate names',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['req-resolver', 'question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-req-plan', packetLabel: 'proposed_name_1 = MISSING' },
      { edgeId: 'e-plan-composer', packetLabel: 'ask_proposed_names' },
      { edgeId: 'e-wacloud-cust', packetLabel: '"What are your proposed company names?"' },
    ],
    overlay: {
      nodeId: 'question-planner',
      title: 'MSG 06 · Prompt Dispatched',
      statusTag: 'AWAITING REPLY',
      rows: [
        { key: 'Completed', value: 'company.type = PRIVATE_LIMITED', tone: 'green' },
        { key: 'Missing', value: 'company.proposed_name_1, 2', tone: 'amber' },
      ],
    },
  },
  {
    id: 'msg-07',
    msgNo: 'MSG 07',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer provides two names',
    text: '"1. Zenith Technologies Private Limited  2. Zenith Digital Solutions Private Limited"',
    fieldUpdated: 'proposed_name_1 & 2 saved + triggers Name Prediction Engine',
    nextQuestionSelected: '"What will be the main business activity of your company?"',
    camera: { x: 140, y: 200, w: 2350, h: 1050 },
    activeNodeIds: ['customer', 'ai-interpret', 'validation-engine', 'np-normalize', 'np-company-db', 'np-matchers', 'np-evidence-risk', 'pg-database', 'req-resolver', 'question-planner'],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: '2 candidate names' },
      { edgeId: 'e-val-npnorm', packetLabel: 'check_name_prediction' },
      { edgeId: 'e-npdb-match', packetLabel: 'DEMO-COMP-001 match' },
      { edgeId: 'e-npreason-pg', packetLabel: 'prediction_saved' },
      { edgeId: 'e-req-plan', packetLabel: 'next = business_activity' },
    ],
    overlay: {
      nodeId: 'np-evidence-risk',
      title: 'MSG 07 · Candidates Stored & Checked',
      statusTag: 'NAME PREDICTION',
      rows: [
        { key: 'Candidate 1', value: 'Zenith Technologies Private Limited', tone: 'cyan' },
        { key: 'Candidate 2', value: 'Zenith Digital Solutions Private Limited', tone: 'cyan' },
        { key: 'DB Check', value: 'Matched DEMO-COMP-001 (0.76) -> Flagged for NIC + TM', tone: 'amber' },
      ],
    },
  },
  {
    id: 'msg-08',
    msgNo: 'MSG 08',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks business activity',
    text: '"Please describe your main business activity so we can verify NIC code context."',
    fieldUpdated: 'expected_field = company.business_activity',
    nextQuestionSelected: 'Await activity description',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = business_activity' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Ask Business Activity' },
    ],
    overlay: {
      nodeId: 'wa-composer',
      title: 'MSG 08 · Business Activity Prompt',
      statusTag: 'SENT',
      rows: [
        { key: 'Purpose', value: 'Needed for SPICe+ Part A NIC 2008 & Name Risk context', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-09',
    msgNo: 'MSG 09',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer gives business activity',
    text: '"Software development, custom web apps and IT consulting services."',
    fieldUpdated: 'business_activity = Software development... · NIC = 62013',
    nextQuestionSelected: '"How many directors will the company have and what are their full names?"',
    camera: { x: 200, y: 210, w: 2350, h: 1020 },
    activeNodeIds: ['customer', 'ai-interpret', 'validation-engine', 'np-activity-nic', 'np-trademark', 'pg-database', 'req-resolver', 'question-planner'],
    packets: [
      { edgeId: 'e-cust-wacloud', packetLabel: '"Software development & IT"' },
      { edgeId: 'e-npmatch-act', packetLabel: 'NIC 62013 mapped' },
      { edgeId: 'e-val-pg', packetLabel: 'activity COMMITTED' },
      { edgeId: 'e-req-plan', packetLabel: 'next = director_info' },
    ],
    overlay: {
      nodeId: 'np-activity-nic',
      title: 'MSG 09 · Activity & NIC Mapped',
      statusTag: 'NIC 62013',
      rows: [
        { key: 'Activity', value: 'Software development & IT consulting', tone: 'cyan' },
        { key: 'Configured NIC', value: '62013 (Computer programming & consultancy)', tone: 'green' },
      ],
    },
  },
  {
    id: 'msg-10',
    msgNo: 'MSG 10',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks director information',
    text: '"How many proposed directors will there be, and what are their full names?"',
    fieldUpdated: 'expected_field = person[0..n].full_name',
    nextQuestionSelected: 'Await director names & count',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = directors_info' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Ask Director Details' },
    ],
    overlay: {
      nodeId: 'question-planner',
      title: 'MSG 10 · Director Roster Prompt',
      statusTag: 'SENT',
      rows: [
        { key: 'Rule', value: 'Private Limited requires minimum 2 directors', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-11',
    msgNo: 'MSG 11',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer gives director names',
    text: '"2 directors: Arun Kumar and Priya Nair."',
    fieldUpdated: 'application_parties: person[0]=Arun Kumar, person[1]=Priya Nair',
    nextQuestionSelected: '"Are both directors also shareholders / subscribers?"',
    camera: { x: 640, y: 210, w: 2050, h: 1050 },
    activeNodeIds: ['customer', 'ai-interpret', 'field-mapping', 'validation-engine', 'pg-database', 'req-resolver', 'question-planner'],
    packets: [
      { edgeId: 'e-conv-ai', packetLabel: '2 directors: Arun, Priya' },
      { edgeId: 'e-val-pg', packetLabel: 'INSERT application_parties x2' },
      { edgeId: 'e-req-plan', packetLabel: 'next = subscriber_status' },
    ],
    overlay: {
      nodeId: 'field-mapping',
      title: 'MSG 11 · Party Records Created',
      statusTag: '2 DIRECTORS',
      rows: [
        { key: 'person[0]', value: 'Arun Kumar (role = DIRECTOR)', tone: 'cyan' },
        { key: 'person[1]', value: 'Priya Nair (role = DIRECTOR)', tone: 'cyan' },
        { key: 'Minimum Check', value: '2 >= 2 (Private Limited Rule PASSED)', tone: 'green' },
      ],
    },
  },
  {
    id: 'msg-12',
    msgNo: 'MSG 12',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks subscriber status',
    text: '"Will both Arun Kumar and Priya Nair also be subscribers (shareholders)?"',
    fieldUpdated: 'expected_field = person[0..1].is_subscriber',
    nextQuestionSelected: 'Await subscriber confirmation',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = subscriber_status' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Ask Subscriber Status' },
    ],
    overlay: {
      nodeId: 'wa-composer',
      title: 'MSG 12 · Subscriber Prompt',
      statusTag: 'SENT',
      rows: [
        { key: 'SPICe+ Target', value: 'Subscriber & Shareholding Table (Part B)', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-13',
    msgNo: 'MSG 13',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer confirms subscriber status',
    text: '"Yes, both are subscribers (50% each)."',
    fieldUpdated: 'person[0..1].role = DIRECTOR_AND_SUBSCRIBER',
    nextQuestionSelected: '"Do either of the directors already hold a DIN?"',
    camera: { x: 640, y: 210, w: 2050, h: 1050 },
    activeNodeIds: ['customer', 'ai-interpret', 'validation-engine', 'pg-database', 'req-resolver', 'question-planner'],
    packets: [
      { edgeId: 'e-conv-ai', packetLabel: 'intent = confirm_subscribers' },
      { edgeId: 'e-val-pg', packetLabel: 'UPDATE application_parties' },
      { edgeId: 'e-req-plan', packetLabel: 'next = din_availability' },
    ],
    overlay: {
      nodeId: 'validation-engine',
      title: 'MSG 13 · Subscribers Validated',
      statusTag: 'COMMITTED',
      rows: [
        { key: 'Normalized', value: 'DIRECTOR_AND_SUBSCRIBER (50% / 50%)', tone: 'green' },
        { key: 'Total Share %', value: '100% -> PASSED', tone: 'green' },
      ],
    },
  },
  {
    id: 'msg-14',
    msgNo: 'MSG 14',
    sender: 'GERMIN8',
    channel: 'WhatsApp',
    title: 'Germin8 asks DIN availability',
    text: '"Do Arun Kumar or Priya Nair already have a Director Identification Number (DIN)?"',
    fieldUpdated: 'expected_field = person[0..1].has_din',
    nextQuestionSelected: 'Await DIN availability',
    camera: { x: 1800, y: 15, w: 950, h: 430 },
    activeNodeIds: ['question-planner', 'wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    packets: [
      { edgeId: 'e-plan-composer', packetLabel: 'next_question = din_availability' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Ask DIN Status' },
    ],
    overlay: {
      nodeId: 'req-resolver',
      title: 'MSG 14 · Conditional DIN Branch',
      statusTag: 'DEPENDENCY CHECK',
      rows: [
        { key: 'Branch Logic', value: 'If has_din=false -> Part B allocates new DIN (max 3)', tone: 'cyan' },
      ],
    },
  },
  {
    id: 'msg-15',
    msgNo: 'MSG 15',
    sender: 'CUSTOMER',
    channel: 'WhatsApp',
    title: 'Customer gives DIN details -> Triggers Secure Upload Link',
    text: '"Neither has a DIN yet — please apply for new DINs."',
    fieldUpdated: 'has_din = false -> Part B New DIN Allocation -> Sensitive Docs Unlocked',
    nextQuestionSelected: 'Secure Form Link sent for PAN, Aadhaar & Residential Proof (NEVER in WhatsApp!)',
    camera: { x: 0, y: 230, w: 2680, h: 1020 },
    activeNodeIds: [
      'customer',
      'ai-interpret',
      'validation-engine',
      'pg-database',
      'req-resolver',
      'question-planner',
      'secure-link-gen',
      'wa-composer',
      'wa-cloud-api',
    ],
    packets: [
      { edgeId: 'e-val-pg', packetLabel: 'has_din = false COMMITTED' },
      { edgeId: 'e-req-plan', packetLabel: 'normal_qna = COMPLETE | sensitive = MISSING' },
      { edgeId: 'e-plan-seclink', packetLabel: 'channel_policy = SECURE_FORM_ONLY' },
      { edgeId: 'e-seclink-composer', packetLabel: 'Send Tokenized Form URL' },
    ],
    overlay: {
      nodeId: 'question-planner',
      title: 'MSG 15 · Channel Switch to Secure Form',
      statusTag: 'PII BLOCKED ON WA',
      rows: [],
      decisionSplit: {
        completed: [
          'company.type = COMPLETE',
          'proposed_names = COMPLETE',
          'business_activity = COMPLETE',
          'directors & subscribers = COMPLETE',
          'din_status = COMPLETE (Apply via Part B)',
        ],
        missing: ['PAN Card = SECURE_FORM_ONLY', 'Aadhaar = SECURE_FORM_ONLY', 'Address Proof = SECURE_FORM_ONLY'],
        selectedMessage: '"Please upload PAN & Aadhaar securely via your single-use Germin8 link."',
      },
    },
  },
];

export const FAILURE_RECOVERY_BRANCHES: FailureRecoveryBranch[] = [
  {
    id: 'A',
    title: 'A. AI Timeout',
    trigger: 'AI Interpretation Engine times out (HTTP 504) while parsing "Private Limited."',
    recoverySummary:
      'AI node turns RED -> emits AI_TIMEOUT audit event -> runs bounded exponential retry -> falls back or assigns CA manual review without losing conversation state.',
    resumeTarget: 'Conversation State resumes cleanly at Validation/Mapping once parsed.',
    camera: { x: 100, y: 240, w: 1200, h: 1290 },
    activeNodeIds: ['conv-state', 'ca-review', 'audit-monitoring'],
    errorNodeIds: ['ai-interpret', 'err-ai-timeout'],
    packets: [
      { edgeId: 'e-conv-ai', packetLabel: 'msg = "Private Limited."', kind: 'api_request' },
      { edgeId: 'e-ai-err', packetLabel: 'AI_TIMEOUT (504)', kind: 'error_path' },
      { edgeId: 'e-errai-ca', packetLabel: 'retry_exhausted -> CA fallback', kind: 'error_path' },
    ],
    overlay: {
      nodeId: 'err-ai-timeout',
      title: 'Branch A · AI Timeout Recovery',
      statusTag: 'RETRY -> FALLBACK',
      rows: [
        { key: '1. Detection', value: 'AI Interpretation timeout > 5000ms', tone: 'red' },
        { key: '2. Retry', value: 'Bounded retry x2 with backoff', tone: 'amber' },
        { key: '3. Resume', value: 'Fallback rule parser or CA review resumes SPC-2026-00125', tone: 'green' },
      ],
    },
  },
  {
    id: 'B',
    title: 'B. Validation Failure',
    trigger: 'Customer sends ambiguous company type ("XYZ Corp") failing allowed-value enum check.',
    recoverySummary:
      'Validation diamond turns RED -> flags invalid field -> Composer generates targeted clarification -> Customer reply re-enters Validation without restarting onboarding.',
    resumeTarget: 'Re-enters Validation Engine on customer clarification.',
    camera: { x: 480, y: 10, w: 2150, h: 1520 },
    activeNodeIds: ['wa-composer', 'wa-cloud-api', 'customer'],
    errorNodeIds: ['validation-engine', 'err-val-fail'],
    packets: [
      { edgeId: 'e-norm-val', packetLabel: 'value = "XYZ Corp"', kind: 'process' },
      { edgeId: 'e-val-err', packetLabel: 'ERR_INVALID_ENUM', kind: 'error_path' },
      { edgeId: 'e-errval-composer', packetLabel: 'clarify: Private Ltd / OPC / Public?', kind: 'error_path' },
    ],
    overlay: {
      nodeId: 'err-val-fail',
      title: 'Branch B · Validation Correction',
      statusTag: 'RE-ASK CUSTOMER',
      rows: [
        { key: 'Failed Check', value: 'Allowed-value check on company.type', tone: 'red' },
        { key: 'Action', value: 'Polite WhatsApp re-ask sent; other fields kept', tone: 'amber' },
        { key: 'Resume', value: 'Customer reply re-runs Validation Engine', tone: 'green' },
      ],
    },
  },
  {
    id: 'C',
    title: 'C. WhatsApp Send Failure',
    trigger: 'WhatsApp Cloud API returns HTTP 503 rate limit or 24h session window expired.',
    recoverySummary:
      'API node turns RED -> captures error code -> verifies delivery receipt & 24h window -> retries or raises Operations Alert in Monitoring.',
    resumeTarget: 'Resumes outbound delivery once template/retry succeeds.',
    camera: { x: 860, y: 10, w: 1850, h: 1520 },
    activeNodeIds: ['wa-composer', 'audit-monitoring'],
    errorNodeIds: ['wa-eligibility', 'err-wa-fail'],
    packets: [
      { edgeId: 'e-composer-elig', packetLabel: 'outbound_msg', kind: 'process' },
      { edgeId: 'e-elig-err', packetLabel: 'WA_API_503', kind: 'error_path' },
      { edgeId: 'e-errwa-audit', packetLabel: 'OPS_ALERT_RAISED', kind: 'error_path' },
    ],
    overlay: {
      nodeId: 'err-wa-fail',
      title: 'Branch C · WhatsApp Delivery Recovery',
      statusTag: 'DELIVERY CHECK',
      rows: [
        { key: 'Detection', value: 'Cloud API 503 / window expired', tone: 'red' },
        { key: 'Action', value: 'Checks status callback -> switches to template or alerts Ops', tone: 'amber' },
      ],
    },
  },
  {
    id: 'D',
    title: 'D. PostgreSQL Rollback',
    trigger: 'Transient connection drop or constraint error during field write.',
    recoverySummary:
      'PostgreSQL cylinder turns RED -> executes ROLLBACK -> checks wamid idempotency key -> executes safe retry or parks in Dead-Letter Queue.',
    resumeTarget: 'Re-attempts clean atomic commit into PostgreSQL.',
    camera: { x: 40, y: 1000, w: 1650, h: 530 },
    activeNodeIds: ['validation-engine', 'audit-monitoring'],
    errorNodeIds: ['pg-database', 'err-pg-rollback'],
    packets: [
      { edgeId: 'e-val-pg', packetLabel: 'write_attempt', kind: 'db_operation' },
      { edgeId: 'e-pg-err', packetLabel: 'TX_ROLLBACK', kind: 'error_path' },
      { edgeId: 'e-errpg-pg', packetLabel: 'idempotent_safe_retry', kind: 'waiting_path' },
    ],
    overlay: {
      nodeId: 'err-pg-rollback',
      title: 'Branch D · PostgreSQL Rollback & Safe Retry',
      statusTag: 'ROLLBACK SAFE',
      rows: [
        { key: 'SQL Action', value: 'ROLLBACK; (zero partial rows)', tone: 'red' },
        { key: 'Idempotency', value: 'Checks wamid key -> safe retry', tone: 'amber' },
      ],
      sqlBlock: 'BEGIN; ... ERROR -> ROLLBACK;\n-- Idempotency check passed -> RETRY TX',
    },
  },
  {
    id: 'E',
    title: 'E. OCR Failure',
    trigger: 'Blurry PAN photo causes OCR confidence below threshold (<0.60).',
    recoverySummary:
      'OCR node turns RED -> encrypted file remains preserved in Document Storage -> retries fallback profile -> escalates cleanly to CA Manual Review / Re-upload.',
    resumeTarget: 'CA inspects preserved Vault doc or triggers replacement link.',
    camera: { x: 420, y: 500, w: 1620, h: 1030 },
    activeNodeIds: ['doc-storage', 'ca-review', 'audit-monitoring'],
    errorNodeIds: ['ocr-engine', 'err-ocr-fail'],
    packets: [
      { edgeId: 'e-storage-ocr', packetLabel: 'vault_doc_stream', kind: 'document_transfer' },
      { edgeId: 'e-ocr-err', packetLabel: 'OCR_BLURRY_IMAGE', kind: 'error_path' },
      { edgeId: 'e-errocr-ca', packetLabel: 'preserve_doc -> CA_REVIEW', kind: 'error_path' },
    ],
    overlay: {
      nodeId: 'err-ocr-fail',
      title: 'Branch E · OCR Failure Handling',
      statusTag: 'DOC PRESERVED',
      rows: [
        { key: 'Vault Guarantee', value: 'Original uploaded file stays encrypted in KMS Vault', tone: 'cyan' },
        { key: 'Fallback', value: '1x retry -> CA manual review or fresh upload link', tone: 'amber' },
      ],
    },
  },
  {
    id: 'F',
    title: 'F. Customer Doesn\'t Reply (WAITING)',
    trigger: 'Customer leaves WhatsApp question unanswered past 24 hours.',
    recoverySummary:
      'Question state enters AMBER WAITING -> checks reminder eligibility -> sends Meta-approved reminder template -> Customer reply resumes at exact pending field.',
    resumeTarget: 'Resumes incoming webhook processing when customer replies.',
    camera: { x: 1750, y: 15, w: 980, h: 1515 },
    activeNodeIds: ['wa-composer', 'wa-eligibility', 'wa-cloud-api', 'customer'],
    errorNodeIds: [],
    waitingNodeIds: ['question-planner', 'wait-reminder'],
    packets: [
      { edgeId: 'e-plan-wait', packetLabel: 'status = WAITING (24h)', kind: 'waiting_path' },
      { edgeId: 'e-wait-composer', packetLabel: 'approved_reminder_template', kind: 'waiting_path' },
      { edgeId: 'e-wacloud-cust', packetLabel: 'Gentle Reminder Sent', kind: 'waiting_path' },
    ],
    overlay: {
      nodeId: 'wait-reminder',
      title: 'Branch F · Amber Waiting & Reminder',
      statusTag: 'WAITING STATE',
      rows: [
        { key: 'State', value: 'AMBER WAITING on company.proposed_name_1', tone: 'amber' },
        { key: 'Eligibility', value: '24h passed -> sends approved utility reminder', tone: 'cyan' },
        { key: 'Resume', value: 'Customer reply continues without losing prior answers', tone: 'green' },
      ],
    },
  },
];
