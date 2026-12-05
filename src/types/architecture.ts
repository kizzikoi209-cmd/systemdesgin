import type { Edge, Node } from '@xyflow/react';

export type NodeShape =
  | 'actor'
  | 'frontend'
  | 'service'
  | 'api'
  | 'webhook'
  | 'database'
  | 'storage'
  | 'document'
  | 'ai'
  | 'ocr'
  | 'workflow'
  | 'queue'
  | 'decision'
  | 'review'
  | 'external'
  | 'security'
  | 'error'
  | 'terminal';

export type SemanticCategory =
  | 'app'       // Blue: Application services & Frontend
  | 'api'       // Purple: APIs, Webhooks, Workflows
  | 'document'  // Cyan: Document processing, OCR, Storage
  | 'data'      // Green: Databases & successful outcomes
  | 'human'     // Orange/Amber: Human actions, CA Review, Approvals, Waiting
  | 'error'     // Red: Errors, retries, failure nodes
  | 'neutral';  // Slate: Supporting / general

export type ConnectionKind =
  | 'api_request'        // Blue Solid
  | 'webhook_event'      // Purple Dashed
  | 'db_operation'       // Green Solid
  | 'document_transfer'  // Cyan Dashed
  | 'human_action'       // Amber Solid
  | 'error_path'         // Red Dashed
  | 'process';           // Slate Solid

export type ImplementationStatus =
  | 'EXISTING & VERIFIED'
  | 'PROPOSED'
  | 'NEEDS VERIFICATION'
  | 'SIMULATED DEMO'
  | 'FUTURE';

export type RuntimeNodeStatus =
  | 'IDLE'
  | 'QUEUED'
  | 'RUNNING'
  | 'WAITING'
  | 'SUCCEEDED'
  | 'REVIEW'
  | 'RETRYING'
  | 'FAILED';

export type ViewMode = 'simple' | 'technical';
export type PathMode = 'happy' | 'failure';

export interface NodeDetails {
  purpose: string;
  input: string;
  processing: string;
  output: string;
  fieldsProcessed?: string;
  database?: string;
  api?: string;
  validationRules?: string;
  failureBehaviour: string;
  prevComponents?: string;
  nextStep: string;
  demoDuration?: string;
  lastEvent?: string;
  errorCount?: number;
  eventHistory?: string[];
  samplePayload?: string;
}

export interface ArchNodeData extends Record<string, unknown> {
  label: string;
  technicalLabel?: string;
  shortDesc?: string;
  icon: string;
  shape: NodeShape;
  category: SemanticCategory;
  status: ImplementationStatus;
  runtimeStatus?: RuntimeNodeStatus;
  appId?: string;
  details: NodeDetails;
  targetSectionId?: string;
}

export interface ArchEdgeData extends Record<string, unknown> {
  kind: ConnectionKind;
  label?: string;
  technicalLabel?: string;
  isActive?: boolean;
  isTraversed?: boolean;
  isFailureActive?: boolean;
}

export type ArchNode = Node<ArchNodeData>;
export type ArchEdge = Edge<ArchEdgeData>;

export interface AnimationStep {
  id: string;
  title: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
  simpleExplanation: string;
  technicalExplanation: string;
  payloadPreview?: string;
  dbOperation?: string;
  statusTag?: string;
}

export interface SubflowConfig {
  id: string;
  label: string;
  shortDesc: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  happySteps: AnimationStep[];
  failureSteps: AnimationStep[];
  successSummary: string;
  failureSummary: string;
  finalOutput: string;
}

export type StudioNavGroup =
  | 'SYSTEM OVERVIEW'
  | 'FIELD & DATA PIPELINE'
  | 'REVIEW & MCA WORKFLOW'
  | 'OPERATIONS & BACKEND'
  | 'PRIVACY & ONBOARDING'
  | 'WHATSAPP AUTOMATION SD'
  | 'COMPANY NAME PREDICTION ENGINE'
  | 'SECURE FORM & DOCUMENT EXTRACTION'
  | 'ENCRYPTION & DECRYPTION';

export interface SectionConfig {
  id: string;
  letter: string;
  title: string;
  group: StudioNavGroup;
  intro: string;
  epistemicNote: string;
  technicalDetails: {
    heading: string;
    items: { label: string; value: string }[];
  };
  successSummary: string;
  failureSummary: string;
  finalOutput: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  happySteps: AnimationStep[];
  failureSteps: AnimationStep[];
  subflows?: SubflowConfig[];
}
