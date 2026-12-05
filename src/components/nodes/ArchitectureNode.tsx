import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'motion/react';
import { ArchIcon } from '../icons/ArchIcon';
import type {
  ArchNode,
  NodeShape,
  RuntimeNodeStatus,
  SemanticCategory,
  ViewMode,
} from '../../types/architecture';

interface StyleTokens {
  stroke: string;
  iconBg: string;
  iconText: string;
  ring: string;
  badgeText: string;
  glowColor: string;
}

const CATEGORY_STYLES: Record<SemanticCategory, StyleTokens> = {
  app: {
    stroke: '#3B82F6',
    iconBg: 'bg-blue-50 dark:bg-blue-500/15',
    iconText: 'text-blue-600 dark:text-blue-400',
    ring: 'ring-blue-500/50',
    badgeText: 'text-blue-700 dark:text-blue-300',
    glowColor: 'rgba(59, 130, 246, 0.25)',
  },
  api: {
    stroke: '#8B5CF6',
    iconBg: 'bg-purple-50 dark:bg-purple-500/15',
    iconText: 'text-purple-600 dark:text-purple-400',
    ring: 'ring-purple-500/50',
    badgeText: 'text-purple-700 dark:text-purple-300',
    glowColor: 'rgba(139, 92, 246, 0.25)',
  },
  document: {
    stroke: '#06B6D4',
    iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconText: 'text-cyan-600 dark:text-cyan-400',
    ring: 'ring-cyan-500/50',
    badgeText: 'text-cyan-700 dark:text-cyan-300',
    glowColor: 'rgba(6, 182, 212, 0.25)',
  },
  data: {
    stroke: '#10B981',
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    glowColor: 'rgba(16, 185, 129, 0.25)',
  },
  human: {
    stroke: '#F59E0B',
    iconBg: 'bg-amber-50 dark:bg-amber-500/15',
    iconText: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500/50',
    badgeText: 'text-amber-700 dark:text-amber-300',
    glowColor: 'rgba(245, 158, 11, 0.25)',
  },
  error: {
    stroke: '#EF4444',
    iconBg: 'bg-red-50 dark:bg-red-500/15',
    iconText: 'text-red-600 dark:text-red-400',
    ring: 'ring-red-500/50',
    badgeText: 'text-red-700 dark:text-red-300',
    glowColor: 'rgba(239, 68, 68, 0.28)',
  },
  neutral: {
    stroke: '#64748B',
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconText: 'text-slate-600 dark:text-slate-300',
    ring: 'ring-slate-500/45',
    badgeText: 'text-slate-600 dark:text-slate-300',
    glowColor: 'rgba(100, 116, 139, 0.22)',
  },
};

const RUNTIME_STATUS_CLASS: Record<RuntimeNodeStatus, string> = {
  IDLE: 'text-slate-500 dark:text-slate-400',
  QUEUED: 'text-purple-600 dark:text-purple-400',
  RUNNING: 'text-cyan-600 dark:text-cyan-400',
  WAITING: 'text-amber-600 dark:text-amber-400',
  SUCCEEDED: 'text-emerald-600 dark:text-emerald-400',
  REVIEW: 'text-amber-600 dark:text-amber-400',
  RETRYING: 'text-amber-600 dark:text-amber-400',
  FAILED: 'text-red-600 dark:text-red-400',
};

function getShapePathData(shape: NodeShape): string {
  switch (shape) {
    case 'database':
      return 'M6,16 A134,11 0 0,1 274,16 L274,108 A134,11 0 0,1 6,108 Z';
    case 'api':
      return 'M22,4 L258,4 L276,62 L258,120 L22,120 L4,62 Z';
    case 'decision':
      return 'M140,4 L254,18 L276,62 L254,106 L140,120 L26,106 L4,62 L26,18 Z';
    case 'document':
      return 'M4,4 L250,4 L276,28 L276,120 L4,120 Z';
    case 'storage':
      return 'M4,4 L104,4 L118,16 L276,16 L276,120 L4,120 Z';
    case 'security':
      return 'M8,12 L140,3 L272,12 L272,94 C272,108 210,117 140,122 C70,117 8,108 8,94 Z';
    case 'error':
      return 'M22,4 L258,4 L276,22 L276,102 L258,120 L22,120 L4,102 L4,22 Z';
    case 'queue':
      return 'M12,15 L256,15 A8,8 0 0 1 264,23 L264,112 A8,8 0 0 1 256,120 L12,120 A8,8 0 0 1 4,112 L4,23 A8,8 0 0 1 12,15 Z';
    case 'terminal':
      return 'M38,4 L242,4 A34,34 0 0 1 276,38 L276,86 A34,34 0 0 1 242,120 L38,120 A34,34 0 0 1 4,86 L4,38 A34,34 0 0 1 38,4 Z';
    case 'external':
      return 'M32,120 C12,120 4,104 4,84 C4,66 14,50 28,45 C28,22 50,8 82,8 C108,8 128,15 140,22 C154,13 176,6 202,6 C234,6 254,22 254,45 C268,50 276,66 276,84 C276,104 266,120 248,120 Z';
    default:
      return 'M14,4 L266,4 A10,10 0 0 1 276,14 L276,110 A10,10 0 0 1 266,120 L14,120 A10,10 0 0 1 4,110 L4,14 A10,10 0 0 1 14,4 Z';
  }
}

