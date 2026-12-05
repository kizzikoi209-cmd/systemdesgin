import { makeEdge, makeNode } from '../helpers';
import {
  ENCRYPTION_22_STEPS,
  ENCRYPTION_EDGES,
  ENCRYPTION_FAILURE_BRANCHES,
  ENCRYPTION_NODES,
} from '../encryptionArchitectureData';
import type { SectionConfig } from '../../types/architecture';

const GRAPH_NODES = ENCRYPTION_NODES.map((n) =>
  makeNode({
    id: n.id,
    x: Math.round(n.x * 0.85),
    y: Math.round(n.y * 0.9),
    label: n.label,
    shortDesc: n.sublabel,
    technicalLabel: `#${String(n.componentNo).padStart(2, '0')} · ${n.internalSpec.badge}`,
    icon:
      n.shape === 'database'
        ? 'Database'
        : n.shape === 'storage'
        ? 'HardDrive'
        : n.shape === 'security'
        ? 'ShieldCheck'
        : n.shape === 'ai'
        ? 'Sparkles'
        : n.shape === 'ocr'
        ? 'ScanLine'
        : n.shape === 'queue'
        ? 'Layers'
        : n.shape === 'actor'
        ? 'User'
        : n.shape === 'frontend'
        ? 'Monitor'
        : n.shape === 'decision' || n.shape === 'waiting'
        ? 'GitBranch'
        : 'Server',
    shape: n.shape === 'waiting' ? 'decision' : n.shape,
    category: n.category === 'waiting' ? 'human' : n.category,
    status: 'SIMULATED DEMO',
    details: {
      purpose: n.internalSpec.lines[0] ?? n.sublabel,
      input: 'TLS 1.3 payload / wrapped DEK / ciphertext stream for SPC-2026-00125',
      processing: n.internalSpec.lines.join(' '),
      output: 'Authenticated AEAD ciphertext, wrapped DEK, masked display, or zeroized enclave state',
      database:
        n.internalSpec.sqlSnippet ??
        n.internalSpec.jsonSnippet ??
        'Linked via application_id, document_id, kek_version, and hash-chained audit trace_id',
      failureBehaviour:
        'Fail-closed integrity abort: 128-bit GCM tag mismatch or wrong AAD context blocks decryption before releasing any plaintext byte',
      nextStep: 'Connected downstream cryptographic boundary in Section S',
    },
  })
);

const GRAPH_EDGES = ENCRYPTION_EDGES.map((e) =>
  makeEdge({
    id: e.id,
    source: e.source,
    target: e.target,
    kind:
      e.kind === 'waiting_path'
        ? 'human_action'
        : e.kind === 'success_path'
        ? 'db_operation'
        : e.kind,
    label: e.label,
  })
);

const GRAPH_HAPPY_STEPS = ENCRYPTION_22_STEPS.map((s) => ({
  id: `enc-step-${s.stepNo}`,
  title: `${s.stepNo}. ${s.title}`,
  activeNodeIds: s.activeNodeIds,
  activeEdgeIds: s.packets.map((p) => p.edgeId),
  simpleExplanation: s.simpleExplanation,
  technicalExplanation: s.technicalExplanation,
  statusTag: s.phaseTag,
}));

const GRAPH_FAILURE_STEPS = ENCRYPTION_FAILURE_BRANCHES.map((b) => ({
  id: `enc-fail-${b.id}`,
  title: `${b.code}. ${b.title}`,
  activeNodeIds: b.activeNodeIds,
  activeEdgeIds: b.packets.map((p) => p.edgeId),
  simpleExplanation: `${b.trigger} -> ${b.isolationRule}`,
  technicalExplanation: `${b.recoveryBehavior} (${b.resumeTarget})`,
  statusTag: `${b.code} · ${b.category}`,
}));

export const PART_9_SECTIONS: SectionConfig[] = [
  {
    id: 'encryption-architecture',
    letter: 'S',
    title: 'Client Document & Data Encryption / Decryption System Design',
    group: 'ENCRYPTION & DECRYPTION',
    intro:
      'End-to-end zero-plaintext cryptographic architecture for SPC-2026-00125 showing TLS 1.3 transport, SHA-256 session verification, 2-tier HSM Envelope Encryption (Root KEK + unique 256-bit DEK + 96-bit CSPRNG IV + AES-256-GCM 128-bit GMAC Tag), Field-Level PII Cipher with HMAC Blind Indexes, ephemeral OCR enclave decryption with deterministic RAM zeroFill(), zero-decrypt masked customer preview, MFA-gated 120s CA JIT review, key rotation, and DPDP crypto-shredding.',
    epistemicNote:
      'CRYPTO ARCHITECTURE DEMO: Illustrative HSM KMS keys, fictional customer Arun Kumar (SPC-2026-00125), XXXXX1234X masked outputs, and simulated 1-bit tamper verification.',
    technicalDetails: {
      heading: 'Cryptographic Defense Layers (Documents + Structured PII)',
      items: [
        {
          label: '2-Tier Envelope Encryption',
          value:
            'Hardware HSM Root KEK (kek-spice-v4) never leaves KMS; each upload receives a unique 256-bit DEK, CSPRNG 96-bit IV, and canonical AAD context.',
        },
        {
          label: 'Zero-Plaintext Split Vault',
          value:
            'Encrypted Object Vault stores doc_001.enc + IV + 128-bit GMAC Tag; PostgreSQL stores wrapped encrypted_dek, field ciphertexts, HMAC blind index, and masked previews.',
        },
        {
          label: 'Ephemeral Enclave & Zeroize',
          value:
            'Unwrapped DEKs live exclusively in non-swappable RAM (<400ms) for isolated OCR/AI extraction, followed by deterministic crypto.zeroFill() and MFA-gated 120s CA JIT access.',
        },
      ],
    },
    successSummary:
      'TLS 1.3 + mTLS -> SHA-256 Token & AuthZ -> RAM AV Gate -> HSM KMS GenerateDataKey -> CSPRNG 96b IV + AAD -> AES-256-GCM Vault + Field PII Cipher -> Mask & Audit Ledger -> Scoped Policy -> RAM KMS Unwrap -> GCM Tag Verify -> Ephemeral OCR Enclave & zeroFill() -> Masked Customer View / MFA CA JIT Stream -> KEK v3->v4 Rotation & Crypto-Shredding.',
    failureSummary:
      'Covers 6 active attack & tamper defenses: 1-bit ciphertext tampering (GCM tag abort), cross-tenant wrong AAD context (KMS AccessDenied), missing CA MFA, brute-forced session tokens, raw PII log scrubbing, and executable spoofed uploads blocked in RAM before encryption.',
    finalOutput:
      'Every uploaded identity file and sensitive PII column remains cryptographically bound to SPC-2026-00125 with zero plaintext at rest, verifiable 128-bit AEAD integrity, and hash-chained cryptographic auditability.',
    nodes: GRAPH_NODES,
    edges: GRAPH_EDGES,
    happySteps: GRAPH_HAPPY_STEPS,
    failureSteps: GRAPH_FAILURE_STEPS,
  },
];
