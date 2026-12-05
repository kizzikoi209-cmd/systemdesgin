import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  LayoutGrid,
  Maximize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AnimationStep,
  PathMode,
  SectionConfig,
  ViewMode,
} from '../../types/architecture';

interface PlaybackBarProps {
  section: SectionConfig;
  steps: AnimationStep[];
  currentStepIndex: number;
  isPlaying: boolean;
  isLooping: boolean;
  followStep: boolean;
  speed: number;
  zoomPercent: number;
  pathMode: PathMode;
  viewMode: ViewMode;
  hasMovedNodes: boolean;
  successSummary: string;
  failureSummary: string;
  finalOutput: string;
  scrubFillRef: MutableRefObject<HTMLDivElement | null>;
  scrubPctRef: MutableRefObject<HTMLSpanElement | null>;
  bubbleRouteRef: MutableRefObject<HTMLSpanElement | null>;
  onScrubStep: (ratio: number) => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onToggleFollow: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
  onSelectStep: (index: number) => void;
  onChangeSpeed: (speed: number) => void;
  onChangePathMode: (mode: PathMode) => void;
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetLayout: () => void;
}

const SPEEDS = [0.5, 1, 1.5, 2];

export function PlaybackBar({
  section,
  steps,
  currentStepIndex,
  isPlaying,
  isLooping,
  followStep,
  speed,
  zoomPercent,
  pathMode,
  viewMode,
  hasMovedNodes,
  successSummary,
  failureSummary,
  finalOutput,
  scrubFillRef,
  scrubPctRef,
  bubbleRouteRef,
  onScrubStep,
  onTogglePlay,
  onToggleLoop,
  onToggleFollow,
  onPrev,
  onNext,
  onRestart,
  onSelectStep,
  onChangeSpeed,
  onChangePathMode,
  onFitView,
  onZoomIn,
  onZoomOut,
  onResetLayout,
}: PlaybackBarProps) {
  const [showDetails, setShowDetails] = useState(false);
  const stepPillRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeBtn = stepPillRefs.current[currentStepIndex];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [currentStepIndex, section.id, pathMode]);

  const activeStep = steps[currentStepIndex] ?? steps[0];
  const explanation =
    viewMode === 'technical'
      ? activeStep?.technicalExplanation
      : activeStep?.simpleExplanation;

  const progressPct =
    steps.length > 0
      ? Math.round(((currentStepIndex + 1) / steps.length) * 100)
      : 0;

  const handleScrubClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onScrubStep(ratio);
  };

  return (
    <div className="shrink-0 bg-white dark:bg-[#0A0A0C] border-t border-slate-200 dark:border-zinc-800 relative">
      {showDetails && (
        <div className="px-4 lg:px-6 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-[#050505] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
              Happy Path Summary
            </div>
            <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
              {successSummary}
            </p>
            <div className="font-semibold text-slate-800 dark:text-zinc-200 mt-2 mb-1">
              Final Output
            </div>
            <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
              {finalOutput}
            </p>
          </div>

          <div>
            <div className="font-semibold text-red-700 dark:text-red-400 mb-1">
              Failure &amp; Recovery Path
            </div>
            <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
              {failureSummary}
            </p>
          </div>

          <div>
            <div className="font-semibold text-slate-800 dark:text-zinc-200 mb-1.5">
              {section.technicalDetails.heading}
            </div>
            <dl className="space-y-1.5">
              {section.technicalDetails.items.map((item) => (
                <div key={item.label} className="leading-snug">
                  <dt className="inline font-semibold text-slate-700 dark:text-zinc-200">
                    {item.label}:{' '}
                  </dt>
                  <dd className="inline text-slate-600 dark:text-zinc-400">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      <div className="px-4 lg:px-5 py-2 flex flex-col gap-2">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${section.id}-${pathMode}-${activeStep?.id ?? currentStepIndex}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold tabular-nums text-zinc-700 dark:text-zinc-300 shrink-0">
                    Step {String(currentStepIndex + 1).padStart(2, '0')}/
                    {String(steps.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
                    ·
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {activeStep?.title}
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-[12.5px] text-slate-600 dark:text-zinc-300 leading-snug ${
                    viewMode === 'technical' ? 'font-mono text-xs' : ''
                  }`}
                >
                  {explanation}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => onChangePathMode('happy')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  pathMode === 'happy'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                Happy Path
              </button>
              <button
                type="button"
                onClick={() => onChangePathMode('failure')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  pathMode === 'failure'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                Failure Path
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onRestart}
                title="Restart"
                aria-label="Restart"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onPrev}
                disabled={currentStepIndex === 0}
                title="Step Backward"
                aria-label="Step Backward"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-200 dark:hover:bg-white dark:text-zinc-950 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={currentStepIndex >= steps.length - 1}
                title="Step Forward"
                aria-label="Step Forward"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleLoop}
                title={isLooping ? 'Loop enabled' : 'Loop disabled'}
                aria-label="Toggle loop"
                className={`p-1.5 rounded-lg border transition-colors ${
                  isLooping
                    ? 'border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`px-1.5 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors ${
                    speed === s
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onZoomOut}
                title="Zoom Out"
                aria-label="Zoom Out"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 font-mono text-[10.5px] tabular-nums text-slate-500 dark:text-zinc-400 min-w-[38px] text-center">
                {zoomPercent}%
              </span>
              <button
                type="button"
                onClick={onZoomIn}
                title="Zoom In"
                aria-label="Zoom In"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onFitView}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fit</span>
              </button>
              <button
                type="button"
                onClick={onToggleFollow}
                title="Smoothly track the traveling data bubble like video"
                aria-pressed={followStep}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  followStep
                    ? 'border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Track Bubble</span>
              </button>
            </div>

            {hasMovedNodes && (
              <button
                type="button"
                onClick={onResetLayout}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Outcomes</span>
              {showDetails ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Live 60fps Bubble Video Scrubber + Overall Progress */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 shrink-0 max-w-[270px] truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span ref={bubbleRouteRef} className="truncate text-slate-600 dark:text-zinc-300">
              {activeStep?.title}
            </span>
          </div>
          <div
            onClick={handleScrubClick}
            title="Click to scrub within current step"
            className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden cursor-pointer relative"
          >
            <div
              ref={scrubFillRef}
              className={`h-full rounded-full ${
                pathMode === 'failure'
                  ? 'bg-red-500'
                  : 'bg-gradient-to-r from-zinc-400 via-zinc-100 to-emerald-400'
              }`}
              style={{ width: '0%' }}
            />
          </div>
          <span
            ref={scrubPctRef}
            className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-zinc-400 w-8 text-right shrink-0"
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

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isPast = idx < currentStepIndex;
            return (
              <button
                key={step.id}
                ref={(el) => {
                  stepPillRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                  isCurrent
                    ? pathMode === 'failure'
                      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800 shadow-xs'
                      : 'bg-zinc-900 text-white border-zinc-700 dark:bg-zinc-200 dark:text-zinc-950 dark:border-zinc-300 shadow-xs font-semibold'
                    : isPast
                    ? 'bg-slate-100 text-slate-700 dark:bg-emerald-950/35 dark:border-emerald-800/60 dark:text-emerald-400 border-transparent'
                    : 'text-slate-500 hover:bg-slate-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 border-transparent'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                    isCurrent
                      ? pathMode === 'failure'
                        ? 'bg-red-500'
                        : 'bg-emerald-400 animate-pulse'
                      : isPast
                      ? 'bg-emerald-500/80'
                      : 'bg-slate-400/40 dark:bg-zinc-600'
                  }`}
                />
                <span className="font-mono tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                <span className="max-w-[165px] truncate">{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