function getContentPadding(shape: NodeShape): string {
  switch (shape) {
    case 'database':
      return 'pt-8 pb-3 px-5';
    case 'frontend':
      return 'pt-7 pb-3 px-5';
    case 'storage':
      return 'pt-6 pb-3 px-5';
    case 'document':
      return 'py-3 pl-5 pr-8';
    case 'api':
      return 'py-3 px-8';
    case 'decision':
      return 'pt-5 pb-5 px-8';
    case 'security':
      return 'pt-4 pb-6 px-7';
    case 'terminal':
      return 'py-3 px-8';
    case 'external':
      return 'pt-7 pb-3 px-10';
    case 'error':
      return 'py-3 px-7';
    case 'queue':
      return 'pt-5 pb-2.5 pl-4 pr-7';
    default:
      return 'py-3 px-5';
  }
}

function ShapeBackdrop({
  shape,
  stroke,
  glowColor,
  isActive,
  isHighlighted,
  isTraversed,
  dragging,
}: {
  shape: NodeShape;
  stroke: string;
  glowColor: string;
  isActive: boolean;
  isHighlighted: boolean;
  isTraversed: boolean;
  dragging: boolean;
}) {
  const strokeWidth = isHighlighted ? 2.25 : isTraversed ? 1.75 : 1.3;
  const strokeOpacity = isHighlighted ? 1 : isTraversed ? 0.9 : 0.68;
  const isDashed = shape === 'webhook' || shape === 'ocr';
  const fillClass =
    shape === 'error'
      ? 'fill-red-50/85 dark:fill-[#1A0D12]'
      : 'fill-white dark:fill-[#121216]';
  const outlinePath = getShapePathData(shape);

  return (
    <svg
      viewBox="0 0 280 124"
      overflow="visible"
      style={
        isActive && !dragging
          ? { filter: `drop-shadow(0 0 14px ${glowColor})` }
          : undefined
      }
      className="absolute inset-0 w-full h-full pointer-events-none"
      preserveAspectRatio="none"
    >
      {/* Shape-matched soft aura when active or selected */}
      {isHighlighted && !dragging && (
        <path
          d={outlinePath}
          fill="none"
          stroke={stroke}
          strokeWidth={7}
          strokeOpacity={isActive ? 0.22 : 0.16}
          strokeLinejoin="round"
        />
      )}

      {/* Queue stacked cards behind the front card */}
      {shape === 'queue' && (
        <>
          <rect
            x="16"
            y="3"
            width="260"
            height="105"
            rx="8"
            className="fill-slate-50 dark:fill-[#0A0A0C]"
            stroke={stroke}
            strokeWidth={1}
            strokeOpacity={0.38}
          />
          <rect
            x="10"
            y="9"
            width="260"
            height="105"
            rx="8"
            className="fill-slate-50 dark:fill-[#0C1018]"
            stroke={stroke}
            strokeWidth={1.1}
            strokeOpacity={0.58}
          />
        </>
      )}

      {/* Main silhouette */}
      <path
        d={outlinePath}
        className={fillClass}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeOpacity={strokeOpacity}
        strokeDasharray={isDashed ? '6 3' : undefined}
        strokeLinejoin="round"
      />

      {/* Shape-specific architectural details */}
      {shape === 'database' && (
        <path
          d="M6,16 A134,11 0 0,0 274,16"
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
        />
      )}

      {shape === 'document' && (
        <polyline
          points="250,4 250,28 276,28"
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeLinejoin="round"
        />
      )}

      {shape === 'frontend' && (
        <>
          <line
            x1="4"
            y1="22"
            x2="276"
            y2="22"
            stroke={stroke}
            strokeWidth={1}
            strokeOpacity={0.38}
          />
          <circle cx="17" cy="13" r="2.3" fill={stroke} fillOpacity={0.6} />
          <circle cx="27" cy="13" r="2.3" fill={stroke} fillOpacity={0.6} />
          <circle cx="37" cy="13" r="2.3" fill={stroke} fillOpacity={0.6} />
        </>
      )}

      {shape === 'ai' && (
        <path
          d="M14,9 L24,9 M256,9 L266,9"
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          strokeOpacity={0.55}
          strokeLinecap="round"
        />
      )}

      {/* Animated perimeter pulse tracing the exact shape silhouette during active step */}
      {isActive && !dragging && (
        <path
          d={outlinePath}
          pathLength={100}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2}
          strokeOpacity={0.75}
          strokeDasharray="16 84"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shape-perimeter-trace"
        />
      )}
    </svg>
  );
}

