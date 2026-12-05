import { makeEdge, makeNode } from '../helpers';
import {
  SECURE_FORM_40_STEPS,
  SECURE_FORM_EDGES,
  SECURE_FORM_NODES,
} from '../secureFormArchitectureData';
import type { SectionConfig } from '../../types/architecture';

const GRAPH_NODES = SECURE_FORM_NODES.map((n) =>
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
        : n.shape === 'decision'
        ? 'GitBranch'
        : 'Server',
    shape: n.shape === 'waiting' ? 'decision' : n.shape,
    category: n.category === 'waiting' ? 'human' : n.category,
    status: 'SIMULATED DEMO',
    details: {
      purpose: n.internalSpec.lines[0] ?? n.sublabel,
      input: 'Upstream application / session / document event for SPC-2026-00125',
      processing: n.internalSpec.lines.join(' '),
      output: 'Audited, schema-validated state transition connected to SPC-2026-00125',
      database: n.internalSpec.sqlSnippet ?? 'Linked via application_id, submission_id, document_id, trace_id',
      failureBehaviour: 'Isolated retry & manual CA Review Queue fallback without losing uploaded bytes',
      nextStep: 'Connected downstream component in Secure Form & OCR pipeline',
    },
  })
);

const GRAPH_EDGES = SECURE_FORM_EDGES.map((e) =>
  makeEdge({
    id: e.id,
    source: e.source,
    target: e.target,
    kind: e.kind === 'waiting_path' ? 'human_action' : e.kind === 'success_path' ? 'db_operation' : e.kind,
    label: e.label,
  })
);

const GRAPH_HAPPY_STEPS = SECURE_FORM_40_STEPS.map((s) => ({
  id: `sf-step-${s.stepNo}`,
  title: `${s.stepNo}. ${s.title}`,
  activeNodeIds: s.activeNodeIds,
  activeEdgeIds: s.packets.map((p) => p.edgeId),
  simpleExplanation: s.simpleExplanation,
  technicalExplanation: s.technicalExplanation,
  statusTag: s.sceneTag,
}));

export const PART_8_SECTIONS: SectionConfig[] = [
  {
    id: 'secure-form-architecture',
    letter: 'R',
    title: 'Secure Form & Document Extraction System Design',
    group: 'SECURE FORM & DOCUMENT EXTRACTION',
    intro:
      'Complete 35-node, 40-step animated technical architecture showing how Germin8 detects missing identity docs (SPC-2026-00125), generates an opaque form session, delivers via WhatsApp, renders & validates the dynamic form in-canvas, persists bytes vs PostgreSQL metadata, runs isolated OCR & grounded AI extraction, masks PII, and synchronizes customer approval back into SPICe+.',
    epistemicNote:
      'DEMO MODE: Uses fictional data (SPC-2026-00125, Arun Kumar, XXXXX1234X, XXXX XXXX 1234). Draft WhatsApp templates remain DRAFT; AI extraction & customer approval never replace legal document authenticity verification.',
    technicalDetails: {
      heading: 'End-to-End Secure Form Security & Extraction Rules',
      items: [
        { label: 'Opaque Token Security', value: 'High-entropy opaque URL token; only SHA-256 hash stored; no raw DB IDs or PII in URL' },
        { label: 'Storage Separation', value: 'Raw AV-scanned document bytes stored in Object Storage; PostgreSQL stores metadata, hash & storage_ref' },
        { label: 'AI & Validation Separation', value: 'Raw OCR stored separately from AI output; AI cannot invent values; conflicts route to CA Review Queue' },
      ],
    },
    successSummary:
      'Requirement Resolver -> Opaque Session -> WhatsApp Link -> Dynamic Form & Client Validation -> Secure Upload -> API Gateway -> Backend Validation -> 8-Table PG Tx -> Isolated Jobs -> Classification & OCR -> Grounded AI JSON -> 10-Point Validation -> Protection Layer -> Masked Review -> Approval & Sync -> Next Question.',
    failureSummary:
      'Covers 21 isolated failure & recovery branches (expired/unauthorized session, invalid input, MIME/size/AV scan failure, DB rollback, duplicate submit, isolated OCR/AI retries, low confidence, name conflicts, customer correction loop, and abandoned form).',
    finalOutput:
      'Verified fields & masked document references synchronized into SPC-2026-00125 with full trace_id auditability and Part A/B readiness updated.',
    nodes: GRAPH_NODES,
    edges: GRAPH_EDGES,
    happySteps: GRAPH_HAPPY_STEPS,
    failureSteps: [
      {
        id: 'sf-fail-1',
        title: 'Isolated OCR / DB / Validation Recovery',
        activeNodeIds: ['pg-database', 'ocr-engine', 'ca-review-queue'],
        activeEdgeIds: ['e-crossval-ca'],
        simpleExplanation:
          'Switch to Animated System Diagram and open "21 Error & Recovery" to step through all 21 failure branches interactively.',
        technicalExplanation:
          '21 isolated error branches preserve uploaded files in Object Storage and prevent silent overwrites of approved application values.',
        statusTag: '21 FAILURE BRANCHES',
      },
    ],
  },
];
