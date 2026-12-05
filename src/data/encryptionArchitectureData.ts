import type {
  CameraBox,
  FlowSemanticKind,
  NodeOverlaySpec,
  PacketAnimationSpec,
} from './privacyFullSystemData';

export type EncryptionVisualWidgetMode =
  | 'none'
  | 'tls-session-handshake'
  | 'envelope-encryption'
  | 'field-pii-cipher'
  | 'storage-split-vault'
  | 'scoped-decryption-enclave'
  | 'masked-vs-ca-mfa'
  | 'rotation-and-shredding';

export interface EncryptionNode {
  id: string;
  componentNo: number;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  shape:
    | 'actor'
    | 'frontend'
    | 'service'
    | 'api'
    | 'queue'
    | 'database'
    | 'storage'
    | 'ai'
    | 'ocr'
    | 'security'
    | 'decision'
    | 'waiting'
    | 'error';
  category: 'app' | 'api' | 'document' | 'data' | 'human' | 'error' | 'waiting' | 'neutral';
  swimlane: number;
  internalSpec: {
    title: string;
    badge: string;
    lines: string[];
    sqlSnippet?: string;
    jsonSnippet?: string;
  };
}

export interface EncryptionEdge {
  id: string;
  source: string;
  target: string;
  kind: FlowSemanticKind;
  label: string;
  route?: 'direct' | 'bus-top' | 'bus-bottom';
  busOffset?: number;
}

export interface EncryptionAnimationStep {
  stepNo: string;
  phaseTag: string;
  shortTitle: string;
  title: string;
  simpleExplanation: string;
  technicalExplanation: string;
  camera: CameraBox;
  activeNodeIds: string[];
  focusedNodeId: string;
  waitingNodeIds?: string[];
  errorNodeIds?: string[];
  pulsingDbIds?: string[];
  packets: PacketAnimationSpec[];
  overlay: NodeOverlaySpec | null;
  visualWidget: EncryptionVisualWidgetMode;
  visualStageSubState?: string;
  durationMs: number;
}

export interface EncryptionFailureBranch {
  id: string;
  code: string;
  category: string;
  title: string;
  trigger: string;
  isolationRule: string;
  recoveryBehavior: string;
  resumeTarget: string;
  camera: CameraBox;
  activeNodeIds: string[];
  errorNodeIds: string[];
  waitingNodeIds?: string[];
  packets: PacketAnimationSpec[];
  overlay: NodeOverlaySpec;
  visualWidget: EncryptionVisualWidgetMode;
  visualStageSubState?: string;
}

export const ENCRYPTION_CANVAS_BOUNDS = {
  width: 2480,
  height: 1120,
};

export const ENCRYPTION_SWIMLANES = [
  { id: 1, title: 'LANE 1 · CLIENT TRANSPORT & ZERO-PLAINTEXT SESSION AUTH', y: 20, h: 165, accent: '#3B82F6' },
  { id: 2, title: 'LANE 2 · 2-TIER ENVELOPE ENCRYPTION (HSM KMS + CSPRNG DEK + AES-256-GCM)', y: 205, h: 225, accent: '#06B6D4' },
  { id: 3, title: 'LANE 3 · ZERO-PLAINTEXT STORAGE & IMMUTABLE CRYPTOGRAPHIC AUDIT', y: 450, h: 175, accent: '#10B981' },
  { id: 4, title: 'LANE 4 · SCOPED DECRYPTION POLICY & EPHEMERAL OCR/AI MEMORY ENCLAVE', y: 645, h: 215, accent: '#A855F7' },
  { id: 5, title: 'LANE 5 · MASKED PREVIEW, MFA CA JIT ACCESS, KEY ROTATION & CRYPTO-SHREDDING', y: 880, h: 205, accent: '#F59E0B' },
];

