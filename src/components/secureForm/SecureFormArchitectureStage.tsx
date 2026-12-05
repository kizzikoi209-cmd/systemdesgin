import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Maximize2,
  Minimize2,
  Move,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CameraBox,
  FlowSemanticKind,
  NodeOverlaySpec,
  PacketAnimationSpec,
} from '../../data/privacyFullSystemData';
import {
  SECURE_FORM_40_STEPS,
  SECURE_FORM_CANVAS_BOUNDS,
  SECURE_FORM_EDGES,
  SECURE_FORM_FAILURE_BRANCHES,
  SECURE_FORM_NODES,
  SECURE_FORM_SWIMLANES,
  type SecureFormEdge,
  type SecureFormNode,
} from '../../data/secureFormArchitectureData';
import type { ViewMode } from '../../types/architecture';
import { SecureFormOverlays } from './SecureFormOverlays';

interface SecureFormArchitectureStageProps {
  viewMode: ViewMode;
  isDark: boolean;
  onSwitchToGraph?: () => void;
}

type TrackMode = 'sequence' | 'failures';

const NODE_DEFAULT_W = 224;
const NODE_DEFAULT_H = 84;
const SPEEDS = [0.5, 1, 1.5, 2];

const MIN_CAM_W = 420;
const MAX_CAM_W = 4200;

const FLOW_COLORS: Record<FlowSemanticKind, { stroke: string; dash?: string }> = {
  api_request: { stroke: '#3B82F6' },
  webhook_event: { stroke: '#A855F7', dash: '7 5' },
  db_operation: { stroke: '#10B981' },
  document_transfer: { stroke: '#06B6D4', dash: '7 5' },
  human_action: { stroke: '#F59E0B' },
  error_path: { stroke: '#EF4444', dash: '6 4' },
  waiting_path: { stroke: '#F59E0B', dash: '5 4' },
  success_path: { stroke: '#10B981' },
  process: { stroke: '#64748B' },
};

const NODE_CATEGORY_ACCENT: Record<SecureFormNode['category'], string> = {
  app: '#3B82F6',
  api: '#A855F7',
  document: '#06B6D4',
  data: '#10B981',
  human: '#F59E0B',
  error: '#EF4444',
  waiting: '#F59E0B',
  neutral: '#64748B',
};

const SCENE_QUICK_JUMPS = [
  { label: 'S1 Req', stepIdx: 0 },
  { label: 'S2 Link', stepIdx: 3 },
  { label: 'S3 WA', stepIdx: 5 },
  { label: 'S4 Open', stepIdx: 7 },
  { label: 'S5 Fill', stepIdx: 10 },
  { label: 'S6 Client', stepIdx: 11 },
  { label: 'S7 Upload', stepIdx: 13 },
  { label: 'S8 Submit', stepIdx: 18 },
  { label: 'S9 PG DB', stepIdx: 21 },
  { label: 'S10 Queue', stepIdx: 23 },
  { label: 'S11 OCR', stepIdx: 25 },
  { label: 'S12 AI', stepIdx: 27 },
  { label: 'S13 Map', stepIdx: 29 },
  { label: 'S14 Protect', stepIdx: 31 },
  { label: 'S15 MaskRev', stepIdx: 32 },
  { label: 'S16 Approve', stepIdx: 34 },
  { label: 'S17 FollowUp', stepIdx: 36 },
];

const PIPELINE_TRACKER_PHASES = [
  { id: 'req', label: '1. Req & Config', startIdx: 0, endIdx: 2 },
  { id: 'link', label: '2. Session & WA', startIdx: 3, endIdx: 6 },
  { id: 'form', label: '3. Dynamic Form', startIdx: 7, endIdx: 12 },
  { id: 'upload', label: '4. Secure Upload', startIdx: 13, endIdx: 17 },
  { id: 'backend', label: '5. Submit & PG DB', startIdx: 18, endIdx: 22 },
  { id: 'ocrai', label: '6. Queue, OCR & AI', startIdx: 23, endIdx: 28 },
  { id: 'validate', label: '7. Map & Protect', startIdx: 29, endIdx: 31 },
  { id: 'sync', label: '8. Review & Sync', startIdx: 32, endIdx: 39 },
];

function getNodeDims(n: SecureFormNode) {
  return {
    w: n.w ?? NODE_DEFAULT_W,
    h: n.h ?? NODE_DEFAULT_H,
  };
}

function getNodeCenter(n: SecureFormNode) {
  const { w, h } = getNodeDims(n);
  return { cx: n.x + w / 2, cy: n.y + h / 2, w, h };
}

function clampCamera(box: CameraBox): CameraBox {
  const aspect = SECURE_FORM_CANVAS_BOUNDS.height / SECURE_FORM_CANVAS_BOUNDS.width;
  const w = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, box.w));
  const h = Math.max(MIN_CAM_W * aspect, Math.min(MAX_CAM_W * aspect, box.h));
  const padX = 520;
  const padY = 380;
  const x = Math.max(-padX, Math.min(SECURE_FORM_CANVAS_BOUNDS.width - w + padX, box.x));
  const y = Math.max(-padY, Math.min(SECURE_FORM_CANVAS_BOUNDS.height - h + padY, box.y));
  return { x, y, w, h };
}

function buildEdgePath(
  edge: SecureFormEdge,
  nodeMap: Map<string, SecureFormNode>
): string {
  const src = nodeMap.get(edge.source);
  const tgt = nodeMap.get(edge.target);
  if (!src || !tgt) return '';

  const s = getNodeCenter(src);
  const t = getNodeCenter(tgt);

  if (edge.route === 'top-bus') {
    const laneTop = Math.min(src.y, tgt.y) + (edge.busOffset ?? -42);
    return `M ${s.cx} ${src.y} L ${s.cx} ${laneTop} L ${t.cx} ${laneTop} L ${t.cx} ${tgt.y}`;
  }

  if (edge.route === 'bottom-bus') {
    const busY = Math.max(src.y + s.h, tgt.y + t.h) + (edge.busOffset ?? 30);
    return `M ${s.cx} ${src.y + s.h} L ${s.cx} ${busY} L ${t.cx} ${busY} L ${t.cx} ${tgt.y + t.h}`;
  }

  if (edge.route === 'arc-up') {
    const lift = Math.min(src.y, tgt.y) + (edge.busOffset ?? -32);
    return `M ${s.cx} ${src.y} C ${s.cx} ${lift}, ${t.cx} ${lift}, ${t.cx} ${tgt.y}`;
  }

  if (edge.route === 'arc-down') {
    const drop = Math.max(src.y + s.h, tgt.y + t.h) + (edge.busOffset ?? 32);
    return `M ${s.cx} ${src.y + s.h} C ${s.cx} ${drop}, ${t.cx} ${drop}, ${t.cx} ${tgt.y + t.h}`;
  }

  const dx = t.cx - s.cx;
  const dy = t.cy - s.cy;

  if (Math.abs(dy) < 55) {
    if (dx >= 0) {
      const sx = src.x + s.w;
      const tx = tgt.x;
      const midX = (sx + tx) / 2;
      return `M ${sx} ${s.cy} C ${midX} ${s.cy}, ${midX} ${t.cy}, ${tx} ${t.cy}`;
    } else {
      const sx = src.x;
      const tx = tgt.x + t.w;
      const midX = (sx + tx) / 2;
      return `M ${sx} ${s.cy} C ${midX} ${s.cy}, ${midX} ${t.cy}, ${tx} ${t.cy}`;
    }
  }

  if (edge.route === 'step-y-first') {
    const sx = s.cx;
    const sy = dy > 0 ? src.y + s.h : src.y;
    const tx = dx >= 0 ? tgt.x : tgt.x + t.w;
    return `M ${sx} ${sy} L ${sx} ${t.cy} L ${tx} ${t.cy}`;
  }

  const sy = dy > 0 ? src.y + s.h : src.y;
  const ty = dy > 0 ? tgt.y : tgt.y + t.h;
  const midY = (sy + ty) / 2;
  return `M ${s.cx} ${sy} C ${s.cx} ${midY}, ${t.cx} ${midY}, ${t.cx} ${ty}`;
}

