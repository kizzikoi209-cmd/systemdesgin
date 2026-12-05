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
  ENCRYPTION_22_STEPS,
  ENCRYPTION_CANVAS_BOUNDS,
  ENCRYPTION_EDGES,
  ENCRYPTION_FAILURE_BRANCHES,
  ENCRYPTION_NODES,
  ENCRYPTION_SWIMLANES,
  type EncryptionEdge,
  type EncryptionNode,
} from '../../data/encryptionArchitectureData';
import type { ViewMode } from '../../types/architecture';
import { EncryptionVisualWidgets } from './EncryptionVisualWidgets';

interface EncryptionArchitectureStageProps {
  viewMode: ViewMode;
  isDark: boolean;
  onSwitchToGraph?: () => void;
}

type TrackMode = 'sequence' | 'failures';

const NODE_DEFAULT_W = 235;
const NODE_DEFAULT_H = 84;
const SPEEDS = [0.5, 1, 1.5, 2];

const MIN_CAM_W = 420;
const MAX_CAM_W = 3400;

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

const NODE_CATEGORY_ACCENT: Record<EncryptionNode['category'], string> = {
  app: '#3B82F6',
  api: '#A855F7',
  document: '#06B6D4',
  data: '#10B981',
  human: '#F59E0B',
  error: '#EF4444',
  waiting: '#F59E0B',
  neutral: '#64748B',
};

const PIPELINE_PHASES = [
  { id: 'transport', label: '1. TLS & Token', startIdx: 0, endIdx: 2 },
  { id: 'envelope', label: '2. KMS & AES-GCM', startIdx: 3, endIdx: 5 },
  { id: 'field', label: '3. Field PII & PG', startIdx: 6, endIdx: 7 },
  { id: 'decrypt', label: '4. Enclave Decrypt', startIdx: 8, endIdx: 11 },
  { id: 'access', label: '5. Mask & CA MFA', startIdx: 12, endIdx: 13 },
  { id: 'lifecycle', label: '6. Rotate & Shred', startIdx: 14, endIdx: 15 },
];

function getNodeDims(n: EncryptionNode) {
  return {
    w: n.w ?? NODE_DEFAULT_W,
    h: n.h ?? NODE_DEFAULT_H,
  };
}

function getNodeCenter(n: EncryptionNode) {
  const { w, h } = getNodeDims(n);
  return { cx: n.x + w / 2, cy: n.y + h / 2, w, h };
}

function buildEdgePath(edge: EncryptionEdge, nodeMap: Map<string, EncryptionNode>): string {
  const src = nodeMap.get(edge.source);
  const tgt = nodeMap.get(edge.target);
  if (!src || !tgt) return '';

  const s = getNodeCenter(src);
  const t = getNodeCenter(tgt);

  if (edge.route === 'bus-top') {
    const laneTop = Math.min(src.y, tgt.y) + (edge.busOffset ?? -46);
    return `M ${s.cx} ${src.y} L ${s.cx} ${laneTop} L ${t.cx} ${laneTop} L ${t.cx} ${tgt.y}`;
  }
  if (edge.route === 'bus-bottom') {
    const laneBot = Math.max(src.y + s.h, tgt.y + t.h) + (edge.busOffset ?? 44);
    return `M ${s.cx} ${src.y + s.h} L ${s.cx} ${laneBot} L ${t.cx} ${laneBot} L ${t.cx} ${tgt.y + t.h}`;
  }

  const dx = t.cx - s.cx;
  const dy = t.cy - s.cy;

  if (Math.abs(dy) > Math.abs(dx) * 1.1 && Math.abs(dy) > 70) {
    if (dy > 0) {
      const sy = src.y + s.h;
      const ty = tgt.y;
      const midY = (sy + ty) / 2;
      return `M ${s.cx} ${sy} C ${s.cx} ${midY}, ${t.cx} ${midY}, ${t.cx} ${ty}`;
    }
    const sy = src.y;
    const ty = tgt.y + t.h;
    const midY = (sy + ty) / 2;
    return `M ${s.cx} ${sy} C ${s.cx} ${midY}, ${t.cx} ${midY}, ${t.cx} ${ty}`;
  }

  if (dx >= 0) {
    const sx = src.x + s.w;
    const tx = tgt.x;
    const midX = (sx + tx) / 2;
    return `M ${sx} ${s.cy} C ${midX} ${s.cy}, ${midX} ${t.cy}, ${tx} ${t.cy}`;
  }

  const sx = src.x;
  const tx = tgt.x + t.w;
  const midX = (sx + tx) / 2;
  return `M ${sx} ${s.cy} C ${midX} ${s.cy}, ${midX} ${t.cy}, ${tx} ${t.cy}`;
}

