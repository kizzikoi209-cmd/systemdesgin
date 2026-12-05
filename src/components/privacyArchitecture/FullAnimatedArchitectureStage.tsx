import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ANIMATION_SCENES,
  CANVAS_BOUNDS,
  CUSTOMER_MESSAGES,
  FAILURE_RECOVERY_BRANCHES,
  FULL_EDGES,
  FULL_NODES,
  MESSAGE_5_20_HOPS,
  SWIMLANES,
  type CameraBox,
  type FlowSemanticKind,
  type FullSystemEdge,
  type FullSystemNode,
  type NodeOverlaySpec,
  type PacketAnimationSpec,
} from '../../data/privacyFullSystemData';
import type { ViewMode } from '../../types/architecture';

interface FullAnimatedArchitectureStageProps {
  viewMode: ViewMode;
  isDark: boolean;
  onSwitchToLegacyGraph?: () => void;
}

type StageTrackMode = 'scenes' | 'messages' | 'failures';

const NODE_DEFAULT_W = 192;
const NODE_DEFAULT_H = 78;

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

const NODE_CATEGORY_ACCENT: Record<FullSystemNode['category'], string> = {
  app: '#3B82F6',
  api: '#A855F7',
  document: '#06B6D4',
  data: '#10B981',
  human: '#F59E0B',
  error: '#EF4444',
  waiting: '#F59E0B',
  neutral: '#64748B',
};

const SPEEDS = [0.5, 1, 1.5, 2];

function getNodeDims(n: FullSystemNode) {
  return {
    w: n.w ?? NODE_DEFAULT_W,
    h: n.h ?? NODE_DEFAULT_H,
  };
}

function getNodeCenter(n: FullSystemNode) {
  const { w, h } = getNodeDims(n);
  return { cx: n.x + w / 2, cy: n.y + h / 2, w, h };
}

function buildEdgePath(
  edge: FullSystemEdge,
  nodeMap: Map<string, FullSystemNode>
): string {
  const src = nodeMap.get(edge.source);
  const tgt = nodeMap.get(edge.target);
  if (!src || !tgt) return '';

  const s = getNodeCenter(src);
  const t = getNodeCenter(tgt);

  // Special explicit bus routes to keep multi-hop return paths crystal clear
  if (edge.route === 'top-bus') {
    const laneTop = Math.min(src.y, tgt.y) + (edge.busOffset ?? -46);
    const sx = s.cx;
    const sy = src.y;
    const tx = t.cx;
    const ty = tgt.y;
    return `M ${sx} ${sy} L ${sx} ${laneTop} L ${tx} ${laneTop} L ${tx} ${ty}`;
  }

  if (edge.route === 'bottom-bus') {
    const busY = Math.max(src.y + s.h, tgt.y + t.h) + (edge.busOffset ?? 34);
    const sx = s.cx;
    const sy = src.y + s.h;
    const tx = t.cx;
    const ty = tgt.y + t.h;
    return `M ${sx} ${sy} L ${sx} ${busY} L ${tx} ${busY} L ${tx} ${ty}`;
  }

  if (edge.route === 'arc-up') {
    const lift = Math.min(src.y, tgt.y) + (edge.busOffset ?? -26);
    const sx = s.cx;
    const sy = src.y;
    const tx = t.cx;
    const ty = tgt.y;
    return `M ${sx} ${sy} C ${sx} ${lift}, ${tx} ${lift}, ${tx} ${ty}`;
  }

  if (edge.route === 'arc-down') {
    const drop = Math.max(src.y + s.h, tgt.y + t.h) + (edge.busOffset ?? 28);
    const sx = s.cx;
    const sy = src.y + s.h;
    const tx = t.cx;
    const ty = tgt.y + t.h;
    return `M ${sx} ${sy} C ${sx} ${drop}, ${tx} ${drop}, ${tx} ${ty}`;
  }

  const dx = t.cx - s.cx;
  const dy = t.cy - s.cy;

  // Same horizontal lane (adjacent or near-same row)
  if (Math.abs(dy) < 55) {
    if (dx >= 0) {
      const sx = src.x + s.w;
      const sy = s.cy;
      const tx = tgt.x;
      const ty = t.cy;
      const midX = (sx + tx) / 2;
      return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
    } else {
      const sx = src.x;
      const sy = s.cy;
      const tx = tgt.x + t.w;
      const ty = t.cy;
      const midX = (sx + tx) / 2;
      return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
    }
  }

  if (edge.route === 'step-y-first') {
    const sx = s.cx;
    const sy = dy > 0 ? src.y + s.h : src.y;
    const tx = dx >= 0 ? tgt.x : tgt.x + t.w;
    const ty = t.cy;
    return `M ${sx} ${sy} L ${sx} ${ty} L ${tx} ${ty}`;
  }

  // Smooth vertical/diagonal flow between lanes
  const sx = s.cx;
  const sy = dy > 0 ? src.y + s.h : src.y;
  const tx = t.cx;
  const ty = dy > 0 ? tgt.y : tgt.y + t.h;
  const midY = (sy + ty) / 2;
  return `M ${sx} ${sy} C ${sx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`;
}