export const ENCRYPTION_NODES: EncryptionNode[] = [
  // LANE 1
  {
    id: 'enc-client-browser',
    componentNo: 1,
    label: 'Client Browser',
    sublabel: 'Arun Kumar · File + Form Input',
    x: 60,
    y: 62,
    w: 220,
    h: 84,
    shape: 'actor',
    category: 'human',
    swimlane: 1,
    internalSpec: {
      title: 'Client Browser (HTTPS Session)',
      badge: 'TLS 1.3 CLIENT',
      lines: [
        'Uploads pan_document_demo.pdf + aadhaar_demo.pdf',
        'Submits sensitive fields over TLS 1.3 pinned cipher',
        'Uses opaque session token; never receives raw keys',
      ],
    },
  },
  {
    id: 'enc-tls-edge',
    componentNo: 2,
    label: 'TLS 1.3 Edge Termination',
    sublabel: 'ECDHE + AES-256-GCM In-Transit',
    x: 380,
    y: 62,
    w: 230,
    h: 84,
    shape: 'security',
    category: 'document',
    swimlane: 1,
    internalSpec: {
      title: 'TLS 1.3 Edge Proxy',
      badge: 'IN-TRANSIT CIPHER',
      lines: [
        'Negotiates TLS_AES_256_GCM_SHA384 (Perfect Forward Secrecy)',
        'Strips plaintext HTTP; enforces HSTS + CSP',
        'Forwards to internal mesh over strict mTLS',
      ],
    },
  },
  {
    id: 'enc-api-gateway',
    componentNo: 3,
    label: 'API Gateway (mTLS)',
    sublabel: 'Rate Guard · Trace Context',
    x: 710,
    y: 62,
    w: 220,
    h: 84,
    shape: 'api',
    category: 'api',
    swimlane: 1,
    internalSpec: {
      title: 'API Gateway & mTLS Mesh',
      badge: 'ZERO-TRUST MESH',
      lines: [
        'Mints correlation trace_id for audit ledger',
        'Validates client certificate inside service mesh',
        'Enforces strict payload size limits before parsing',
      ],
    },
  },
  {
    id: 'enc-session-verifier',
    componentNo: 4,
    label: 'SHA-256 Token Verifier',
    sublabel: 'Opaque Token -> Hash Lookup',
    x: 1030,
    y: 62,
    w: 230,
    h: 84,
    shape: 'security',
    category: 'api',
    swimlane: 1,
    internalSpec: {
      title: 'Session Token Verifier',
      badge: 'HASHED TOKEN',
      lines: [
        'Computes sha256(opaque_bearer_token) in constant time',
        'Checks TTL expiry, revocation flag & CUST-88412 scope',
        'Rejects raw DB IDs or tampered session tokens',
      ],
    },
  },
  {
    id: 'enc-authz-policy',
    componentNo: 5,
    label: 'App AuthZ Policy Engine',
    sublabel: 'SPC-2026-00125 Ownership Check',
    x: 1360,
    y: 62,
    w: 230,
    h: 84,
    shape: 'decision',
    category: 'app',
    swimlane: 1,
    internalSpec: {
      title: 'Authorization Policy Gate',
      badge: 'ABAC OWNERSHIP',
      lines: [
        'Verifies CUST-88412 owns SPC-2026-00125',
        'Binds encryption AAD context to tenant + application',
        'Blocks cross-customer key or document access',
      ],
    },
  },
  {
    id: 'enc-av-gate',
    componentNo: 6,
    label: 'Ephemeral AV & MIME Gate',
    sublabel: 'RAM-Only Magic-Byte Scan',
    x: 1700,
    y: 62,
    w: 235,
    h: 84,
    shape: 'security',
    category: 'document',
    swimlane: 1,
    internalSpec: {
      title: 'Ephemeral AV & Signature Gate',
      badge: 'RAM BUFFER ONLY',
      lines: [
        'Inspects PDF/JPEG magic bytes + ClamAV signature in RAM',
        'Never writes unencrypted upload bytes to temp disk',
        'Rejects polyglot or infected files before encryption',
      ],
    },
  },

  // LANE 2: 2-TIER ENVELOPE ENCRYPTION
  {
    id: 'enc-envelope-orch',
    componentNo: 7,
    label: 'Envelope Encryption Service',
    sublabel: '2-Tier DEK + KEK Orchestrator',
    x: 1700,
    y: 268,
    w: 235,
    h: 88,
    shape: 'service',
    category: 'app',
    swimlane: 2,
    internalSpec: {
      title: 'Envelope Encryption Orchestrator',
      badge: '2-TIER ENVELOPE',
      lines: [
        'Requests fresh per-document 256-bit DEK from KMS',
        'Zeroes local plaintext buffers right after AEAD seal',
        'Splits ciphertext (Object Vault) from wrapped DEK (PG)',
      ],
    },
  },
  {
    id: 'enc-cloud-kms',
    componentNo: 8,
    label: 'Cloud KMS (HSM Root KEK)',
    sublabel: 'FIPS 140-3 · kek-spice-v4',
    x: 1360,
    y: 222,
    w: 235,
    h: 84,
    shape: 'security',
    category: 'document',
    swimlane: 2,
    internalSpec: {
      title: 'Cloud KMS HSM (Root Key Encryption Key)',
      badge: 'HSM HARDWARE',
      lines: [
        'Root KEK (kms://in-south/spice-kek-v4) never leaves HSM',
        'Generates 256-bit plaintext DEK + KMS-wrapped encrypted_dek',
        'Binds IAM & EncryptionContext (app_id + doc_id + purpose)',
      ],
      jsonSnippet: `{
  "KeyId": "kms://in-south/spice-kek-v4",
  "EncryptionContext": {
    "application_id": "SPC-2026-00125",
    "document_id": "DOC-DEMO-001"
  }
}`,
    },
  },
  {
    id: 'enc-csprng-nonce',
    componentNo: 9,
    label: 'CSPRNG DEK & IV Generator',
    sublabel: '256-bit DEK · 96-bit Unique IV',
    x: 1360,
    y: 326,
    w: 235,
    h: 80,
    shape: 'service',
    category: 'document',
    swimlane: 2,
    internalSpec: {
      title: 'CSPRNG Nonce & Key Context',
      badge: '96-BIT IV',
      lines: [
        'Fresh hardware-backed CSPRNG 12-byte (96-bit) IV per file',
        'Guarantees zero IV/nonce reuse under same DEK',
        'Constructs canonical AAD string before GCM seal',
      ],
    },
  },
  {
    id: 'enc-aes-gcm-doc',
    componentNo: 10,
    label: 'AES-256-GCM Doc Cipher',
    sublabel: 'Ciphertext + AAD + 128-bit Tag',
    x: 1010,
    y: 268,
    w: 240,
    h: 88,
    shape: 'security',
    category: 'document',
    swimlane: 2,
    internalSpec: {
      title: 'AES-256-GCM Authenticated Document Cipher',
      badge: 'AEAD SEAL',
      lines: [
        'Encrypts PDF/image stream using per-doc 256-bit DEK + 96-bit IV',
        'Authenticates AAD: "SPC-2026-00125|DOC-DEMO-001|PAN|v4"',
        'Outputs ciphertext + 16-byte GMAC Auth Tag (detects 1-bit tamper)',
      ],
    },
  },
  {
    id: 'enc-field-cipher',
    componentNo: 11,
    label: 'Field-Level PII Cipher',
    sublabel: 'AEAD + HMAC Blind Index',
    x: 660,
    y: 268,
    w: 235,
    h: 88,
    shape: 'security',
    category: 'api',
    swimlane: 2,
    internalSpec: {
      title: 'Structured Data Field-Level Cipher',
      badge: 'JSON/COL ENCRYPT',
      lines: [
        'Encrypts person.pan_number & person.aadhaar_number individually',
        'Computes HMAC-SHA256 blind index for duplicate/exact lookup',
        'Prevents DB admins from reading raw PII via SQL SELECT',
      ],
    },
  },
  {
    id: 'enc-pii-masker',
    componentNo: 12,
    label: 'PII Masking & Redaction',
    sublabel: 'XXXXX1234X · Log Scrubber',
    x: 320,
    y: 268,
    w: 235,
    h: 88,
    shape: 'service',
    category: 'data',
    swimlane: 2,
    internalSpec: {
      title: 'PII Masking & Redaction Projection',
      badge: 'ZERO-LEAK UI',
      lines: [
        'Projects safe display string: XXXXX1234X / XXXX XXXX 1234',
        'Scrubs regex PII from stdout logs, traces & webhooks',
        'Raw values wiped immediately after masked derivation',
      ],
    },
  },

  // LANE 3: ZERO-PLAINTEXT STORAGE
  {
    id: 'enc-object-vault',
    componentNo: 13,
    label: 'Encrypted Object Vault',
    sublabel: 'Ciphertext + IV + GCM Tag',
    x: 1010,
    y: 492,
    w: 240,
    h: 88,
    shape: 'storage',
    category: 'document',
    swimlane: 3,
    internalSpec: {
      title: 'Encrypted Object Storage Bucket',
      badge: 'CIPHERTEXT BLOB',
      lines: [
        'Stores s3://vault/SPC-2026-00125/doc_001.enc (no plaintext)',
        'Header packs key_version, 96-bit IV, and 128-bit Auth Tag',
        'WORM retention + private VPC endpoint only',
      ],
    },
  },
  {
    id: 'enc-postgres-db',
    componentNo: 14,
    label: 'PostgreSQL (Zero-Plaintext)',
    sublabel: 'Wrapped DEK + CipherCols + Mask',
    x: 660,
    y: 492,
    w: 240,
    h: 88,
    shape: 'database',
    category: 'data',
    swimlane: 3,
    internalSpec: {
      title: 'PostgreSQL Encrypted Vault Metadata',
      badge: 'WRAPPED DEK ONLY',
      lines: [
        'Stores encrypted_dek (wrapped by HSM KEK), aad_context & storage_ref',
        'Stores encrypted_pan_b64, hmac_blind_index, masked_pan',
        'Never stores plaintext DEK or raw document bytes',
      ],
      sqlSnippet: `INSERT INTO encrypted_documents (
  document_id, application_id, kek_version,
  encrypted_dek, iv_hex, auth_tag_hex, storage_ref
) VALUES ('DOC-DEMO-001','SPC-2026-00125','kek-v4', $1, $2, $3, $4);`,
    },
  },
  {
    id: 'enc-audit-ledger',
    componentNo: 15,
    label: 'Cryptographic Audit Ledger',
    sublabel: 'Hash-Chained Crypto Events',
    x: 320,
    y: 492,
    w: 235,
    h: 88,
    shape: 'database',
    category: 'data',
    swimlane: 3,
    internalSpec: {
      title: 'Immutable Cryptographic Audit Log',
      badge: 'HASH-CHAINED',
      lines: [
        'Logs ENCRYPT, KMS_UNWRAP, DECRYPT_OCR, CA_JIT_VIEW, ROTATE',
        'Links prev_event_hash -> sha256(event) for tamper detection',
        'Contains trace_id & actor_id; strictly zero raw PAN/Aadhaar',
      ],
    },
  },

  // LANE 4: SCOPED DECRYPTION & EPHEMERAL ENCLAVE
  {
    id: 'enc-decrypt-policy',
    componentNo: 16,
    label: 'Scoped Decryption Gate',
    sublabel: 'Role + Purpose + TTL Check',
    x: 320,
    y: 705,
    w: 235,
    h: 88,
    shape: 'decision',
    category: 'api',
    swimlane: 4,
    internalSpec: {
      title: 'Decryption Policy & Purpose Gate',
      badge: 'LEAST PRIVILEGE',
      lines: [
        'Validates caller role: OCR_ENCLAVE or MFA_CA_REVIEWER',
        'Requires signed purpose claim & matches AAD app_id',
        'Denies bulk export or unauthorized service decryption',
      ],
    },
  },
  {
    id: 'enc-ram-vault-proxy',
    componentNo: 17,
    label: 'Short-Lived RAM Key Proxy',
    sublabel: 'KMS Unwrap -> Volatile RAM Only',
    x: 660,
    y: 705,
    w: 240,
    h: 88,
    shape: 'security',
    category: 'api',
    swimlane: 4,
    internalSpec: {
      title: 'Short-Lived RAM Unwrap Proxy',
      badge: 'VOLATILE DEK',
      lines: [
        'Calls KMS Decrypt(encrypted_dek, EncryptionContext)',
        'KMS validates context matches wrap time before unwrapping',
        'Plaintext DEK lives strictly in non-swappable RAM (<400ms)',
      ],
    },
  },
  {
    id: 'enc-aes-gcm-decrypt',
    componentNo: 18,
    label: 'AES-256-GCM Auth Verifier',
    sublabel: 'Tag Verify + Decrypt Stream',
    x: 1010,
    y: 705,
    w: 240,
    h: 88,
    shape: 'security',
    category: 'document',
    swimlane: 4,
    internalSpec: {
      title: 'AEAD Integrity Verifier & Decryptor',
      badge: 'TAG VERIFIED',
      lines: [
        'Fetches ciphertext blob from Encrypted Object Vault',
        'Verifies AAD + 128-bit GCM Auth Tag BEFORE releasing plaintext',
        'Aborts instantly if a single ciphertext bit or AAD was altered',
      ],
    },
  },
  {
    id: 'enc-ocr-enclave',
    componentNo: 19,
    label: 'Ephemeral OCR & AI Enclave',
    sublabel: 'Isolated Sandbox · Zero Disk',
    x: 1360,
    y: 705,
    w: 240,
    h: 88,
    shape: 'ocr',
    category: 'document',
    swimlane: 4,
    internalSpec: {
      title: 'Zero-Persistence OCR & AI Enclave',
      badge: 'ISOLATED RAM',
      lines: [
        'Runs OCR + grounded AI extraction inside air-gapped enclave',
        'Extracts name + redacted ID -> sends via field cipher to PG',
        'No temp files, no outbound internet, no prompt logging',
      ],
    },
  },
  {
    id: 'enc-memory-scrub',
    componentNo: 20,
    label: 'Zero-Knowledge Memory Scrub',
    sublabel: 'crypto.zeroFill(DEK + Plaintext)',
    x: 1700,
    y: 705,
    w: 235,
    h: 88,
    shape: 'security',
    category: 'data',
    swimlane: 4,
    internalSpec: {
      title: 'Deterministic Memory Wipe (Zeroize)',
      badge: '<400ms LIFETIME',
      lines: [
        'Overwrites plaintext PDF/image buffer with zeros immediately',
        'Wipes unwrapped DEK buffer from heap/stack memory',
        'Emits ENCLAVE_ZEROIZED confirmation to Audit Ledger',
      ],
    },
  },

  // LANE 5: HUMAN ACCESS, ROTATION & CRYPTO-SHREDDING
  {
    id: 'enc-masked-preview',
    componentNo: 21,
    label: 'Masked Customer Preview',
    sublabel: 'Displays XXXXX1234X (No Decrypt)',
    x: 320,
    y: 938,
    w: 235,
    h: 84,
    shape: 'frontend',
    category: 'human',
    swimlane: 5,
    internalSpec: {
      title: 'Zero-Decrypt Masked Customer View',
      badge: 'MASKED ONLY',
      lines: [
        'Reads masked_pan & masked_aadhaar directly from PG',
        'Customer verifies extracted text without decrypting raw vault file',
        'Drastically shrinks decryption attack surface',
      ],
    },
  },
  {
    id: 'enc-ca-mfa-workbench',
    componentNo: 22,
    label: 'MFA-Gated CA JIT Workbench',
    sublabel: '120s Watermarked Decrypt Stream',
    x: 660,
    y: 938,
    w: 245,
    h: 84,
    shape: 'waiting',
    category: 'human',
    swimlane: 5,
    internalSpec: {
      title: 'MFA-Gated CA Just-In-Time Decrypt',
      badge: 'MFA + 120s JIT',
      lines: [
        'CA completes WebAuthn/TOTP MFA + logs review ticket reason',
        'Receives 120s time-boxed, dynamically watermarked stream',
        'Downloads disabled; every view seals an audit record',
      ],
    },
  },
  {
    id: 'enc-key-rotation',
    componentNo: 23,
    label: 'Envelope Key Rotation Job',
    sublabel: 'Re-Wrap DEK kek-v3 -> kek-v4',
    x: 1360,
    y: 938,
    w: 240,
    h: 84,
    shape: 'queue',
    category: 'api',
    swimlane: 5,
    internalSpec: {
      title: 'Zero-Downtime Key Rotation Worker',
      badge: 'KEK v3 -> v4',
      lines: [
        'KMS ReEncrypt unwraps/re-wraps tiny 256-bit DEK under new KEK',
        'Zero re-encryption of multi-MB Object Storage files required',
        'Atomic PG update: kek_version = "kek-v4"',
      ],
    },
  },
  {
    id: 'enc-crypto-shred',
    componentNo: 24,
    label: 'Crypto-Shredding Erasure',
    sublabel: 'Destroy DEK -> Unrecoverable',
    x: 1700,
    y: 938,
    w: 235,
    h: 84,
    shape: 'error',
    category: 'error',
    swimlane: 5,
    internalSpec: {
      title: 'Crypto-Shredding Data Erasure',
      badge: 'DPDP ERASURE',
      lines: [
        'Purges encrypted_dek & revokes KMS key grant for application',
        'Remaining Object Storage ciphertext becomes random noise forever',
        'Provides verifiable cryptographic proof of erasure',
      ],
    },
  },
];

