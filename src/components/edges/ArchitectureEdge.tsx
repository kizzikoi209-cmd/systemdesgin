import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import type { ArchEdge, ConnectionKind, ViewMode } from '../../types/architecture';
import type { CanvasTimelineController } from '../canvas/canvasTimeline';

interface EdgeStyle {
  color: string;
  dash?: string;
}

const EDGE_STYLES: Record<ConnectionKind, EdgeStyle> = {
  api_request: { color: '#3B82F6' },
  webhook_event: { color: '#A855F7', dash: '6 4' },
  db_operation: { color: '#10B981' },
  document_transfer: { color: '#06B6D4', dash: '6 4' },
  human_action: { color: '#F59E0B' },
  error_path: { color: '#EF4444', dash: '5 4' },
  process: { color: '#64748B' },
};

export interface ArchitectureEdgeExtra {
  isActive?: boolean;
  isTraversed?: boolean;
  viewMode?: ViewMode;
  speed?: number;
  activeIndex?: number;
  activeCount?: number;
  routeLabel?: string;
  timelineRef?: MutableRefObject<CanvasTimelineController>;
}

function cubicInOut(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function ArchitectureEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<ArchEdge>) {
  const kind: ConnectionKind = data?.kind ?? 'process';
  const style = EDGE_STYLES[kind] ?? EDGE_STYLES.process;
  const extra = data as ArchEdge['data'] & ArchitectureEdgeExtra;
  const isActive = Boolean(extra?.isActive);
  const isTraversed = Boolean(extra?.isTraversed);
  const viewMode: ViewMode = extra?.viewMode ?? 'simple';
  const activeIndex = extra?.activeIndex ?? 0;
  const activeCount = extra?.activeCount ?? 1;
  const routeLabel = extra?.routeLabel ?? '';
  const timelineRef = extra?.timelineRef;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 16,
  });

  const pathRef = useRef<SVGPathElement | null>(null);
  const outerRef = useRef<SVGGElement | null>(null);
  const packetGroupRef = useRef<SVGGElement | null>(null);
  const trail1Ref = useRef<SVGCircleElement | null>(null);
  const trail2Ref = useRef<SVGCircleElement | null>(null);
  const reticleRef = useRef<SVGCircleElement | null>(null);

  const displayLabel =
    viewMode === 'technical' && data?.technicalLabel
      ? data.technicalLabel
      : data?.label;

  const packetPillLabel = displayLabel || routeLabel || 'Data Packet';
  const pillW = Math.min(270, Math.max(110, packetPillLabel.length * 6.5 + 22));

  useLayoutEffect(() => {
    const tl = timelineRef?.current;
    const pathEl = pathRef.current;
    if (!tl || !pathEl) return;
    try {
      const len = pathEl.getTotalLength();
      if (len > 0) tl.edgeLengths.set(id, len);
    } catch {
      // Ignore unrendered path
    }
  }, [edgePath, id, timelineRef]);

  useEffect(() => {
    const tl = timelineRef?.current;
    if (!tl || !isActive) return;

    const animator = (rawT: number, followStep: boolean, leadEdgeId: string | null) => {
      const pathEl = pathRef.current;
      const grpEl = packetGroupRef.current;
      if (!pathEl || !grpEl) return null;

      let totalLen = 0;
      try {
        totalLen = pathEl.getTotalLength();
      } catch {
        return null;
      }
      if (totalLen <= 0) return null;

      tl.edgeLengths.set(id, totalLen);

      let winStart = 0.06;
      let winEnd = 0.88;
      if (activeCount > 1) {
        const span = Math.min(0.56, 0.84 / (0.62 * (activeCount - 1) + 1));
        winStart = 0.04 + activeIndex * span * 0.62;
        winEnd = Math.min(0.92, winStart + span);
      }

      const u = Math.max(0, Math.min(1, (rawT - winStart) / Math.max(0.05, winEnd - winStart)));
      const progress = cubicInOut(u);

      const pt = pathEl.getPointAtLength(progress * totalLen);
      grpEl.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);

      if (outerRef.current) {
        outerRef.current.setAttribute('opacity', rawT < winStart - 0.03 ? '0.28' : '1');
      }

      if (trail1Ref.current) {
        const pt1 = pathEl.getPointAtLength(Math.max(0, progress - 0.035) * totalLen);
        trail1Ref.current.setAttribute('cx', String(pt1.x));
        trail1Ref.current.setAttribute('cy', String(pt1.y));
        trail1Ref.current.setAttribute('opacity', progress > 0.03 ? '0.55' : '0');
      }

      if (trail2Ref.current) {
        const pt2 = pathEl.getPointAtLength(Math.max(0, progress - 0.075) * totalLen);
        trail2Ref.current.setAttribute('cx', String(pt2.x));
        trail2Ref.current.setAttribute('cy', String(pt2.y));
        trail2Ref.current.setAttribute('opacity', progress > 0.06 ? '0.28' : '0');
      }

      if (reticleRef.current) {
        const showReticle = followStep && leadEdgeId === id;
        reticleRef.current.setAttribute('cx', String(pt.x));
        reticleRef.current.setAttribute('cy', String(pt.y));
        reticleRef.current.setAttribute('opacity', showReticle ? '0.65' : '0');
      }

      return {
        x: pt.x,
        y: pt.y,
        edgeId: id,
        routeLabel: routeLabel || packetPillLabel,
        dist: totalLen,
        isInFlight: u > 0 && u < 1,
        winStart,
      };
    };

    tl.animators.set(id, animator);
    return () => {
      tl.animators.delete(id);
    };
  }, [id, isActive, activeIndex, activeCount, routeLabel, packetPillLabel, timelineRef]);

  const markerId = `arrow-${id}-${kind}`;

  return (
    <>
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path
            d="M 0 1.5 L 8.5 5 L 0 8.5 z"
            fill={style.color}
            opacity={isActive ? 1 : isTraversed ? 0.9 : 0.55}
          />
        </marker>
      </defs>

      {/* Hidden geometry reference path for smooth 60fps getPointAtLength tracking */}
      <path ref={pathRef} d={edgePath} fill="none" stroke="none" className="pointer-events-none" />

      {/* Soft Outer Glow Aura on Active Edges */}
      {isActive && (
        <path
          d={edgePath}
          fill="none"
          stroke={style.color}
          strokeWidth={8}
          strokeOpacity={0.16}
          strokeLinecap="round"
          className="pointer-events-none"
        />
      )}

      {/* Base Path */}
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={`url(#${markerId})`}
        style={{
          stroke: style.color,
          strokeWidth: isActive ? 2.6 : isTraversed ? 2 : 1.35,
          strokeDasharray: style.dash,
          opacity: isActive ? 1 : isTraversed ? 0.85 : 0.4,
          transition: 'opacity 320ms ease, stroke-width 280ms ease',
        }}
      />

      {/* Subtle Continuous Stream on Traversed Upstream Paths */}
      {isTraversed && !isActive && (
        <path
          d={edgePath}
          fill="none"
          stroke={style.color}
          strokeWidth={2.2}
          strokeDasharray="4 8"
          strokeOpacity={0.28}
          className="edge-flow-traversed pointer-events-none"
        />
      )}

      {/* Active Flowing Stream + 60fps Eased Comet Bubble + Moving Packet Pill */}
      {isActive && (
        <>
          <path
            d={edgePath}
            fill="none"
            stroke={style.color}
            strokeWidth={3.2}
            strokeDasharray="7 7"
            strokeOpacity={0.48}
            className="edge-flow-active pointer-events-none"
          />
          <g ref={outerRef} className="pointer-events-none" style={{ transition: 'opacity 200ms ease' }}>
            <circle ref={trail2Ref} r={3.6} fill={style.color} opacity={0} />
            <circle ref={trail1Ref} r={4.8} fill={style.color} opacity={0} />
            <circle
              ref={reticleRef}
              r={22}
              fill="none"
              stroke="#E4E4E7"
              strokeWidth={1.2}
              strokeDasharray="5 4"
              opacity={0}
            />
            <g ref={packetGroupRef}>
              <circle r={11.5} fill={style.color} fillOpacity={0.28} />
              <circle r={5.6} fill={style.color} stroke="#FFFFFF" strokeWidth={1.7} />
              <g transform={`translate(${-pillW / 2}, -28)`}>
                <rect
                  width={pillW}
                  height={19}
                  rx={5}
                  fill="#111115"
                  stroke={style.color}
                  strokeWidth={1.2}
                />
                <text
                  x={pillW / 2}
                  y={12.8}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {packetPillLabel.length > 36 ? `${packetPillLabel.slice(0, 35)}…` : packetPillLabel}
                </text>
              </g>
            </g>
          </g>
        </>
      )}

      {displayLabel && !isActive && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className={`px-2 py-0.5 rounded-md text-[10px] leading-none whitespace-nowrap border transition-all duration-300 ${
              viewMode === 'technical' ? 'font-mono' : 'font-medium'
            } ${
              isTraversed
                ? 'bg-white text-slate-800 border-slate-300 dark:bg-[#111115] dark:text-zinc-200 dark:border-zinc-700 z-10'
                : 'bg-white/95 text-slate-500 border-slate-200/80 dark:bg-[#0A0A0C]/95 dark:text-zinc-400 dark:border-zinc-800 z-10'
            }`}
          >
            {displayLabel}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
