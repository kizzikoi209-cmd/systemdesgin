import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  useNodesState,
  useReactFlow,
  type EdgeTypes,
  type NodeTypes,
  type OnNodeDrag,
} from '@xyflow/react';
import { ArchitectureEdge } from '../edges/ArchitectureEdge';
import { ArchitectureNode } from '../nodes/ArchitectureNode';
import type { ArchEdge, ArchNode, ViewMode } from '../../types/architecture';
import type { CanvasTimelineController, LeadBubbleSample } from './canvasTimeline';

const NODE_TYPES: NodeTypes = {
  architectureNode: ArchitectureNode,
};

const EDGE_TYPES: EdgeTypes = {
  architectureEdge: ArchitectureEdge,
};

interface ArchitectureCanvasProps {
  sectionKey: string;
  stepKey: string;
  stepTitle: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  activeNodeIds: string[];
  activeEdgeIds: string[];
  traversedNodeIds: string[];
  traversedEdgeIds: string[];
  selectedNodeId: string | null;
  viewMode: ViewMode;
  isDark: boolean;
  isPlaying: boolean;
  speed: number;
  followStep?: boolean;
  fitTrigger: number;
  zoomInTrigger?: number;
  zoomOutTrigger?: number;
  resetLayoutTrigger: number;
  timelineRef: MutableRefObject<CanvasTimelineController>;
  scrubFillRef: MutableRefObject<HTMLDivElement | null>;
  scrubPctRef: MutableRefObject<HTMLSpanElement | null>;
  bubbleRouteRef: MutableRefObject<HTMLSpanElement | null>;
  onStepComplete: () => void;
  onZoomPercentChange?: (pct: number) => void;
  onSelectNode: (node: ArchNode | null) => void;
  onNavigateSection?: (sectionId: string) => void;
  onNodesMovedChange?: (hasMovedNodes: boolean) => void;
  onDisableFollow?: () => void;
}

function getOptimalHandles(
  sourcePos: { x: number; y: number } | undefined,
  targetPos: { x: number; y: number } | undefined
): { sourceHandle: string; targetHandle: string } {
  if (!sourcePos || !targetPos) {
    return { sourceHandle: 'right-source', targetHandle: 'left-target' };
  }

  const dx = targetPos.x - sourcePos.x;
  const dy = targetPos.y - sourcePos.y;

  if (Math.abs(dy) > Math.abs(dx) * 1.15 && Math.abs(dy) > 70) {
    if (dy > 0) {
      return { sourceHandle: 'bottom-source', targetHandle: 'top-target' };
    }
    return { sourceHandle: 'top-source', targetHandle: 'bottom-target' };
  }

  if (dx >= 0) {
    return { sourceHandle: 'right-source', targetHandle: 'left-target' };
  }
  return { sourceHandle: 'left-source', targetHandle: 'right-target' };
}

function computeLeadEdgeId(activeEdgeIds: string[], rawT: number): string | null {
  const n = activeEdgeIds.length;
  if (n === 0) return null;
  if (n === 1) return activeEdgeIds[0];

  const span = Math.min(0.56, 0.84 / (0.62 * (n - 1) + 1));
  let latestLaunched = activeEdgeIds[0];
  for (let idx = 0; idx < n; idx++) {
    const winStart = 0.04 + idx * span * 0.62;
    const winEnd = Math.min(0.92, winStart + span);
    if (rawT >= winStart && rawT <= winEnd) {
      return activeEdgeIds[idx];
    }
    if (rawT >= winStart) {
      latestLaunched = activeEdgeIds[idx];
    }
  }
  return latestLaunched;
}