export const ENCRYPTION_EDGES: EncryptionEdge[] = [
  { id: 'ee-browser-tls', source: 'enc-client-browser', target: 'enc-tls-edge', kind: 'document_transfer', label: 'TLS 1.3 Upload + Form' },
  { id: 'ee-tls-gw', source: 'enc-tls-edge', target: 'enc-api-gateway', kind: 'api_request', label: 'mTLS Forward' },
  { id: 'ee-gw-token', source: 'enc-api-gateway', target: 'enc-session-verifier', kind: 'api_request', label: 'Verify Bearer Token' },
  { id: 'ee-token-authz', source: 'enc-session-verifier', target: 'enc-authz-policy', kind: 'api_request', label: 'CUST-88412 Verified' },
  { id: 'ee-authz-av', source: 'enc-authz-policy', target: 'enc-av-gate', kind: 'document_transfer', label: 'AuthZ OK -> RAM Scan' },
  { id: 'ee-av-orch', source: 'enc-av-gate', target: 'enc-envelope-orch', kind: 'document_transfer', label: 'Clean Plaintext Buffer' },
  { id: 'ee-orch-kms', source: 'enc-envelope-orch', target: 'enc-cloud-kms', kind: 'api_request', label: 'GenerateDataKey(AAD)' },
  { id: 'ee-kms-csprng', source: 'enc-cloud-kms', target: 'enc-csprng-nonce', kind: 'process', label: 'DEK + Wrapped DEK' },
  { id: 'ee-csprng-aes', source: 'enc-csprng-nonce', target: 'enc-aes-gcm-doc', kind: 'document_transfer', label: 'DEK + 96b IV + AAD' },
  { id: 'ee-orch-aes', source: 'enc-envelope-orch', target: 'enc-aes-gcm-doc', kind: 'document_transfer', label: 'Doc Byte Stream' },
  { id: 'ee-aes-vault', source: 'enc-aes-gcm-doc', target: 'enc-object-vault', kind: 'document_transfer', label: 'Ciphertext + Tag' },
  { id: 'ee-aes-field', source: 'enc-aes-gcm-doc', target: 'enc-field-cipher', kind: 'api_request', label: 'Wrapped DEK + Meta' },
  { id: 'ee-orch-field', source: 'enc-envelope-orch', target: 'enc-field-cipher', kind: 'api_request', label: 'Sensitive PII Fields', route: 'bus-top', busOffset: -36 },
  { id: 'ee-field-mask', source: 'enc-field-cipher', target: 'enc-pii-masker', kind: 'process', label: 'Project Masked View' },
  { id: 'ee-field-pg', source: 'enc-field-cipher', target: 'enc-postgres-db', kind: 'db_operation', label: 'Wrapped DEK + BlindIdx' },
  { id: 'ee-mask-audit', source: 'enc-pii-masker', target: 'enc-audit-ledger', kind: 'db_operation', label: 'Redact & Seal Audit' },
  { id: 'ee-pg-audit', source: 'enc-postgres-db', target: 'enc-audit-ledger', kind: 'db_operation', label: 'Hash-Chain Log' },

  // Decryption & Isolated Processing
  { id: 'ee-pg-policy', source: 'enc-postgres-db', target: 'enc-decrypt-policy', kind: 'api_request', label: 'Load Wrapped DEK Ref' },
  { id: 'ee-policy-ram', source: 'enc-decrypt-policy', target: 'enc-ram-vault-proxy', kind: 'api_request', label: 'OCR Scope Approved' },
  { id: 'ee-ram-kms', source: 'enc-ram-vault-proxy', target: 'enc-cloud-kms', kind: 'api_request', label: 'KMS Unwrap(Context)', route: 'bus-top', busOffset: -54 },
  { id: 'ee-ram-decrypt', source: 'enc-ram-vault-proxy', target: 'enc-aes-gcm-decrypt', kind: 'document_transfer', label: 'Volatile DEK in RAM' },
  { id: 'ee-vault-decrypt', source: 'enc-object-vault', target: 'enc-aes-gcm-decrypt', kind: 'document_transfer', label: 'Fetch Ciphertext Blob' },
  { id: 'ee-decrypt-enclave', source: 'enc-aes-gcm-decrypt', target: 'enc-ocr-enclave', kind: 'document_transfer', label: 'Tag OK -> RAM Stream' },
  { id: 'ee-enclave-scrub', source: 'enc-ocr-enclave', target: 'enc-memory-scrub', kind: 'success_path', label: 'OCR Done -> ZeroFill()' },
  { id: 'ee-enclave-field', source: 'enc-ocr-enclave', target: 'enc-field-cipher', kind: 'api_request', label: 'Re-Encrypt Extracted PII', route: 'bus-bottom', busOffset: 42 },

  // Human Access, Rotation & Shredding
  { id: 'ee-pg-masked', source: 'enc-postgres-db', target: 'enc-masked-preview', kind: 'human_action', label: 'Masked Only (No Decrypt)' },
  { id: 'ee-policy-ca', source: 'enc-decrypt-policy', target: 'enc-ca-mfa-workbench', kind: 'waiting_path', label: 'MFA + 120s JIT Stream' },
  { id: 'ee-kms-rotate', source: 'enc-cloud-kms', target: 'enc-key-rotation', kind: 'webhook_event', label: 'ReEncrypt DEK v3->v4', route: 'bus-bottom', busOffset: 54 },
  { id: 'ee-rotate-pg', source: 'enc-key-rotation', target: 'enc-postgres-db', kind: 'db_operation', label: 'Update kek_version=v4' },
  { id: 'ee-shred-pg', source: 'enc-crypto-shred', target: 'enc-postgres-db', kind: 'error_path', label: 'Purge Wrapped DEKs' },
  { id: 'ee-shred-audit', source: 'enc-crypto-shred', target: 'enc-audit-ledger', kind: 'error_path', label: 'Erasure Certificate' },
];