function renderNodeGeometry(
  node: FullSystemNode,
  stroke: string,
  fill: string,
  strokeWidth: number,
  isDashed: boolean
) {
  const { w, h } = getNodeDims(node);

  switch (node.shape) {
    case 'database': {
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
          <rect
            x={10}
            y={2}
            width={w - 14}
            height={h - 14}
            rx={6}
            fill={fill}
            stroke={stroke}
            strokeWidth={1}
            strokeOpacity={0.45}
          />
          <rect
            x={4}
            y={10}
            width={w - 14}
            height={h - 12}
            rx={6}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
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
          d={`M 26 ${h - 4} C 10 ${h - 4} 4 ${h - 14} 4 ${h - 26} C 4 ${h - 38} 13 ${h - 46} 23 ${h - 49} C 25 ${h - 66} 44 ${h - 74} 68 ${h - 74} C 88 ${h - 74} 104 ${h - 67} 112 ${h - 58} C 122 ${h - 66} 138 ${h - 72} 154 ${h - 68} C 172 ${h - 64} 182 ${h - 49} 182 ${h - 36} C ${w - 4} ${h - 30} ${w - 4} ${h - 12} ${w - 20} ${h - 4} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    case 'error':
    case 'waiting': {
      const c = 14;
      return (
        <polygon
          points={`${c},3 ${w - c},3 ${w - 3},${c} ${w - 3},${h - c} ${w - c},${h - 3} ${c},${h - 3} 3,${h - c} 3,${c}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={node.shape === 'waiting' ? '5 3' : undefined}
          strokeLinejoin="round"
        />
      );
    }
    case 'terminal':
    case 'actor': {
      return (
        <rect
          x={4}
          y={4}
          width={w - 8}
          height={h - 8}
          rx={h / 2 - 4}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }
    case 'frontend': {
      return (
        <g>
          <rect
            x={4}
            y={4}
            width={w - 8}
            height={h - 8}
            rx={8}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <line x1={4} y1={18} x2={w - 4} y2={18} stroke={stroke} strokeWidth={1} strokeOpacity={0.45} />
          <circle cx={14} cy={11} r={2} fill={stroke} fillOpacity={0.65} />
          <circle cx={22} cy={11} r={2} fill={stroke} fillOpacity={0.65} />
        </g>
      );
    }
    case 'ai': {
      return (
        <g>
          <rect
            x={4}
            y={4}
            width={w - 8}
            height={h - 8}
            rx={10}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray="6 3"
          />
          <line x1={22} y1={4} x2={46} y2={4} stroke="#06B6D4" strokeWidth={3} strokeLinecap="round" />
          <line x1={w - 46} y1={4} x2={w - 22} y2={4} stroke="#A855F7" strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    }
    default: {
      return (
        <rect
          x={4}
          y={4}
          width={w - 8}
          height={h - 8}
          rx={8}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={isDashed ? '5 3' : undefined}
        />
      );
    }
  }
}

export function FullAnimatedArchitectureStage({
  viewMode,
  isDark,
  onSwitchToLegacyGraph,
}: FullAnimatedArchitectureStageProps) {
  const [trackMode, setTrackMode] = useState<StageTrackMode>('scenes');
  const [sceneIndex, setSceneIndex] = useState<number>(0);
  const [messageIndex, setMessageIndex] = useState<number>(4); // Default highlight MSG 05 "Private Limited." when switching to Messages!
  const [hopIndex, setHopIndex] = useState<number>(0); // 0..19 for MSG 05 20-hop animation
  const [failureBranchIndex, setFailureBranchIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [autoZoom, setAutoZoom] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [showInspectorRail, setShowInspectorRail] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );

  // Direct-DOM 60fps Steadicam camera & unified video timeline refs
  const [zoomPercent, setZoomPercent] = useState<number>(() =>
    Math.round((CANVAS_BOUNDS.width / ANIMATION_SCENES[0].camera.w) * 100)
  );
  const cameraRef = useRef<CameraBox>(ANIMATION_SCENES[0].camera);
  const targetCameraRef = useRef<CameraBox>(ANIMATION_SCENES[0].camera);
  const manualLerpActiveRef = useRef<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    box: CameraBox;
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

  const isPlayingRef = useRef<boolean>(isPlaying);
  const speedRef = useRef<number>(speed);
  const autoZoomRef = useRef<boolean>(autoZoom);
  const trackModeRef = useRef<StageTrackMode>(trackMode);
  const messageIndexRef = useRef<number>(messageIndex);
  const hopIndexRef = useRef<number>(hopIndex);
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
  useEffect(() => {
    messageIndexRef.current = messageIndex;
  }, [messageIndex]);
  useEffect(() => {
    hopIndexRef.current = hopIndex;
  }, [hopIndex]);

  const stepElapsedMsRef = useRef<number>(0);
  const stepDurationMsRef = useRef<number>(4600);
  const manualOneShotUntilRef = useRef<number>(0);
  const stepAdvancingRef = useRef<boolean>(false);

  const nodeMap = useMemo(() => {
    const m = new Map<string, FullSystemNode>();
    for (const n of FULL_NODES) m.set(n.id, n);
    return m;
  }, []);

  const edgeMap = useMemo(() => {
    const m = new Map<string, FullSystemEdge>();
    for (const e of FULL_EDGES) m.set(e.id, e);
    return m;
  }, []);

  const edgePaths = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of FULL_EDGES) {
      m.set(e.id, buildEdgePath(e, nodeMap));
    }
    return m;
  }, [nodeMap]);

  // Resolve current presentation frame across Scenes (01-16), Messages (01-15 + 20 hops), or Failures (A-F)
  const currentFrame = useMemo(() => {
    if (trackMode === 'messages') {
      const msg = CUSTOMER_MESSAGES[messageIndex] ?? CUSTOMER_MESSAGES[0];
      if (msg.hops && msg.hops.length > 0) {
        const hop = msg.hops[Math.min(hopIndex, msg.hops.length - 1)];
        const hopNode = nodeMap.get(hop.nodeId);
        const hopCamera: CameraBox = hopNode
          ? {
              x: Math.max(0, Math.min(CANVAS_BOUNDS.width - 1080, hopNode.x - 420)),
              y: Math.max(0, Math.min(CANVAS_BOUNDS.height - 540, hopNode.y - 210)),
              w: 1080,
              h: 540,
            }
          : msg.camera;

        const traversedHops = msg.hops.slice(0, hopIndex + 1).map((h) => h.nodeId);
        const packets: PacketAnimationSpec[] = hop.edgeId
          ? [{ edgeId: hop.edgeId, packetLabel: hop.packetLabel }]
          : msg.packets;

        return {
          code: `${msg.msgNo} · HOP ${hop.hopNo}/20`,
          title: msg.title,
          simpleText: `${msg.text} — ${hop.actionSummary}`,
          technicalText: `Hop ${hop.hopNo}/20 (${hop.nodeId}): ${hop.packetLabel} · Next: ${msg.nextQuestionSelected}`,
          camera: hopCamera,
          activeNodeIds: traversedHops,
          focusedNodeId: hop.nodeId,
          errorNodeIds: [] as string[],
          waitingNodeIds: [] as string[],
          pulsingDbIds: hop.nodeId === 'pg-database' ? ['pg-database'] : ([] as string[]),
          packets,
          overlay: hop.overlay ?? msg.overlay,
          pathMode: 'happy' as const,
          durationMs: 2800,
        };
      }

      return {
        code: `${msg.msgNo} · ${msg.sender} (${msg.channel})`,
        title: msg.title,
        simpleText: `${msg.text} -> Next: ${msg.nextQuestionSelected}`,
        technicalText: `Updated: ${msg.fieldUpdated} | Next Prompt: ${msg.nextQuestionSelected}`,
        camera: msg.camera,
        activeNodeIds: msg.activeNodeIds,
        focusedNodeId: msg.overlay.nodeId,
        errorNodeIds: [] as string[],
        waitingNodeIds: [] as string[],
        pulsingDbIds: msg.activeNodeIds.includes('pg-database') ? ['pg-database'] : ([] as string[]),
        packets: msg.packets,
        overlay: msg.overlay,
        pathMode: 'happy' as const,
        durationMs: 3800,
      };
    }

    if (trackMode === 'failures') {
      const br = FAILURE_RECOVERY_BRANCHES[failureBranchIndex] ?? FAILURE_RECOVERY_BRANCHES[0];
      return {
        code: `FAILURE BRANCH ${br.id}`,
        title: br.title,
        simpleText: br.recoverySummary,
        technicalText: `Trigger: ${br.trigger} | Resume: ${br.resumeTarget}`,
        camera: br.camera,
        activeNodeIds: br.activeNodeIds,
        focusedNodeId: br.overlay.nodeId,
        errorNodeIds: br.errorNodeIds,
        waitingNodeIds: br.waitingNodeIds ?? [],
        pulsingDbIds: br.errorNodeIds.includes('pg-database') ? ['pg-database'] : ([] as string[]),
        packets: br.packets,
        overlay: br.overlay,
        pathMode: 'failure' as const,
        durationMs: 4600,
      };
    }

    const scene = ANIMATION_SCENES[sceneIndex] ?? ANIMATION_SCENES[0];
    return {
      code: scene.sceneNo,
      title: scene.title,
      simpleText: scene.simpleExplanation,
      technicalText: scene.technicalExplanation,
      camera: scene.camera,
      activeNodeIds: scene.activeNodeIds,
      focusedNodeId: scene.overlay.nodeId,
      errorNodeIds: scene.errorNodeIds ?? [],
      waitingNodeIds: scene.waitingNodeIds ?? [],
      pulsingDbIds: scene.pulsingDbIds ?? [],
      packets: scene.packets,
      overlay: scene.overlay,
      pathMode: scene.pathMode,
      durationMs: scene.durationMs,
    };
  }, [trackMode, sceneIndex, messageIndex, hopIndex, failureBranchIndex, nodeMap]);

  const clampCam = useCallback((box: CameraBox): CameraBox => {
    const aspect = CANVAS_BOUNDS.height / CANVAS_BOUNDS.width;
    const w = Math.max(420, Math.min(CANVAS_BOUNDS.width * 1.5, box.w));
    const h = Math.max(420 * aspect, Math.min(CANVAS_BOUNDS.height * 1.5, box.h));
    const padX = 480;
    const padY = 360;
    return {
      x: Math.max(-padX, Math.min(CANVAS_BOUNDS.width - w + padX, box.x)),
      y: Math.max(-padY, Math.min(CANVAS_BOUNDS.height - h + padY, box.y)),
      w,
      h,
    };
  }, []);

  const applyCameraBox = useCallback((box: CameraBox) => {
    cameraRef.current = box;
    if (svgRef.current) {
      svgRef.current.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
    }
    const nextPct = Math.round((CANVAS_BOUNDS.width / box.w) * 100);
    setZoomPercent((prev) => (prev === nextPct ? prev : nextPct));
  }, []);

  useLayoutEffect(() => {
    applyCameraBox(cameraRef.current);
  }, [applyCameraBox]);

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
          totalLen += 300;
        }
      }
    }
    const packetCount = Math.max(1, currentFrame.packets.length);
    const lengthBasedMs = totalLen * 4.2 + packetCount * 850;
    stepDurationMsRef.current = Math.max(3800, Math.round(currentFrame.durationMs * 1.35), Math.min(10000, lengthBasedMs));
  }, [currentFrame]);

  // Unified 60fps video loop: glides bubbles + tracks the active bubble smoothly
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

        if (outerEl) {
          outerEl.setAttribute('opacity', rawT < winStart - 0.03 ? '0.28' : '1');
        }

        const t1 = trail1Refs.current[key];
        if (t1) {
          const pt1 = pathEl.getPointAtLength(Math.max(0, progress - 0.03) * len);
          t1.setAttribute('cx', String(pt1.x));
          t1.setAttribute('cy', String(pt1.y));
        }

        const t2 = trail2Refs.current[key];
        if (t2) {
          const pt2 = pathEl.getPointAtLength(Math.max(0, progress - 0.065) * len);
          t2.setAttribute('cx', String(pt2.x));
          t2.setAttribute('cy', String(pt2.y));
        }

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

      if (bubbleRouteTextRef.current) {
        if (leadEdgeId) {
          const edge = edgeMap.get(leadEdgeId);
          const srcLabel = edge ? nodeMap.get(edge.source)?.label ?? edge.source : '';
          const tgtLabel = edge ? nodeMap.get(edge.target)?.label ?? edge.target : '';
          bubbleRouteTextRef.current.textContent = edge ? `${srcLabel} → ${tgtLabel}` : currentFrame.title;
        } else {
          bubbleRouteTextRef.current.textContent = currentFrame.title;
        }
      }

      if (trackerReticleRef.current) {
        if (leadBubbleX !== null && leadBubbleY !== null && autoZoomRef.current) {
          trackerReticleRef.current.setAttribute('transform', `translate(${leadBubbleX}, ${leadBubbleY})`);
          trackerReticleRef.current.setAttribute('opacity', '1');
        } else {
          trackerReticleRef.current.setAttribute('opacity', '0');
        }
      }

      if (!isDraggingRef.current) {
        if (autoZoomRef.current) {
          const aspect = CANVAS_BOUNDS.height / CANVAS_BOUNDS.width;
          const idealW = leadDist > 1100 ? 1500 : 1280;
          const trackW = Math.max(1020, Math.min(1640, Math.round(currentFrame.camera.w * 0.35 + idealW * 0.65)));
          const trackH = trackW * aspect;

          const camCenterX = currentFrame.camera.x + currentFrame.camera.w / 2;
          const camCenterY = currentFrame.camera.y + currentFrame.camera.h / 2;
          const focusX = leadBubbleX !== null ? leadBubbleX * 0.88 + camCenterX * 0.12 : camCenterX;
          const focusY = leadBubbleY !== null ? leadBubbleY * 0.88 + camCenterY * 0.12 : camCenterY;

          const desired = clampCam({
            x: focusX - trackW / 2,
            y: focusY - trackH / 2,
            w: trackW,
            h: trackH,
          });
          targetCameraRef.current = desired;

          const cur = cameraRef.current;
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
          if (Math.abs(tgt.x - next.x) < 0.4 && Math.abs(tgt.y - next.y) < 0.4 && Math.abs(tgt.w - next.w) < 0.4) {
            applyCameraBox(tgt);
            manualLerpActiveRef.current = false;
          }
        }
      }

      if (isPlayingRef.current && rawT >= 1 && !stepAdvancingRef.current) {
        stepAdvancingRef.current = true;
        if (trackModeRef.current === 'scenes') {
          setSceneIndex((prev) => (prev + 1) % ANIMATION_SCENES.length);
        } else if (trackModeRef.current === 'messages') {
          const msg = CUSTOMER_MESSAGES[messageIndexRef.current];
          if (msg?.hops && hopIndexRef.current < msg.hops.length - 1) {
            setHopIndex((h) => h + 1);
          } else {
            setHopIndex(0);
            setMessageIndex((prev) => (prev + 1) % CUSTOMER_MESSAGES.length);
          }
        } else {
          setFailureBranchIndex((prev) => (prev + 1) % FAILURE_RECOVERY_BRANCHES.length);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [currentFrame, applyCameraBox, clampCam, edgeMap, nodeMap]);

  const handleScrubStep = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    manualOneShotUntilRef.current = 0;
    stepElapsedMsRef.current = ratio * stepDurationMsRef.current;
  };

  // Zoom & Fit handlers
  const handleFitView = useCallback(() => {
    setAutoZoom(false);
    targetCameraRef.current = clampCam({ x: 0, y: 0, w: CANVAS_BOUNDS.width, h: CANVAS_BOUNDS.height });
    manualLerpActiveRef.current = true;
  }, [clampCam]);

  const handleZoom = useCallback(
    (factor: number, normX = 0.5, normY = 0.5, immediate = false) => {
      setAutoZoom(false);
      const cur = immediate ? cameraRef.current : targetCameraRef.current;
      const clampedW = Math.max(420, Math.min(CANVAS_BOUNDS.width * 1.5, cur.w * factor));
      const actualFactor = clampedW / cur.w;
      const newW = cur.w * actualFactor;
      const newH = cur.h * actualFactor;
      const anchorX = cur.x + cur.w * normX;
      const anchorY = cur.y + cur.h * normY;
      const next = clampCam({
        x: anchorX - newW * normX,
        y: anchorY - newH * normY,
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
    [clampCam, applyCameraBox]
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const clampedDelta = Math.max(-120, Math.min(120, e.deltaY));
      handleZoom(Math.exp(clampedDelta * 0.0022), normX, normY, true);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [handleZoom]);

  // Manual prev / next / restart
  const handlePrev = () => {
    setIsPlaying(false);
    if (trackMode === 'scenes') {
      setSceneIndex((p) => Math.max(0, p - 1));
    } else if (trackMode === 'messages') {
      if (hopIndex > 0) {
        setHopIndex((h) => h - 1);
      } else {
        const nextMsg = Math.max(0, messageIndex - 1);
        setMessageIndex(nextMsg);
        setHopIndex(0);
      }
    } else {
      setFailureBranchIndex((p) => Math.max(0, p - 1));
    }
  };

  const handleNext = () => {
    setIsPlaying(false);
    if (trackMode === 'scenes') {
      setSceneIndex((p) => Math.min(ANIMATION_SCENES.length - 1, p + 1));
    } else if (trackMode === 'messages') {
      const msg = CUSTOMER_MESSAGES[messageIndex];
      if (msg?.hops && hopIndex < msg.hops.length - 1) {
        setHopIndex((h) => h + 1);
      } else {
        setHopIndex(0);
        setMessageIndex((p) => Math.min(CUSTOMER_MESSAGES.length - 1, p + 1));
      }
    } else {
      setFailureBranchIndex((p) => Math.min(FAILURE_RECOVERY_BRANCHES.length - 1, p + 1));
    }
  };

  const handleRestart = () => {
    setPinnedNodeId(null);
    setAutoZoom(true);
    stepElapsedMsRef.current = 0;
    if (trackMode === 'scenes') setSceneIndex(0);
    else if (trackMode === 'messages') {
      setMessageIndex(0);
      setHopIndex(0);
    } else setFailureBranchIndex(0);
    setIsPlaying(true);
  };

  // Pointer drag pan from anywhere on canvas
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const nodeEl = (e.target as HTMLElement).closest('[data-node-id]') as HTMLElement | null;
    const candidateNodeId = nodeEl?.getAttribute('data-node-id') ?? null;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    manualLerpActiveRef.current = false;
    isDraggingRef.current = true;
    panStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      box: { ...cameraRef.current },
      movedPx: 0,
      candidateNodeId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!panStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dxPx = e.clientX - panStartRef.current.x;
    const dyPx = e.clientY - panStartRef.current.y;
    panStartRef.current.movedPx = Math.hypot(dxPx, dyPx);
    if (panStartRef.current.movedPx > 4) {
      setAutoZoom(false);
    }
    const scale = Math.max(panStartRef.current.box.w / rect.width, panStartRef.current.box.h / rect.height);
    const nextBox = clampCam({
      ...panStartRef.current.box,
      x: panStartRef.current.box.x - dxPx * scale,
      y: panStartRef.current.box.y - dyPx * scale,
    });
    targetCameraRef.current = nextBox;
    applyCameraBox(nextBox);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const pan = panStartRef.current;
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
    panStartRef.current = null;
    isDraggingRef.current = false;
  };

  // Determine active overlay: pinned clicked node OR active scene/message overlay
  const activeOverlay: NodeOverlaySpec | null = useMemo(() => {
    if (pinnedNodeId) {
      const n = nodeMap.get(pinnedNodeId);
      if (n) {
        return {
          nodeId: n.id,
          title: n.internalSpec.title,
          statusTag: n.internalSpec.badge ?? 'INSPECTING NODE',
          rows: n.internalSpec.lines.map((line, i) => ({
            key: `Step ${i + 1}`,
            value: line,
            tone: 'cyan' as const,
          })),
          sqlBlock: n.internalSpec.sqlSnippet,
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

  const activeNodeSet = useMemo(() => new Set(currentFrame.activeNodeIds), [currentFrame.activeNodeIds]);
  const errorNodeSet = useMemo(() => new Set(currentFrame.errorNodeIds), [currentFrame.errorNodeIds]);
  const waitingNodeSet = useMemo(() => new Set(currentFrame.waitingNodeIds), [currentFrame.waitingNodeIds]);
  const pulsingDbSet = useMemo(() => new Set(currentFrame.pulsingDbIds), [currentFrame.pulsingDbIds]);

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-50 flex flex-col bg-[#050505] text-zinc-100'
    : 'flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-zinc-100';

  return (
    <div className={containerClass}>
      {/* MINIMAL ENGINEERING PRESENTATION BAR (TOP) */}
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
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span className="text-slate-500 dark:text-zinc-400">SPC-2026-00125 · DEMO MODE</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400 truncate mt-0.5">
            {viewMode === 'technical' ? currentFrame.technicalText : currentFrame.simpleText}
          </p>
        </div>

        {/* MINIMAL ANIMATION CONTROLS */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Happy vs Failure Path */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setTrackMode((prev) => (prev === 'failures' ? 'scenes' : prev));
                if (sceneIndex === 14) setSceneIndex(0);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode !== 'failures' && sceneIndex !== 14
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              Happy Path
            </button>
            <button
              type="button"
              onClick={() => {
                setTrackMode('failures');
                setFailureBranchIndex(0);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode === 'failures' || sceneIndex === 14
                  ? 'bg-red-600 text-white'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              Failure Path
            </button>
          </div>

          {/* Transport Controls */}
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
            title="Previous scene"
            aria-label="Previous scene"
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
            title="Next scene"
            aria-label="Next scene"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Speed Selector */}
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

          {/* Camera Zoom & Fit */}
          <button
            type="button"
            onClick={() => handleZoom(1.18)}
            title="Zoom out"
            aria-label="Zoom out"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1 font-mono text-[10.5px] tabular-nums text-slate-500 dark:text-zinc-400 min-w-[38px] text-center">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => handleZoom(0.84)}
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
            Fit
          </button>
          <button
            type="button"
            onClick={() => setAutoZoom((z) => !z)}
            title="Auto zoom into active subsystem"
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
          {onSwitchToLegacyGraph && !isFullscreen && (
            <button
              type="button"
              onClick={onSwitchToLegacyGraph}
              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              15-Node View
            </button>
          )}
        </div>
      </div>

      {/* LIVE 60FPS VIDEO SCRUBBER BAR */}
      <div className="shrink-0 px-3 lg:px-4 py-1.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-[#08080A] flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 shrink-0 max-w-[270px] truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span ref={bubbleRouteTextRef} className="truncate text-slate-600 dark:text-zinc-300">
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
      </div>

      {/* FULL-SCREEN INTERACTIVE ARCHITECTURE CANVAS + NON-OVERLAPPING DOCKED SIDE INSPECTOR */}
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
          className="w-full h-full select-none cursor-grab active:cursor-grabbing"
        >
          <defs>
            <pattern id="arch-blueprint-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle
                cx="2"
                cy="2"
                r="1.15"
                fill={isDark ? '#242429' : '#CBD5E1'}
              />
            </pattern>
            {Object.entries(FLOW_COLORS).map(([kind, cfg]) => (
              <marker
                key={kind}
                id={`full-arrow-${kind}`}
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

          {/* Blueprint Dot Grid */}
          <rect
            x={-400}
            y={-400}
            width={CANVAS_BOUNDS.width + 800}
            height={CANVAS_BOUNDS.height + 800}
            fill="url(#arch-blueprint-grid)"
          />

          {/* 6 Separated Technical Swimlanes */}
          {SWIMLANES.map((lane) => (
            <g key={lane.id}>
              <rect
                x={20}
                y={lane.y}
                width={CANVAS_BOUNDS.width - 40}
                height={lane.h}
                rx={12}
                fill={isDark ? '#0B0B0E' : '#FFFFFF'}
                fillOpacity={isDark ? 0.72 : 0.72}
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

          {/* Directional Edges */}
          {FULL_EDGES.map((edge) => {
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
                    strokeWidth={8}
                    strokeOpacity={0.18}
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
                  strokeOpacity={isActive ? 0.95 : 0.34}
                  strokeDasharray={flowStyle.dash}
                  markerEnd={`url(#full-arrow-${edge.kind})`}
                />
                {isActive && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={flowStyle.stroke}
                    strokeWidth={3}
                    strokeDasharray="7 8"
                    strokeOpacity={0.55}
                    className="edge-flow-active"
                  />
                )}
              </g>
            );
          })}

          {/* Architectural Nodes */}
          {FULL_NODES.map((node) => {
            const { w, h } = getNodeDims(node);
            const isErr = errorNodeSet.has(node.id);
            const isWait = waitingNodeSet.has(node.id);
            const isActive = activeNodeSet.has(node.id) || currentFrame.focusedNodeId === node.id;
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
            const strokeWidth = highlighted ? 2.4 : 1.25;

            return (
              <g
                key={node.id}
                data-node-id={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                style={{ opacity: highlighted ? 1 : 0.78, transition: 'opacity 360ms ease' }}
              >
                {/* Active Halo / Database Cylinder Pulse */}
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
                    strokeOpacity={isPulsingDb ? 0.55 : 0.35}
                    className={isPulsingDb ? 'node-active-halo' : undefined}
                  />
                )}

                {renderNodeGeometry(node, stroke, fill, strokeWidth, node.shape === 'ai')}

                {/* Node Title & Short Technical Subtitle */}
                <text
                  x={w / 2}
                  y={node.shape === 'database' ? h / 2 + 5 : h / 2 - 4}
                  textAnchor="middle"
                  fill={isDark ? '#F1F5F9' : '#0F172A'}
                  fontSize="12.5"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x={w / 2}
                  y={node.shape === 'database' ? h / 2 + 21 : h / 2 + 14}
                  textAnchor="middle"
                  fill={isErr ? '#FCA5A5' : isWait ? '#FCD34D' : isDark ? '#94A3B8' : '#475569'}
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {node.sublabel}
                </text>

                {/* Subtle status marker when Waiting or Error */}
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
                    {isErr ? 'FAILED / RECOVERY' : 'WAITING FOR REPLY'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Travelling Data Packets + Comet Trails + Floating Labels */}
          {currentFrame.packets.map((pkt, idx) => {
            const key = `${pkt.edgeId}__${idx}`;
            const edge = FULL_EDGES.find((e) => e.id === pkt.edgeId);
            const flowKind = pkt.kind ?? edge?.kind ?? 'process';
            const color = FLOW_COLORS[flowKind].stroke;
            const pillW = Math.min(285, Math.max(124, pkt.packetLabel.length * 6.9 + 24));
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
                  <circle r={11} fill={color} fillOpacity={0.28} />
                  <circle r={5.5} fill={color} stroke="#FFFFFF" strokeWidth={1.6} />
                  <g transform={`translate(${-pillW / 2}, -28)`}>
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
              r={25}
              fill="none"
              stroke="#E4E4E7"
              strokeOpacity={0.55}
              strokeWidth={1.2}
              strokeDasharray="5 4"
            />
          </g>
        </svg>

        {/* Compact Legend Key Overlay inside bottom-left corner */}
        <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-[#0A0A0C]/90 text-[10.5px] font-mono text-slate-600 dark:text-zinc-300 absolute bottom-3 left-3 pointer-events-none">
          <span className="text-blue-400">Blue: API/Data</span>
          <span className="text-purple-400">Purple: Webhook/AI</span>
          <span className="text-cyan-400">Cyan: Secure Docs</span>
          <span className="text-emerald-400">Green: DB/Success</span>
          <span className="text-amber-400">Amber: Review/Waiting</span>
          <span className="text-red-400">Red: Failure/Recovery</span>
        </div>
        </div>

        {/* DOCKED SIDE INSPECTOR RAIL — NEVER COVERS NODES, ARROWS, OR TRAVELING BUBBLES */}
        {showInspectorRail && activeOverlay && (
          <aside className="w-[310px] lg:w-[350px] xl:w-[390px] shrink-0 border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] flex flex-col min-h-0">
            <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
                Scene &amp; Node Inspector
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

                {activeOverlay.rows.length > 0 && (
                  <div className="space-y-1 font-mono text-[10.5px]">
                    {activeOverlay.rows.map((r) => (
                      <div key={r.key} className="flex items-start justify-between gap-2">
                        <span className="text-zinc-500 dark:text-zinc-400 shrink-0">{r.key}:</span>
                        <span
                          className={`text-right ${
                            r.tone === 'green'
                              ? 'text-emerald-500 dark:text-emerald-400'
                              : r.tone === 'amber'
                              ? 'text-amber-500 dark:text-amber-300'
                              : r.tone === 'red'
                              ? 'text-red-500 dark:text-red-400'
                              : 'text-slate-700 dark:text-zinc-200'
                          }`}
                        >
                          {r.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeOverlay.decisionSplit && (
                  <div className="space-y-1.5 text-[10.5px] font-mono">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded bg-emerald-950/50 border border-emerald-800/70 p-1.5">
                        <div className="text-emerald-400 font-semibold mb-0.5">Completed</div>
                        {activeOverlay.decisionSplit.completed.map((c) => (
                          <div key={c} className="text-emerald-200 truncate">{c}</div>
                        ))}
                      </div>
                      <div className="rounded bg-amber-950/40 border border-amber-800/70 p-1.5">
                        <div className="text-amber-300 font-semibold mb-0.5">Missing</div>
                        {activeOverlay.decisionSplit.missing.map((m) => (
                          <div key={m} className="text-amber-200 truncate">{m}</div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded bg-zinc-900 border border-zinc-700 px-2 py-1 text-zinc-200">
                      Selected Outbound: {activeOverlay.decisionSplit.selectedMessage}
                    </div>
                  </div>
                )}

                {activeOverlay.sqlBlock && (
                  <div>
                    <div className="text-[9.5px] font-mono text-emerald-500 dark:text-emerald-400 mb-0.5">
                      Illustrative proposed-schema SQL (DEMO MODE):
                    </div>
                    <pre className="rounded bg-black/80 border border-zinc-800 p-2 font-mono text-[9.5px] text-emerald-300 overflow-x-auto leading-snug">
                      {activeOverlay.sqlBlock}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM INTERACTIVE SCENE, 15-MESSAGE CONVERSATION & 6 FAILURE BRANCH TIMELINE */}
      <div className="shrink-0 px-3 lg:px-4 py-2 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Mode Tabs: 16 Scenes | 15 Messages (All Msg Animation) | 6 Failure Paths */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setTrackMode('scenes')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 ${
                trackMode === 'scenes'
                  ? 'bg-white dark:bg-zinc-200 text-slate-900 dark:text-zinc-950 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              16 Animation Scenes
            </button>
            <button
              type="button"
              onClick={() => {
                setTrackMode('messages');
                setHopIndex(0);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 ${
                trackMode === 'messages'
                  ? 'bg-white dark:bg-zinc-200 text-slate-900 dark:text-zinc-950 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              All 15 Messages Trace
            </button>
            <button
              type="button"
              onClick={() => setTrackMode('failures')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 ${
                trackMode === 'failures'
                  ? 'bg-white dark:bg-red-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              6 Failure Branches (A–F)
            </button>
          </div>

          {/* 20-Hop Sub-Stepper when MSG 05 is Active */}
          {trackMode === 'messages' && CUSTOMER_MESSAGES[messageIndex]?.hops && (
            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              <span className="text-[10.5px] font-mono text-zinc-400 shrink-0 mr-1">
                MSG 05 20-Hop Trace:
              </span>
              {MESSAGE_5_20_HOPS.map((hop, idx) => (
                <button
                  key={hop.hopNo}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setHopIndex(idx);
                  }}
                  title={`Hop ${hop.hopNo}: ${hop.actionSummary}`}
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] tabular-nums shrink-0 border ${
                    hopIndex === idx
                      ? 'bg-zinc-900 dark:bg-zinc-200 border-zinc-700 dark:border-zinc-300 text-white dark:text-zinc-950 font-semibold'
                      : idx < hopIndex
                      ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400'
                      : 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-zinc-400'
                  }`}
                >
                  {hop.hopNo}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selector Ribbon */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {trackMode === 'scenes' &&
            ANIMATION_SCENES.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSceneIndex(idx);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  sceneIndex === idx
                    ? sc.pathMode === 'failure'
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-zinc-900 dark:bg-zinc-200 border-zinc-700 dark:border-zinc-300 text-white dark:text-zinc-950 font-semibold'
                    : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {sc.shortTitle}
              </button>
            ))}

          {trackMode === 'messages' &&
            CUSTOMER_MESSAGES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMessageIndex(idx);
                  setHopIndex(0);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  messageIndex === idx
                    ? 'bg-zinc-900 dark:bg-zinc-200 border-zinc-700 dark:border-zinc-300 text-white dark:text-zinc-950 font-semibold'
                    : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {m.msgNo}: {m.sender === 'CUSTOMER' ? 'Cust' : 'Bot'} — {m.title.slice(0, 22)}
              </button>
            ))}

          {trackMode === 'failures' &&
            FAILURE_RECOVERY_BRANCHES.map((br, idx) => (
              <button
                key={br.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setFailureBranchIndex(idx);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  failureBranchIndex === idx
                    ? br.waitingNodeIds?.length
                      ? 'bg-amber-600 border-amber-500 text-white'
                      : 'bg-red-600 border-red-500 text-white'
                    : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {br.title}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