export interface ArchitectureNodeExtra {
  isActiveStep?: boolean;
  isTraversed?: boolean;
  viewMode?: ViewMode;
}

export function ArchitectureNode({
  data,
  selected,
  dragging,
}: NodeProps<ArchNode>) {
  const styles = CATEGORY_STYLES[data.category] ?? CATEGORY_STYLES.neutral;
  const extra = data as ArchNode['data'] & ArchitectureNodeExtra;
  const isActive = Boolean(extra.isActiveStep);
  const isTraversed = Boolean(extra.isTraversed);
  const viewMode: ViewMode = extra.viewMode ?? 'simple';

  const runtimeStatus: RuntimeNodeStatus = isActive
    ? data.category === 'error'
      ? 'FAILED'
      : 'RUNNING'
    : data.runtimeStatus ?? 'SUCCEEDED';

  const demoDuration = data.details.demoDuration ?? '48ms';
  const errorCount = data.details.errorCount ?? (data.category === 'error' ? 1 : 0);
  const lastEvent = data.details.lastEvent ?? data.details.output;

  const handleClass =
    '!w-2 !h-2 !border-2 !border-white dark:!border-[#050505] !bg-slate-400 dark:!bg-zinc-500 opacity-0 group-hover:opacity-75 !pointer-events-none';

  const padClass = getContentPadding(data.shape);

  return (
    <motion.div
      animate={{
        scale: dragging ? 1 : isActive ? 1.028 : 1,
      }}
      transition={{
        duration: dragging ? 0 : 0.28,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`relative w-[280px] h-[124px] select-none cursor-grab active:cursor-grabbing group ${
        dragging ? 'transition-none' : 'transition-opacity duration-500 ease-out'
      } ${
        isActive || selected
          ? 'opacity-100'
          : isTraversed
          ? 'opacity-95'
          : 'opacity-75 hover:opacity-100'
      }`}
    >
      <Handle type="target" position={Position.Left} id="left-target" className={handleClass} />
      <Handle type="source" position={Position.Left} id="left-source" className={handleClass} />
      <Handle type="target" position={Position.Right} id="right-target" className={handleClass} />
      <Handle type="source" position={Position.Right} id="right-source" className={handleClass} />
      <Handle type="target" position={Position.Top} id="top-target" className={handleClass} />
      <Handle type="source" position={Position.Top} id="top-source" className={handleClass} />
      <Handle type="target" position={Position.Bottom} id="bottom-target" className={handleClass} />
      <Handle type="source" position={Position.Bottom} id="bottom-source" className={handleClass} />

      <ShapeBackdrop
        shape={data.shape}
        stroke={styles.stroke}
        glowColor={styles.glowColor}
        isActive={isActive}
        isHighlighted={isActive || Boolean(selected)}
        isTraversed={isTraversed}
        dragging={Boolean(dragging)}
      />

      <div className={`relative z-10 flex flex-col justify-between h-full ${padClass}`}>
        {/* Top Row: Icon + Component Name + Short Desc */}
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`shrink-0 w-7 h-7 rounded-md flex items-center justify-center mt-0.5 ${styles.iconBg} ${styles.iconText}`}
          >
            <ArchIcon name={data.icon} className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold leading-tight text-slate-900 dark:text-slate-100 truncate">
              {data.label}
            </div>
            <div className="text-[10px] leading-tight text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {viewMode === 'technical' && data.technicalLabel
                ? data.technicalLabel
                : data.shortDesc ?? data.details.purpose}
            </div>
          </div>
        </div>

        {/* Middle Telemetry: Input -> Output / Last Event */}
        <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300 truncate border-t border-slate-100 dark:border-slate-800/80 pt-1">
          {lastEvent}
        </div>

        {/* Bottom Telemetry Row: Status · Demo Latency · App ID · Errors */}
        <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums">
          <span className={`font-semibold ${RUNTIME_STATUS_CLASS[runtimeStatus]}`}>
            {runtimeStatus}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {demoDuration} (Demo)
          </span>
          <span className="text-slate-500 dark:text-slate-400 truncate">
            {data.appId ?? 'SPC-2026-00125'}
          </span>
          <span className={errorCount > 0 ? 'text-red-500 font-semibold' : 'text-slate-400'}>
            {errorCount} err
          </span>
        </div>
      </div>
    </motion.div>
  );
}