export const ENCRYPTION_22_STEPS: EncryptionAnimationStep[] = [
  {
    stepNo: '01',
    phaseTag: 'PHASE 1 · TRANSPORT',
    shortTitle: '01. Client Upload TLS 1.3',
    title: 'Client Browser Establishes TLS 1.3 Channel',
    simpleExplanation: 'Arun selects his PAN document and submits form fields over an encrypted TLS 1.3 connection.',
    technicalExplanation: 'Browser negotiates TLS_AES_256_GCM_SHA384 with ECDHE forward secrecy; plaintext never crosses public networks.',
    camera: { x: 0, y: 0, w: 960, h: 460 },
    activeNodeIds: ['enc-client-browser', 'enc-tls-edge'],
    focusedNodeId: 'enc-tls-edge',
    packets: [{ edgeId: 'ee-browser-tls', packetLabel: 'TLS 1.3: pan_demo.pdf + fields' }],
    overlay: {
      nodeId: 'enc-tls-edge',
      title: 'TLS 1.3 Transport Handshake',
      statusTag: 'IN-TRANSIT SEALED',
      rows: [
        { key: 'Cipher Suite', value: 'TLS_AES_256_GCM_SHA384', tone: 'green' },
        { key: 'Key Exchange', value: 'X25519 + ECDHE (Forward Secrecy)', tone: 'cyan' },
        { key: 'Payload', value: 'pan_document_demo.pdf + SPC-2026-00125', tone: 'slate' },
      ],
    },
    visualWidget: 'tls-session-handshake',
    visualStageSubState: 'tls',
    durationMs: 3600,
  },
  {
    stepNo: '02',
    phaseTag: 'PHASE 1 · TRANSPORT',
    shortTitle: '02. mTLS & SHA-256 Token Check',
    title: 'API Gateway Verifies Opaque Token Hash',
    simpleExplanation: 'The gateway forwards the request inside the private mesh and verifies the hashed session token.',
    technicalExplanation: 'Session Verifier computes sha256(token) in constant time; raw tokens and internal database IDs are never trusted.',
    camera: { x: 480, y: 0, w: 1050, h: 460 },
    activeNodeIds: ['enc-tls-edge', 'enc-api-gateway', 'enc-session-verifier'],
    focusedNodeId: 'enc-session-verifier',
    packets: [
      { edgeId: 'ee-tls-gw', packetLabel: 'mTLS Internal Hop' },
      { edgeId: 'ee-gw-token', packetLabel: 'sha256(DEMO_TOKEN)' },
    ],
    overlay: {
      nodeId: 'enc-session-verifier',
      title: 'Zero-Plaintext Token Lookup',
      statusTag: 'SHA-256 MATCHED',
      rows: [
        { key: 'URL Token', value: 'Opaque 256-bit random string', tone: 'cyan' },
        { key: 'DB Lookup', value: 'sha256(token) -> FORM-DEMO-001', tone: 'green' },
        { key: 'Raw PII in URL', value: '0 bytes (Strictly Forbidden)', tone: 'green' },
      ],
    },
    visualWidget: 'tls-session-handshake',
    visualStageSubState: 'token',
    durationMs: 4200,
  },
  {
    stepNo: '03',
    phaseTag: 'PHASE 1 · TRANSPORT',
    shortTitle: '03. AuthZ & RAM-Only AV Gate',
    title: 'Ownership Verified & Malware Scanned in RAM',
    simpleExplanation: 'Backend confirms Arun owns SPC-2026-00125 and scans the file inside temporary memory without writing to disk.',
    technicalExplanation: 'AuthZ checks CUST-88412 ownership; Ephemeral Gate validates PDF magic bytes & malware signatures strictly in RAM.',
    camera: { x: 1120, y: 0, w: 1060, h: 480 },
    activeNodeIds: ['enc-session-verifier', 'enc-authz-policy', 'enc-av-gate'],
    focusedNodeId: 'enc-av-gate',
    packets: [
      { edgeId: 'ee-token-authz', packetLabel: 'Verify CUST-88412 == Owner' },
      { edgeId: 'ee-authz-av', packetLabel: 'RAM Magic-Byte + AV Check' },
    ],
    overlay: {
      nodeId: 'enc-av-gate',
      title: 'Ephemeral In-Memory Security Gate',
      statusTag: 'CLEAN BUFFER',
      rows: [
        { key: 'Customer Scope', value: 'CUST-88412 -> SPC-2026-00125', tone: 'green' },
        { key: 'File Signature', value: '%PDF-1.7 Validated (No Polyglot)', tone: 'cyan' },
        { key: 'Disk Writes', value: '0 (Plaintext stays in RAM)', tone: 'green' },
      ],
    },
    visualWidget: 'tls-session-handshake',
    visualStageSubState: 'av',
    durationMs: 4200,
  },
  {
    stepNo: '04',
    phaseTag: 'PHASE 2 · ENVELOPE ENCRYPT',
    shortTitle: '04. KMS Mint Per-Doc DEK',
    title: 'Cloud KMS Mints Unique 256-Bit DEK & Wrapped Copy',
    simpleExplanation: 'Instead of encrypting all customer files with one master key, KMS generates a unique key just for this document.',
    technicalExplanation: 'Envelope Service calls KMS GenerateDataKey(kek-spice-v4, EncryptionContext). HSM returns plaintext DEK + wrapped encrypted_dek.',
    camera: { x: 1180, y: 120, w: 980, h: 460 },
    activeNodeIds: ['enc-av-gate', 'enc-envelope-orch', 'enc-cloud-kms'],
    focusedNodeId: 'enc-cloud-kms',
    packets: [
      { edgeId: 'ee-av-orch', packetLabel: 'Hand Off Clean Buffer' },
      { edgeId: 'ee-orch-kms', packetLabel: 'GenerateDataKey(SPC-2026-00125)' },
    ],
    overlay: {
      nodeId: 'enc-cloud-kms',
      title: 'HSM Root KEK -> Per-Document DEK',
      statusTag: 'HSM WRAPPED',
      rows: [
        { key: 'Root KEK', value: 'kms://in-south/spice-kek-v4 (Leaves HSM: Never)', tone: 'green' },
        { key: 'Doc DEK', value: 'Fresh 256-bit AES key (DOC-DEMO-001)', tone: 'cyan' },
        { key: 'AAD Context', value: 'app=SPC-2026-00125, doc=DOC-DEMO-001', tone: 'amber' },
      ],
    },
    visualWidget: 'envelope-encryption',
    visualStageSubState: 'dek-mint',
    durationMs: 4600,
  },
  {
    stepNo: '05',
    phaseTag: 'PHASE 2 · ENVELOPE ENCRYPT',
    shortTitle: '05. Unique 96-bit IV & AES-256-GCM',
    title: 'AES-256-GCM Seals File with 96-Bit IV & AAD',
    simpleExplanation: 'A random 96-bit nonce and authenticated context tag lock the file so even a single flipped bit cannot go undetected.',
    technicalExplanation: 'CSPRNG supplies a unique 12-byte IV. AES-256-GCM encrypts the PDF stream and outputs ciphertext + 128-bit GMAC Auth Tag.',
    camera: { x: 920, y: 180, w: 980, h: 440 },
    activeNodeIds: ['enc-cloud-kms', 'enc-csprng-nonce', 'enc-envelope-orch', 'enc-aes-gcm-doc'],
    focusedNodeId: 'enc-aes-gcm-doc',
    packets: [
      { edgeId: 'ee-kms-csprng', packetLabel: 'DEK_doc_001 + Wrap' },
      { edgeId: 'ee-csprng-aes', packetLabel: '96-bit IV + AAD Context' },
      { edgeId: 'ee-orch-aes', packetLabel: 'Plaintext Byte Stream' },
    ],
    overlay: {
      nodeId: 'enc-aes-gcm-doc',
      title: 'AES-256-GCM Authenticated Encryption',
      statusTag: 'AEAD SEALED',
      rows: [
        { key: 'Algorithm', value: 'AES-256-GCM (NIST SP 800-38D)', tone: 'green' },
        { key: 'Nonce / IV', value: '0x9f4a...c201 (96-bit CSPRNG)', tone: 'cyan' },
        { key: 'Auth Tag', value: '128-bit GMAC Tag appended', tone: 'green' },
      ],
    },
    visualWidget: 'envelope-encryption',
    visualStageSubState: 'gcm-seal',
    durationMs: 4800,
  },
  {
    stepNo: '06',
    phaseTag: 'PHASE 2 · ENVELOPE ENCRYPT',
    shortTitle: '06. Ciphertext -> Encrypted Vault',
    title: 'Encrypted Blob Saved to Object Vault (Zero Plaintext)',
    simpleExplanation: 'Only unreadable ciphertext, IV, and integrity tag are saved into Object Storage; original document bytes are cleared from RAM.',
    technicalExplanation: 'AES-GCM writes s3://vault/SPC-2026-00125/doc_001.enc. Plaintext buffer and plaintext DEK are scrubbed immediately.',
    camera: { x: 840, y: 260, w: 940, h: 480 },
    activeNodeIds: ['enc-aes-gcm-doc', 'enc-object-vault'],
    focusedNodeId: 'enc-object-vault',
    pulsingDbIds: ['enc-object-vault'],
    packets: [{ edgeId: 'ee-aes-vault', packetLabel: 'doc_001.enc + IV + 128b Tag' }],
    overlay: {
      nodeId: 'enc-object-vault',
      title: 'Encrypted Object Storage Commit',
      statusTag: 'CIPHERTEXT SAVED',
      rows: [
        { key: 'Storage URI', value: 's3://vault/SPC-2026-00125/doc_001.enc', tone: 'cyan' },
        { key: 'At-Rest State', value: 'Double-encrypted (App AEAD + SSE-KMS)', tone: 'green' },
        { key: 'Plaintext Remaining', value: '0 bytes in RAM or Disk', tone: 'green' },
      ],
    },
    visualWidget: 'storage-split-vault',
    visualStageSubState: 'object-saved',
    durationMs: 4000,
  },
  {
    stepNo: '07',
    phaseTag: 'PHASE 3 · DATA & MASKING',
    shortTitle: '07. Field-Level PII Cipher & Blind Index',
    title: 'Structured Client Data Encrypted Field-by-Field',
    simpleExplanation: 'Sensitive text fields like PAN and Aadhaar numbers are individually encrypted, plus a secure one-way hash is created for exact-match checks.',
    technicalExplanation: 'Field Cipher encrypts person.pan_number & aadhaar_number under per-app DEK and computes keyed HMAC-SHA256 blind index.',
    camera: { x: 520, y: 170, w: 1080, h: 460 },
    activeNodeIds: ['enc-envelope-orch', 'enc-aes-gcm-doc', 'enc-field-cipher'],
    focusedNodeId: 'enc-field-cipher',
    packets: [
      { edgeId: 'ee-aes-field', packetLabel: 'Wrapped DEK Metadata' },
      { edgeId: 'ee-orch-field', packetLabel: 'Encrypt person.pan + aadhaar' },
    ],
    overlay: {
      nodeId: 'enc-field-cipher',
      title: 'Column & JSON Field-Level Cipher',
      statusTag: 'PII ENCRYPTED',
      rows: [
        { key: 'Ciphertext Col', value: 'enc_v4:BASE64_CIPHERTEXT...', tone: 'cyan' },
        { key: 'Blind Index', value: 'hmac_sha256(pepper, normalized_pan)', tone: 'amber' },
        { key: 'SQL Select Safety', value: 'DB admins see only ciphertext + mask', tone: 'green' },
      ],
    },
    visualWidget: 'field-pii-cipher',
    visualStageSubState: 'field-encrypt',
    durationMs: 4600,
  },
  {
    stepNo: '08',
    phaseTag: 'PHASE 3 · DATA & MASKING',
    shortTitle: '08. Masking & Wrapped DEK -> PG',
    title: 'Wrapped DEK, Masked Display & Audit Committed to PostgreSQL',
    simpleExplanation: 'PostgreSQL stores only the KMS-locked key envelope, storage link, and masked preview (XXXXX1234X) — never raw numbers or file bytes.',
    technicalExplanation: 'PII Masker projects XXXXX1234X; PG commits encrypted_documents + encrypted_fields + hash-chained Cryptographic Audit Ledger.',
    camera: { x: 240, y: 270, w: 980, h: 480 },
    activeNodeIds: ['enc-field-cipher', 'enc-pii-masker', 'enc-postgres-db', 'enc-audit-ledger'],
    focusedNodeId: 'enc-postgres-db',
    pulsingDbIds: ['enc-postgres-db', 'enc-audit-ledger'],
    packets: [
      { edgeId: 'ee-field-mask', packetLabel: 'Derive XXXXX1234X' },
      { edgeId: 'ee-field-pg', packetLabel: 'COMMIT Wrapped DEK + Refs' },
      { edgeId: 'ee-mask-audit', packetLabel: 'Seal ENCRYPT Event' },
      { edgeId: 'ee-pg-audit', packetLabel: 'Hash-Chain Ledger' },
    ],
    overlay: {
      nodeId: 'enc-postgres-db',
      title: 'PostgreSQL Vault Metadata Commit',
      statusTag: 'ZERO PLAINTEXT DB',
      rows: [
        { key: 'encrypted_dek', value: 'KMS-wrapped key blob (cannot read raw)', tone: 'cyan' },
        { key: 'masked_pan', value: 'XXXXX1234X (Safe for UI/Logs)', tone: 'green' },
        { key: 'audit_chain', value: 'sha256(prev_hash + event)', tone: 'green' },
      ],
      sqlBlock: `INSERT INTO encrypted_documents (doc_id, kek_version, encrypted_dek, storage_ref)
VALUES ('DOC-DEMO-001', 'kek-v4', $wrapped_dek, 's3://vault/SPC-2026-00125/doc_001.enc');`,
    },
    visualWidget: 'storage-split-vault',
    visualStageSubState: 'pg-committed',
    durationMs: 5000,
  },
  {
    stepNo: '09',
    phaseTag: 'PHASE 4 · SCOPED DECRYPTION',
    shortTitle: '09. Scoped Decryption Policy Gate',
    title: 'OCR Worker Requests Scoped Decryption Authorization',
    simpleExplanation: 'When automated document extraction starts, the policy gate verifies the worker is authorized only for this specific document.',
    technicalExplanation: 'PG loads wrapped DEK metadata; Decryption Gate verifies OCR_ENCLAVE role claim, job lease, and application_id AAD match.',
    camera: { x: 260, y: 500, w: 960, h: 460 },
    activeNodeIds: ['enc-postgres-db', 'enc-decrypt-policy'],
    focusedNodeId: 'enc-decrypt-policy',
    packets: [{ edgeId: 'ee-pg-policy', packetLabel: 'Wrapped DEK + Policy Scope' }],
    overlay: {
      nodeId: 'enc-decrypt-policy',
      title: 'Least-Privilege Decryption Gate',
      statusTag: 'SCOPE VERIFIED',
      rows: [
        { key: 'Caller Role', value: 'OCR_ENCLAVE_WORKER (Single-Doc Lease)', tone: 'cyan' },
        { key: 'Purpose Claim', value: 'EXTRACTION_ONLY (No Export)', tone: 'green' },
        { key: 'Target Scope', value: 'SPC-2026-00125 / DOC-DEMO-001', tone: 'green' },
      ],
    },
    visualWidget: 'scoped-decryption-enclave',
    visualStageSubState: 'policy-check',
    durationMs: 3900,
  },
  {
    stepNo: '10',
    phaseTag: 'PHASE 4 · SCOPED DECRYPTION',
    shortTitle: '10. KMS Unwrap DEK into RAM Only',
    title: 'HSM Unwraps DEK Strictly into Volatile Memory',
    simpleExplanation: 'Cloud KMS verifies the application context and unwraps the document key only inside protected short-lived memory.',
    technicalExplanation: 'RAM Key Proxy invokes KMS Decrypt(encrypted_dek, EncryptionContext). HSM checks context match and returns volatile DEK.',
    camera: { x: 560, y: 220, w: 1080, h: 660 },
    activeNodeIds: ['enc-decrypt-policy', 'enc-ram-vault-proxy', 'enc-cloud-kms'],
    focusedNodeId: 'enc-ram-vault-proxy',
    packets: [
      { edgeId: 'ee-policy-ram', packetLabel: 'Approved Decrypt Lease' },
      { edgeId: 'ee-ram-kms', packetLabel: 'KMS Decrypt(Context)' },
    ],
    overlay: {
      nodeId: 'enc-ram-vault-proxy',
      title: 'Volatile RAM Key Unwrap',
      statusTag: 'TTL < 400ms',
      rows: [
        { key: 'KMS Check', value: 'EncryptionContext == SPC-2026-00125', tone: 'green' },
        { key: 'DEK Location', value: 'Locked RAM Page (mlock / no swap)', tone: 'cyan' },
        { key: 'Key Persistence', value: 'Never written to disk or cache', tone: 'green' },
      ],
    },
    visualWidget: 'scoped-decryption-enclave',
    visualStageSubState: 'kms-unwrap',
    durationMs: 4600,
  },
  {
    stepNo: '11',
    phaseTag: 'PHASE 4 · SCOPED DECRYPTION',
    shortTitle: '11. Verify 128b GCM Tag & Decrypt',
    title: 'AES-256-GCM Verifies Integrity Tag & Decrypts Stream',
    simpleExplanation: 'The decryptor pulls the locked file from Object Storage, checks its cryptographic seal, and unlocks it into the isolated enclave.',
    technicalExplanation: 'AES-GCM fetches s3://vault/.../doc_001.enc, verifies AAD + 128-bit GMAC Auth Tag, and yields plaintext stream to Enclave.',
    camera: { x: 640, y: 470, w: 1050, h: 460 },
    activeNodeIds: ['enc-ram-vault-proxy', 'enc-object-vault', 'enc-aes-gcm-decrypt', 'enc-ocr-enclave'],
    focusedNodeId: 'enc-aes-gcm-decrypt',
    packets: [
      { edgeId: 'ee-ram-decrypt', packetLabel: 'Volatile DEK' },
      { edgeId: 'ee-vault-decrypt', packetLabel: 'Fetch doc_001.enc' },
      { edgeId: 'ee-decrypt-enclave', packetLabel: 'Auth Tag OK -> RAM Stream' },
    ],
    overlay: {
      nodeId: 'enc-aes-gcm-decrypt',
      title: 'AEAD Tag Verification & Decrypt',
      statusTag: 'INTEGRITY 100%',
      rows: [
        { key: 'GMAC Tag Check', value: 'PASSED (0 tampered bytes)', tone: 'green' },
        { key: 'AAD Verification', value: 'SPC-2026-00125|DOC-DEMO-001 Matched', tone: 'cyan' },
        { key: 'Destination', value: 'Air-Gapped OCR Enclave RAM', tone: 'green' },
      ],
    },
    visualWidget: 'scoped-decryption-enclave',
    visualStageSubState: 'tag-verified',
    durationMs: 4800,
  },
  {
    stepNo: '12',
    phaseTag: 'PHASE 4 · SCOPED DECRYPTION',
    shortTitle: '12. Enclave OCR + ZeroFill Wipe',
    title: 'OCR Extracts Fields, Re-Encrypts Output & Scrubs Memory',
    simpleExplanation: 'Inside the sandbox, OCR reads Arun’s name and PAN, immediately locks extracted values via Field Cipher, and wipes memory clean.',
    technicalExplanation: 'OCR Enclave outputs grounded JSON -> re-encrypts via Field Cipher -> triggers crypto.zeroFill() wiping DEK & plaintext buffer in <400ms.',
    camera: { x: 980, y: 360, w: 1060, h: 560 },
    activeNodeIds: ['enc-ocr-enclave', 'enc-memory-scrub', 'enc-field-cipher'],
    focusedNodeId: 'enc-memory-scrub',
    packets: [
      { edgeId: 'ee-enclave-field', packetLabel: 'Re-Encrypt Extracted PII' },
      { edgeId: 'ee-enclave-scrub', packetLabel: 'zeroFill(DEK + Buffer)' },
    ],
    overlay: {
      nodeId: 'enc-memory-scrub',
      title: 'Zero-Knowledge Enclave Wipe',
      statusTag: 'MEMORY ZEROIZED',
      rows: [
        { key: 'OCR Lifetime', value: '318ms total plaintext exposure', tone: 'cyan' },
        { key: 'Extracted PII', value: 'Re-encrypted -> PG + Masked Projection', tone: 'green' },
        { key: 'Buffer Wipe', value: '0x00 overwrite verified on DEK & PDF', tone: 'green' },
      ],
    },
    visualWidget: 'scoped-decryption-enclave',
    visualStageSubState: 'memory-wiped',
    durationMs: 4800,
  },
  {
    stepNo: '13',
    phaseTag: 'PHASE 5 · ACCESS GOVERNANCE',
    shortTitle: '13. Zero-Decrypt Masked Customer View',
    title: 'Customer Confirms Masked Details Without Decrypting Vault',
    simpleExplanation: 'Arun reviews his extracted PAN (XXXXX1234X) and confirms it—without the system ever needing to decrypt the raw document again.',
    technicalExplanation: 'Masked Preview queries masked_pan/masked_aadhaar columns from PG over TLS 1.3; zero KMS Unwrap calls executed.',
    camera: { x: 220, y: 500, w: 920, h: 560 },
    activeNodeIds: ['enc-postgres-db', 'enc-masked-preview'],
    focusedNodeId: 'enc-masked-preview',
    packets: [{ edgeId: 'ee-pg-masked', packetLabel: 'Display XXXXX1234X (0 Decrypts)' }],
    overlay: {
      nodeId: 'enc-masked-preview',
      title: 'Zero-Decrypt Masked Customer Review',
      statusTag: '0 KMS CALLS',
      rows: [
        { key: 'Rendered PAN', value: 'XXXXX1234X', tone: 'cyan' },
        { key: 'Rendered Aadhaar', value: 'XXXX XXXX 1234', tone: 'cyan' },
        { key: 'Vault Decryption', value: 'SKIPPED (Reduced Attack Surface)', tone: 'green' },
      ],
    },
    visualWidget: 'masked-vs-ca-mfa',
    visualStageSubState: 'masked',
    durationMs: 4000,
  },
  {
    stepNo: '14',
    phaseTag: 'PHASE 5 · ACCESS GOVERNANCE',
    shortTitle: '14. MFA-Gated CA JIT Decrypt Stream',
    title: 'Chartered Accountant Opens MFA-Gated 120s Review Stream',
    simpleExplanation: 'When the CA needs to verify the actual ID image, hardware MFA unlocks a temporary watermarked view that expires in 120 seconds.',
    technicalExplanation: 'Decrypt Policy requires WebAuthn MFA + audit reason -> opens 120s time-boxed watermarked stream (no download) & logs event.',
    camera: { x: 260, y: 660, w: 940, h: 440 },
    activeNodeIds: ['enc-decrypt-policy', 'enc-ca-mfa-workbench'],
    focusedNodeId: 'enc-ca-mfa-workbench',
    waitingNodeIds: ['enc-ca-mfa-workbench'],
    packets: [{ edgeId: 'ee-policy-ca', packetLabel: 'MFA Verified -> 120s Watermarked Stream' }],
    overlay: {
      nodeId: 'enc-ca-mfa-workbench',
      title: 'MFA-Gated CA JIT Decrypt Workbench',
      statusTag: '120s JIT WATERMARKED',
      rows: [
        { key: 'MFA Check', value: 'WebAuthn FIDO2 Passed', tone: 'green' },
        { key: 'Stream Expiry', value: '120s Ephemeral Canvas (Download Off)', tone: 'amber' },
        { key: 'Watermark', value: 'CA-ID · Timestamp · SPC-2026-00125', tone: 'cyan' },
      ],
    },
    visualWidget: 'masked-vs-ca-mfa',
    visualStageSubState: 'ca-mfa',
    durationMs: 4400,
  },
  {
    stepNo: '15',
    phaseTag: 'PHASE 6 · LIFECYCLE',
    shortTitle: '15. Envelope Key Rotation (v3 -> v4)',
    title: 'Zero-Downtime Key Rotation Re-Wraps Tiny DEKs Only',
    simpleExplanation: 'During scheduled key rotation, KMS upgrades key envelopes from v3 to v4 in milliseconds without touching stored files.',
    technicalExplanation: 'Key Rotation Worker calls KMS ReEncrypt on 32-byte wrapped DEKs in PG (kek-v3 -> kek-v4); Object Vault ciphertext remains untouched.',
    camera: { x: 640, y: 240, w: 1120, h: 780 },
    activeNodeIds: ['enc-cloud-kms', 'enc-key-rotation', 'enc-postgres-db'],
    focusedNodeId: 'enc-key-rotation',
    pulsingDbIds: ['enc-postgres-db'],
    packets: [
      { edgeId: 'ee-kms-rotate', packetLabel: 'KMS ReEncrypt(kek-v3 -> kek-v4)' },
      { edgeId: 'ee-rotate-pg', packetLabel: 'SET kek_version = kek-v4' },
    ],
    overlay: {
      nodeId: 'enc-key-rotation',
      title: 'Zero-Downtime Envelope Rotation',
      statusTag: 'KEK v3 -> v4',
      rows: [
        { key: 'Re-Wrapped Payload', value: '32-byte encrypted_dek only', tone: 'cyan' },
        { key: 'Object Vault Touch', value: '0 bytes moved (Zero Downtime)', tone: 'green' },
        { key: 'New Version', value: 'kek-spice-v4 Active', tone: 'green' },
      ],
    },
    visualWidget: 'rotation-and-shredding',
    visualStageSubState: 'rotation',
    durationMs: 4800,
  },
  {
    stepNo: '16',
    phaseTag: 'PHASE 6 · LIFECYCLE',
    shortTitle: '16. DPDP Crypto-Shredding Erasure',
    title: 'Crypto-Shredding Makes Ciphertext Unrecoverable Forever',
    simpleExplanation: 'When retention expires or deletion is requested, destroying the wrapped DEKs renders all stored ciphertext permanently unreadable.',
    technicalExplanation: 'Crypto-Shredding purges encrypted_dek rows in PG and revokes KMS grants, sealing an immutable erasure certificate in Audit Ledger.',
    camera: { x: 260, y: 450, w: 1680, h: 620 },
    activeNodeIds: ['enc-crypto-shred', 'enc-postgres-db', 'enc-audit-ledger'],
    focusedNodeId: 'enc-crypto-shred',
    pulsingDbIds: ['enc-audit-ledger'],
    packets: [
      { edgeId: 'ee-shred-pg', packetLabel: 'Purge encrypted_dek Keys' },
      { edgeId: 'ee-shred-audit', packetLabel: 'Seal Erasure Proof' },
    ],
    overlay: {
      nodeId: 'enc-crypto-shred',
      title: 'Cryptographic Erasure (DPDP Compliance)',
      statusTag: 'CRYPTO-SHREDDED',
      rows: [
        { key: 'Action', value: 'Destroy wrapped DEKs + revoke KMS context', tone: 'amber' },
        { key: 'Recoverability', value: 'Mathematically impossible (2^256)', tone: 'green' },
        { key: 'Audit Proof', value: 'ERASURE_CERT_SPC-2026-00125 sealed', tone: 'cyan' },
      ],
    },
    visualWidget: 'rotation-and-shredding',
    visualStageSubState: 'shredding',
    durationMs: 4800,
  },
];

