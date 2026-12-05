import type {
  ArchEdge,
  ArchNode,
  ConnectionKind,
  ImplementationStatus,
  NodeDetails,
  NodeShape,
  RuntimeNodeStatus,
  SemanticCategory,
} from '../types/architecture';

interface MakeNodeInput {
  id: string;
  x: number;
  y: number;
  label: string;
  technicalLabel?: string;
  shortDesc?: string;
  icon: string;
  shape: NodeShape;
  category: SemanticCategory;
  status?: ImplementationStatus;
  runtimeStatus?: RuntimeNodeStatus;
  appId?: string;
  targetSectionId?: string;
  details: NodeDetails;
}

const X_GAP_SCALE = 1.45;
const Y_GAP_SCALE = 1.45;

export function makeNode(input: MakeNodeInput): ArchNode {
  return {
    id: input.id,
    type: 'architectureNode',
    position: {
      x: Math.round(input.x * X_GAP_SCALE),
      y: Math.round(input.y * Y_GAP_SCALE),
    },
    data: {
      label: input.label,
      technicalLabel: input.technicalLabel,
      shortDesc: input.shortDesc,
      icon: input.icon,
      shape: input.shape,
      category: input.category,
      status: input.status ?? 'PROPOSED',
      runtimeStatus: input.runtimeStatus ?? 'SUCCEEDED',
      appId: input.appId ?? 'SPC-2026-00125',
      targetSectionId: input.targetSectionId,
      details: input.details,
    },
  };
}

interface MakeEdgeInput {
  id: string;
  source: string;
  target: string;
  kind: ConnectionKind;
  label?: string;
  technicalLabel?: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export function makeEdge(input: MakeEdgeInput): ArchEdge {
  return {
    id: input.id,
    source: input.source,
    target: input.target,
    sourceHandle: input.sourceHandle,
    targetHandle: input.targetHandle,
    type: 'architectureEdge',
    data: {
      kind: input.kind,
      label: input.label,
      technicalLabel: input.technicalLabel,
    },
  };
}