function renderNodeGeometry(
  node: SecureFormNode,
  stroke: string,
  fill: string,
  strokeWidth: number
) {
  const { w, h } = getNodeDims(node);

  switch (node.shape) {
    case 'database':
    case 'storage': {
      const rx = w / 2 - 4;
      const ry = 11;
      const x0 = 4;
      const x1 = w - 4;
      return (
        <g>
          <path
            d={`M ${x0} ${ry + 4} L ${x0} ${h - ry - 4} A ${rx} ${ry} 0 0 0 ${x1} ${h - ry - 4} L ${x1} ${ry + 4} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <ellipse
            cx={w / 2}
            cy={ry + 4}
            rx={rx}
            ry={ry}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <path
            d={`M ${x0} ${ry + 16} A ${rx} ${ry * 0.75} 0 0 0 ${x1} ${ry + 16}`}
            fill="none"
            stroke={stroke}
            strokeOpacity={0.4}
            strokeWidth={1}
          />
        </g>
      );
    }
    case 'decision': {
      const mx = w / 2;
      const my = h / 2;
      return (
        <polygon
          points={`${mx},2 ${w - 3},${my} ${mx},${h - 2} 3,${my}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'api': {
      const inset = 16;
      return (
        <polygon
          points={`${inset},3 ${w - inset},3 ${w - 3},${h / 2} ${w - inset},${h - 3} ${inset},${h - 3} 3,${h / 2}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'document': {
      const fold = 16;
      return (
        <g>
          <path
            d={`M 4 4 L ${w - fold - 4} 4 L ${w - 4} ${fold + 4} L ${w - 4} ${h - 4} L 4 ${h - 4} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <polyline
            points={`${w - fold - 4},4 ${w - fold - 4},${fold + 4} ${w - 4},${fold + 4}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.2}
          />
        </g>
      );
    }
    case 'queue': {
      return (
        <g>
          <rect x={10} y={2} width={w - 14} height={h - 14} rx={6} fill={fill} stroke={stroke} strokeWidth={1} strokeOpacity={0.45} />
          <rect x={4} y={10} width={w - 14} height={h - 12} rx={6} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        </g>
      );
    }
    case 'security': {
      return (
        <path
          d={`M 6 10 L ${w / 2} 2 L ${w - 6} 10 L ${w - 6} ${h - 18} C ${w - 6} ${h - 6}, ${w * 0.72} ${h - 2}, ${w / 2} ${h - 2} C ${w * 0.28} ${h - 2}, 6 ${h - 6}, 6 ${h - 18} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'external': {
      return (
        <path
          d={`M 26 ${h - 4} C 10 ${h - 4} 4 ${h - 14} 4 ${h - 26} C 4 ${h - 38} 13 ${h - 46} 23 ${h - 49} C 25 ${h - 66} 44 ${h - 74} 76 ${h - 74} C 98 ${h - 74} 118 ${h - 67} 126 ${h - 58} C 138 ${h - 66} 156 ${h - 72} 174 ${h - 68} C 192 ${h - 64} 206 ${h - 49} 206 ${h - 36} C ${w - 4} ${h - 30} ${w - 4} ${h - 12} ${w - 20} ${h - 4} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'actor': {
      return (
        <rect x={4} y={4} width={w - 8} height={h - 8} rx={h / 2 - 4} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      );
    }
    case 'frontend': {
      return (
        <g>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={8} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
          <line x1={4} y1={18} x2={w - 4} y2={18} stroke={stroke} strokeWidth={1} strokeOpacity={0.45} />
          <circle cx={14} cy={11} r={2} fill={stroke} fillOpacity={0.65} />
          <circle cx={22} cy={11} r={2} fill={stroke} fillOpacity={0.65} />
        </g>
      );
    }
    case 'ocr': {
      return (
        <g>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={8} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
          <line x1={14} y1={14} x2={w - 14} y2={14} stroke="#06B6D4" strokeWidth={1.6} strokeDasharray="4 3" />
          <line x1={14} y1={h - 14} x2={w - 14} y2={h - 14} stroke="#06B6D4" strokeWidth={1.6} strokeDasharray="4 3" />
        </g>
      );
    }
    case 'ai': {
      return (
        <g>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="6 3" />
          <line x1={22} y1={4} x2={48} y2={4} stroke="#06B6D4" strokeWidth={3} strokeLinecap="round" />
          <line x1={w - 48} y1={4} x2={w - 22} y2={4} stroke="#A855F7" strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    }
    default: {
      return (
        <rect x={4} y={4} width={w - 8} height={h - 8} rx={8} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      );
    }
  }
}

export function SecureFormArchitectureStage({
  viewMode,
  isDark,
  onSwitchToGraph,
}: SecureFormArchitectureStageProps) {
  const [trackMode, setTrackMode] = useState<TrackMode>('sequence');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [failureIndex, setFailureIndex] = useState<number>(0);
  const [approvalPathDemo, setApprovalPathDemo] = useState<'approve' | 'correct'>('approve');

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [autoZoom, setAutoZoom] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [showInspectorRail, setShowInspectorRail] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Direct-DOM 60fps Steadicam camera & unified video timeline refs (zero React 60fps stutter)
  const [zoomPercent, setZoomPercent] = useState<number>(() =>
    Math.round((SECURE_FORM_CANVAS_BOUNDS.width / SECURE_FORM_40_STEPS[0].camera.w) * 100)
  );
  const cameraRef = useRef<CameraBox>(SECURE_FORM_40_STEPS[0].camera);
  const targetCameraRef = useRef<CameraBox>(SECURE_FORM_40_STEPS[0].camera);
  const manualLerpActiveRef = useRef<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startBox: CameraBox;
    movedPx: number;
    candidateNodeId: string | null;
  } | null>(null);

  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const packetGroupRefs = useRef<Record<string, SVGGElement | null>>({});
  const packetOuterRefs = useRef<Record<string, SVGGElement | null>>({});
  const trail1Refs = useRef<Record<string, SVGCircleElement | null>>({});
  const trail2Refs = useRef<Record<string, SVGCircleElement | null>>({});
  const trackerReticleRef = useRef<SVGGElement | null>(null);
  const stepScrubFillRef = useRef<HTMLDivElement | null>(null);
  const stepPctTextRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRouteTextRef = useRef<HTMLSpanElement | null>(null);

  // Refs mirrored for 60fps loop so toggling Play/Speed/Track doesn't reset timeline
  const isPlayingRef = useRef<boolean>(isPlaying);
  const speedRef = useRef<number>(speed);
  const autoZoomRef = useRef<boolean>(autoZoom);
  const trackModeRef = useRef<TrackMode>(trackMode);
  const isDraggingRef = useRef<boolean>(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    autoZoomRef.current = autoZoom;
  }, [autoZoom]);
  useEffect(() => {
    trackModeRef.current = trackMode;
  }, [trackMode]);

  const stepElapsedMsRef = useRef<number>(0);
  const stepDurationMsRef = useRef<number>(4800);
  const manualOneShotUntilRef = useRef<number>(0);
  const stepAdvancingRef = useRef<boolean>(false);

  const nodeMap = useMemo(() => {
    const m = new Map<string, SecureFormNode>();
    for (const n of SECURE_FORM_NODES) m.set(n.id, n);
    return m;
  }, []);

  const edgeMap = useMemo(() => {
    const m = new Map<string, SecureFormEdge>();
    for (const e of SECURE_FORM_EDGES) m.set(e.id, e);
    return m;
  }, []);

  const edgePaths = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of SECURE_FORM_EDGES) {
      m.set(e.id, buildEdgePath(e, nodeMap));
    }
    return m;
  }, [nodeMap]);

  const currentFrame = useMemo(() => {
    if (trackMode === 'failures') {
      const br = SECURE_FORM_FAILURE_BRANCHES[failureIndex] ?? SECURE_FORM_FAILURE_BRANCHES[0];
      return {
        code: `${br.code} · ${br.category.toUpperCase()}`,
        title: br.title,
        simpleText: br.recoveryBehavior,
        technicalText: `Trigger: ${br.trigger} | Isolation: ${br.isolationRule} | Resume: ${br.resumeTarget}`,
        camera: br.camera,
        activeNodeIds: br.activeNodeIds,
        focusedNodeId: br.overlay.nodeId,
        errorNodeIds: br.errorNodeIds,
        waitingNodeIds: br.waitingNodeIds ?? [],
        pulsingDbIds: br.errorNodeIds.includes('pg-database') ? ['pg-database'] : ([] as string[]),
        packets: br.packets,
        overlay: br.overlay,
        visualWidget: 'none' as const,
        visualStageSubState: undefined,
        stepNo: br.code,
        pathMode: 'failure' as const,
        durationMs: 4600,
      };
    }

    const st = SECURE_FORM_40_STEPS[stepIndex] ?? SECURE_FORM_40_STEPS[0];
    let packets: PacketAnimationSpec[] = st.packets;
    let activeNodeIds = st.activeNodeIds;
    let waitingNodeIds = st.waitingNodeIds ?? [];
    if (st.stepNo === '35' && approvalPathDemo === 'correct') {
      packets = [
        { edgeId: 'e-maskedrev-approval', packetLabel: 'Request Correction (NEEDS_CORRECTION)', kind: 'waiting_path' },
        { edgeId: 'e-approval-ca', packetLabel: 'Preserve v1 -> Re-Upload v2 -> Re-OCR', kind: 'waiting_path' },
      ];
      activeNodeIds = ['masked-review', 'customer-approval', 'ca-review-queue', 'doc-upload-comp'];
      waitingNodeIds = ['masked-review', 'ca-review-queue'];
    }

    return {
      code: `STEP ${st.stepNo}/40 · ${st.sceneTag}`,
      title: st.title,
      simpleText: st.simpleExplanation,
      technicalText: st.technicalExplanation,
      camera: st.camera,
      activeNodeIds,
      focusedNodeId: st.focusedNodeId,
      errorNodeIds: st.errorNodeIds ?? [],
      waitingNodeIds,
      pulsingDbIds: st.pulsingDbIds ?? [],
      packets,
      overlay: st.overlay,
      visualWidget: st.visualWidget,
      visualStageSubState: st.visualStageSubState,
      stepNo: st.stepNo,
      pathMode: 'happy' as const,
      durationMs: st.durationMs,
    };
  }, [trackMode, stepIndex, failureIndex, approvalPathDemo]);

  const applyCameraBox = useCallback((box: CameraBox) => {
    cameraRef.current = box;
    if (svgRef.current) {
      svgRef.current.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
    }
    const nextPct = Math.round((SECURE_FORM_CANVAS_BOUNDS.width / box.w) * 100);
    setZoomPercent((prev) => (prev === nextPct ? prev : nextPct));
  }, []);

  useLayoutEffect(() => {
    applyCameraBox(cameraRef.current);
  }, [applyCameraBox]);

  // Reset timeline on frame change and compute comfortable length-normalized duration (so long hops never rush!)
  useEffect(() => {
    stepElapsedMsRef.current = 0;
    stepAdvancingRef.current = false;
    manualOneShotUntilRef.current = isPlayingRef.current ? 0 : 0.78;

    let totalLen = 0;
    for (const pkt of currentFrame.packets) {
      const p = pathRefs.current[pkt.edgeId];
      if (p) {
        try {
          totalLen += p.getTotalLength();
        } catch {
          totalLen += 320;
        }
      }
    }
    const packetCount = Math.max(1, currentFrame.packets.length);
    // Target ~210 SVG px/sec max bubble speed + departure/arrival breathing room -> smooth like video!
    const lengthBasedMs = totalLen * 4.4 + packetCount * 950;
    stepDurationMsRef.current = Math.max(4400, Math.round(currentFrame.durationMs * 1.45), Math.min(10500, lengthBasedMs));
  }, [currentFrame]);

  // Unified 60fps Video Loop: advances step timeline, glides bubbles & comet trails, and smoothly steers camera onto the active bubble!
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();

    const cubicInOut = (u: number) =>
      u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

    const tick = (now: number) => {
      const dtMs = Math.min(48, Math.max(1, now - lastNow));
      const dtSec = dtMs / 1000;
      lastNow = now;

      const durMs = Math.max(2500, stepDurationMsRef.current);

      if (isPlayingRef.current) {
        stepElapsedMsRef.current += dtMs * speedRef.current;
      } else if (manualOneShotUntilRef.current > 0) {
        const targetMs = durMs * manualOneShotUntilRef.current;
        if (stepElapsedMsRef.current < targetMs) {
          stepElapsedMsRef.current = Math.min(targetMs, stepElapsedMsRef.current + dtMs * Math.max(1, speedRef.current));
        } else {
          manualOneShotUntilRef.current = 0;
        }
      }

      const rawT = Math.max(0, Math.min(1, stepElapsedMsRef.current / durMs));

      // Update 60fps scrubber DOM directly without React state re-renders
      if (stepScrubFillRef.current) {
        stepScrubFillRef.current.style.width = `${(rawT * 100).toFixed(2)}%`;
      }
      if (stepPctTextRef.current) {
        stepPctTextRef.current.textContent = `${Math.round(rawT * 100)}%`;
      }

      const packets = currentFrame.packets;
      const n = packets.length;

      let leadBubbleX: number | null = null;
      let leadBubbleY: number | null = null;
      let leadEdgeId: string | null = null;
      let leadDist = 0;

      packets.forEach((pkt, idx) => {
        const key = `${pkt.edgeId}__${idx}`;
        const pathEl = pathRefs.current[pkt.edgeId];
        const grpEl = packetGroupRefs.current[key];
        const outerEl = packetOuterRefs.current[key];
        if (!pathEl || !grpEl) return;

        const len = pathEl.getTotalLength();
        if (len <= 0) return;

        // Clean staggered windows so multiple packets travel smoothly one after another within the step
        let winStart = 0.06;
        let winEnd = 0.88;
        if (n > 1) {
          const span = Math.min(0.56, 0.84 / (0.62 * (n - 1) + 1));
          winStart = 0.04 + idx * span * 0.62;
          winEnd = Math.min(0.92, winStart + span);
        }

        const u = Math.max(0, Math.min(1, (rawT - winStart) / Math.max(0.05, winEnd - winStart)));
        const progress = cubicInOut(u);

        const pt = pathEl.getPointAtLength(progress * len);
        grpEl.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);

        // Smooth fade-in before launch, full visibility in flight & arrival
        if (outerEl) {
          const op = rawT < winStart - 0.03 ? 0.25 : 1;
          outerEl.setAttribute('opacity', String(op));
        }

        const t1 = trail1Refs.current[key];
        if (t1) {
          const p1 = Math.max(0, progress - 0.03);
          const pt1 = pathEl.getPointAtLength(p1 * len);
          t1.setAttribute('cx', String(pt1.x));
          t1.setAttribute('cy', String(pt1.y));
        }

        const t2 = trail2Refs.current[key];
        if (t2) {
          const p2 = Math.max(0, progress - 0.065);
          const pt2 = pathEl.getPointAtLength(p2 * len);
          t2.setAttribute('cx', String(pt2.x));
          t2.setAttribute('cy', String(pt2.y));
        }

        // Select which bubble the Steadicam tracks right now
        const isInFlight = u > 0 && u < 1;
        if (
          leadBubbleX === null ||
          isInFlight ||
          (rawT >= winStart && leadEdgeId === null) ||
          (u >= 1 && rawT >= winStart)
        ) {
          leadBubbleX = pt.x;
          leadBubbleY = pt.y;
          leadEdgeId = pkt.edgeId;
          leadDist = len;
        }
      });

      // Position glowing bubble-tracker reticle on the tracked bubble
      if (trackerReticleRef.current) {
        if (leadBubbleX !== null && leadBubbleY !== null && autoZoomRef.current) {
          trackerReticleRef.current.setAttribute('transform', `translate(${leadBubbleX}, ${leadBubbleY})`);
          trackerReticleRef.current.setAttribute('opacity', '1');
        } else {
          trackerReticleRef.current.setAttribute('opacity', '0');
        }
      }

      if (bubbleRouteTextRef.current) {
        if (leadEdgeId) {
          const edge = edgeMap.get(leadEdgeId);
          const srcLabel = edge ? nodeMap.get(edge.source)?.label ?? edge.source : '';
          const tgtLabel = edge ? nodeMap.get(edge.target)?.label ?? edge.target : '';
          bubbleRouteTextRef.current.textContent = edge
            ? `${srcLabel} → ${tgtLabel}`
            : currentFrame.title;
        } else {
          bubbleRouteTextRef.current.textContent = currentFrame.title;
        }
      }

      // Smooth Steadicam Camera Tracking
      if (!isDraggingRef.current) {
        if (autoZoomRef.current) {
          const aspect = SECURE_FORM_CANVAS_BOUNDS.height / SECURE_FORM_CANVAS_BOUNDS.width;
          // Comfortable tracking zoom window that expands gently for very long cross-lane hops
          const idealW = leadDist > 1200 ? 1560 : 1340;
          const trackW = Math.max(1060, Math.min(1680, Math.round((currentFrame.camera.w * 0.35 + idealW * 0.65))));
          const trackH = trackW * aspect;

          const camCenterX = currentFrame.camera.x + currentFrame.camera.w / 2;
          const camCenterY = currentFrame.camera.y + currentFrame.camera.h / 2;

          // 88% locked onto the traveling bubble + 12% gentle anticipation of the step context
          const focusX = leadBubbleX !== null ? leadBubbleX * 0.88 + camCenterX * 0.12 : camCenterX;
          const focusY = leadBubbleY !== null ? leadBubbleY * 0.88 + camCenterY * 0.12 : camCenterY;

          const desired = clampCamera({
            x: focusX - trackW / 2,
            y: focusY - trackH / 2,
            w: trackW,
            h: trackH,
          });
          targetCameraRef.current = desired;

          const cur = cameraRef.current;
          // Critically smooth Steadicam damping (~4.2 rad/sec): zero snap, zero jitter
          const alpha = 1 - Math.exp(-dtSec * 4.2);
          applyCameraBox({
            x: cur.x + (desired.x - cur.x) * alpha,
            y: cur.y + (desired.y - cur.y) * alpha,
            w: cur.w + (desired.w - cur.w) * alpha,
            h: cur.h + (desired.h - cur.h) * alpha,
          });
        } else if (manualLerpActiveRef.current) {
          const cur = cameraRef.current;
          const tgt = targetCameraRef.current;
          const alpha = 1 - Math.exp(-dtSec * 10);
          const next: CameraBox = {
            x: cur.x + (tgt.x - cur.x) * alpha,
            y: cur.y + (tgt.y - cur.y) * alpha,
            w: cur.w + (tgt.w - cur.w) * alpha,
            h: cur.h + (tgt.h - cur.h) * alpha,
          };
          applyCameraBox(next);
          if (
            Math.abs(tgt.x - next.x) < 0.4 &&
            Math.abs(tgt.y - next.y) < 0.4 &&
            Math.abs(tgt.w - next.w) < 0.4
          ) {
            applyCameraBox(tgt);
            manualLerpActiveRef.current = false;
          }
        }
      }

      // Seamlessly advance to next step when bubble finishes its journey
      if (isPlayingRef.current && rawT >= 1 && !stepAdvancingRef.current) {
        stepAdvancingRef.current = true;
        if (trackModeRef.current === 'sequence') {
          setStepIndex((prev) => (prev + 1) % SECURE_FORM_40_STEPS.length);
        } else {
          setFailureIndex((prev) => (prev + 1) % SECURE_FORM_FAILURE_BRANCHES.length);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [currentFrame, applyCameraBox, edgeMap, nodeMap]);

  // Zoom around a normalized viewport anchor (0.5, 0.5 for buttons; cursor position for wheel!)
  const zoomAroundAnchor = useCallback(
    (factor: number, normX = 0.5, normY = 0.5, immediate = false) => {
      setAutoZoom(false);
      const cur = immediate ? cameraRef.current : targetCameraRef.current;
      const clampedW = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, cur.w * factor));
      const actualFactor = clampedW / cur.w;
      const newW = cur.w * actualFactor;
      const newH = cur.h * actualFactor;

      const anchorSvgX = cur.x + cur.w * normX;
      const anchorSvgY = cur.y + cur.h * normY;

      const next = clampCamera({
        x: anchorSvgX - newW * normX,
        y: anchorSvgY - newH * normY,
        w: newW,
        h: newH,
      });
      targetCameraRef.current = next;
      if (immediate) {
        manualLerpActiveRef.current = false;
        applyCameraBox(next);
      } else {
        manualLerpActiveRef.current = true;
      }
    },
    [applyCameraBox]
  );

  // Non-passive wheel listener so wheel zoom ALWAYS works smoothly toward cursor without scrolling page
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (
        e.shiftKey ||
        (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4 && Math.abs(e.deltaX) > 2)
      ) {
        setAutoZoom(false);
        manualLerpActiveRef.current = false;
        const cur = cameraRef.current;
        const scaleX = cur.w / rect.width;
        const scaleY = cur.h / rect.height;
        const next = clampCamera({
          ...cur,
          x: cur.x + e.deltaX * scaleX,
          y: cur.y + e.deltaY * scaleY,
        });
        targetCameraRef.current = next;
        applyCameraBox(next);
        return;
      }

      const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const clampedDelta = Math.max(-120, Math.min(120, e.deltaY));
      const factor = Math.exp(clampedDelta * 0.0022);
      zoomAroundAnchor(factor, normX, normY, true);
    };

    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomAroundAnchor, applyCameraBox]);

  const handleFitView = useCallback(() => {
    setAutoZoom(false);
    targetCameraRef.current = clampCamera({
      x: -40,
      y: -30,
      w: SECURE_FORM_CANVAS_BOUNDS.width + 80,
      h: SECURE_FORM_CANVAS_BOUNDS.height + 60,
    });
    manualLerpActiveRef.current = true;
  }, []);

  // Drag-to-pan from ANYWHERE on canvas (including over nodes! Click <6px pins/unpins node)
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const nodeEl = (e.target as HTMLElement).closest('[data-node-id]') as HTMLElement | null;
    const candidateNodeId = nodeEl?.getAttribute('data-node-id') ?? null;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    manualLerpActiveRef.current = false;
    isDraggingRef.current = true;

    panStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startBox: { ...cameraRef.current },
      movedPx: 0,
      candidateNodeId,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pan = panStateRef.current;
    if (!pan || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dxPx = e.clientX - pan.startX;
    const dyPx = e.clientY - pan.startY;
    pan.movedPx = Math.hypot(dxPx, dyPx);

    if (pan.movedPx > 4) {
      setAutoZoom(false);
    }

    const scale = Math.max(pan.startBox.w / rect.width, pan.startBox.h / rect.height);
    const nextBox = clampCamera({
      ...pan.startBox,
      x: pan.startBox.x - dxPx * scale,
      y: pan.startBox.y - dyPx * scale,
    });

    targetCameraRef.current = nextBox;
    applyCameraBox(nextBox);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const pan = panStateRef.current;
    if (!pan) return;

    try {
      if (e.currentTarget.hasPointerCapture(pan.pointerId)) {
        e.currentTarget.releasePointerCapture(pan.pointerId);
      }
    } catch {
      // Ignore
    }

    if (pan.movedPx < 6) {
      if (pan.candidateNodeId) {
        const nextPin = pinnedNodeId === pan.candidateNodeId ? null : pan.candidateNodeId;
        setPinnedNodeId(nextPin);
        if (nextPin) setShowInspectorRail(true);
      } else {
        setPinnedNodeId(null);
      }
    }

    panStateRef.current = null;
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  const handlePrev = () => {
    setIsPlaying(false);
    if (trackMode === 'sequence') setStepIndex((p) => Math.max(0, p - 1));
    else setFailureIndex((p) => Math.max(0, p - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    if (trackMode === 'sequence') setStepIndex((p) => Math.min(SECURE_FORM_40_STEPS.length - 1, p + 1));
    else setFailureIndex((p) => Math.min(SECURE_FORM_FAILURE_BRANCHES.length - 1, p + 1));
  };

  const handleRestart = () => {
    setPinnedNodeId(null);
    setAutoZoom(true);
    stepElapsedMsRef.current = 0;
    if (trackMode === 'sequence') setStepIndex(0);
    else setFailureIndex(0);
    setIsPlaying(true);
  };

  const handleScrubStep = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    manualOneShotUntilRef.current = 0;
    stepElapsedMsRef.current = ratio * stepDurationMsRef.current;
  };

  const activeOverlay: NodeOverlaySpec | null = useMemo(() => {
    if (pinnedNodeId) {
      const n = nodeMap.get(pinnedNodeId);
      if (n) {
        return {
          nodeId: n.id,
          title: n.internalSpec.title,
          statusTag: n.internalSpec.badge,
          rows: n.internalSpec.lines.map((line, i) => ({
            key: `Spec ${i + 1}`,
            value: line,
            tone: 'cyan' as const,
          })),
          sqlBlock: n.internalSpec.sqlSnippet ?? n.internalSpec.jsonSnippet,
        };
      }
    }
    return currentFrame.overlay;
  }, [pinnedNodeId, nodeMap, currentFrame.overlay]);

  const activeEdgeSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of currentFrame.packets) s.add(p.edgeId);
    return s;
  }, [currentFrame.packets]);

  // Cumulative traversed nodes up to current step so the workflow path lights up smoothly!
  const traversedNodeSet = useMemo(() => {
    const s = new Set<string>();
    if (trackMode === 'sequence') {
      for (let i = 0; i <= stepIndex; i++) {
        for (const id of SECURE_FORM_40_STEPS[i].activeNodeIds) s.add(id);
      }
    }
    return s;
  }, [trackMode, stepIndex]);

  const activeNodeSet = useMemo(() => new Set(currentFrame.activeNodeIds), [currentFrame.activeNodeIds]);
  const errorNodeSet = useMemo(() => new Set(currentFrame.errorNodeIds), [currentFrame.errorNodeIds]);
  const waitingNodeSet = useMemo(() => new Set(currentFrame.waitingNodeIds), [currentFrame.waitingNodeIds]);
  const pulsingDbSet = useMemo(() => new Set(currentFrame.pulsingDbIds), [currentFrame.pulsingDbIds]);

  // Live Entity & Trace Tracker derived from current step
  const traceStatus = useMemo(() => {
    if (trackMode === 'failures') {
      const br = SECURE_FORM_FAILURE_BRANCHES[failureIndex] ?? SECURE_FORM_FAILURE_BRANCHES[0];
      return {
        session: 'RECOVERY',
        pan: br.id === 'err-14' ? 'RETRYING' : 'ISOLATED',
        aadhaar: br.id === 'err-14' ? 'COMPLETED' : 'PRESERVED',
        pgTx: br.id === 'err-11' ? 'ROLLED BACK' : 'SAFE',
        ocrAi: br.category,
        sync: br.resumeTarget,
      };
    }
    const s = stepIndex + 1; // 1..40
    return {
      session: s < 4 ? 'PENDING' : s < 9 ? 'LINK SENT' : 'ACTIVE',
      pan: s < 13 ? 'REQUIRED' : s < 14 ? 'VALIDATING' : s < 27 ? 'UPLOADED' : s < 35 ? 'EXTRACTED' : 'VERIFIED',
      aadhaar: s < 15 ? 'REQUIRED' : s < 16 ? 'VALIDATING' : s < 28 ? 'UPLOADED' : s < 35 ? 'EXTRACTED' : 'VERIFIED',
      pgTx: s < 22 ? 'WAITING' : s < 36 ? 'SUB COMMITTED' : 'SYNCED',
      ocrAi: s < 26 ? 'QUEUED' : s === 26 ? 'CLASSIFY' : s === 27 ? 'OCR TEXT' : s < 30 ? 'AI JSON OK' : 'VALIDATED',
      sync: s < 33 ? 'PENDING' : s < 35 ? 'MASKED REV' : s < 37 ? 'APPROVED' : 'PART A/B READY',
    };
  }, [trackMode, stepIndex, failureIndex]);

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-50 flex flex-col bg-[#050505] text-zinc-100'
    : 'flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-zinc-100';

  const progressPct =
    trackMode === 'sequence'
      ? Math.round(((stepIndex + 1) / SECURE_FORM_40_STEPS.length) * 100)
      : Math.round(((failureIndex + 1) / SECURE_FORM_FAILURE_BRANCHES.length) * 100);

  return (
    <div className={containerClass}>
      {/* TOP ANIMATION STATUS & CONTROLS BAR */}
      <div className="shrink-0 px-3 lg:px-4 py-2 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span
              className={`font-semibold ${
                currentFrame.pathMode === 'failure'
                  ? 'text-red-500'
                  : 'text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {currentFrame.code}
            </span>
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
              {currentFrame.title}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400 truncate mt-0.5">
            {viewMode === 'technical' ? currentFrame.technicalText : currentFrame.simpleText}
          </p>
        </div>

        {/* TRACK & TRANSPORT CONTROLS */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setTrackMode('sequence')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode === 'sequence'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              40-Step Happy Flow
            </button>
            <button
              type="button"
              onClick={() => setTrackMode('failures')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode === 'failures'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              21 Error & Recovery
            </button>
          </div>

          <button
            type="button"
            onClick={handleRestart}
            title="Restart"
            aria-label="Restart"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handlePrev}
            title="Previous step"
            aria-label="Previous step"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-200 dark:hover:bg-white text-white dark:text-zinc-950 text-[11px] font-semibold whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            title="Next step"
            aria-label="Next step"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-1.5 py-1 text-[10.5px] font-mono tabular-nums rounded ${
                  speed === s
                    ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => zoomAroundAnchor(1.22, 0.5, 0.5, false)}
            title="Zoom out"
            aria-label="Zoom out"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[10.5px] tabular-nums text-slate-500 dark:text-zinc-400 min-w-[42px] text-center">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => zoomAroundAnchor(0.8, 0.5, 0.5, false)}
            title="Zoom in"
            aria-label="Zoom in"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            Fit All
          </button>
          <button
            type="button"
            onClick={() => setAutoZoom((z) => !z)}
            title="Smoothly track the traveling data bubble like video"
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 ${
              autoZoom
                ? 'border-zinc-400 dark:border-zinc-500 bg-zinc-200/70 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Track Bubble</span>
          </button>
          <button
            type="button"
            onClick={() => setShowInspectorRail((v) => !v)}
            title={showInspectorRail ? 'Hide side inspector panel' : 'Show side inspector panel'}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 ${
              showInspectorRail
                ? 'border-zinc-400 dark:border-zinc-500 bg-zinc-200/70 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
            }`}
          >
            {showInspectorRail ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span>Details</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            title={isFullscreen ? 'Exit full screen' : 'Full screen architecture'}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          {onSwitchToGraph && !isFullscreen && (
            <button
              type="button"
              onClick={onSwitchToGraph}
              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Graph View
            </button>
          )}
        </div>
      </div>

      {/* LIVE WORKFLOW & APPLICATION TRACE TRACKER BAR */}
      <div className="shrink-0 px-3 lg:px-4 py-1.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-[#08080A] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* 8-Phase Interactive Pipeline Tracker */}
          {trackMode === 'sequence' ? (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {PIPELINE_TRACKER_PHASES.map((phase) => {
                const isDone = stepIndex > phase.endIdx;
                const isCurrent = stepIndex >= phase.startIdx && stepIndex <= phase.endIdx;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(phase.startIdx);
                    }}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap shrink-0 border transition-all ${
                      isCurrent
                        ? 'bg-zinc-200 dark:bg-zinc-800 border-zinc-400 dark:border-zinc-500 text-zinc-950 dark:text-white font-semibold shadow-xs'
                        : isDone
                        ? 'bg-emerald-950/35 border-emerald-800/60 text-emerald-400'
                        : 'bg-white/60 dark:bg-zinc-900/70 border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                    ) : isCurrent ? (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-zinc-600 shrink-0" />
                    )}
                    <span>{phase.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[10.5px] font-mono text-red-400 font-semibold">
              FAILURE & RECOVERY TRACKER · {failureIndex + 1} / {SECURE_FORM_FAILURE_BRANCHES.length} ISOLATED BRANCHES
            </div>
          )}

          {/* Live Entity State Tracker for SPC-2026-00125 */}
          <div className="hidden xl:flex items-center gap-2 font-mono text-[10px] shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-800">
              APP: SPC-2026-00125
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              SESSION: <strong className="text-emerald-400">{traceStatus.session}</strong>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              PAN: <strong className="text-zinc-100">{traceStatus.pan}</strong>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              AADHAAR: <strong className="text-zinc-100">{traceStatus.aadhaar}</strong>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              OCR/AI: <strong className="text-purple-300">{traceStatus.ocrAi}</strong>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              STATUS: <strong className="text-amber-300">{traceStatus.sync}</strong>
            </span>
          </div>
        </div>

        {/* Live Bubble Video Scrubber + Overall Pipeline Progress */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 shrink-0 max-w-[270px] truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span ref={bubbleRouteTextRef} className="truncate text-zinc-300">
              {currentFrame.title}
            </span>
          </div>
          <div
            onClick={handleScrubStep}
            title="Click to scrub within current step"
            className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden cursor-pointer relative"
          >
            <div
              ref={stepScrubFillRef}
              className={`h-full rounded-full ${
                trackMode === 'failures' ? 'bg-red-500' : 'bg-gradient-to-r from-zinc-400 via-white to-emerald-400'
              }`}
              style={{ width: '0%' }}
            />
          </div>
          <span
            ref={stepPctTextRef}
            className="text-[10px] font-mono tabular-nums text-zinc-400 w-8 text-right shrink-0"
          >
            0%
          </span>
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <span className="text-[9.5px] font-mono text-zinc-500">TOTAL</span>
            <div className="w-20 h-1 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full transition-all duration-500 ease-out rounded-full bg-emerald-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* MAIN INTERACTIVE ARCHITECTURE CANVAS + NON-OVERLAPPING DOCKED SIDE INSPECTOR */}
      <div className="flex-1 min-h-0 flex overflow-hidden bg-slate-50 dark:bg-[#050505]">
        <div className="flex-1 min-w-0 relative overflow-hidden bg-slate-50 dark:bg-[#050505]">
        <svg
          ref={svgRef}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className={`w-full h-full select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <defs>
            <pattern id="sf-blueprint-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.15" fill={isDark ? '#242429' : '#CBD5E1'} />
            </pattern>
            {Object.entries(FLOW_COLORS).map(([kind, cfg]) => (
              <marker
                key={kind}
                id={`sf-arrow-${kind}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={cfg.stroke} />
              </marker>
            ))}
          </defs>

          <rect
            x={-800}
            y={-800}
            width={SECURE_FORM_CANVAS_BOUNDS.width + 1600}
            height={SECURE_FORM_CANVAS_BOUNDS.height + 1600}
            fill="url(#sf-blueprint-grid)"
          />

          {/* 5 Architectural Swimlanes */}
          {SECURE_FORM_SWIMLANES.map((lane) => (
            <g key={lane.id}>
              <rect
                x={20}
                y={lane.y}
                width={SECURE_FORM_CANVAS_BOUNDS.width - 40}
                height={lane.h}
                rx={12}
                fill={isDark ? '#0B0B0E' : '#FFFFFF'}
                fillOpacity={isDark ? 0.72 : 0.75}
                stroke={lane.accent}
                strokeOpacity={0.22}
                strokeWidth={1.2}
              />
              <text
                x={38}
                y={lane.y + 22}
                fill={lane.accent}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                letterSpacing="0.06em"
              >
                {lane.title}
              </text>
            </g>
          ))}

          {/* Directional Edges with Smooth Transitions */}
          {SECURE_FORM_EDGES.map((edge) => {
            const pathD = edgePaths.get(edge.id) ?? '';
            const isActive = activeEdgeSet.has(edge.id);
            const flowStyle = FLOW_COLORS[edge.kind];
            return (
              <g key={edge.id}>
                {isActive && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={flowStyle.stroke}
                    strokeWidth={9}
                    strokeOpacity={0.2}
                    strokeLinecap="round"
                  />
                )}
                <path
                  ref={(el) => {
                    pathRefs.current[edge.id] = el;
                  }}
                  d={pathD}
                  fill="none"
                  stroke={flowStyle.stroke}
                  strokeWidth={isActive ? 2.6 : 1.3}
                  strokeOpacity={isActive ? 0.96 : 0.32}
                  strokeDasharray={flowStyle.dash}
                  markerEnd={`url(#sf-arrow-${edge.kind})`}
                  style={{ transition: 'stroke-opacity 350ms ease, stroke-width 300ms ease' }}
                />
                {isActive && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={flowStyle.stroke}
                    strokeWidth={3}
                    strokeDasharray="7 8"
                    strokeOpacity={0.58}
                    className="edge-flow-active"
                  />
                )}
              </g>
            );
          })}

          {/* 35 Architectural Nodes */}
          {SECURE_FORM_NODES.map((node) => {
            const { w, h } = getNodeDims(node);
            const isErr = errorNodeSet.has(node.id);
            const isWait = waitingNodeSet.has(node.id);
            const isActive = activeNodeSet.has(node.id) || currentFrame.focusedNodeId === node.id;
            const isTraversed = traversedNodeSet.has(node.id);
            const isPulsingDb = pulsingDbSet.has(node.id);
            const isPinned = pinnedNodeId === node.id;

            const stroke = isErr
              ? '#EF4444'
              : isWait
              ? '#F59E0B'
              : NODE_CATEGORY_ACCENT[node.category];

            const fill = isErr
              ? isDark
                ? '#1F0C10'
                : '#FEF2F2'
              : isWait
              ? isDark
                ? '#1E170A'
                : '#FFFBEB'
              : isDark
              ? '#121216'
              : '#FFFFFF';

            const highlighted = isActive || isErr || isWait || isPinned;
            const strokeWidth = highlighted ? 2.5 : isTraversed ? 1.8 : 1.25;

            return (
              <g
                key={node.id}
                data-node-id={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                style={{
                  opacity: highlighted ? 1 : isTraversed ? 0.92 : 0.72,
                  transition: 'opacity 380ms ease',
                }}
              >
                {(highlighted || isPulsingDb) && (
                  <rect
                    x={-5}
                    y={-5}
                    width={w + 10}
                    height={h + 10}
                    rx={14}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isPulsingDb ? 3 : 2}
                    strokeOpacity={isPulsingDb ? 0.6 : 0.42}
                    className={isActive || isPulsingDb ? 'node-active-halo' : undefined}
                  />
                )}

                {renderNodeGeometry(node, stroke, fill, strokeWidth)}

                {/* Component Number Badge */}
                <text
                  x={14}
                  y={16}
                  fill={stroke}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  #{String(node.componentNo).padStart(2, '0')}
                </text>

                {isTraversed && !isActive && !isErr && (
                  <circle cx={w - 14} cy={14} r={4} fill="#10B981" />
                )}

                <text
                  x={w / 2}
                  y={node.shape === 'database' || node.shape === 'storage' ? h / 2 + 4 : h / 2 - 4}
                  textAnchor="middle"
                  fill={isDark ? '#F1F5F9' : '#0F172A'}
                  fontSize="11.2"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.label.length > 30 ? `${node.label.slice(0, 29)}…` : node.label}
                </text>
                <text
                  x={w / 2}
                  y={node.shape === 'database' || node.shape === 'storage' ? h / 2 + 20 : h / 2 + 14}
                  textAnchor="middle"
                  fill={isErr ? '#FCA5A5' : isWait ? '#FCD34D' : isDark ? '#94A3B8' : '#475569'}
                  fontSize="9.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {node.sublabel}
                </text>

                {(isErr || isWait) && (
                  <text
                    x={w / 2}
                    y={-9}
                    textAnchor="middle"
                    fill={isErr ? '#EF4444' : '#F59E0B'}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {isErr ? 'FAILED / RECOVERY' : 'WAITING / REVIEW'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Travelling Data Packets + Smooth Comet Trails + Bubble Tracker Reticle */}
          {currentFrame.packets.map((pkt, idx) => {
            const key = `${pkt.edgeId}__${idx}`;
            const edge = SECURE_FORM_EDGES.find((e) => e.id === pkt.edgeId);
            const flowKind = pkt.kind ?? edge?.kind ?? 'process';
            const color = FLOW_COLORS[flowKind].stroke;
            const pillW = Math.min(310, Math.max(130, pkt.packetLabel.length * 6.7 + 24));
            return (
              <g
                key={key}
                ref={(el) => {
                  packetOuterRefs.current[key] = el;
                }}
                className="pointer-events-none"
                style={{ transition: 'opacity 220ms ease' }}
              >
                <circle
                  ref={(el) => {
                    trail2Refs.current[key] = el;
                  }}
                  r={3.8}
                  fill={color}
                  fillOpacity={0.25}
                />
                <circle
                  ref={(el) => {
                    trail1Refs.current[key] = el;
                  }}
                  r={5}
                  fill={color}
                  fillOpacity={0.5}
                />
                <g
                  ref={(el) => {
                    packetGroupRefs.current[key] = el;
                  }}
                >
                  <circle r={12} fill={color} fillOpacity={0.3} />
                  <circle r={6} fill={color} stroke="#FFFFFF" strokeWidth={1.8} />
                  <g transform={`translate(${-pillW / 2}, -30)`}>
                    <rect
                      width={pillW}
                      height={20}
                      rx={5}
                      fill={isDark ? '#111115' : '#18181B'}
                      stroke={color}
                      strokeWidth={1.2}
                    />
                    <text
                      x={pillW / 2}
                      y={13.5}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {pkt.packetLabel}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}

          {/* Steadicam Bubble-Tracker Focus Ring */}
          <g ref={trackerReticleRef} opacity={0} className="pointer-events-none">
            <circle
              r={26}
              fill="none"
              stroke="#E4E4E7"
              strokeOpacity={0.55}
              strokeWidth={1.2}
              strokeDasharray="5 4"
            />
          </g>
        </svg>

        {/* Compact Legend & Pan/Zoom Hint */}
        <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-[#0A0A0C]/90 text-[10.5px] font-mono text-slate-600 dark:text-zinc-300 absolute bottom-3 left-3 pointer-events-none">
          <span className="flex items-center gap-1 text-zinc-400">
            <Move className="w-3 h-3" /> Drag to pan · Scroll to zoom
          </span>
          <span className="text-blue-400">Blue: API/Backend</span>
          <span className="text-purple-400">Purple: AI/Validator</span>
          <span className="text-cyan-400">Cyan: Form/OCR/Docs</span>
          <span className="text-emerald-400">Green: DB/Protection</span>
          <span className="text-amber-400">Amber: Customer/CA</span>
        </div>
        </div>

        {/* DOCKED SIDE INSPECTOR RAIL — NEVER COVERS NODES, ARROWS, OR TRAVELING BUBBLES */}
        {showInspectorRail && (activeOverlay || currentFrame.visualWidget !== 'none') && (
          <aside className="w-[310px] lg:w-[350px] xl:w-[390px] shrink-0 border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] flex flex-col min-h-0">
            <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
                Step &amp; Node Inspector
              </span>
              <button
                type="button"
                onClick={() => setShowInspectorRail(false)}
                title="Close side inspector"
                aria-label="Close side inspector"
                className="p-1 rounded hover:bg-slate-200/60 dark:hover:bg-zinc-800 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {activeOverlay && (
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#111114] text-slate-900 dark:text-zinc-100 p-3 text-[11px] space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-1.5">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {activeOverlay.title}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] text-emerald-500 dark:text-emerald-400">
                        {activeOverlay.statusTag}
                      </span>
                      {pinnedNodeId && (
                        <button
                          type="button"
                          onClick={() => setPinnedNodeId(null)}
                          className="text-[10px] font-mono text-zinc-400 hover:text-white"
                        >
                          Unpin
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1 font-mono text-[10px]">
                    {activeOverlay.rows.map((r) => (
                      <div key={r.key} className="flex items-start justify-between gap-2">
                        <span className="text-zinc-500 dark:text-zinc-400 shrink-0">{r.key}:</span>
                        <span
                          className={`text-right ${
                            r.tone === 'green'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : r.tone === 'amber'
                              ? 'text-amber-600 dark:text-amber-300'
                              : r.tone === 'red'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-700 dark:text-zinc-200'
                          }`}
                        >
                          {r.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  {activeOverlay.sqlBlock && (
                    <pre className="rounded bg-black/80 border border-zinc-800 p-2 font-mono text-[9.5px] text-emerald-300 overflow-x-auto leading-snug">
                      {activeOverlay.sqlBlock}
                    </pre>
                  )}
                </div>
              )}

              <SecureFormOverlays
                mode={currentFrame.visualWidget}
                subState={currentFrame.visualStageSubState}
                stepNo={currentFrame.stepNo}
                isDark={isDark}
                approvalPathDemo={approvalPathDemo}
                onToggleApprovalPathDemo={setApprovalPathDemo}
              />
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM 17-SCENE JUMP BAR + 40-STEP TIMELINE / 21 FAILURE BRANCHES */}
      <div className="shrink-0 px-3 lg:px-4 py-2 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] space-y-1.5">
        {trackMode === 'sequence' && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-mono text-zinc-400 shrink-0 mr-1">SCENES 1–17:</span>
            {SCENE_QUICK_JUMPS.map((sc) => {
              const isCurrentScene =
                stepIndex >= sc.stepIdx &&
                (SCENE_QUICK_JUMPS.find((n) => n.stepIdx > sc.stepIdx)?.stepIdx ?? 999) > stepIndex;
              return (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(sc.stepIdx);
                  }}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] whitespace-nowrap shrink-0 border transition-colors ${
                    isCurrentScene
                      ? 'bg-zinc-900 dark:bg-zinc-200 border-zinc-700 dark:border-zinc-300 text-white dark:text-zinc-950 font-semibold'
                      : 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {trackMode === 'sequence'
            ? SECURE_FORM_40_STEPS.map((st, idx) => (
                <button
                  key={st.stepNo}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(idx);
                  }}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    stepIndex === idx
                      ? 'bg-zinc-900 dark:bg-zinc-200 border-zinc-700 dark:border-zinc-300 text-white dark:text-zinc-950 font-semibold'
                      : idx < stepIndex
                      ? 'bg-emerald-950/35 border-emerald-800/60 text-emerald-400'
                      : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {st.shortTitle}
                </button>
              ))
            : SECURE_FORM_FAILURE_BRANCHES.map((br, idx) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFailureIndex(idx);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    failureIndex === idx
                      ? br.waitingNodeIds?.length
                        ? 'bg-amber-600 border-amber-500 text-white'
                        : 'bg-red-600 border-red-500 text-white'
                      : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {br.code}: {br.title}
                </button>
              ))}
        </div>
      </div>
    </div>
  );
}