export const ENCRYPTION_FAILURE_BRANCHES: EncryptionFailureBranch[] = [
  {
    id: 'ef-1',
    code: 'SEC-01',
    category: 'Tamper Detection',
    title: 'Bit-Flip / Tampered Ciphertext -> GCM Tag Fails',
    trigger: '1 byte modified inside s3://vault/.../doc_001.enc',
    isolationRule: 'AES-256-GCM rejects stream BEFORE releasing a single plaintext byte',
    recoveryBehavior: 'Decryption aborts instantly; tampered file quarantined; security alert written to Cryptographic Audit Ledger.',
    resumeTarget: 'Customer asked to re-upload clean file',
    camera: { x: 640, y: 470, w: 1050, h: 460 },
    activeNodeIds: ['enc-object-vault', 'enc-aes-gcm-decrypt', 'enc-audit-ledger'],
    errorNodeIds: ['enc-aes-gcm-decrypt'],
    packets: [{ edgeId: 'ee-vault-decrypt', packetLabel: 'TAMPERED BLOB -> GMAC FAIL' }],
    overlay: {
      nodeId: 'enc-aes-gcm-decrypt',
      title: 'AEAD Tamper Defense Triggered',
      statusTag: 'GMAC TAG MISMATCH',
      rows: [
        { key: 'Detection', value: '128-bit GMAC Auth Tag verification failed', tone: 'red' },
        { key: 'Plaintext Released', value: '0 bytes (Fail-Closed)', tone: 'green' },
        { key: 'Audit Event', value: 'CIPHERTEXT_INTEGRITY_ALERT', tone: 'amber' },
      ],
    },
    visualWidget: 'scoped-decryption-enclave',
    visualStageSubState: 'tamper-error',
  },
  {
    id: 'ef-2',
    code: 'SEC-02',
    category: 'Context Binding',
    title: 'Cross-Tenant / Wrong AAD Context -> KMS Denies Unwrap',
    trigger: 'Service attempts to unwrap DOC-DEMO-001 using wrong application_id context',
    isolationRule: 'HSM verifies EncryptionContext cryptographically before unwrapping DEK',
    recoveryBehavior: 'Cloud KMS returns AccessDeniedException; cross-tenant data access mathematically blocked.',
    resumeTarget: 'Incident logged; session revoked',
    camera: { x: 560, y: 220, w: 1080, h: 660 },
    activeNodeIds: ['enc-ram-vault-proxy', 'enc-cloud-kms'],
    errorNodeIds: ['enc-cloud-kms'],
    packets: [{ edgeId: 'ee-ram-kms', packetLabel: 'Wrong AAD -> KMS AccessDenied' }],
    overlay: {
      nodeId: 'enc-cloud-kms',
      title: 'HSM EncryptionContext Mismatch',
      statusTag: 'KMS ACCESS DENIED',
      rows: [
        { key: 'Expected AAD', value: 'SPC-2026-00125 / DOC-DEMO-001', tone: 'green' },
        { key: 'Provided AAD', value: 'SPC-2026-99999 (Mismatch)', tone: 'red' },
        { key: 'Result', value: 'DEK never unwrapped in HSM', tone: 'amber' },
      ],
    },
    visualWidget: 'envelope-encryption',
    visualStageSubState: 'aad-error',
  },
  {
    id: 'ef-3',
    code: 'SEC-03',
    category: 'AuthZ & MFA',
    title: 'CA Opens Review Without Valid MFA -> Stream Denied',
    trigger: 'Expired FIDO2/TOTP MFA assertion on CA Review Workbench',
    isolationRule: 'Decryption Gate refuses to request KMS Unwrap without fresh MFA',
    recoveryBehavior: 'CA prompted to re-authenticate with hardware MFA; zero ciphertext unlocked.',
    resumeTarget: 'Resumes upon fresh MFA challenge',
    camera: { x: 260, y: 660, w: 940, h: 440 },
    activeNodeIds: ['enc-decrypt-policy', 'enc-ca-mfa-workbench'],
    errorNodeIds: ['enc-ca-mfa-workbench'],
    waitingNodeIds: ['enc-ca-mfa-workbench'],
    packets: [{ edgeId: 'ee-policy-ca', packetLabel: '403 MFA_REQUIRED' }],
    overlay: {
      nodeId: 'enc-ca-mfa-workbench',
      title: 'MFA Step-Up Required',
      statusTag: 'JIT STREAM BLOCKED',
      rows: [
        { key: 'Reason', value: 'MFA token expired (>15m)', tone: 'red' },
        { key: 'Vault Calls', value: '0 KMS Unwrap attempts', tone: 'green' },
        { key: 'Next Action', value: 'Fresh WebAuthn MFA Prompt', tone: 'amber' },
      ],
    },
    visualWidget: 'masked-vs-ca-mfa',
    visualStageSubState: 'mfa-denied',
  },
  {
    id: 'ef-4',
    code: 'SEC-04',
    category: 'Token Defense',
    title: 'Stolen / Brute-Forced Session Token -> Hash Mismatch',
    trigger: 'Unknown or revoked token presented to API Gateway',
    isolationRule: 'Constant-time SHA-256 lookup fails before AuthZ or KMS',
    recoveryBehavior: 'Session immediately rejected with 401; IP rate-limited; Audit Ledger logs anomaly.',
    resumeTarget: 'Legitimate customer requests fresh WhatsApp link',
    camera: { x: 480, y: 0, w: 1050, h: 460 },
    activeNodeIds: ['enc-api-gateway', 'enc-session-verifier'],
    errorNodeIds: ['enc-session-verifier'],
    packets: [{ edgeId: 'ee-gw-token', packetLabel: '401 TOKEN_HASH_INVALID' }],
    overlay: {
      nodeId: 'enc-session-verifier',
      title: 'Invalid Token Rejected Early',
      statusTag: '401 BLOCKED',
      rows: [
        { key: 'Hash Check', value: 'sha256(token) not in active sessions', tone: 'red' },
        { key: 'KMS / Vault Hit', value: 'Never reached', tone: 'green' },
        { key: 'Mitigation', value: 'Rate-limit + Audit Alert', tone: 'amber' },
      ],
    },
    visualWidget: 'tls-session-handshake',
    visualStageSubState: 'token-error',
  },
  {
    id: 'ef-5',
    code: 'SEC-05',
    category: 'Zero-Leak Guard',
    title: 'Raw PAN Detected in Log Stream -> Redaction Proxy Scrubs',
    trigger: 'Upstream debug payload accidentally includes raw PAN string',
    isolationRule: 'Masking & Redaction Proxy intercepts before PG Audit or stdout',
    recoveryBehavior: 'Raw pattern replaced with [REDACTED_PAN -> XXXXX1234X]; raw secrets never reach log sinks.',
    resumeTarget: 'Pipeline continues cleanly with redacted trace',
    camera: { x: 240, y: 200, w: 940, h: 440 },
    activeNodeIds: ['enc-pii-masker', 'enc-audit-ledger'],
    errorNodeIds: ['enc-pii-masker'],
    packets: [{ edgeId: 'ee-mask-audit', packetLabel: 'SCRUBBED -> XXXXX1234X' }],
    overlay: {
      nodeId: 'enc-pii-masker',
      title: 'Real-Time Log Redaction Shield',
      statusTag: 'LEAK PREVENTED',
      rows: [
        { key: 'Intercepted', value: 'Pattern matching PAN/Aadhaar regex', tone: 'amber' },
        { key: 'Sanitized Output', value: 'XXXXX1234X / XXXX XXXX 1234', tone: 'green' },
        { key: 'Raw Exposed', value: '0 characters logged', tone: 'green' },
      ],
    },
    visualWidget: 'field-pii-cipher',
    visualStageSubState: 'leak-scrubbed',
  },
  {
    id: 'ef-6',
    code: 'SEC-06',
    category: 'Upload Hygiene',
    title: 'Malicious / Spoofed File Blocked Before Encryption',
    trigger: 'Executable payload disguised with .pdf extension',
    isolationRule: 'Rejected in volatile RAM AV & Magic-Byte Gate before any key minting',
    recoveryBehavior: 'RAM buffer zeroed immediately; zero KMS keys minted; customer shown safe format error.',
    resumeTarget: 'Customer uploads genuine PDF/JPEG',
    camera: { x: 1120, y: 0, w: 1060, h: 480 },
    activeNodeIds: ['enc-authz-policy', 'enc-av-gate'],
    errorNodeIds: ['enc-av-gate'],
    packets: [{ edgeId: 'ee-authz-av', packetLabel: 'BLOCKED: MZ EXE Signature' }],
    overlay: {
      nodeId: 'enc-av-gate',
      title: 'Pre-Encryption Malware Rejection',
      statusTag: 'QUARANTINED IN RAM',
      rows: [
        { key: 'Detected Header', value: '0x4D5A (Executable, not %PDF)', tone: 'red' },
        { key: 'KMS / Storage', value: 'Untouched (No infected ciphertext)', tone: 'green' },
        { key: 'Buffer', value: 'Zeroed in RAM immediately', tone: 'amber' },
      ],
    },
    visualWidget: 'tls-session-handshake',
    visualStageSubState: 'av-error',
  },
];