export function ArchitectureCanvas({
  sectionKey,
  stepKey,
  stepTitle,
  nodes,
  edges,
  activeNodeIds,
  activeEdgeIds,
  traversedNodeIds,
  traversedEdgeIds,
  selectedNodeId,
  viewMode,
  isDark,
  isPlaying,
  speed,
  followStep = false,
  fitTrigger,
  zoomInTrigger = 0,
  zoomOutTrigger = 0,
  resetLayoutTrigger,
  timelineRef,
  scrubFillRef,
  scrubPctRef,
  bubbleRouteRef,
  onStepComplete,
  onZoomPercentChange,
  onSelectNode,
  onNavigateSection,
  onNodesMovedChange,
  onDisableFollow,
}: ArchitectureCanvasProps) {
  const { fitView, zoomIn, zoomOut, getViewport, setViewport, getNodes } = useReactFlow();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const savedPositionsRef = useRef<
    Record<string, Record<string, { x: number; y: number }>>
  >({});

  const [settledVersion, setSettledVersion] = useState(0);
  const prevResetRef = useRef(resetLayoutTrigger);

  // Refs mirrored for smooth 60fps RAF loop without stale closures or re-render jitter
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const followStepRef = useRef(followStep);
  const activeEdgeIdsRef = useRef(activeEdgeIds);
  const activeNodeIdsRef = useRef(activeNodeIds);
  const stepTitleRef = useRef(stepTitle);
  const isUserInteractingRef = useRef(false);
  const isProgrammaticMoveRef = useRef(false);
  const lastZoomPctRef = useRef<number>(100);
  const onStepCompleteRef = useRef(onStepComplete);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    followStepRef.current = followStep;
  }, [followStep]);
  useEffect(() => {
    activeEdgeIdsRef.current = activeEdgeIds;
  }, [activeEdgeIds]);
  useEffect(() => {
    activeNodeIdsRef.current = activeNodeIds;
  }, [activeNodeIds]);
  useEffect(() => {
    stepTitleRef.current = stepTitle;
  }, [stepTitle]);
  useEffect(() => {
    onStepCompleteRef.current = onStepComplete;
  }, [onStepComplete]);

  const buildNodes = useCallback(
    (sourceNodes: ArchNode[], key: string): ArchNode[] => {
      const overrides = savedPositionsRef.current[key] ?? {};
      return sourceNodes.map((n) => ({
        ...n,
        position: overrides[n.id] ?? n.position,
        selected: n.id === selectedNodeId,
        data: {
          ...n.data,
          isActiveStep: activeNodeIds.includes(n.id),
          isTraversed: traversedNodeIds.includes(n.id),
          viewMode,
        },
      }));
    },
    [selectedNodeId, activeNodeIds, traversedNodeIds, viewMode]
  );

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<ArchNode>(
    buildNodes(nodes, sectionKey)
  );

  useEffect(() => {
    const isReset = prevResetRef.current !== resetLayoutTrigger;
    prevResetRef.current = resetLayoutTrigger;

    if (isReset) {
      delete savedPositionsRef.current[sectionKey];
      onNodesMovedChange?.(false);
    } else {
      const hasSaved = Boolean(
        savedPositionsRef.current[sectionKey] &&
          Object.keys(savedPositionsRef.current[sectionKey]).length > 0
      );
      onNodesMovedChange?.(hasSaved);
    }

    setRfNodes(buildNodes(nodes, sectionKey));
    setSettledVersion((v) => v + 1);

    const timer = window.setTimeout(() => {
      isProgrammaticMoveRef.current = true;
      fitView({ padding: 0.12, duration: 360 });
      window.setTimeout(() => {
        isProgrammaticMoveRef.current = false;
      }, 380);
    }, 45);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionKey, nodes, resetLayoutTrigger]);

  useEffect(() => {
    setRfNodes((prev) =>
      prev.map((n) => ({
        ...n,
        selected: n.id === selectedNodeId,
        data: {
          ...n.data,
          isActiveStep: activeNodeIds.includes(n.id),
          isTraversed: traversedNodeIds.includes(n.id),
          viewMode,
        },
      }))
    );
  }, [activeNodeIds, traversedNodeIds, selectedNodeId, viewMode, setRfNodes]);

  // Reset timeline on step or section change
  useEffect(() => {
    const tl = timelineRef.current;
    tl.elapsedMs = 0;
    tl.rawT = 0;
    tl.stepAdvancing = false;
    tl.manualOneShotUntil = isPlayingRef.current ? 0 : 0.78;
  }, [sectionKey, stepKey, timelineRef]);

  // Unified 60fps Video Timeline + Bubble Animator + Steadicam Bubble-Tracking Loop
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dtMs = Math.min(48, Math.max(1, now - lastNow));
      const dtSec = dtMs / 1000;
      lastNow = now;

      const tl = timelineRef.current;
      const activeIds = activeEdgeIdsRef.current;

      // Length-normalized step duration so long edges never rush and multi-hop steps glide smoothly
      let totalLen = 0;
      for (const eid of activeIds) {
        totalLen += tl.edgeLengths.get(eid) ?? 260;
      }
      const edgeCount = Math.max(1, activeIds.length);
      const computedDurMs =
        activeIds.length > 0
          ? Math.max(3600, Math.min(9500, totalLen * 4.2 + edgeCount * 950))
          : 3400;
      tl.durationMs = computedDurMs;

      if (isPlayingRef.current) {
        tl.elapsedMs += dtMs * speedRef.current;
      } else if (tl.manualOneShotUntil > 0) {
        const targetMs = computedDurMs * tl.manualOneShotUntil;
        if (tl.elapsedMs < targetMs) {
          tl.elapsedMs = Math.min(targetMs, tl.elapsedMs + dtMs * Math.max(1, speedRef.current));
        } else {
          tl.manualOneShotUntil = 0;
        }
      }

      const rawT = Math.max(0, Math.min(1, tl.elapsedMs / computedDurMs));
      tl.rawT = rawT;

      if (scrubFillRef.current) {
        scrubFillRef.current.style.width = `${(rawT * 100).toFixed(2)}%`;
      }
      if (scrubPctRef.current) {
        scrubPctRef.current.textContent = `${Math.round(rawT * 100)}%`;
      }

      const leadEdgeId = computeLeadEdgeId(activeIds, rawT);
      let leadSample: LeadBubbleSample | null = null;

      for (const eid of activeIds) {
        const fn = tl.animators.get(eid);
        if (!fn) continue;
        const sample = fn(rawT, followStepRef.current, leadEdgeId);
        if (sample && (eid === leadEdgeId || leadSample === null)) {
          leadSample = sample;
        }
      }

      if (bubbleRouteRef.current) {
        bubbleRouteRef.current.textContent = leadSample?.routeLabel || stepTitleRef.current;
      }

      // 60fps Steadicam Camera Tracking the Traveling Data Bubble
      const vp = getViewport();
      const vpPct = Math.round(vp.zoom * 100);
      if (vpPct !== lastZoomPctRef.current) {
        lastZoomPctRef.current = vpPct;
        onZoomPercentChange?.(vpPct);
      }

      if (followStepRef.current && !isUserInteractingRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 120 && rect.height > 120) {
          const allNodes = getNodes();
          const activeSet = new Set(activeNodeIdsRef.current);
          const stepNodes = allNodes.filter((n) => activeSet.has(n.id));

          let ctxX = 0;
          let ctxY = 0;
          if (stepNodes.length > 0) {
            for (const n of stepNodes) {
              const nw = n.measured?.width ?? 230;
              const nh = n.measured?.height ?? 86;
              ctxX += n.position.x + nw / 2;
              ctxY += n.position.y + nh / 2;
            }
            ctxX /= stepNodes.length;
            ctxY /= stepNodes.length;
          }

          let focusX: number | null = null;
          let focusY: number | null = null;

          if (leadSample) {
            focusX = stepNodes.length > 0 ? leadSample.x * 0.88 + ctxX * 0.12 : leadSample.x;
            focusY = stepNodes.length > 0 ? leadSample.y * 0.88 + ctxY * 0.12 : leadSample.y;
          } else if (stepNodes.length > 0) {
            focusX = ctxX;
            focusY = ctxY;
          }

          if (focusX !== null && focusY !== null) {
            const dist = leadSample?.dist ?? 320;
            const idealSpanW = dist > 560 ? 1240 : 1020;
            const targetZoom = Math.max(0.55, Math.min(1.02, rect.width / idealSpanW));
            const targetX = rect.width / 2 - focusX * targetZoom;
            const targetY = rect.height / 2 - focusY * targetZoom;

            const alpha = 1 - Math.exp(-dtSec * 4.2);
            const nextZoom = vp.zoom + (targetZoom - vp.zoom) * alpha;
            const nextX = vp.x + (targetX - vp.x) * alpha;
            const nextY = vp.y + (targetY - vp.y) * alpha;

            isProgrammaticMoveRef.current = true;
            setViewport({ x: nextX, y: nextY, zoom: nextZoom });
            isProgrammaticMoveRef.current = false;
          }
        }
      }

      if (isPlayingRef.current && rawT >= 1 && !tl.stepAdvancing) {
        tl.stepAdvancing = true;
        onStepCompleteRef.current();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    timelineRef,
    scrubFillRef,
    scrubPctRef,
    bubbleRouteRef,
    getViewport,
    setViewport,
    getNodes,
    onZoomPercentChange,
  ]);

  useEffect(() => {
    if (fitTrigger === 0) return;
    const timer = window.setTimeout(() => {
      isProgrammaticMoveRef.current = true;
      fitView({ padding: 0.12, duration: 360 });
      window.setTimeout(() => {
        isProgrammaticMoveRef.current = false;
      }, 380);
    }, 40);
    return () => window.clearTimeout(timer);
  }, [fitTrigger, fitView]);

  useEffect(() => {
    if (zoomInTrigger > 0) zoomIn({ duration: 220 });
  }, [zoomInTrigger, zoomIn]);

  useEffect(() => {
    if (zoomOutTrigger > 0) zoomOut({ duration: 220 });
  }, [zoomOutTrigger, zoomOut]);

  const settledHandleMap = useMemo(() => {
    const overrides = savedPositionsRef.current[sectionKey] ?? {};
    const posMap = new Map<string, { x: number; y: number }>();
    for (const n of nodes) {
      posMap.set(n.id, overrides[n.id] ?? n.position);
    }
    const handleMap = new Map<string, { sourceHandle: string; targetHandle: string }>();
    for (const e of edges) {
      handleMap.set(
        e.id,
        getOptimalHandles(posMap.get(e.source), posMap.get(e.target))
      );
    }
    return handleMap;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges, sectionKey, settledVersion]);

  const nodeTitleMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of nodes) m.set(n.id, String(n.data.title ?? n.id));
    return m;
  }, [nodes]);

  const enrichedEdges: ArchEdge[] = useMemo(() => {
    const activeCount = activeEdgeIds.length;
    return edges.map((e) => {
      const settled = settledHandleMap.get(e.id);
      const activeIndex = activeEdgeIds.indexOf(e.id);
      const srcLabel = nodeTitleMap.get(e.source) ?? e.source;
      const tgtLabel = nodeTitleMap.get(e.target) ?? e.target;
      return {
        ...e,
        sourceHandle: e.sourceHandle ?? settled?.sourceHandle ?? 'right-source',
        targetHandle: e.targetHandle ?? settled?.targetHandle ?? 'left-target',
        data: {
          kind: e.data?.kind ?? 'process',
          label: e.data?.label,
          technicalLabel: e.data?.technicalLabel,
          isActive: activeIndex !== -1,
          isTraversed: traversedEdgeIds.includes(e.id),
          viewMode,
          speed,
          activeIndex: activeIndex === -1 ? 0 : activeIndex,
          activeCount,
          routeLabel: `${srcLabel} → ${tgtLabel}`,
          timelineRef,
        } as ArchEdge['data'],
      };
    });
  }, [edges, settledHandleMap, activeEdgeIds, traversedEdgeIds, viewMode, speed, nodeTitleMap, timelineRef]);

  const handleNodeDragStop: OnNodeDrag<ArchNode> = useCallback(
    (_, node) => {
      savedPositionsRef.current[sectionKey] = {
        ...(savedPositionsRef.current[sectionKey] ?? {}),
        [node.id]: node.position,
      };
      onNodesMovedChange?.(true);
      setSettledVersion((v) => v + 1);
    },
    [sectionKey, onNodesMovedChange]
  );

  return (
    <div ref={containerRef} className="w-full h-full relative bg-slate-50 dark:bg-[#050505]">
      <ReactFlow
        nodes={rfNodes}
        edges={enrichedEdges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onNodeDragStart={() => onDisableFollow?.()}
        onNodeDragStop={handleNodeDragStop}
        onMoveStart={(event) => {
          if (event !== null && !isProgrammaticMoveRef.current) {
            isUserInteractingRef.current = true;
            onDisableFollow?.();
          }
        }}
        onMoveEnd={() => {
          isUserInteractingRef.current = false;
        }}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.16}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        panOnDrag
        zoomOnScroll
        nodesConnectable={false}
        elementsSelectable
        onNodeClick={(_, node) => onSelectNode(node as ArchNode)}
        onNodeDoubleClick={(_, node) => {
          const target = (node as ArchNode).data.targetSectionId;
          if (target && onNavigateSection) {
            onNavigateSection(target);
          }
        }}
        onPaneClick={() => onSelectNode(null)}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.2}
          color={isDark ? '#242429' : '#CBD5E1'}
        />
        <Controls showInteractive position="bottom-left" />
      </ReactFlow>
    </div>
  );
}