function renderNodeGeometry(node: EncryptionNode, stroke: string, fill: string, strokeWidth: number) {
  const { w, h } = getNodeDims(node);

  switch (node.shape) {
    case 'database': {
      return (
        <g>
          <path
            d={`M 4 16 L 4 ${h - 14} A ${(w - 8) / 2} 10 0 0 0 ${w - 4} ${h - 14} L ${w - 4} 16 Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <ellipse cx={w / 2} cy={16} rx={(w - 8) / 2} ry={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        </g>
      );
    }
    case 'storage': {
      return (
        <g>
          <path
            d={`M 6 18 Q ${w / 2} 2 ${w - 6} 18 L ${w - 6} ${h - 14} Q ${w / 2} ${h - 2} 6 ${h - 14} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <line x1={16} y1={28} x2={w - 16} y2={28} stroke={stroke} strokeOpacity={0.35} strokeWidth={1.2} />
        </g>
      );
    }
    case 'actor':
    case 'waiting': {
      return (
        <rect x={4} y={4} width={w - 8} height={h - 8} rx={(h - 8) / 2} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      );
    }
    case 'security': {
      return (
        <g>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={10} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
          <line x1={18} y1={4} x2={w - 18} y2={4} stroke={stroke} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
    }
    case 'decision': {
      return (
        <polygon
          points={`16,4 ${w - 16},4 ${w - 4},${h / 2} ${w - 16},${h - 4} 16,${h - 4} 4,${h / 2}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }
    case 'frontend': {
      return (
        <g>
          <rect x={4} y={4} width={w - 8} height={h - 8} rx={8} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
          <line x1={4} y1={18} x2={w - 4} y2={18} stroke={stroke} strokeWidth={1} strokeOpacity={0.4} />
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

function clampCamera(box: CameraBox): CameraBox {
  const aspect = ENCRYPTION_CANVAS_BOUNDS.height / ENCRYPTION_CANVAS_BOUNDS.width;
  const w = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, box.w));
  const h = w * aspect;
  const padX = 560;
  const padY = 420;
  return {
    x: Math.max(-padX, Math.min(ENCRYPTION_CANVAS_BOUNDS.width - w + padX, box.x)),
    y: Math.max(-padY, Math.min(ENCRYPTION_CANVAS_BOUNDS.height - h + padY, box.y)),
    w,
    h,
  };
}

export function EncryptionArchitectureStage({
  viewMode,
  isDark,
  onSwitchToGraph,
}: EncryptionArchitectureStageProps) {
  const [trackMode, setTrackMode] = useState<TrackMode>('sequence');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [failureIndex, setFailureIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [autoZoom, setAutoZoom] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [showInspectorRail, setShowInspectorRail] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [zoomPercent, setZoomPercent] = useState<number>(() =>
    Math.round((ENCRYPTION_CANVAS_BOUNDS.width / ENCRYPTION_22_STEPS[0].camera.w) * 100)
  );
  const cameraRef = useRef<CameraBox>(ENCRYPTION_22_STEPS[0].camera);
  const targetCameraRef = useRef<CameraBox>(ENCRYPTION_22_STEPS[0].camera);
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
  const stepDurationMsRef = useRef<number>(4600);
  const manualOneShotUntilRef = useRef<number>(0);
  const stepAdvancingRef = useRef<boolean>(false);

  const nodeMap = useMemo(() => {
    const m = new Map<string, EncryptionNode>();
    for (const n of ENCRYPTION_NODES) m.set(n.id, n);
    return m;
  }, []);

  const edgeMap = useMemo(() => {
    const m = new Map<string, EncryptionEdge>();
    for (const e of ENCRYPTION_EDGES) m.set(e.id, e);
    return m;
  }, []);

  const edgePaths = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of ENCRYPTION_EDGES) {
      m.set(e.id, buildEdgePath(e, nodeMap));
    }
    return m;
  }, [nodeMap]);

  const currentFrame = useMemo(() => {
    if (trackMode === 'failures') {
      const br = ENCRYPTION_FAILURE_BRANCHES[failureIndex] ?? ENCRYPTION_FAILURE_BRANCHES[0];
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
        pulsingDbIds: br.errorNodeIds.includes('enc-postgres-db') ? ['enc-postgres-db'] : ([] as string[]),
        packets: br.packets,
        overlay: br.overlay,
        visualWidget: br.visualWidget,
        visualStageSubState: br.visualStageSubState,
        stepNo: br.code,
        pathMode: 'failure' as const,
        durationMs: 4800,
      };
    }

    const st = ENCRYPTION_22_STEPS[stepIndex] ?? ENCRYPTION_22_STEPS[0];
    return {
      code: `${st.phaseTag} · STEP ${st.stepNo}/${String(ENCRYPTION_22_STEPS.length).padStart(2, '0')}`,
      title: st.title,
      simpleText: st.simpleExplanation,
      technicalText: st.technicalExplanation,
      camera: st.camera,
      activeNodeIds: st.activeNodeIds,
      focusedNodeId: st.focusedNodeId,
      errorNodeIds: st.errorNodeIds ?? [],
      waitingNodeIds: st.waitingNodeIds ?? [],
      pulsingDbIds: st.pulsingDbIds ?? [],
      packets: st.packets,
      overlay: st.overlay,
      visualWidget: st.visualWidget,
      visualStageSubState: st.visualStageSubState,
      stepNo: st.stepNo,
      pathMode: 'happy' as const,
      durationMs: st.durationMs,
    };
  }, [trackMode, stepIndex, failureIndex]);

  const applyCameraBox = useCallback((box: CameraBox) => {
    cameraRef.current = box;
    if (svgRef.current) {
      svgRef.current.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
    }
    const nextPct = Math.round((ENCRYPTION_CANVAS_BOUNDS.width / box.w) * 100);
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
          totalLen += 320;
        }
      }
    }
    const packetCount = Math.max(1, currentFrame.packets.length);
    const lengthBasedMs = totalLen * 4.4 + packetCount * 950;
    stepDurationMsRef.current = Math.max(4200, Math.round(currentFrame.durationMs * 1.35), Math.min(10000, lengthBasedMs));
  }, [currentFrame]);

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
          bubbleRouteTextRef.current.textContent = edge ? `${srcLabel} → ${tgtLabel}` : currentFrame.title;
        } else {
          bubbleRouteTextRef.current.textContent = currentFrame.title;
        }
      }

      if (!isDraggingRef.current) {
        if (autoZoomRef.current) {
          const aspect = ENCRYPTION_CANVAS_BOUNDS.height / ENCRYPTION_CANVAS_BOUNDS.width;
          const idealW = leadDist > 1100 ? 1480 : 1240;
          const trackW = Math.max(980, Math.min(1620, Math.round(currentFrame.camera.w * 0.35 + idealW * 0.65)));
          const trackH = trackW * aspect;

          const camCenterX = currentFrame.camera.x + currentFrame.camera.w / 2;
          const camCenterY = currentFrame.camera.y + currentFrame.camera.h / 2;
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
        if (trackModeRef.current === 'sequence') {
          setStepIndex((prev) => (prev + 1) % ENCRYPTION_22_STEPS.length);
        } else {
          setFailureIndex((prev) => (prev + 1) % ENCRYPTION_FAILURE_BRANCHES.length);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [currentFrame, applyCameraBox, edgeMap, nodeMap]);

  const zoomAroundAnchor = useCallback(
    (factor: number, normX = 0.5, normY = 0.5, immediate = false) => {
      setAutoZoom(false);
      const cur = immediate ? cameraRef.current : targetCameraRef.current;
      const clampedW = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, cur.w * factor));
      const actualFactor = clampedW / cur.w;
      const newW = cur.w * actualFactor;
      const newH = cur.h * actualFactor;
      const anchorX = cur.x + cur.w * normX;
      const anchorY = cur.y + cur.h * normY;
      const next = clampCamera({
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
    [applyCameraBox]
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (e.shiftKey || (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4 && Math.abs(e.deltaX) > 2)) {
        setAutoZoom(false);
        manualLerpActiveRef.current = false;
        const cur = cameraRef.current;
        const next = clampCamera({
          ...cur,
          x: cur.x + e.deltaX * (cur.w / rect.width),
          y: cur.y + e.deltaY * (cur.h / rect.height),
        });
        targetCameraRef.current = next;
        applyCameraBox(next);
        return;
      }

      const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const clampedDelta = Math.max(-120, Math.min(120, e.deltaY));
      zoomAroundAnchor(Math.exp(clampedDelta * 0.0022), normX, normY, true);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomAroundAnchor, applyCameraBox]);

  const handleFitView = useCallback(() => {
    setAutoZoom(false);
    targetCameraRef.current = clampCamera({
      x: -40,
      y: -30,
      w: ENCRYPTION_CANVAS_BOUNDS.width + 80,
      h: ENCRYPTION_CANVAS_BOUNDS.height + 60,
    });
    manualLerpActiveRef.current = true;
  }, []);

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
    if (pan.movedPx > 4) setAutoZoom(false);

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
    if (trackMode === 'sequence') setStepIndex((p) => Math.min(ENCRYPTION_22_STEPS.length - 1, p + 1));
    else setFailureIndex((p) => Math.min(ENCRYPTION_FAILURE_BRANCHES.length - 1, p + 1));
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

  const traversedNodeSet = useMemo(() => {
    const s = new Set<string>();
    if (trackMode === 'sequence') {
      for (let i = 0; i <= stepIndex; i++) {
        for (const id of ENCRYPTION_22_STEPS[i].activeNodeIds) s.add(id);
      }
    }
    return s;
  }, [trackMode, stepIndex]);

  const activeNodeSet = useMemo(() => new Set(currentFrame.activeNodeIds), [currentFrame.activeNodeIds]);
  const errorNodeSet = useMemo(() => new Set(currentFrame.errorNodeIds), [currentFrame.errorNodeIds]);
  const waitingNodeSet = useMemo(() => new Set(currentFrame.waitingNodeIds), [currentFrame.waitingNodeIds]);
  const pulsingDbSet = useMemo(() => new Set(currentFrame.pulsingDbIds), [currentFrame.pulsingDbIds]);

  const progressPct =
    trackMode === 'sequence'
      ? Math.round(((stepIndex + 1) / ENCRYPTION_22_STEPS.length) * 100)
      : Math.round(((failureIndex + 1) / ENCRYPTION_FAILURE_BRANCHES.length) * 100);

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-50 flex flex-col bg-[#050505] text-zinc-100'
    : 'flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-zinc-100';

  return (
    <div className={containerClass}>
      {/* TOP CONTROLS BAR */}
      <div className="shrink-0 px-3 lg:px-4 py-2 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className={`font-semibold ${currentFrame.pathMode === 'failure' ? 'text-red-500' : 'text-zinc-700 dark:text-zinc-300'}`}>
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

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setTrackMode('sequence')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode === 'sequence' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              16-Step Encrypt &amp; Decrypt
            </button>
            <button
              type="button"
              onClick={() => setTrackMode('failures')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                trackMode === 'failures' ? 'bg-red-600 text-white' : 'text-slate-600 dark:text-zinc-300'
              }`}
            >
              6 Attack &amp; Tamper Defenses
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
                  speed === s ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white font-semibold' : 'text-slate-500 dark:text-zinc-400'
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

      {/* PHASE TRACKER & LIVE 60FPS VIDEO SCRUBBER */}
      <div className="shrink-0 px-3 lg:px-4 py-1.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/90 dark:bg-[#08080A] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {trackMode === 'sequence' ? (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {PIPELINE_PHASES.map((phase) => {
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
                        ? 'bg-zinc-200 dark:bg-zinc-800 border-zinc-400 dark:border-zinc-500 text-zinc-950 dark:text-white font-semibold'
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
              CRYPTOGRAPHIC ATTACK &amp; TAMPER DEFENSES · {failureIndex + 1} / {ENCRYPTION_FAILURE_BRANCHES.length}
            </div>
          )}

          <div className="hidden xl:flex items-center gap-2 font-mono text-[10px] shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-800">
              KEK: kms://spice-kek-v4
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              CIPHER: <strong className="text-emerald-400">AES-256-GCM</strong>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
              AT-REST: <strong className="text-cyan-300">0 BYTES PLAINTEXT</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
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

      {/* MAIN INTERACTIVE ARCHITECTURE CANVAS + DOCKED RIGHT INSPECTOR RAIL */}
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
              <pattern id="enc-blueprint-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.15" fill={isDark ? '#242429' : '#CBD5E1'} />
              </pattern>
              {Object.entries(FLOW_COLORS).map(([kind, cfg]) => (
                <marker
                  key={kind}
                  id={`enc-arrow-${kind}`}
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
              width={ENCRYPTION_CANVAS_BOUNDS.width + 1600}
              height={ENCRYPTION_CANVAS_BOUNDS.height + 1600}
              fill="url(#enc-blueprint-grid)"
            />

            {ENCRYPTION_SWIMLANES.map((lane) => (
              <g key={lane.id}>
                <rect
                  x={20}
                  y={lane.y}
                  width={ENCRYPTION_CANVAS_BOUNDS.width - 40}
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

            {ENCRYPTION_EDGES.map((edge) => {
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
                    markerEnd={`url(#enc-arrow-${edge.kind})`}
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

            {ENCRYPTION_NODES.map((node) => {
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
                      {isErr ? 'DEFENSE TRIGGERED' : 'MFA STEP-UP'}
                    </text>
                  )}
                </g>
              );
            })}

            {currentFrame.packets.map((pkt, idx) => {
              const key = `${pkt.edgeId}__${idx}`;
              const edge = ENCRYPTION_EDGES.find((e) => e.id === pkt.edgeId);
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

          <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-[#0A0A0C]/90 text-[10.5px] font-mono text-slate-600 dark:text-zinc-300 absolute bottom-3 left-3 pointer-events-none">
            <span className="flex items-center gap-1 text-zinc-400">
              <Move className="w-3 h-3" /> Drag to pan · Scroll to zoom
            </span>
            <span className="text-blue-400">Blue: AuthZ/Mesh</span>
            <span className="text-cyan-400">Cyan: KMS/AEAD Cipher</span>
            <span className="text-emerald-400">Green: Vault DB/Wipe</span>
            <span className="text-amber-400">Amber: Customer/CA MFA</span>
          </div>
        </div>

        {/* NON-OVERLAPPING DOCKED RIGHT INSPECTOR RAIL */}
        {showInspectorRail && (activeOverlay || currentFrame.visualWidget !== 'none') && (
          <aside className="w-[310px] lg:w-[350px] xl:w-[390px] shrink-0 border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] flex flex-col min-h-0">
            <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
                Crypto &amp; Node Inspector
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
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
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

              <EncryptionVisualWidgets
                mode={currentFrame.visualWidget}
                subState={currentFrame.visualStageSubState}
                stepNo={currentFrame.stepNo}
                isDark={isDark}
              />
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM TIMELINE */}
      <div className="shrink-0 px-3 lg:px-4 py-2 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {trackMode === 'sequence'
            ? ENCRYPTION_22_STEPS.map((st, idx) => (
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
            : ENCRYPTION_FAILURE_BRANCHES.map((br, idx) => (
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
